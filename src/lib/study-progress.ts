import type { EnemFormat } from './enem-format'
import type { Difficulty, SubjectId } from './questions'

export interface QuestionRef {
  questionId: string
  bank: SubjectId
}

export interface StudyAnswer extends QuestionRef {
  subject: SubjectId
  topic: string
  difficulty: Difficulty
  options: number
  selected: number
  correct: boolean
  responseText?: string
  responseSeconds?: number
}

export interface StudySessionInput {
  id: string
  type: 'ESTUDO' | 'REVISÃO' | 'ENEM' | 'SAT'
  enemFormat?: EnemFormat
  seconds: number
  answers: StudyAnswer[]
  scaleScore: number | null
  sectionScores: Record<string, number>
}

export interface StudySession extends StudySessionInput {
  date: string
}

export interface StudySessionSummary extends Omit<StudySession, 'answers'> {
  subject: string
  topic: string
  questions: number
  correct: number
}

export interface LearningEvent {
  answer: StudyAnswer
  date: string
  sessionId: string
  order: number
}

export interface StudyOverview {
  learningEvents?: LearningEvent[]
  dailyQuestions?: Record<string, number>
  items: Array<Pick<StudyAnswer, 'questionId' | 'subject' | 'topic' | 'difficulty' | 'options'> & {
    attempts: number
    correct: number
    date: string
  }>
  mistakes: Array<{ answer: StudyAnswer; date: string }>
  recent: StudySessionSummary[]
  latestExam: StudySessionSummary | null
  count: number
  seconds: number
}

export interface StudyHistoryPage {
  sessions: StudySessionSummary[]
  nextCursor: string | null
}

export type StudyHistoryPeriod = 'Tudo' | '7d' | '30d' | '90d' | '1a'

export function questionKey(question: QuestionRef) {
  return `${question.bank}:${question.questionId}`
}

export function makeStudySessionId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()

  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
