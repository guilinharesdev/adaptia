import type { Question } from './questions'

// Original practice items for topics with little coverage in the legacy bank.
// New IDs leave saved answers, review queues and server-side keys resolvable.
export const STUDY_PILOT: Question[] = [
  {
    id: 'NEON-QUI-ELETRO-001', subject: 'qui', topic: 'Eletroquímica', difficulty: 2,
    text: 'Uma oficina usa corrente elétrica para recobrir uma peça metálica com cobre. A peça é mergulhada em uma solução que contém íons Cu²⁺. A que polo da fonte a peça deve ser ligada e o que ocorre em sua superfície?',
    options: ['Positivo, e o cobre perde elétrons.', 'Positivo, e os íons cobre ganham elétrons.', 'Negativo, e os íons cobre ganham elétrons.', 'Negativo, e os íons cobre perdem elétrons.', 'A qualquer polo, pois o depósito independe da corrente.'],
    answer: 2,
    explanation: 'A peça deve funcionar como cátodo. Na eletrólise, o cátodo está ligado ao polo negativo e fornece elétrons aos íons Cu²⁺, que se depositam como cobre metálico.',
  },
  {
    id: 'NEON-QUI-ELETRO-002', subject: 'qui', topic: 'Eletroquímica', difficulty: 3,
    text: 'Uma tubulação de aço em contato com água é protegida por um bloco de magnésio preso à sua superfície. Depois de um período, o bloco precisa ser trocado. Qual processo explica sua função?',
    options: ['O magnésio se oxida preferencialmente, fornecendo elétrons ao aço.', 'O magnésio se reduz e retira elétrons do aço.', 'O magnésio impermeabiliza toda a tubulação sem sofrer reação.', 'O aço se oxida para impedir a corrosão do magnésio.', 'O magnésio neutraliza o pH da água e por isso não é consumido.'],
    answer: 0,
    explanation: 'O magnésio atua como ânodo de sacrifício. Ele se oxida e é consumido, o que dificulta a oxidação do ferro da tubulação.',
  },
  {
    id: 'NEON-QUI-TERMO-001', subject: 'qui', topic: 'Termoquímica', difficulty: 2,
    text: 'Em um ensaio, a queima completa de 2,0 g de um combustível transfere 30 kJ para a água. A água recebe 75% da energia liberada na queima. Qual é a energia liberada por grama de combustível?',
    options: ['11,25 kJ/g', '15 kJ/g', '18,75 kJ/g', '20 kJ/g', '40 kJ/g'],
    answer: 3,
    explanation: 'Se 30 kJ correspondem a 75%, a amostra liberou 30 ÷ 0,75 = 40 kJ. Dividindo por 2,0 g, obtêm-se 20 kJ/g.',
  },
  {
    id: 'NEON-QUI-TERMO-002', subject: 'qui', topic: 'Termoquímica', difficulty: 3,
    text: 'Uma caldeira queima um combustível que libera 500 kJ por mol. Para aquecer água, o equipamento aproveita 80% desse valor. Quantos mols de combustível são necessários para transferir 1.600 kJ à água?',
    options: ['2,0', '2,56', '3,2', '4,0', '5,0'],
    answer: 3,
    explanation: 'Cada mol fornece 500 × 0,80 = 400 kJ úteis. Assim, 1.600 ÷ 400 = 4,0 mol.',
  },
  {
    id: 'NEON-QUI-EST-001', subject: 'qui', topic: 'Estequiometria', difficulty: 3,
    text: 'Para preparar oxigênio em um ensaio didático, uma solução fornece 6,8 g de H₂O₂. A reação é 2 H₂O₂ → 2 H₂O + O₂. Se o rendimento for 75%, qual será a massa de O₂ obtida? Considere H₂O₂ = 34 g/mol e O₂ = 32 g/mol.',
    options: ['1,2 g', '2,4 g', '3,2 g', '4,8 g', '6,4 g'],
    answer: 1,
    explanation: 'Há 0,20 mol de H₂O₂. A proporção de 2 para 1 dá 0,10 mol de O₂ ou 3,2 g teóricos. Com rendimento de 75%, obtêm-se 2,4 g.',
  },
  {
    id: 'NEON-BIO-CITO-001', subject: 'bio', topic: 'Citologia', difficulty: 2,
    text: 'Para observar a pressão de turgor, estudantes comparam dois pedaços iguais de batata. Um fica em água e o outro em uma solução concentrada de sal. O segundo perde massa e fica menos firme. Qual processo explica a diferença?',
    options: ['Entrada de sal por fotossíntese.', 'Saída de água das células por osmose.', 'Saída de água por transporte ativo com gasto de ATP.', 'Produção de celulose na solução salina.', 'Entrada de água nas células pelo aumento da concentração externa.'],
    answer: 1,
    explanation: 'A solução concentrada é hipertônica. A água sai das células por osmose, reduzindo a massa do tecido e a pressão sobre a parede celular.',
  },
  {
    id: 'NEON-FIS-DIN-001', subject: 'fis', topic: 'Dinâmica', difficulty: 2,
    text: 'Um carrinho de 20 kg recebe uma força horizontal de 60 N. Uma força de resistência constante de 20 N se opõe ao movimento. Qual é o módulo da aceleração?',
    options: ['0,5 m/s²', '1 m/s²', '2 m/s²', '3 m/s²', '4 m/s²'],
    answer: 2,
    explanation: 'A força resultante vale 60 − 20 = 40 N. Pela segunda lei de Newton, a = 40 ÷ 20 = 2 m/s².',
  },
  {
    id: 'NEON-MAT-PROB-001', subject: 'mat', topic: 'Probabilidade', difficulty: 3,
    text: 'Entre 120 estudantes, 70 usam ônibus e 60 frequentam a biblioteca. Dos que usam ônibus, 25 frequentam a biblioteca. Se um estudante que frequenta a biblioteca for escolhido ao acaso, qual é a probabilidade de ele usar ônibus?',
    options: ['5/24', '5/14', '5/12', '1/2', '7/12'],
    answer: 2,
    explanation: 'A escolha é feita entre os 60 frequentadores da biblioteca. Desses, 25 usam ônibus. A probabilidade é 25/60 = 5/12.',
  },
]
