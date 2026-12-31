"""Server verification and competitive progress for completed study sessions."""

import json
import re
from fractions import Fraction
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path

from psycopg2.extras import execute_values


MEDAL_RULES = (
    ("first-session", "Primeiro Passo", "🎯", "Conclua a primeira sessão verificada", "bronze", "sessions", 1),
    ("week-streak", "Semana Firme", "🔥", "Estude por 7 dias consecutivos", "silver", "best_streak", 7),
    ("hundred-questions", "Centésima", "💯", "Responda 100 questões diferentes", "bronze", "questions", 100),
    ("perfect-session", "Perfeccionista", "⭐", "Acerte todas as respostas de uma sessão com pelo menos 5 questões", "gold", "perfect", 1),
    ("first-mock", "Simulador", "📝", "Responda todas as questões de um simulado ENEM ou SAT", "silver", "mocks", 1),
    ("month-streak", "Mestre da Consistência", "🏆", "Estude por 30 dias consecutivos", "gold", "best_streak", 30),
    ("thousand-questions", "Milésima", "📚", "Responda 1.000 questões diferentes", "gold", "questions", 1000),
    ("xp-5000", "Marca de 5.000 XP", "💎", "Conquiste 5.000 XP", "platinum", "xp", 5000),
    *((
        f"subject-{bank}", name, icon, f"Acerte 25 questões distintas de {subject}",
        "silver", f"subject-{bank}", 25,
    ) for bank, subject, name, icon in (
        ("mat", "Matemática", "Mente Matemática", "📐"),
        ("fis", "Física", "Explorador da Física", "⚡"),
        ("qui", "Química", "Mestre das Reações", "🧪"),
        ("bio", "Biologia", "Explorador da Vida", "🌱"),
        ("lin", "Linguagens", "Leitor Atento", "📖"),
        ("hum", "Humanidades", "Olhar Humano", "🌍"),
    )),
)


def add_subject_totals(cursor, user_id, totals):
    cursor.execute(
        "SELECT bank, count(*) FROM competition_questions "
        "WHERE user_id=%s AND correct AND bank IN ('mat','fis','qui','bio','lin','hum') GROUP BY bank",
        (user_id,),
    )
    totals.update((f"subject-{bank}", count) for bank, count in cursor)


@lru_cache(maxsize=1)
def question_keys():
    path = Path(__file__).with_name("question_keys.json")
    return json.loads(path.read_text(encoding="utf-8"))


def numeric_response(value):
    if not isinstance(value, str):
        return None
    value = value.strip()
    if len(value) > 24 or not re.fullmatch(r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+|[0-9]+/[0-9]+)", value):
        return None
    try:
        return Fraction(value)
    except (ValueError, ZeroDivisionError):
        return None


def verify_answers(answers, session_type):
    keys = question_keys()
    expected_bank = {"ENEM": "enem", "SAT": "sat"}.get(session_type)
    checked = []
    verified = True
    seen = set()
    for answer in answers:
        bank, question_id = answer["bank"], answer["questionId"]
        identity = (bank, question_id)
        fields = ("subject", "topic", "difficulty", "options")
        variants = [variant for variant in keys.get(bank, {}).get(question_id, ())
                    if all(answer[field] == variant[field] for field in fields)]
        if (
            not variants or identity in seen
            or (expected_bank and bank != expected_bank)
            or (session_type == "ESTUDO" and bank in ("enem", "sat"))
            or answer["selected"] >= variants[0]["options"]
        ):
            raise ValueError("Questões não correspondem ao banco desta sessão.")
        seen.add(identity)
        # O banco legado reutiliza alguns IDs. Quando os metadados não distinguem
        # duas variantes, a sessão fica no histórico particular sem pontuar.
        verified = verified and len(variants) == 1
        canonical = variants[0]
        selected = answer["selected"]
        correct = selected == canonical["answer"] if len(variants) == 1 else answer["correct"]
        response = {}
        if session_type in ("ESTUDO", "REVISÃO") and "responseSeconds" in answer:
            response["responseSeconds"] = answer["responseSeconds"]
        if "numericAnswer" in canonical:
            typed = numeric_response(answer.get("responseText"))
            if typed is None:
                raise ValueError("Resposta numérica inválida.")
            correct = abs(typed - Fraction(str(canonical["numericAnswer"]))) < Fraction(1, 10**9)
            selected = int(correct)
            response["responseText"] = answer["responseText"].strip()
        checked.append({
            "bank": bank, "questionId": question_id, "selected": selected,
            **{field: canonical[field] for field in fields},
            "correct": correct, **response,
        })
    return checked, verified


def streaks(cursor, user_id):
    cursor.execute(
        "SELECT day FROM competition_days WHERE user_id=%s ORDER BY day",
        (user_id,),
    )
    current = best = 0
    previous = None
    for day, in cursor:
        current = current + 1 if previous is not None and day - previous == timedelta(days=1) else 1
        previous = day
        best = max(best, current)
    if previous is None or datetime.now(timezone.utc).date() - previous > timedelta(days=1):
        current = 0
    return current, best


def record_session(cursor, user_id, completed_at, session_type, answers):
    cursor.execute(
        "INSERT INTO competition_progress (user_id) VALUES (%s) ON CONFLICT DO NOTHING",
        (user_id,),
    )
    cursor.execute("SELECT user_id FROM competition_progress WHERE user_id=%s FOR UPDATE", (user_id,))
    rows = [(user_id, a["bank"], a["questionId"], a["correct"]) for a in answers]
    inserted = execute_values(
        cursor,
        "INSERT INTO competition_questions (user_id, bank, question_id, correct) VALUES %s "
        "ON CONFLICT DO NOTHING RETURNING correct",
        rows, fetch=True,
    )
    corrected = execute_values(
        cursor,
        "UPDATE competition_questions AS q SET correct=TRUE FROM (VALUES %s) "
        "AS attempt(user_id,bank,question_id,correct) "
        "WHERE q.user_id=attempt.user_id AND q.bank=attempt.bank AND q.question_id=attempt.question_id "
        "AND attempt.correct AND NOT q.correct RETURNING q.question_id",
        rows, fetch=True,
    )
    complete_mock = (
        session_type == "ENEM" and all(sum(a["questionId"].split("-")[1:2] == [area] for a in answers) == 45
                                       for area in ("LC", "CH", "CN", "MT"))
        or session_type == "SAT" and
        sum(a["questionId"].split("-")[1:2] == ["RW"] for a in answers) == 54 and
        sum(a["questionId"].split("-")[1:2] == ["MA"] for a in answers) == 44
    )
    cursor.execute(
        "UPDATE competition_progress SET questions=questions+%s, correct=correct+%s, sessions=sessions+1, "
        "perfect=perfect+%s, mocks=mocks+%s WHERE user_id=%s RETURNING questions,correct,sessions,perfect,mocks,xp",
        (len(inserted), sum(correct for correct, in inserted) + len(corrected),
         int(len(answers) >= 5 and all(a["correct"] for a in answers)), int(complete_mock), user_id),
    )
    totals = dict(zip(("questions", "correct", "sessions", "perfect", "mocks", "xp"), cursor.fetchone()))
    day = completed_at.astimezone(timezone.utc).date()
    season = day.replace(day=1)
    season_answers = [(season, user_id, a["bank"], a["questionId"]) for a in answers if a["correct"]]
    if season_answers:
        execute_values(
            cursor,
            "INSERT INTO competition_season_answers (season,user_id,bank,question_id) "
            "VALUES %s ON CONFLICT DO NOTHING",
            season_answers,
        )
    earned_xp = 2 * len(inserted) + 10 * (sum(correct for correct, in inserted) + len(corrected))
    cursor.execute(
        "INSERT INTO competition_daily_xp AS daily (user_id,day,xp,questions,correct) VALUES (%s,%s,%s,%s,%s) "
        "ON CONFLICT (user_id,day) DO UPDATE SET xp=daily.xp+excluded.xp, "
        "questions=daily.questions+excluded.questions, correct=daily.correct+excluded.correct",
        (user_id, day, earned_xp, len(answers), sum(answer["correct"] for answer in answers)),
    )
    cursor.execute(
        "INSERT INTO competition_days (user_id, day) VALUES (%s, %s) ON CONFLICT DO NOTHING",
        (user_id, day),
    )
    _, totals["best_streak"] = streaks(cursor, user_id)
    add_subject_totals(cursor, user_id, totals)
    awards = [(user_id, medal_id) for medal_id, _, _, _, _, field, target in MEDAL_RULES if totals.get(field, 0) >= target]
    if awards:
        execute_values(
            cursor,
            "INSERT INTO competition_medals (user_id, medal_id) VALUES %s ON CONFLICT DO NOTHING",
            awards,
        )


def rank_position(cursor, user_id):
    cursor.execute(
        "SELECT 1 + count(*) FROM competition_progress AS other CROSS JOIN competition_progress AS mine "
        "WHERE mine.user_id=%s AND (other.xp, other.correct, other.questions, -other.user_id) "
        "> (mine.xp, mine.correct, mine.questions, -mine.user_id)",
        (user_id,),
    )
    return cursor.fetchone()[0]


def competition_progress(cursor, user_id):
    fields = ("questions", "sessions", "perfect", "mocks", "xp")
    cursor.execute(
        "SELECT questions, sessions, perfect, mocks, xp FROM competition_progress WHERE user_id=%s",
        (user_id,),
    )
    row = cursor.fetchone()
    totals = dict(zip(fields, row)) if row else dict.fromkeys(fields, 0)
    rank = rank_position(cursor, user_id) if row else None
    cursor.execute("SELECT count(*) FROM competition_progress")
    rank_total = cursor.fetchone()[0]
    streak, totals["best_streak"] = streaks(cursor, user_id)
    cursor.execute("SELECT medal_id, earned_at FROM competition_medals WHERE user_id=%s", (user_id,))
    earned = dict(cursor.fetchall())
    add_subject_totals(cursor, user_id, totals)
    medals = []
    for medal_id, name, icon, description, tier, field, target in MEDAL_RULES:
        progress = min(totals.get(field, 0), target)
        medal = {"id": medal_id, "name": name, "icon": icon, "description": description,
                 "tier": tier, "earned": medal_id in earned or (field.startswith("subject-") and progress == target),
                 "progress": progress, "target": target}
        if medal_id in earned:
            medal["date"] = earned[medal_id].astimezone(timezone.utc).date().strftime("%d/%m/%Y")
        medals.append(medal)
    return {
        "xp": totals["xp"], "level": 1 + totals["xp"] // 1000, "rank": rank, "rankTotal": rank_total,
        "streak": streak, "bestStreak": totals["best_streak"], "medals": medals,
    }


def leaderboard(cursor, user_id, period="all"):
    if period != "all":
        today = datetime.now(timezone.utc).date()
        start = today - timedelta(days=today.weekday()) if period == "week" else today.replace(day=1)
        cursor.execute(
            """
            WITH totals AS (
                SELECT user_id, sum(xp) AS xp, sum(questions) AS questions, sum(correct) AS correct
                  FROM competition_daily_xp WHERE day BETWEEN %s AND %s
                 GROUP BY user_id HAVING sum(xp)>0
            ), ranked AS (
                SELECT *, row_number() OVER (ORDER BY xp DESC, correct DESC, questions DESC, user_id) AS pos,
                       count(*) OVER () AS total
                  FROM totals
            )
            SELECT u.id, u.name, u.avatar, r.xp, r.questions, r.correct, r.pos, p.xp, r.total
              FROM ranked r JOIN users u ON u.id=r.user_id JOIN competition_progress p ON p.user_id=r.user_id
             WHERE r.pos<=50 OR r.user_id=%s ORDER BY r.pos
            """,
            (start, today, user_id),
        )
        rows = cursor.fetchall()
        return {
            "ranking": [
                {"pos": pos, "name": name, "avatar": avatar, "xp": int(xp), "level": 1 + lifetime_xp // 1000,
                 "questions": int(questions), "correct": int(correct), "accuracy": round(100 * correct / questions),
                 "isMe": row_id == user_id}
                for row_id, name, avatar, xp, questions, correct, pos, lifetime_xp, _ in rows if pos <= 50
            ],
            "total": rows[0][8] if rows else 0,
            "me_pos": next((row[6] for row in rows if row[0] == user_id), None),
        }
    cursor.execute(
        "SELECT u.id, u.name, u.avatar, p.xp, p.questions, p.correct "
        "FROM competition_progress AS p JOIN users AS u ON u.id=p.user_id "
        "ORDER BY p.xp DESC, p.correct DESC, p.questions DESC, p.user_id ASC LIMIT 50",
    )
    ranking = [
        {"pos": index, "name": name, "avatar": avatar, "xp": xp, "level": 1 + xp // 1000,
         "questions": questions, "correct": correct, "accuracy": round(100 * correct / questions),
         "isMe": row_id == user_id}
        for index, (row_id, name, avatar, xp, questions, correct) in enumerate(cursor.fetchall(), 1)
    ]
    cursor.execute(
        "SELECT count(*), count(*) FILTER (WHERE user_id=%s) FROM competition_progress",
        (user_id,),
    )
    total, ranked = cursor.fetchone()
    return {"ranking": ranking, "total": total, "me_pos": rank_position(cursor, user_id) if ranked else None}


def xp_history(cursor, user_id):
    today = datetime.now(timezone.utc).date()
    start = today - timedelta(days=6)
    cursor.execute(
        "SELECT day,xp FROM competition_daily_xp WHERE user_id=%s AND day BETWEEN %s AND %s",
        (user_id, start, today),
    )
    totals = dict(cursor.fetchall())
    days = [start + timedelta(days=offset) for offset in range(7)]
    return [{"date": day.isoformat(), "xp": totals.get(day, 0)} for day in days]


SEASON_MISSIONS = (
    ("O Caminho dos Reis", "Travessias da Ponte Quatro", "Complete 4 travessias. Cada matéria com 3 acertos distintos conta como uma travessia.", "Companheiro de Travessia", 4,
     "SELECT count(*) FROM (SELECT bank FROM attempts WHERE correct AND bank IN ('mat','fis','qui','bio','lin','hum') "
     "GROUP BY bank HAVING count(DISTINCT question_id)>=3) AS crossings"),
    ("O Nome do Vento", "O Ofício de Nomear", "Em sessões de revisão, acerte questões de 6 assuntos distintos para revelar as etapas da Nomeação.", "Guardião dos Ecos", 6,
     "SELECT count(DISTINCT (subject, topic)) FROM attempts WHERE correct AND kind='REVISÃO'"),
    ("Estrela da Manhã", "Sinais da Aurora", "Acenda 7 sinais. Cada dia com pelo menos 5 respostas verificadas acende um novo sinal.", "Portador da Aurora", 7,
     "SELECT count(*) FROM (SELECT day FROM attempts GROUP BY day HAVING count(*)>=5) AS qualifying"),
    ("A Quinta Estação", "As Três Perspectivas", "Acerte questões em 12 assuntos distintos. Cada grupo de 4 revela uma nova perspectiva.", "Guardião da Terra Partida", 12,
     "SELECT count(DISTINCT (subject, topic)) FROM attempts WHERE correct"),
    ("A Cidade de Bronze", "O Dom da Cura", "Vença os três níveis de dificuldade. Em cada nível, acerte 3 questões distintas de Biologia ou Química.", "Curandeiro de Bronze", 3,
     "SELECT count(*) FROM (SELECT difficulty FROM attempts WHERE correct AND bank IN ('bio','qui') "
     "AND difficulty IN ('1','2','3') GROUP BY difficulty HAVING count(DISTINCT (bank,question_id))>=3) AS levels"),
    ("O Feiticeiro de Terramar", "O Rastro da Sombra", "Acerte em revisão 5 questões distintas que você errou antes neste mês.", "Guardião do Equilíbrio", 5,
     "SELECT count(*) FROM (SELECT bank,question_id FROM attempts GROUP BY bank,question_id "
     "HAVING min(completed_at) FILTER (WHERE NOT correct) "
     "< max(completed_at) FILTER (WHERE correct AND kind='REVISÃO')) AS faced"),
    ("A Guerra da Papoula", "Provas de Sinegard", "Acerte 15 questões difíceis distintas, de nível 3, para atravessar as provas da academia.", "Discípulo de Sinegard", 15,
     "SELECT count(DISTINCT (bank, question_id)) FROM attempts WHERE correct AND difficulty='3'"),
    ("Palavras de Radiância", "Palavras nas Planícies", "Acerte 20 questões distintas de Linguagens para completar o caderno de pistas.", "Escriba Radiante", 20,
     "SELECT count(DISTINCT question_id) FROM attempts WHERE correct AND bank='lin'"),
    ("O Priorado da Laranjeira", "Aliança dos Dois Lados", "Acerte 10 questões de Linguagens ou Humanidades e 10 de Biologia, Física ou Química. Só contam questões distintas.", "Guardião da Aliança", 2,
     "SELECT count(*) FROM (SELECT CASE WHEN bank IN ('lin','hum') THEN 'oeste' ELSE 'leste' END AS side "
     "FROM attempts WHERE correct AND bank IN ('lin','hum','bio','fis','qui') "
     "GROUP BY 1 HAVING count(DISTINCT (bank,question_id))>=10) AS allies"),
    ("O Herói das Eras", "Arquivo das Memórias", "Preserve 50 descobertas acertando 50 questões distintas durante o mês.", "Cronista das Eras", 50,
     "SELECT count(DISTINCT (bank, question_id)) FROM attempts WHERE correct"),
    ("O Olho do Mundo", "Fios do Padrão", "Em simulados do ENEM, consiga pelo menos um acerto em cada uma das 4 áreas para reunir seus quatro fios.", "Tecelão dos Horizontes", 4,
     "SELECT count(DISTINCT split_part(question_id,'-',2)) FROM attempts WHERE correct AND kind='ENEM' "
     "AND split_part(question_id,'-',2) IN ('LC','CH','CN','MT')"),
    ("O Último Desejo", "Contratos do Andarilho", "Cumpra três contratos. Consiga pelo menos um acerto em cada tipo de atividade: estudo, revisão e simulado.", "Andarilho dos Caminhos", 3,
     "SELECT count(DISTINCT CASE WHEN kind IN ('ENEM','SAT') THEN 'simulado' "
     "WHEN kind IN ('ESTUDO','REVISÃO') THEN kind END) FROM attempts WHERE correct"),
)


SEASON_CHAPTERS = (
    ("Kaladin transforma uma equipe de carregadores de ponte em um grupo que depende uns dos outros. Aqui, cada matéria preparada ajuda na próxima travessia.",
     ((1, "Formar a equipe"), (2, "Sustentar a ponte"), (4, "Cruzar juntos"))),
    ("Na Universidade, Kvothe busca aprender a Nomeação. Volte a perguntas que pareciam indecifráveis até conseguir respondê-las.",
     ((2, "Escutar"), (4, "Reconhecer"), (6, "Nomear"))),
    ("Darrow precisa reunir pessoas em torno de uma causa comum. Cada dia de estudo mantém mais um sinal aceso.",
     ((1, "Primeiro sinal"), (4, "Reunir aliados"), (7, "Acender a aurora"))),
    ("A Terra Partida é vista por três perspectivas. Cada etapa amplia o número de assuntos que você consegue enxergar.",
     ((4, "A aprendiz"), (8, "A orogene"), (12, "A sobrevivente"))),
    ("Nahri descobre que sua aptidão para curar aponta para uma origem que ela desconhecia. Desenvolva o dom praticando Biologia e Química em três níveis.",
     ((1, "Descobrir o dom"), (2, "Encontrar o caminho"), (3, "Chegar a Daevabad"))),
    ("Ged liberta uma sombra e precisa encará-la para recuperar o equilíbrio. Nesta missão, a sombra é uma questão que você ainda precisa compreender.",
     ((1, "Encontrar o rastro"), (3, "Encarar a sombra"), (5, "Restaurar o equilíbrio"))),
    ("Rin precisa provar que consegue entrar e avançar na academia de Sinegard. O desafio aqui é enfrentar as questões de nível mais alto.",
     ((5, "Exame de entrada"), (10, "Treino na academia"), (15, "Prova final"))),
    ("Shallan investiga segredos nas Planícies Quebradas. Seu caderno se completa ao interpretar textos e resolver questões de Linguagens.",
     ((5, "Primeiros registros"), (12, "Ligar as pistas"), (20, "Completar o caderno"))),
    ("O Leste e o Oeste veem os dragões de formas diferentes, mas precisam cooperar. Seu desafio exige bons resultados nos dois grupos de matérias.",
     ((1, "Abrir o diálogo"), (2, "Firmar a aliança"))),
    ("Os guardiões terrisanos preservam conhecimento do passado. Cada acerto registra uma descoberta no seu próprio arquivo.",
     ((10, "Abrir o arquivo"), (25, "Consolidar as memórias"), (50, "Preservar a crônica"))),
    ("A jornada que começa nos Dois Rios conecta caminhos diferentes. Junte fios de Linguagens, Humanas, Natureza e Matemática para formar seu padrão.",
     ((1, "Partir dos Dois Rios"), (2, "Cruzar caminhos"), (4, "Completar o padrão"))),
    ("Geralt percorre histórias em que cada contrato traz um dilema próprio. Resolva uma tarefa de estudo, uma de revisão e uma de simulado.",
     ((1, "Aceitar um contrato"), (2, "Seguir outra trilha"), (3, "Cumprir os três contratos"))),
)


def season_mission(cursor, user_id, season):
    title, name, description, emblem, target, metric = SEASON_MISSIONS[season.month - 1]
    premise, chapters = SEASON_CHAPTERS[season.month - 1]
    next_month = (season.replace(day=28) + timedelta(days=4)).replace(day=1)
    cursor.execute(
        """
        WITH attempts AS (
            SELECT s.session_id, s.completed_at, (s.completed_at AT TIME ZONE 'UTC')::date AS day,
                   s.result->>'type' AS kind, answer->>'bank' AS bank,
                   answer->>'questionId' AS question_id, answer->>'subject' AS subject,
                   answer->>'topic' AS topic, answer->>'difficulty' AS difficulty,
                   answer->'correct' = 'true'::jsonb AS correct
              FROM study_sessions s
              CROSS JOIN LATERAL jsonb_array_elements(s.result->'answers') AS answers(answer)
             WHERE s.user_id=%s AND s.completed_at >= (%s::timestamp AT TIME ZONE 'UTC')
               AND s.completed_at < (%s::timestamp AT TIME ZONE 'UTC')
               AND s.result->'verified' = 'true'::jsonb
        )
        """ + metric,
        (user_id, season, next_month),
    )
    progress = cursor.fetchone()[0]
    return {"title": title, "name": name, "description": description, "emblem": emblem,
            "target": target, "progress": min(progress, target), "earned": progress >= target,
            "premise": premise,
            "chapters": [{"name": label, "target": threshold, "complete": progress >= threshold}
                         for threshold, label in chapters],
            "endsOn": next_month.isoformat()}


def season_leaderboard(cursor, user_id, season, current):
    cursor.execute(
        """
        WITH totals AS (
            SELECT user_id, count(*) AS correct FROM competition_season_answers
             WHERE season=%s GROUP BY user_id
        ), ranked AS (
            SELECT *, rank() OVER (ORDER BY correct DESC) AS pos,
                   row_number() OVER (ORDER BY correct DESC, user_id) AS display_order,
                   count(*) OVER () AS total FROM totals
        )
        SELECT r.user_id, u.name, u.avatar, r.correct, r.pos, r.total, r.display_order
          FROM ranked r JOIN users u ON u.id=r.user_id
         WHERE r.display_order<=50 OR r.user_id=%s ORDER BY r.display_order
        """,
        (season, user_id),
    )
    rows = cursor.fetchall()
    cursor.execute(
        "SELECT DISTINCT season FROM competition_season_answers "
        "UNION SELECT DISTINCT date_trunc('month', day::timestamp)::date FROM competition_daily_xp WHERE user_id=%s",
        (user_id,),
    )
    available = sorted({current, *(day for day, in cursor)}, reverse=True)
    return {
        "season": season.isoformat()[:7],
        "currentSeason": current.isoformat()[:7],
        "seasons": [{"month": day.isoformat()[:7], "title": SEASON_MISSIONS[day.month - 1][0]} for day in available],
        "mission": season_mission(cursor, user_id, season),
        "ranking": [
            {"pos": pos, "name": name, "avatar": avatar, "points": correct * 10,
             "correct": correct, "isMe": row_id == user_id}
            for row_id, name, avatar, correct, pos, _, display_order in rows if display_order <= 50
        ],
        "total": rows[0][5] if rows else 0,
        "me_pos": next((row[4] for row in rows if row[0] == user_id), None),
    }
