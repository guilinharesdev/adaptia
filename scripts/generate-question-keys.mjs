import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const require = createRequire(import.meta.url)
const built = await build({
  entryPoints: [fileURLToPath(new URL('../src/lib/questions.ts', import.meta.url))],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  packages: 'external',
  write: false,
})
const catalogModule = { exports: {} }
new Function('module', 'exports', 'require', built.outputFiles[0].text)(
  catalogModule, catalogModule.exports, require,
)

const { getQuestionsBySubject, loadQuestionBank } = catalogModule.exports
const banks = ['mat', 'fis', 'qui', 'bio', 'lin', 'hum', 'enem', 'sat']
const entries = await Promise.all(banks.map(async bank => {
  const questions = await (loadQuestionBank ?? getQuestionsBySubject)(bank)
  const keys = Object.create(null)
  for (const question of questions) {
    const options = question.options.length
    if (!Number.isInteger(question.answer) || question.answer < 0 ||
        question.answer >= options || options < 2 || options > 20) continue
    const key = {
      subject: question.subject, topic: question.topic, difficulty: question.difficulty,
      options, answer: question.answer,
      ...(question.numericAnswer !== undefined && { numericAnswer: question.numericAnswer }),
    }
    const variants = keys[question.id] ??= []
    if (!variants.some(variant => JSON.stringify(variant) === JSON.stringify(key))) variants.push(key)
  }
  if (!Object.keys(keys).length) throw new Error(`Banco sem gabarito: ${bank}`)
  return [bank, keys]
}))

await writeFile(
  new URL('../adaptia_server/question_keys.json', import.meta.url),
  JSON.stringify(Object.fromEntries(entries)) + '\n',
)
