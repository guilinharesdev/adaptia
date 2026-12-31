import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../src/lib/adaptive-learning.ts', import.meta.url))],
  bundle: true, platform: 'node', format: 'esm', write: false,
})
const { buildLearningProfiles, learningTopicKey, selectAdaptiveQuestion, DAY } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64')
)

const start = Date.UTC(2026, 0, 1)
const key = learningTopicKey('mat', 'Frações')
const event = (id, day, correct, responseSeconds, topic = 'Frações') => ({
  date: new Date(start + day * DAY).toISOString(),
  sessionId: `session-${day}`,
  order: 0,
  answer: { bank: 'mat', subject: 'mat', topic, questionId: id, correct, selected: 0, difficulty: 2, options: 5, responseSeconds },
})
const profiles = (events, day) => buildLearningProfiles(events, start + day * DAY)
const first = event('a', 0, true, 12)
const initial = profiles([first], 0).get(key)
assert.equal(initial.pace, null)
assert.equal(initial.medianSeconds, null)
assert.equal(initial.delayedChecks, 0)
assert.ok(initial.nextReviewAt >= start + DAY)
assert.ok(profiles([first], 3).get(key).retention < initial.retention)

const review = event('a', 3, true)
const reinforced = profiles([review, first], 3).get(key)
assert.equal(reinforced.delayedChecks, 1)
assert.ok(reinforced.halfLifeDays > initial.halfLifeDays)
assert.ok(reinforced.nextReviewAt > start + 4 * DAY)
const forgotten = profiles([first, event('a', 3, false)], 3).get(key)
assert.ok(forgotten.halfLifeDays < initial.halfLifeDays)
assert.equal(forgotten.nextReviewAt, start + 3 * DAY)
assert.equal(forgotten.retention, null)
assert.equal(profiles([first, event('a', 0.2, true)], 1).get(key).delayedChecks, 0)

const improving = Array.from({ length: 12 }, (_, index) =>
  event(`item-${index}`, Math.floor(index / 4), index >= 6, 10 + index))
const growth = profiles(improving, 2).get(key)
assert.ok(growth.pace > 0)
assert.ok(growth.deviation < initial.deviation)
assert.equal(growth.observations, 12)
assert.equal(growth.medianSeconds, 15.5)
assert.ok(profiles(improving.map(row => ({ ...row, answer: { ...row.answer, correct: false } })), 2).get(key).theta < growth.theta)

const candidate = (questionId, topic = 'Frações') => ({
  questionId, bank: 'mat', subject: 'mat', topic, difficulty: 2, options: Array(5),
})
const pool = [candidate('a'), candidate('new'), candidate('other', 'Álgebra')]
assert.notEqual(selectAdaptiveQuestion(pool, new Set(), [], profiles([first], 0), start).questionId, 'a')
assert.equal(selectAdaptiveQuestion(pool, new Set(['mat:a', 'mat:new']), [], new Map(), start).questionId, 'other')
assert.equal(selectAdaptiveQuestion(pool, new Set(['mat:a', 'mat:new', 'mat:other']), [], new Map(), start), undefined)
assert.equal(selectAdaptiveQuestion(pool, new Set(),
  Array.from({ length: 4 }, () => ({ question: pool[0], correct: false })), new Map(), start).topic, 'Álgebra')
console.log('Adaptive learning model checks passed')
