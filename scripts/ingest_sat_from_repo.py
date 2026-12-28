#!/usr/bin/env python3
"""
Ingestão SAT a partir do repositório developerstoicedu-lang/sat-question-bank
Gera arquivo TypeScript compatível com o AdaptIA.

Fonte: https://github.com/developerstoicedu-lang/sat-question-bank
~3.770 questões oficiais do College Board (SAT digital)
Download: https://raw.githubusercontent.com/developerstoicedu-lang/sat-question-bank/main/questions.json

Campos:
  questionId, difficulty (E/M/H), skill_desc, primary_class_cd_desc (domain),
  content: { type: 'mcq'|'spr', stem (HTML), answerOptions: [{id, content(HTML)}], correct_answer: ['A'|'B'|'C'|'D'] }
"""

import json
import os
import sys
import re
from collections import defaultdict
from urllib.request import urlopen, Request

SAT_URL = "https://raw.githubusercontent.com/developerstoicedu-lang/sat-question-bank/main/questions.json"

# Mapeamento domain -> subject_id do AdaptIA
DOMAIN_TO_SUBJECT = {
    'Information and Ideas': 'lin',
    'Craft and Structure': 'lin',
    'Expression of Ideas': 'lin',
    'Standard English Conventions': 'lin',
    'Algebra': 'mat',
    'Advanced Math': 'mat',
    'Problem-Solving and Data Analysis': 'mat',
    'Geometry and Trigonometry': 'mat',
}

# Mapeamento primary_class_cd_desc -> topic
DOMAIN_TO_TOPIC = {
    'Information and Ideas': 'Information and Ideas',
    'Craft and Structure': 'Craft and Structure',
    'Expression of Ideas': 'Expression of Ideas',
    'Standard English Conventions': 'Standard English Conventions',
    'Algebra': 'Algebra',
    'Advanced Math': 'Advanced Math',
    'Problem-Solving and Data Analysis': 'Problem-Solving and Data Analysis',
    'Geometry and Trigonometry': 'Geometry and Trigonometry',
}

# Nomes das seções SAT
SECTION_NAMES = {
    'RW': 'Reading & Writing',
    'MA': 'Math',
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
    text = re.sub(r'&mdash;', '—', text)
    text = re.sub(r'&ldquo;', '"', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def load_sat_questions(url):
    """Baixa e carrega questões SAT do raw.githubusercontent.com."""
    req = Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urlopen(req, timeout=60) as response:
        data = json.loads(response.read().decode('utf-8'))

    print(f"Total questões SAT baixadas: {len(data)}")

    questions_by_section = defaultdict(list)
    errors = 0

    for q in data:
        try:
            qid = q.get('questionId', '')
            difficulty_letter = q.get('difficulty', 'M')
            difficulty_map = {'E': 1, 'M': 2, 'H': 3}
            difficulty = difficulty_map.get(difficulty_letter, 2)

            skill_desc = q.get('skill_desc', '')
            domain = q.get('primary_class_cd_desc', '')

            content = q.get('content', {})
            content_type = content.get('type', 'mcq')
            stem = strip_html(content.get('stem', ''))

            answer_options = content.get('answerOptions', [])
            options = [strip_html(opt.get('content', '')) for opt in answer_options]

            correct_answer = q.get('correct_answer', [])
            if isinstance(correct_answer, list) and len(correct_answer) > 0:
                correct_letter = correct_answer[0]
            else:
                correct_letter = 'A'
            answer = ord(correct_letter.upper()) - ord('A') if correct_letter else 0

            # Determinar se é R&W ou Math baseado no domain
            if domain in DOMAIN_TO_SUBJECT:
                section = 'RW' if 'English' in domain or 'Ideas' in domain or 'Structure' in domain or 'Conventions' in domain else 'MA'
                # Mais preciso: verificar se domain é de Math ou R&W
                math_domains = {'Algebra', 'Advanced Math', 'Problem-Solving and Data Analysis', 'Geometry and Trigonometry'}
                section = 'MA' if domain in math_domains else 'RW'
            else:
                section = 'RW'
                domain = skill_desc or 'General'

            subject = DOMAIN_TO_SUBJECT.get(domain, 'lin')
            topic = DOMAIN_TO_TOPIC.get(domain, domain)

            # ID único: S{seção}-{tipo}-{numero}
            # Para SAT, usar questionId truncado + índice
            qid_sat = f"S1-{section}-{qid[:8]}"

            explanation = f"SAT Digital - {SECTION_NAMES[section]}. Domain: {domain}. Skill: {skill_desc}. Difficulty: {difficulty_letter}."

            questions_by_section[section].append({
                'id': qid_sat,
                'subject': subject,
                'topic': topic,
                'difficulty': difficulty,
                'text': stem,
                'options': options,
                'answer': answer,
                'explanation': explanation,
                'section': section,
                'domain': domain,
                'difficulty_letter': difficulty_letter,
                'type': content_type,
            })

        except Exception as e:
            errors += 1
            print(f"  [ERRO] {q.get('questionId', '?')}: {e}", file=sys.stderr)

    print(f"Processadas {len(data) - errors} questões ({errors} erros)")
    for section in ['RW', 'MA']:
        print(f"  {SECTION_NAMES[section]} ({section}): {len(questions_by_section.get(section, []))}")

    return questions_by_section

def generate_ts_file(questions_by_section, output_path):
    lines = []
    lines.append("/**")
    lines.append(" * AdaptIA - Questões SAT Oficiais (via sat-question-bank GitHub)")
    lines.append(" * Fonte: https://github.com/developerstoicedu-lang/sat-question-bank")
    lines.append(" * College Board SAT Suite Educator Question Bank (espelho oficial)")
    lines.append(" * ~3.770 questões | Reading & Writing + Math")
    lines.append(" * Gerado automaticamente - NÃO EDITAR MANUALMENTE")
    lines.append(" */")
    lines.append("")
    lines.append("import type { Question } from './questions-adaptia'")
    lines.append("")

    section_order = [('RW', 'SAT_RW_QUESTIONS'), ('MA', 'SAT_MATH_QUESTIONS')]
    for section, var_name in section_order:
        questions = questions_by_section.get(section, [])
        if not questions:
            continue
        lines.append(f"// ============================================================================")
        lines.append(f"// SAT - {SECTION_NAMES[section]} ({len(questions)} questões oficiais)")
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
    lines.append("// Helpers SAT")
    lines.append("// ============================================================================")
    lines.append("export function getSatQuestionsBySection(section: 'RW' | 'MA'): Question[] {")
    lines.append("  const map: Record<string, Question[]> = {")
    lines.append("    RW: SAT_RW_QUESTIONS,")
    lines.append("    MA: SAT_MATH_QUESTIONS,")
    lines.append("  };")
    lines.append("  return map[section] || [];")
    lines.append("}")
    lines.append("")
    lines.append("export function getAllSatQuestions(): Question[] {")
    lines.append("  return [...SAT_RW_QUESTIONS, ...SAT_MATH_QUESTIONS];")
    lines.append("}")
    lines.append("")

    total = sum(len(qs) for qs in questions_by_section.values())
    per_section = {s: len(questions_by_section.get(s, [])) for s in ['RW', 'MA']}
    lines.append(f"// Resumo: {total} questões oficiais SAT | RW: {per_section['RW']} | MA: {per_section['MA']}")

    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

    return total, per_section

def main():
    output_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'lib', 'questions-sat-generated.ts')
    if not os.path.exists(os.path.dirname(output_path)):
        output_path = 'questions-sat-generated.ts'

    questions_by_section = load_sat_questions(SAT_URL)
    total, per_section = generate_ts_file(questions_by_section, output_path)

    print(f"\nArquivo gerado: {output_path}")
    print(f"Total: {total} questões oficiais SAT")
    print(f"Por seção: {per_section}")
    print("\n--- Cobertura para simulado completo ---")
    print(f"  RW (Reading & Writing): {per_section['RW']} questões (precisa de 27 por módulo)")
    print(f"  MA (Math): {per_section['MA']} questões (precisa de 22 por módulo)")

if __name__ == '__main__':
    main()
