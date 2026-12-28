"""Server verification and competitive progress for completed study sessions."""

import json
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
)


@lru_cache(maxsize=1)
def question_keys():
    path = Path(__file__).with_name("question_keys.json")
    return json.loads(path.read_text(encoding="utf-8"))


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
        checked.append({
            "bank": bank, "questionId": question_id, "selected": answer["selected"],
            **{field: canonical[field] for field in fields},
            "correct": answer["selected"] == canonical["answer"] if len(variants) == 1 else answer["correct"],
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
    cursor.execute(
        "INSERT INTO competition_days (user_id, day) VALUES (%s, %s) ON CONFLICT DO NOTHING",
        (user_id, completed_at.astimezone(timezone.utc).date()),
    )
    _, totals["best_streak"] = streaks(cursor, user_id)
    awards = [(user_id, medal_id) for medal_id, _, _, _, _, field, target in MEDAL_RULES if totals[field] >= target]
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
    medals = []
    for medal_id, name, icon, description, tier, field, target in MEDAL_RULES:
        medal = {"id": medal_id, "name": name, "icon": icon, "description": description,
                 "tier": tier, "earned": medal_id in earned, "progress": min(totals[field], target), "target": target}
        if medal_id in earned:
            medal["date"] = earned[medal_id].astimezone(timezone.utc).date().strftime("%d/%m/%Y")
        medals.append(medal)
    return {
        "xp": totals["xp"], "level": 1 + totals["xp"] // 1000, "rank": rank, "rankTotal": rank_total,
        "streak": streak, "bestStreak": totals["best_streak"], "medals": medals,
    }


def leaderboard(cursor, user_id):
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
