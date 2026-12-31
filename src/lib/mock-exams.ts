import { getQuestionsBySubject, type Question } from './questions'
import { ENEM_FORMATS, QUESTIONS_PER_ENEM_AREA, type EnemFormat, type EnemLanguage } from './enem-format'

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

export function getEnemMock(edition: number, format: EnemFormat = 'full', language?: EnemLanguage) {
  return ENEM_FORMATS[format].areas.flatMap(area => {
    if (!language) return selectQuestions('enem', area, QUESTIONS_PER_ENEM_AREA, edition * QUESTIONS_PER_ENEM_AREA)
    const items = getQuestionsBySubject('enem').filter(question =>
      question.id.split('-')[1] === area &&
      question.options.length === 5 && question.options.every(option => option.trim()) &&
      Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 5,
    )
    const unique = [...new Map(items.map(question => [question.id, question])).values()]
    const rotate = (pool: Question[], count: number) =>
      pool.length >= count ? Array.from({ length: count }, (_, index) => pool[(edition * count + index) % pool.length]) : []
    if (area !== 'LC') return rotate(unique, QUESTIONS_PER_ENEM_AREA)
    const foreign = rotate(unique.filter(question => question.id.endsWith(`-${language}`)), 5)
    const common = rotate(unique.filter(question => question.id.split('-').length === 3), 40)
    return [...foreign, ...common]
  })
}

type ModuleRoute = 'base' | 'lower' | 'upper' | 'legacy'

const SAT_DOMAINS = {
  RW: [
    ['Craft and Structure', 8], ['Information and Ideas', 7],
    ['Standard English Conventions', 7], ['Expression of Ideas', 5],
  ],
  MA: [
    ['Algebra', 8], ['Advanced Math', 8], ['Problem-Solving and Data Analysis', 3],
    ['Geometry and Trigonometry', 3],
  ],
} as const

function templateKey(question: Question) {
  return question.id.startsWith('NEON-MA-MC-') ? question.id.split('-').slice(0, -1).join('-') : question.id
}

function chooseDomain(items: Question[], count: number, edition: number, route: Exclude<ModuleRoute, 'legacy'>, prior: Question[] = []) {
  if (!items.length) return []
  const offset = (edition * count) % items.length
  const ordered = [...items.slice(offset), ...items.slice(0, offset)]
  const targets = route === 'base' ? [2, 1, 3] : route === 'upper' ? [3, 2, 3, 1] : [1, 2, 1, 3]
  const selected: Question[] = []
  const taken = new Set<string>()
  const families = new Set(prior.map(templateKey))
  const stems = new Set(prior.map(item => item.text))
  while (selected.length < count) {
    const preferred = targets[selected.length % targets.length]
    const remaining = ordered.filter(item => !taken.has(item.id) && !stems.has(item.text))
    const item = remaining.find(question => question.difficulty === preferred && !families.has(templateKey(question)))
      ?? remaining.find(question => question.difficulty === preferred)
      ?? remaining.find(question => !families.has(templateKey(question)))
      ?? remaining[0]
    if (!item) break
    selected.push(item)
    taken.add(item.id)
    stems.add(item.text)
    families.add(templateKey(item))
  }
  return selected.sort((a, b) => a.difficulty - b.difficulty)
}

export function getSatMockModule(edition: number, moduleIndex: number, route: ModuleRoute = 'base') {
  const module = SAT_MODULE_ORDER[moduleIndex]
  if (!module) return []
  const area = module.startsWith('RW') ? 'RW' : 'MA'
  const moduleSize = area === 'RW' ? 27 : 22
  if (route === 'legacy') {
    const section = selectQuestions('sat', area, 2 * moduleSize, edition * 2 * moduleSize)
    return module.endsWith('2') ? section.slice(moduleSize) : section.slice(0, moduleSize)
  }
  const bank = getQuestionsBySubject('sat').filter(question =>
    area === 'RW' ? question.id.startsWith('NEON-RW-') : question.id.startsWith('NEON-MA-MC-'),
  )
  const numericPrefix = `NEON-MA-SPR-${edition}-${moduleIndex}-`
  const numeric = area === 'MA' ? getQuestionsBySubject('sat').filter(question => question.id.startsWith(numericPrefix)) : []
  return SAT_DOMAINS[area].flatMap(([domain, count]) => {
    const items = bank.filter(question => question.topic === domain)
    const produced = numeric.filter(question => question.topic === domain)
    const multipleChoiceCount = count - produced.length
    if (!module.endsWith('2')) return [...chooseDomain(items, multipleChoiceCount, edition, 'base'), ...produced]
    const first = chooseDomain(items, multipleChoiceCount, edition, 'base')
    const ids = new Set(first.map(question => question.id))
    return [...chooseDomain(items.filter(question => !ids.has(question.id)), multipleChoiceCount, edition, route, first), ...produced]
  })
}
