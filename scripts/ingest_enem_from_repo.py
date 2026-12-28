#!/usr/bin/env python3
"""
Ingestão ENEM a partir do repositório local clonado (Alexsantossp71/desafio_enem)
Gera arquivo TypeScript compatível com o AdaptIA.

Estrutura da fonte:
  public/<ano>/questions/<numero>/details.json
  public/<ano>/questions/<numero>-espanhol/details.json
  public/<ano>/questions/<numero>-ingles/details.json

Campos da questão:
  title, index, year, language, discipline, context, files,
  correctAlternative ("A".."E"), alternativesIntroduction,
  alternatives: [{letter, text, file, isCorrect}]
"""

import json
import os
import sys
import glob
import re
from collections import defaultdict
from pathlib import Path

# Caminho do repositório clonado
ENEM_REPO = "/tmp/opencode/enem_repo/public"

# Mapeamento discipline -> area ENEM
DISCIPLINE_TO_AREA = {
    'ciencias-humanas': 'CH',
    'ciencias-natureza': 'CN',
    'linguagens': 'LC',
    'matematica': 'MT',
}

# Mapeamento area -> subject_id do AdaptIA
AREA_TO_SUBJECT = {
    'LC': 'lin',      # Linguagens
    'CH': 'hum',      # Humanas
    'CN': 'bio',      # Natureza (multidisciplinar, mapeado para bio como default)
    'MT': 'mat',      # Matemática
}

AREA_NAMES = {
    'LC': 'Linguagens e Códigos',
    'CH': 'Ciências Humanas',
    'CN': 'Ciências da Natureza',
    'MT': 'Matemática',
}

TOPIC_MAP = {
    'ciencias-humanas': 'História e Geografia',
    'ciencias-natureza': 'Ciências da Natureza',
    'linguagens': 'Interpretação de Texto',
    'matematica': 'Matemática',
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

def strip_html(text):
    """Remove tags HTML simples do texto."""
    if not text:
        return ''
    text = re.sub(r'<[^>]+>', ' ', text)
    text = re.sub(r'&rsquo;', "'", text)
    text = re.sub(r'&lsquo;', "'", text)
    text = re.sub(r'&ldquo;', '"', text)
    text = re.sub(r'&rdquo;', '"', text)
    text = re.sub(r'&amp;', '&', text)
    text = re.sub(r'&nbsp;', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def load_enem_questions(repo_path):
    """Carrega todas as questões ENEM do repositório clonado."""
    questions_by_area = defaultdict(list)
    total = 0
    errors = 0

    # Encontrar todos os arquivos details.json
    pattern = os.path.join(repo_path, '*', 'questions', '*', 'details.json')
    files = glob.glob(pattern)
    print(f"Encontrados {len(files)} arquivos de questão")

    for fpath in sorted(files):
        try:
            with open(fpath, 'r', encoding='utf-8') as f:
                q = json.load(f)

            discipline = q.get('discipline', '')
            area = DISCIPLINE_TO_AREA.get(discipline)
            if not area:
                continue

            year = q.get('year', 0)
            q_index = q.get('index', 0)
            language = q.get('language')

            # ID único: E{ano}-{area}-{numero}
            lang_suffix = f"-{language}" if language else ""
            qid = f"E{year}-{area}-{q_index:03d}{lang_suffix}"

            # Texto: contexto + introdução das alternativas
            text_parts = []
            context = q.get('context')
            if context:
                text_parts.append(strip_html(context))
            alt_intro = q.get('alternativesIntroduction', '')
            if alt_intro:
                text_parts.append(strip_html(alt_intro))
            text = '\n\n'.join(text_parts) if text_parts else q.get('title', 'Sem enunciado')

            # Alternativas
            alternatives = q.get('alternatives', [])
            options = [strip_html(alt.get('text', '')) for alt in alternatives]

            # Resposta correta (0-based)
            correct_letter = q.get('correctAlternative', 'A')
            answer = ord(correct_letter.upper()) - ord('A') if correct_letter else 0

            # Explicação
            explanation = f"ENEM {year} - {AREA_NAMES.get(area, area)}. Disciplina: {discipline}."
            if language:
                explanation += f" Língua: {language}."

            # Dificuldade heurística baseada no ano e índice
            if year >= 2020:
                difficulty = 2
            elif year <= 2015:
                difficulty = 1
            else:
                difficulty = 2
            if q_index >= 40:
                difficulty = 3

            topic = TOPIC_MAP.get(discipline, area)

            questions_by_area[area].append({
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
            })
            total += 1

        except Exception as e:
            errors += 1
            print(f"  [ERRO] {fpath}: {e}", file=sys.stderr)

    print(f"Carregadas {total} questões ({errors} erros)")
    for area in ['LC', 'CH', 'CN', 'MT']:
        print(f"  {AREA_NAMES[area]} ({area}): {len(questions_by_area.get(area, []))}")
    return questions_by_area

def generate_ts_file(questions_by_area, output_path):
    lines = []
    lines.append("/**")
    lines.append(" * AdaptIA - Questões ENEM Oficiais (via desafio_enem GitHub)")
    lines.append(" * Fonte: https://github.com/Alexsantossp71/desafio_enem")
    lines.append(" * Anos: 2009-2023 | ~1.868 questões oficiais do INEP")
    lines.append(" * Domínio público (Art. 8º, Lei 9.610/98)")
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
        lines.append(f"// ENEM - {AREA_NAMES[area]} ({len(questions)} questões oficiais)")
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
    lines.append("// Helpers ENEM (oficiais)")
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
    lines.append(f"// Resumo: {total} questões oficiais ENEM | LC: {per_area['LC']} | CH: {per_area['CH']} | CN: {per_area['CN']} | MT: {per_area['MT']}")

    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

    return total, per_area

def main():
    output_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'lib', 'questions-enem-generated.ts')
    if not os.path.exists(os.path.dirname(output_path)):
        output_path = 'questions-enem-generated.ts'

    questions_by_area = load_enem_questions(ENEM_REPO)
    total, per_area = generate_ts_file(questions_by_area, output_path)

    print(f"\nArquivo gerado: {output_path}")
    print(f"Total: {total} questões oficiais ENEM")
    print(f"Por área: {per_area}")
    print("\n--- Cobertura para simulado completo (45 por área) ---")
    for area in ['LC', 'CH', 'CN', 'MT']:
        qtd = len(questions_by_area.get(area, []))
        status = "OK" if qtd >= 45 else f"FALTAM {45 - qtd}"
        print(f"  {area}: {qtd} -> {status}")

if __name__ == '__main__':
    main()
