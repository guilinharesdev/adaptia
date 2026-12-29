export type ExamMode = 'enem' | 'sat'

export interface ExamDraft {
  edition: number
  entry: string
  sessionId: string
  index: number
  module: number
  completedModules: number[]
  onBreak: boolean
  breakTime: number
  remaining: number
  elapsed: number
  finished: boolean
  answers: Record<string, { answer: number | null; flagged: boolean }>
}

function key(owner: string, mode: ExamMode) {
  return `adaptia-exam-draft-v1:${owner}:${mode}`
}

export function readExamDraft(owner: string, mode: ExamMode): ExamDraft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(key(owner, mode)) ?? 'null') as ExamDraft | null
    if (!draft || !draft.answers || typeof draft.sessionId !== 'string' ||
      typeof draft.entry !== 'string' || !Array.isArray(draft.completedModules) ||
      ![draft.edition, draft.index, draft.module, draft.breakTime, draft.remaining, draft.elapsed]
        .every(value => Number.isSafeInteger(value) && value >= 0) ||
      draft.edition > 9 || draft.module > 3) return null
    return draft
  } catch {
    return null
  }
}

export function writeExamDraft(owner: string, mode: ExamMode, draft: ExamDraft) {
  try {
    localStorage.setItem(key(owner, mode), JSON.stringify(draft))
  } catch {
    // Storage may be unavailable in private or restricted browser sessions.
  }
}

export function clearExamDraft(owner: string, mode: ExamMode, sessionId?: string) {
  try {
    if (sessionId && readExamDraft(owner, mode)?.sessionId !== sessionId) return
    localStorage.removeItem(key(owner, mode))
  } catch {
    // Storage may be unavailable.
  }
}
