import { getQuestionsBySubject, type Question } from './questions'
import { ENEM_FORMATS, QUESTIONS_PER_ENEM_AREA, type EnemFormat } from './enem-format'

export const MOCK_EXAM_EDITIONS = 10
export const ENEM_QUESTION_COUNT = ENEM_FORMATS.full.areas.length * QUESTIONS_PER_ENEM_AREA
export const SAT_MODULE_ORDER = ['RW1', 'RW2', 'MA1', 'MA2'] as const
export const SAT_QUESTION_COUNT = 98

function selectQuestions(subject: 'enem' | 'sat', area: string, count: number, offset: number): Question[] {
  const bank = getQuestionsBySubject(subject).filter(question =>
    question.id.split('-')[1] === area &&
    question.options.length >= 2 &&
    Number.isInteger(question.answer) &&
    question.answer >= 0 && question.answer < question.options.length,
  )
  const unique = [...new Map(bank.map(question => [question.id, question])).values()]
  if (unique.length < count) return []
  return Array.from({ length: count }, (_, index) => unique[(offset + index) % unique.length])
}

export function getEnemMock(edition: number, format: EnemFormat = 'full') {
  return ENEM_FORMATS[format].areas.flatMap(area =>
    selectQuestions('enem', area, QUESTIONS_PER_ENEM_AREA, edition * QUESTIONS_PER_ENEM_AREA),
  )
}

export function getSatMockModule(edition: number, moduleIndex: number) {
  const module = SAT_MODULE_ORDER[moduleIndex]
  if (!module) return []
  const area = module.startsWith('RW') ? 'RW' : 'MA'
  const moduleSize = area === 'RW' ? 27 : 22
  const section = selectQuestions('sat', area, 2 * moduleSize, edition * 2 * moduleSize)
  return module.endsWith('2') ? section.slice(moduleSize) : section.slice(0, moduleSize)
}
