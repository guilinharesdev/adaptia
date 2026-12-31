import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/lib/mock-exams';
      export * from './src/lib/exam-scoring';
      export * from './src/lib/questions';
      export * from './src/lib/sat-numeric';
    `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true, target: 'node18', format: 'esm', write: false,
})
const { getSatMockModule, getEnemMock, isSatPretest, scoreMockExam, satRoute,
  loadQuestionBank, parseSatNumber } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64')
)

await Promise.all([loadQuestionBank('sat'), loadQuestionBank('enem')])
const keys = JSON.parse(await readFile(new URL('../adaptia_server/question_keys.json', import.meta.url), 'utf8'))

for (let edition = 0; edition < 10; edition++) {
  for (const route of ['lower', 'upper']) {
    const modules = Array.from({ length: 4 }, (_, index) =>
      getSatMockModule(edition, index, index % 2 ? route : 'base'),
    )
    assert.deepEqual(modules.map(module => module.length), [27, 27, 22, 22])
    assert.equal(new Set(modules.flat().map(item => item.id)).size, 98)
    for (const [index, module] of modules.entries()) {
      assert.equal(new Set(module.map(item => item.topic)).size, 4)
      assert.equal(module.filter(item => item.numericAnswer !== undefined).length, index < 2 ? 0 : 6)
      assert.equal(module.filter((_, position) => isSatPretest(position)).length, 2)
      for (const item of module) {
        assert.ok(item.id.startsWith('NEON-'))
        assert.equal(new Set(item.options).size, item.options.length)
        assert.ok(keys.sat[item.id].some(key => key.answer === item.answer &&
          key.numericAnswer === item.numericAnswer))
      }
    }
  }
  for (const index of [1, 3]) {
    const mean = items => items.reduce((sum, item) => sum + item.difficulty, 0) / items.length
    assert.ok(mean(getSatMockModule(edition, index, 'upper')) > mean(getSatMockModule(edition, index, 'lower')))
  }
}

const toAnswered = (items, correct) => items.map((item, index) => ({
  ...item, userAnswer: correct ? item.answer : (item.answer + 1) % item.options.length, pretest: isSatPretest(index),
}))
const first = getSatMockModule(0, 0)
assert.equal(satRoute(toAnswered(first, true)), 'upper')
assert.equal(satRoute(toAnswered(first, false)), 'lower')
const sat = Array.from({ length: 4 }, (_, i) => toAnswered(getSatMockModule(0, i, i % 2 ? 'upper' : 'base'), true)).flat()
const correctSat = scoreMockExam('sat', sat)
assert.deepEqual(correctSat, { scaleScore: 1600, sectionScores: { RW: 800, MA: 800 } })
assert.deepEqual(scoreMockExam('sat', sat.map(q => ({ ...q, userAnswer: q.pretest ? null : q.userAnswer }))), correctSat)
assert.deepEqual(scoreMockExam('sat', sat.slice(0, 54)), { scaleScore: null, sectionScores: { RW: 800 } })
assert.ok(scoreMockExam('sat', sat.map((q, i) => ({ ...q, userAnswer: i % 4 ? q.userAnswer : null }))).scaleScore < 1600)
assert.equal(parseSatNumber('-.5'), -0.5)
assert.equal(parseSatNumber('3/4'), 0.75)
assert.equal(parseSatNumber('3/0'), null)
assert.equal(parseSatNumber('2 + 2'), null)

for (let edition = 0; edition < 10; edition++) {
  for (const language of ['ingles', 'espanhol']) {
    const lc = getEnemMock(edition, 'LC', language)
    assert.equal(lc.length, 45)
    assert.ok(lc.slice(0, 5).every(item => item.id.endsWith('-' + language)))
    assert.ok(lc.slice(5).every(item => item.id.split('-').length === 3))
    assert.equal(getEnemMock(edition, 'full', language).length, 180)
  }
}
const enem = getEnemMock(0, 'full', 'ingles').map(q => ({ ...q, userAnswer: q.answer }))
const full = scoreMockExam('enem', enem)
assert.equal(full.scaleScore, null)
assert.deepEqual(Object.keys(full.sectionScores), ['LC', 'CH', 'CN', 'MT'])
const weakerMath = scoreMockExam('enem', enem.map(q => q.id.includes('-MT-') ? { ...q, userAnswer: null } : q))
assert.ok(weakerMath.sectionScores.MT < full.sectionScores.MT)
assert.equal(weakerMath.sectionScores.LC, full.sectionScores.LC)

console.log('ENEM por área e SAT adaptativo verificados para as dez edições, com itens experimentais e respostas numéricas.')
