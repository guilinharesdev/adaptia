#!/usr/bin/env python3
"""
Script de ingestão de questões ENEM da API enem.dev
Gera arquivo TypeScript compatível com o AdaptIA (questions.ts)

FONTES:
- enem.dev API (https://api.enem.dev/v1) - questões oficiais ENEM 2009-2023
- Licença: GPL-2.0, domínio público (Art. 8º, Lei 9.610/98)
- Rate limit: 10 requisições por janela (respeitar com backoff)
"""

import json
import os
import sys
import time
from collections import defaultdict

import requests

BASE_URL = "https://api.enem.dev/v1"
# Priorizar anos recentes primeiro (mais questões disponíveis e melhor qualidade)
YEARS = [2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009]
LIMIT_PER_PAGE = 100

HEADERS = {
    'User-Agent': 'AdaptIA-Questao-Importer/1.0',
    'Accept': 'application/json',
}

DISCIPLINE_TO_AREA = {
    'linguagens': 'LC',
    'humanas': 'CH',
    'natureza': 'CN',
    'matematica': 'MT',
}

AREA_TO_SUBJECT = {
    'LC': 'lin',
    'CH': 'hum',
    'CN': 'bio',
    'MT': 'mat',
}

AREA_NAMES = {
    'LC': 'Linguagens e Códigos',
    'CH': 'Ciências Humanas',
    'CN': 'Ciências da Natureza',
    'MT': 'Matemática',
}

def fetch_page(year, offset, limit=LIMIT_PER_PAGE, max_retries=5):
    url = f"{BASE_URL}/exams/{year}/questions"
    params = {'limit': limit, 'offset': offset}
    for attempt in range(max_retries):
        try:
            r = requests.get(url, params=params, headers=HEADERS, timeout=30)
            if r.status_code == 200:
                return r.json()
            if r.status_code in (429, 400):
                wait = 3 * (attempt + 1)
                print(f"  [RATE LIMIT] Ano {year}, offset {offset}, tentativa {attempt+1}, aguardando {wait}s...", file=sys.stderr)
                time.sleep(wait)
                continue
            print(f"  [ERRO HTTP {r.status_code}] Ano {year}, offset {offset}", file=sys.stderr)
            return None
        except Exception as e:
            wait = 2 * (attempt + 1)
            print(f"  [ERRO] Ano {year}, offset {offset}: {e}, retry em {wait}s", file=sys.stderr)
            time.sleep(wait)
    return None

def fetch_all_questions_for_year(year):
    all_questions = []
    offset = 0
    while True:
        data = fetch_page(year, offset)
        if data is None:
            break
        questions = data.get('questions', [])
        if not questions:
            break
        all_questions.extend(questions)
        metadata = data.get('metadata', {})
        if not metadata.get('hasMore', False):
            break
        offset += LIMIT_PER_PAGE
        time.sleep(1.5)  # delay entre páginas do mesmo ano
    return all_questions

def convert_to_adaptia_question(q, area, year):
    discipline = q.get('discipline', '')
    language = q.get('language', 'portugues')
    q_index = q.get('index', 0)
    qid = f"E{year}-{area}-{q_index:03d}"

    text_parts = []
    context = q.get('context')
    if context:
        text_parts.append(context.strip())
    alt_intro = q.get('alternativesIntroduction', '')
    if alt_intro:
        text_parts.append(alt_intro.strip())
    text = '\n\n'.join(text_parts) if text_parts else q.get('title', 'Sem enunciado')

    alternatives = q.get('alternatives', [])
    options = [alt.get('text', '') for alt in alternatives]

    correct_letter = q.get('correctAlternative', 'A')
    answer = ord(correct_letter.upper()) - ord('A') if correct_letter else 0

    explanation = f"ENEM {year} - {AREA_NAMES.get(area, area)}. Disciplina: {discipline}."
    if language != 'portugues':
        explanation += f" Língua: {language}."

    # Dificuldade heurística
    if year >= 2020:
        difficulty = 2
    elif year <= 2015:
        difficulty = 1
    else:
        difficulty = 2
    if q_index >= 40:
        difficulty = 3

    topic_map = {
        'linguagens': 'Interpretação de Texto',
        'humanas': 'História e Geografia',
        'natureza': 'Ciências da Natureza',
        'matematica': 'Matemática',
    }
    topic = topic_map.get(discipline, area)

    return {
        'id': qid,
        'subject': AREA_TO_SUBJECT.get(area, 'lin'),
        'topic': topic,
        'difficulty': difficulty,
        'text': text,
        'options': options,
        'answer': answer,
        'explanation': explanation,
        'year': year,
        'area': area,
        'language': language,
        'discipline': discipline,
    }

def ts_escape(s):
    if s is None:
        return ''
    s = str(s)
    s = s.replace('\\', '\\\\')
    s = s.replace('`', '\\`')
    s = s.replace('${', '\\${')
    s = s.replace('\n', '\\n')
    return s

def generate_ts_file(questions_by_area, output_path):
    lines = []
    lines.append("/**")
    lines.append(" * AdaptIA - Questões ENEM Oficiais (ingestão automática via API enem.dev)")
    lines.append(" * Fonte: https://api.enem.dev/v1 (enem.dev API)")
    lines.append(" * Licença: GPL-2.0 | Domínio público (Art. 8º, Lei 9.610/98)")
    lines.append(" * Gerado automaticamente - NÃO EDITAR MANUALMENTE")
    lines.append(" */")
    lines.append("")
    lines.append("import type { Question } from './questions-adaptia'")
    lines.append("")

    for area in ['LC', 'CH', 'CN', 'MT']:
        questions = questions_by_area.get(area, [])
        if not questions:
            continue
        var_name = f"ENEM_{area}_QUESTIONS"
        lines.append(f"// ============================================================================")
        lines.append(f"// ENEM - {AREA_NAMES[area]} ({len(questions)} questões)")
        lines.append(f"// ============================================================================")
        lines.append(f"export const {var_name}: Question[] = [")
        for i, q in enumerate(questions):
            lines.append("  {")
            lines.append(f"    id: '{ts_escape(q['id'])}',")
            lines.append(f"    subject: '{q['subject']}' as const,")
            lines.append(f"    topic: '{ts_escape(q['topic'])}',")
            lines.append(f"    difficulty: {q['difficulty']} as const,")
            lines.append(f"    text: `{ts_escape(q['text'])}`,")
            lines.append(f"    options: [{', '.join(f'`{ts_escape(o)}`' for o in q['options'])}],")
            lines.append(f"    answer: {q['answer']},")
            lines.append(f"    explanation: `{ts_escape(q['explanation'])}`")
            lines.append("  }" + ("," if i < len(questions) - 1 else ""))
        lines.append("];")
        lines.append("")

    lines.append("// ============================================================================")
    lines.append("// Helpers ENEM")
    lines.append("// ============================================================================")
    lines.append("export function getEnemQuestionsByArea(area: 'LC' | 'CH' | 'CN' | 'MT'): Question[] {")
    lines.append("  const map: Record<string, Question[]> = {")
    lines.append("    LC: ENEM_LC_QUESTIONS,")
    lines.append("    CH: ENEM_CH_QUESTIONS,")
    lines.append("    CN: ENEM_CN_QUESTIONS,")
    lines.append("    MT: ENEM_MT_QUESTIONS,")
    lines.append("  };")
    lines.append("  return map[area] || [];")
    lines.append("}")
    lines.append("")
    lines.append("export function getAllEnemQuestions(): Question[] {")
    lines.append("  return [...ENEM_LC_QUESTIONS, ...ENEM_CH_QUESTIONS, ...ENEM_CN_QUESTIONS, ...ENEM_MT_QUESTIONS];")
    lines.append("}")
    lines.append("")

    total = sum(len(qs) for qs in questions_by_area.values())
    per_area = {area: len(questions_by_area.get(area, [])) for area in ['LC', 'CH', 'CN', 'MT']}
    lines.append(f"// Resumo: {total} questões totais | LC: {per_area['LC']} | CH: {per_area['CH']} | CN: {per_area['CN']} | MT: {per_area['MT']}")

    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

    return total, per_area

def main():
    output_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'lib', 'questions-enem-generated.ts')
    if not os.path.exists(os.path.dirname(output_path)):
        output_path = 'questions-enem-generated.ts'

    questions_by_area = defaultdict(list)
    total_downloaded = 0

    for year in YEARS:
        print(f"Baixando questões ENEM {year}...")
        qs = fetch_all_questions_for_year(year)
        print(f"  -> {len(qs)} questões baixadas")
        total_downloaded += len(qs)

        for q in qs:
            discipline = q.get('discipline', '')
            area = DISCIPLINE_TO_AREA.get(discipline)
            if not area:
                print(f"  [AVISO] Disciplina desconhecida: {discipline}", file=sys.stderr)
                continue
            converted = convert_to_adaptia_question(q, area, year)
            questions_by_area[area].append(converted)

        time.sleep(2.0)  # delay entre anos para respeitar rate limit

    print(f"\nTotal baixado: {total_downloaded} questões")
    for area in ['LC', 'CH', 'CN', 'MT']:
        print(f"  {AREA_NAMES[area]} ({area}): {len(questions_by_area.get(area, []))} questões")

    total, per_area = generate_ts_file(questions_by_area, output_path)
    print(f"\nArquivo gerado: {output_path}")
    print(f"Total no arquivo: {total} questões")
    print(f"Por área: {per_area}")

    print("\n--- Verificação de cobertura para simulado completo ---")
    for area in ['LC', 'CH', 'CN', 'MT']:
        qtd = len(questions_by_area.get(area, []))
        status = "OK (suficiente para simulado 45q)" if qtd >= 45 else f"FALTAM {45 - qtd} para 45"
        print(f"  {area}: {qtd} questões -> {status}")

if __name__ == '__main__':
    main()
