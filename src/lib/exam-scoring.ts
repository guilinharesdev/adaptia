import { itemProbability, thetaToEnemScale, thetaToSatScale, type ItemParameters, type TriResponse } from './tri'

export interface ExamAnswer {
  id: string
  difficulty: number
  options: readonly string[]
  answer: number
  userAnswer: number | null
  pretest?: boolean
  numericAnswer?: number
}

const SAT_PRETEST_POSITIONS = [6, 17]

export function isSatPretest(index: number) {
  return SAT_PRETEST_POSITIONS.includes(index)
}

function practiceParameters(answer: ExamAnswer): ItemParameters {
  return { a: 1.2, b: (answer.difficulty - 2) * 0.9, c: answer.numericAnswer !== undefined ? 0.02 : 1 / Math.max(2, answer.options.length) }
}

// EAP: integrate the likelihood against a standard normal prior. Work in log
// space so a full section (including omitted items) does not underflow.
export function estimateExamTheta(responses: readonly TriResponse[]) {
  const points = Array.from({ length: 121 }, (_, index) => (index - 60) / 10)
  const weights = points.map(theta => responses.reduce((log, response) => {
    const p = itemProbability(theta, response.item)
    return log + (response.count ?? 1) * (response.correct ? Math.log(p) : Math.log1p(-p))
  }, -theta * theta / 2))
  const max = Math.max(...weights)
  const posterior = weights.map(value => Math.exp(value - max))
  return points.reduce((sum, theta, index) => sum + theta * posterior[index], 0)
    / posterior.reduce((sum, weight) => sum + weight, 0)
}

function operationalResponses(questions: readonly ExamAnswer[]): TriResponse[] {
  return questions.filter(question => !question.pretest).map(question => ({
    item: practiceParameters(question),
    correct: question.userAnswer === question.answer,
  }))
}

export function satRoute(questions: readonly ExamAnswer[]): 'lower' | 'upper' {
  return estimateExamTheta(operationalResponses(questions)) >= 0 ? 'upper' : 'lower'
}

export function scoreMockExam(exam: 'enem' | 'sat', questions: readonly ExamAnswer[]) {
  const sectionScores: Record<string, number> = {}
  if (!questions.some(question => question.userAnswer !== null)) return { scaleScore: null, sectionScores }
  const sections = exam === 'enem' ? ['LC', 'CH', 'CN', 'MT'] : ['RW', 'MA']
  for (const area of sections) {
    const items = questions.filter(question => question.id.split('-')[1] === area)
    const expected = exam === 'enem' ? 45 : area === 'RW' ? 54 : 44
    if (items.length !== expected) continue
    const operations = operationalResponses(items)
    const theta = estimateExamTheta(operations)
    if (exam === 'enem') {
      sectionScores[area] = thetaToEnemScale(theta)
    } else {
      const correct = operations.filter(response => response.correct).length
      sectionScores[area] = correct === 0 ? 200 : correct === operations.length ? 800
        : Math.round(thetaToSatScale(theta, area as 'RW' | 'MA') / 10) * 10
    }
  }
  const scaleScore = exam === 'sat' && 'RW' in sectionScores && 'MA' in sectionScores
    ? sectionScores.RW + sectionScores.MA : null
  return { sectionScores, scaleScore }
}
