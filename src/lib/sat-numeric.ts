import type { Question } from './questions'

export function parseSatNumber(input: string): number | null {
  const text = input.trim()
  if (text.length > 24) return null
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return Number(text)
  if (!/^[+-]?\d+\/\d+$/.test(text)) return null
  const [numerator, denominator] = text.split('/').map(Number)
  return denominator ? numerator / denominator : null
}

function moduleItems(edition: number, module: number): Question[] {
  const n = edition + 2 + module
  const rows = [
    { topic: 'Algebra', difficulty: 1, value: n, text: `If 3x + 5 = ${3 * n + 5}, what is the value of x?`, explanation: 'Subtract 5 from both sides and divide by 3.' },
    { topic: 'Algebra', difficulty: 2, value: n + 3, text: `The lines y = 2x + ${n} and y = 3x − 3 intersect at (x, y). What is x?`, explanation: 'Set the two expressions for y equal, then isolate x.' },
    { topic: 'Advanced Math', difficulty: 2, value: n, text: `What is the greater solution to x² − ${n + 1}x + ${n} = 0?`, explanation: `Factor as (x − 1)(x − ${n}).` },
    { topic: 'Advanced Math', difficulty: 3, value: 1 / 4, text: `For positive t, the function f is defined by f(t) = ${n} × 2ᵗ. If f(t + k) = f(t)/4 for every t, what is the value of 2ᵏ?`, explanation: 'Divide f(t + k) by f(t). The common factor cancels, leaving 2ᵏ = 1/4.' },
    { topic: 'Problem-Solving and Data Analysis', difficulty: 2, value: n + 2, text: `Four measurements are ${n - 1}, ${n}, ${n + 3}, and ${n + 6}. What is their mean?`, explanation: `Their sum is ${4 * (n + 2)}. Divide by four.` },
    { topic: 'Geometry and Trigonometry', difficulty: 2, value: 4 * n, text: `A right triangle has a hypotenuse of ${5 * n} centimeters and one leg measuring ${3 * n} centimeters. What is the length, in centimeters, of the other leg?`, explanation: 'The sides of the triangle are proportional to 3, 4, and 5.' },
  ] as const
  return rows.map((row, i) => ({
    id: `NEON-MA-SPR-${edition}-${module}-${i + 1}`, subject: 'mat',
    topic: row.topic, difficulty: row.difficulty, text: row.text, explanation: row.explanation,
    // Existing study records encode a response as an index. These two values
    // are outcome codes for persistence and are never offered as alternatives.
    options: ['Resposta incorreta', String(row.value)], answer: 1, numericAnswer: row.value,
  }))
}

export const SAT_NUMERIC_PRACTICE = Array.from({ length: 10 }, (_, edition) =>
  [2, 3].flatMap(module => moduleItems(edition, module)),
).flat()
