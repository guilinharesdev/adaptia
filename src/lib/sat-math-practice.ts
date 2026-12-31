import type { Question } from './questions'

type Practice = { text: string; value: number; explanation: string }
type Template = (n: number) => Practice

const algebra: readonly Template[] = [
  n => ({ text: `If 4x − 6 = ${4 * n - 6}, what is x?`, value: n, explanation: 'Add 6 to both sides and divide by 4.' }),
  n => ({ text: `A bike rental costs $8 plus $${n} per hour. What is the cost, in dollars, of a 5-hour rental?`, value: 8 + 5 * n, explanation: 'The total is the fixed cost plus five hourly charges.' }),
  n => ({ text: `A storage tank contains ${5*n} liters. A pump removes 5 liters each minute. After how many minutes will the tank be empty?`, value: n, explanation: 'Divide the initial volume by the rate at which it leaves.' }),
  n => ({ text: `If x/4 = ${n} + 2, what is x?`, value: 4*(n+2), explanation: 'Multiply both sides by 4.' }),
  n => ({ text: `A line passes through (0, 7) and (4, ${7 + 4 * n}). What is its slope?`, value: n, explanation: 'Divide the change in y by the change in x.' }),
  n => ({ text: `One plan costs $15 plus $${n} per visit. Another costs $35 plus $${n - 2} per visit. For how many visits do the plans cost the same?`, value: 10, explanation: 'The first plan starts $20 lower but charges $2 more per visit.' }),
  n => ({ text: `The equation ${n}x + ${3*n} = ${n}y relates x and y. What is y − x?`, value: 3, explanation: 'Divide the equation by n, then subtract x from both sides.' }),
  n => ({ text: `A delivery service charges $${n} for the first package and $4 for each additional package. The total charge is $${n+20}. How many packages were delivered?`, value: 6, explanation: 'The $20 after the first package pays for five more.' }),
  n => ({ text: `A club buys x identical notebooks costing $${n} each. With a $12 delivery charge, the total must not exceed $${n * 6 + 12}. What is the largest possible value of x?`, value: 6, explanation: 'Subtract the delivery charge from the budget, then divide by the cost per notebook.' }),
  n => ({ text: `A line perpendicular to y = −x/3 + 2 passes through (2, ${n}). What is the y-intercept of that line?`, value: n - 6, explanation: 'The perpendicular slope is 3. Substitute the given point into y = 3x + b.' }),
  n => ({ text: `For a system of equations, x + y = ${n+5} and x − y = ${n-5}. What is x?`, value: n, explanation: 'Add the equations to obtain 2x = 2n.' }),
  n => ({ text: `A linear function satisfies f(2) = ${n} and f(5) = ${n+12}. What is f(0)?`, value: n-8, explanation: 'The rate of change is 4 per unit. Subtract 8 from f(2).' }),
]

const advanced: readonly Template[] = [
  n => ({ text: `For x² + ${n}x = 0, what is the nonzero solution?`, value: -n, explanation: 'Factor x² + nx as x(x + n). The nonzero root is −n.' }),
  n => ({ text: `A population starts at ${n} and doubles each year. What is the population after 3 years?`, value: 8 * n, explanation: 'Multiply the initial population by 2³.' }),
  n => ({ text: `What is the positive solution of x² = ${n*n}?`, value: n, explanation: 'Take the positive square root.' }),
  n => ({ text: `If h(x) = x³ − ${n}, what is h(2)?`, value: 8-n, explanation: 'Substitute x = 2 and evaluate the cube before subtracting.' }),
  n => ({ text: `A function is defined by f(x) = (x − ${n})² + 7. At which value of x does f attain its minimum?`, value: n, explanation: 'The squared term is smallest when it is zero.' }),
  n => ({ text: `A quadratic has roots −4 and ${n} and a leading coefficient of 1. What is its constant term?`, value: -4 * n, explanation: 'In (x + 4)(x − n), the product of the two constants is −4n.' }),
  n => ({ text: `The polynomial (x + ${n})(x + 2) has the form x² + bx + c. What is b?`, value: n+2, explanation: 'The two linear terms are nx and 2x.' }),
  n => ({ text: `A machine loses half its value every year. If it is worth $${n*800} today, what is it worth in dollars after 3 years?`, value: n*100, explanation: 'Multiply the starting value by (1/2)³.' }),
  n => ({ text: `The graphs y = x² and y = ${n}x − ${n - 1} meet at two distinct points. One point has x = 1. What is the x-coordinate of the other point?`, value: n - 1, explanation: 'The sum of the roots of x² − nx + (n − 1) is n. Subtract the known root.' }),
  n => ({ text: `The expression (x² − ${n * n})/(x + ${n}) is defined whenever x ≠ −${n}. What is its value at x = ${n + 4}?`, value: 4, explanation: 'Factor the difference of squares and cancel x + n. The remaining expression is x − n.' }),
  n => ({ text: `The function p is defined by p(x) = x² − ${2*n}x + ${n*n+5}. What is the minimum value of p?`, value: 5, explanation: 'Complete the square: p(x) = (x − n)² + 5.' }),
  n => ({ text: `If 2ˣ = ${2**n}, what is the value of x − 1?`, value: n-1, explanation: 'Express the right side as a power of 2, compare exponents, then subtract 1.' }),
]

const data: readonly Template[] = [
  n => ({ text: `Of 80 people surveyed, ${n * 4} prefer the bus. What percent of the group prefers the bus?`, value: 5 * n, explanation: 'Divide the number of bus riders by 80 and multiply by 100.' }),
  n => ({ text: `The four values are ${n}, ${n + 1}, ${n + 5}, and ${n + 10}. What is their median?`, value: n + 3, explanation: 'Average the two middle values.' }),
  n => ({ text: `A population of ${n * 100} increases by 20% and then decreases by 25% of the new value. What is the final population?`, value: n * 90, explanation: 'The combined multiplier is 1.20 × 0.75 = 0.90.' }),
  n => ({ text: `One class of 20 students has a mean score of ${n + 60}. Another class of 30 students has a mean score 10 points higher. What is the mean for all 50 students?`, value: n + 66, explanation: 'Weight the two means by the class sizes. The second class contributes 30/50 of the increase.' }),
  n => ({ text: `In a group of 60 students, 20 ride the bus. Of those 20, ${n} also have a library card. What percentage of the bus riders have a library card?`, value: 5 * n, explanation: 'The relevant denominator is the 20 bus riders. Divide by 20 and multiply by 100.' }),
  n => ({ text: `A printer produces ${n * 24} pages in 6 minutes at a constant rate. How many pages does it produce in 15 minutes?`, value: n * 60, explanation: 'Divide the first quantity by 6 for the rate per minute and multiply by 15.' }),
]

const geometry: readonly Template[] = [
  n => ({ text: `A rectangular garden measures ${n} meters by 7 meters. What is its area in square meters?`, value: 7 * n, explanation: 'Multiply length by width.' }),
  n => ({ text: `Two angles in a triangle measure ${n * 5}° and 65°. How many degrees is the third angle?`, value: 115 - n * 5, explanation: 'Subtract the sum of the given angles from 180°.' }),
  n => ({ text: `The shorter leg of a right triangle is ${n * 3}. The hypotenuse is ${n * 5}. What is the length of the other leg?`, value: n * 4, explanation: 'By the Pythagorean theorem, the legs and hypotenuse have ratio 3:4:5.' }),
  n => ({ text: `A cylinder has radius ${n} and height 6. A new cylinder has twice the radius and half the height. How many times the original volume is the new volume?`, value: 2, explanation: 'Radius is squared, giving a factor of 4; halving height gives a factor of 1/2.' }),
  n => ({ text: `Two similar triangles have corresponding side lengths in the ratio ${n} to ${2 * n}. What is the ratio of their larger area to their smaller area, expressed as a single number?`, value: 4, explanation: 'Area scales with the square of the length scale factor 2.' }),
  n => ({ text: `A right triangle has an acute angle whose sine is ${n}/${2 * n}. What is the measure of that angle in degrees?`, value: 30, explanation: 'The fraction is 1/2, so the acute angle is 30°.' }),
]

const domains = [
  ['Algebra', algebra],
  ['Advanced Math', advanced],
  ['Problem-Solving and Data Analysis', data],
  ['Geometry and Trigonometry', geometry],
] as const

export const SAT_MATH_PRACTICE: Question[] = domains.flatMap(([topic, templates], domain) =>
  templates.flatMap((template, index) => Array.from({ length: 14 }, (_, variant): Question => {
    const n = 3 + variant
    const item = template(n)
    const answer = variant % 4
    const delta = 1 + (variant % 3)
    const choices = [item.value, item.value + delta, item.value - delta, item.value + 2 * delta]
    return {
      id: `NEON-MA-MC-${domain}-${index}-${variant}`, subject: 'mat', topic,
      difficulty: (1 + Math.floor(index * 3 / templates.length)) as 1 | 2 | 3, text: item.text,
      options: choices.map((_, position) => String(choices[(position - answer + choices.length) % choices.length])),
      answer, explanation: item.explanation,
    }
  })),
)
