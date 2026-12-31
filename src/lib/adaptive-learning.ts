import { questionKey, type LearningEvent, type QuestionRef, type StudyAnswer } from './study-progress'
import { deriveItemParameters, itemInformation, itemProbability, type TriResponse } from './tri'

export const DAY = 86_400_000
const REVIEW_TARGET = 0.78
const LOG_TWO = Math.LN2

export function learningTopicKey(subject: string, topic: string) {
  return JSON.stringify([subject, topic])
}

export function proficiency(theta: number) {
  return Math.max(0, Math.min(10, 5 + theta * 1.25))
}

export interface LearningProfile {
  theta: number
  deviation: number
  observations: number
  delayedChecks: number
  halfLifeDays: number
  dailyForgetting: number
  retention: number | null
  pace: number | null
  medianSeconds: number | null
  nextReviewAt: number
  recall: Map<string, Recall>
}

interface Recall {
  question: StudyAnswer
  at: number
  correct: boolean
  dueAt: number
  halfLife: number
}

export function topicPosterior(evidence: TriResponse[], mean = 0, deviation = 1.65) {
  const grid = Array.from({ length: 61 }, (_, index) => {
    const theta = (index - 30) / 5
    let logWeight = -0.5 * ((theta - mean) / deviation) ** 2
    for (const { item, correct, count = 1 } of evidence) {
      const probability = itemProbability(theta, item)
      logWeight += count * (correct ? Math.log(probability) : Math.log1p(-probability))
    }
    return { theta, logWeight }
  })
  const max = Math.max(...grid.map(point => point.logWeight))
  let mass = 0
  let first = 0
  let second = 0
  for (const { theta, logWeight } of grid) {
    const weight = Math.exp(logWeight - max)
    mass += weight
    first += theta * weight
    second += theta * theta * weight
  }
  const theta = first / mass
  return { theta, deviation: Math.sqrt(Math.max(0.09, second / mass - theta ** 2)) }
}

export function buildLearningProfiles(events: LearningEvent[], now = Date.now()) {
  const topics = new Map<string, Array<LearningEvent & { at: number }>>()
  for (const event of events) {
    const at = Date.parse(event.date)
    if (!Number.isFinite(at) || at > now) continue
    const key = learningTopicKey(event.answer.subject, event.answer.topic)
    const group = topics.get(key) ?? []
    group.push({ ...event, at })
    topics.set(key, group)
  }

  const profiles = new Map<string, LearningProfile>()
  for (const [key, group] of topics) {
    group.sort((a, b) => a.at - b.at || a.sessionId.localeCompare(b.sessionId) || a.order - b.order)
    const recall = new Map<string, Recall>()
    const evidence: TriResponse[] = []
    const firstAttempts: Array<{ response: TriResponse; session: string }> = []
    const durations: number[] = []
    let halfLifeDays = 3
    let delayedChecks = 0

    for (const { answer, at, sessionId } of group) {
      const id = questionKey(answer)
      const prior = recall.get(id)
      const gap = prior ? (at - prior.at) / DAY : 0
      if (prior?.correct && gap >= 1) {
        const predicted = Math.exp(-LOG_TWO * gap / prior.halfLife)
        const change = 0.25 * (Number(answer.correct) - predicted)
        halfLifeDays = Math.max(0.75, Math.min(30, halfLifeDays * Math.exp(change)))
        delayedChecks++
      }

      const response = {
        item: deriveItemParameters(id, answer.difficulty, answer.options),
        correct: answer.correct,
      }
      evidence.push({ ...response, count: Math.exp(-(now - at) / (120 * DAY)) * (prior ? (gap >= 1 ? 0.45 : 0.15) : 1) })
      if (!prior) {
        firstAttempts.push({ response, session: sessionId })
        if (answer.responseSeconds !== undefined && answer.responseSeconds >= 2 && answer.responseSeconds <= 900) {
          durations.push(answer.responseSeconds)
        }
      }

      let halfLife = halfLifeDays
      if (prior) {
        halfLife = answer.correct
          ? Math.max(halfLifeDays, prior.halfLife * (gap >= 1 && prior.correct ? 1.65 : 1))
          : Math.min(halfLifeDays, prior.halfLife * 0.55)
      }
      halfLife = Math.min(60, halfLife)
      const interval = Math.max(1, -Math.log(REVIEW_TARGET) * halfLife / LOG_TWO)
      recall.set(id, { question: answer, at, correct: answer.correct, halfLife, dueAt: answer.correct ? at + interval * DAY : at })
    }

    const sample = Math.min(12, Math.floor(firstAttempts.length / 2))
    let pace: number | null = null
    if (sample >= 6 && new Set(firstAttempts.map(item => item.session)).size >= 3) {
      const early = topicPosterior(firstAttempts.slice(0, sample).map(item => item.response))
      const recent = topicPosterior(firstAttempts.slice(-sample).map(item => item.response))
      pace = (proficiency(recent.theta) - proficiency(early.theta)) * 10 / (firstAttempts.length - sample)
    }

    durations.sort((a, b) => a - b)
    const middle = Math.floor(durations.length / 2)
    const remembered = [...recall.values()].filter(item => item.correct)
    const retention = remembered.length
      ? remembered.reduce((sum, item) => sum + Math.exp(-LOG_TWO * (now - item.at) / (DAY * item.halfLife)), 0) / remembered.length
      : null
    profiles.set(key, {
      ...topicPosterior(evidence),
      observations: firstAttempts.length,
      delayedChecks,
      halfLifeDays,
      dailyForgetting: 1 - Math.exp(-LOG_TWO / halfLifeDays),
      retention,
      pace,
      medianSeconds: durations.length < 3 ? null : (durations[middle] + durations[Math.floor((durations.length - 1) / 2)]) / 2,
      nextReviewAt: Math.min(...[...recall.values()].map(item => item.dueAt)),
      recall,
    })
  }
  return profiles
}

interface Candidate extends QuestionRef {
  subject: string
  topic: string
  difficulty: number
  options: readonly unknown[]
}

export function selectAdaptiveQuestion<T extends Candidate>(
  pool: T[],
  seen: Set<string>,
  answers: Array<{ question: T; correct: boolean }>,
  profiles: Map<string, LearningProfile>,
  now = Date.now(),
): T | undefined {
  const updates = new Map<string, TriResponse[]>()
  for (const { question, correct } of answers) {
    const key = learningTopicKey(question.subject, question.topic)
    const group = updates.get(key) ?? []
    const id = questionKey(question)
    group.push({
      item: deriveItemParameters(id, question.difficulty, question.options.length),
      correct,
      count: profiles.get(key)?.recall.has(id) ? 0.45 : 1,
    })
    updates.set(key, group)
  }

  const estimates = new Map<string, { theta: number; deviation: number }>()
  let best: T | undefined
  let highest = -Infinity
  for (const candidate of pool) {
    const id = questionKey(candidate)
    if (seen.has(id)) continue
    const key = learningTopicKey(candidate.subject, candidate.topic)
    const profile = profiles.get(key)
    const updatesForTopic = updates.get(key) ?? []
    let estimate = estimates.get(key)
    if (!estimate) {
      estimate = topicPosterior(updatesForTopic, profile?.theta, profile?.deviation)
      estimates.set(key, estimate)
    }

    const item = deriveItemParameters(id, candidate.difficulty, candidate.options.length)
    const probability = itemProbability(estimate.theta, item)
    const fit = 1 - Math.abs(probability - 0.7)
    const previous = profile?.recall.get(id)
    const due = previous && now >= previous.dueAt
    const priority = due ? (previous.correct ? 0.30 : 0.42) : previous ? -0.35 : 0.12
    const score = fit + 0.35 * itemInformation(estimate.theta, item) + priority
      + 0.10 * estimate.deviation - 0.06 * estimate.theta - 0.24 * updatesForTopic.length
    if (score > highest) {
      best = candidate
      highest = score
    }
  }
  return best
}
