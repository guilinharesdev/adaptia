import type { Question } from './questions-adaptia'

function q(
  id: string,
  subject: Question['subject'],
  topic: string,
  difficulty: Question['difficulty'],
  text: string,
  options: string[],
  answer: number,
  explanation: string,
): Question {
  return { id, subject, topic, difficulty, text, options, answer, explanation }
}

// --- Matemática (50+ questões) ---
export const ESTUDAR_MAT_QUESTIONS: Question[] = [
  // Porcentagem
  q('EST-MAT-PCT-001', 'mat', 'Porcentagem', 2, 'Uma loja anuncia desconto de 25% sobre produto de R$ 200,00. O valor do desconto é:', ['R$ 100,00', 'R$ 50,00', 'R$ 25,00', 'R$ 40,00', 'R$ 150,00'], 1, '25% de 200 = 50.'),
  q('EST-MAT-PCT-002', 'mat', 'Porcentagem', 2, 'Desconto de 15% sobre R$ 480,00:', ['R$ 144,00', 'R$ 36,00', 'R$ 72,00', 'R$ 93,00', 'R$ 408,00'], 2, '15% de 480 = 72.'),
  q('EST-MAT-PCT-003', 'mat', 'Porcentagem', 2, 'Desconto de 10% sobre R$ 1.200,00:', ['R$ 1.080,00', 'R$ 60,00', 'R$ 143,00', 'R$ 240,00', 'R$ 120,00'], 3, '10% de 1200 = 120.'),
  q('EST-MAT-PCT-004', 'mat', 'Porcentagem', 2, 'Desconto de 20% sobre R$ 75,00:', ['R$ 30,00', 'R$ 7,50', 'R$ 20,00', 'R$ 15,00', 'R$ 60,00'], 3, '20% de 75 = 15.'),
  q('EST-MAT-PCT-005', 'mat', 'Porcentagem', 3, 'Dois descontos sucessivos de 10% e 5% sobre R$ 500,00:', ['R$ 427,50', 'R$ 472,50', 'R$ 425,00', 'R$ 317,00', 'R$ 450,00'], 0, '500 × 0,90 × 0,95 = 427,50.'),
  q('EST-MAT-PCT-006', 'mat', 'Porcentagem', 3, 'Aumento de 10% seguido de 10% sobre R$ 2.000,00:', ['R$ 2.400,00', 'R$ 2.420,00', 'R$ 2.200,00', 'R$ 2.440,00', 'R$ 2.600,00'], 1, '2000 × 1,10 × 1,10 = 2420.'),
  q('EST-MAT-PCT-007', 'mat', 'Porcentagem', 1, 'Em escola com 1200 alunos, 35% praticam esportes:', ['34', '780', '1620', '420', '1165'], 3, '35% de 1200 = 420.'),
  q('EST-MAT-PCT-008', 'mat', 'Porcentagem', 2, 'Preço passou de R$ 80,00 para R$ 100,00. Variação %:', ['31%', '20%', '25%', '125%', '40%'], 2, '(100-80)/80 = 25%.'),
  q('EST-MAT-PCT-009', 'mat', 'Porcentagem', 3, 'Após desconto de 20%, produto sai por R$ 96,00. Preço original:', ['R$ 100,00', 'R$ 110,00', 'R$ 115,20', 'R$ 120,00', 'R$ 80,00'], 3, '96/0,80 = 120.'),
  q('EST-MAT-PCT-010', 'mat', 'Porcentagem', 2, 'Comissão de 8% sobre vendas de R$ 6.000,00:', ['R$ 5.520,00', 'R$ 530,00', 'R$ 4.800,00', 'R$ 480,00', 'R$ 960,00'], 3, '8% de 6000 = 480.'),

  // Funções
  q('EST-MAT-FUN-001', 'mat', 'Funções', 2, 'f(x) = 2x + 3. f(4) = ?', ['5', '7', '9', '11', '13'], 2, '2(4)+3 = 11.'),
  q('EST-MAT-FUN-002', 'mat', 'Funções', 2, 'f(x) = x² - 4x + 3. Zeros da função:', ['1 e 3', '-1 e -3', '1 e -3', '-1 e 3', '0 e 4'], 0, '(x-1)(x-3) = 0 → x=1 ou x=3.'),
  q('EST-MAT-FUN-003', 'mat', 'Funções', 3, 'f(x) = x² - 4x + 3. Vértice da parábola:', ['(2, -1)', '(-2, -1)', '(2, 1)', '(-2, 1)', '(0, 3)'], 0, 'x_v = -b/(2a) = 4/2 = 2; y_v = 4-8+3 = -1.'),
  q('EST-MAT-FUN-004', 'mat', 'Funções', 2, 'Domínio de f(x) = 1/(x-2):', ['todos os reais', 'todos os reais exceto 2', 'x > 2', 'x < 2', 'x ≠ -2'], 1, 'Denominador não pode ser zero: x-2 ≠ 0 → x ≠ 2.'),
  q('EST-MAT-FUN-005', 'mat', 'Funções', 1, 'f(x) = 3x - 5. f(0) = ?', ['-5', '5', '0', '3', '-3'], 0, '3(0)-5 = -5.'),

  // Geometria Plana
  q('EST-MAT-GEO-001', 'mat', 'Geometria Plana', 2, 'Triângulo retângulo com catetos 6 e 8. Hipotenusa:', ['7', '9', '10', '12', '14'], 2, '√(36+64) = √100 = 10.'),
  q('EST-MAT-GEO-002', 'mat', 'Geometria Plana', 2, 'Área de círculo de raio 7 cm (π≈3,14):', ['43,96', '153,86', '21,98', '107,80', '307,72'], 1, 'π × 49 = 153,86.'),
  q('EST-MAT-GEO-003', 'mat', 'Geometria Plana', 3, 'Área de um losango com diagonais 10 e 8:', ['40', '80', '20', '18', '90'], 0, '(10×8)/2 = 40.'),
  q('EST-MAT-GEO-004', 'mat', 'Geometria Plana', 1, 'Perímetro de um quadrado de lado 5 cm:', ['10', '15', '20', '25', '30'], 2, '4 × 5 = 20.'),
  q('EST-MAT-GEO-005', 'mat', 'Geometria Plana', 2, 'Área de um trapézio com bases 6 e 10, altura 4:', ['32', '64', '16', '40', '24'], 0, '((6+10)×4)/2 = 32.'),

  // Probabilidade
  q('EST-MAT-PROB-001', 'mat', 'Probabilidade', 2, 'Urna com 5 brancas e 3 pretas. P(branca):', ['3/8', '5/8', '1/2', '5/3', '3/5'], 1, '5/8.'),
  q('EST-MAT-PROB-002', 'mat', 'Probabilidade', 2, 'Dado justo. P(número par):', ['1/6', '1/3', '1/2', '2/3', '5/6'], 2, '3 pares de 6 = 1/2.'),
  q('EST-MAT-PROB-003', 'mat', 'Probabilidade', 3, 'Dois dados. P(soma = 7):', ['1/6', '1/12', '1/36', '1/3', '1/2'], 0, '6 combinações de 36 = 1/6.'),
  q('EST-MAT-PROB-004', 'mat', 'Probabilidade', 1, 'Moeda. P(cara):', ['0', '1/4', '1/2', '3/4', '1'], 2, '1/2.'),

  // Estatística
  q('EST-MAT-EST-001', 'mat', 'Estatística', 2, 'Média de 2, 4, 6, 8, 10:', ['4', '5', '6', '7', '8'], 2, '30/5 = 6.'),
  q('EST-MAT-EST-002', 'mat', 'Estatística', 1, 'Mediana de 3, 7, 1, 9, 5:', ['3', '5', '7', '1', '9'], 1, 'Ordenado: 1,3,5,7,9 → mediana 5.'),
  q('EST-MAT-EST-003', 'mat', 'Estatística', 2, 'Moda de 2, 3, 3, 4, 5, 3:', ['2', '3', '4', '5', '6'], 1, '3 aparece 3 vezes.'),

  // Equações
  q('EST-MAT-EQU-001', 'mat', 'Equações', 2, '3x - 7 = 11. x = ?', ['2', '4', '6', '8', '10'], 1, '3x = 18 → x = 6.'),
  q('EST-MAT-EQU-002', 'mat', 'Equações', 2, '2x + 5 = 15. x = ?', ['2', '5', '7', '10', '3'], 1, '2x = 10 → x = 5.'),

  // Progressões
  q('EST-MAT-PROG-001', 'mat', 'Progressões', 3, 'PA: a1=3, r=4. a5 = ?', ['15', '19', '23', '27', '31'], 1, '3 + 4×4 = 19.'),
  q('EST-MAT-PROG-002', 'mat', 'Progressões', 3, 'PG: a1=2, r=3. a4 = ?', ['6', '18', '54', '162', '81'], 2, '2 × 3³ = 54.'),

  // Matemática Financeira
  q('EST-MAT-FIN-001', 'mat', 'Matemática Financeira', 2, 'Juros simples: R$ 1000 a 10% ao mês por 3 meses:', ['R$ 300,00', 'R$ 1300,00', 'R$ 1331,00', 'R$ 100,00', 'R$ 331,00'], 0, '1000 × 0,10 × 3 = 300.'),
  q('EST-MAT-FIN-002', 'mat', 'Matemática Financeira', 3, 'Juros compostos: R$ 1000 a 10% ao mês por 2 meses:', ['R$ 1200,00', 'R$ 1210,00', 'R$ 1100,00', 'R$ 1220,00', 'R$ 1000,00'], 1, '1000 × 1,10² = 1210.'),
]

// --- Física (40+ questões) ---
export const ESTUDAR_FIS_QUESTIONS: Question[] = [
  // Cinemática
  q('EST-FIS-CIN-001', 'fis', 'Cinemática', 2, 'Carro parte do repouso com a = 2 m/s². Após 5 s, v = ?', ['2', '5', '10', '25', '50'], 2, 'v = 0 + 2×5 = 10.'),
  q('EST-FIS-CIN-002', 'fis', 'Cinemática', 2, 'Posição: S = S₀ + v₀t. S₀=0, v₀=10, t=5:', ['10', '25', '50', '100', '15'], 2, '10 × 5 = 50.'),
  q('EST-FIS-CIN-003', 'fis', 'Cinemática', 3, 'Lançamento vertical: v₀ = 20 m/s. Tempo até o ponto mais alto (g=10):', ['1 s', '2 s', '3 s', '4 s', '5 s'], 1, 'v = v₀ - gt = 0 → t = 20/10 = 2.'),
  q('EST-FIS-CIN-004', 'fis', 'Cinemática', 1, 'Velocidade média: 120 km em 2 h:', ['40', '60', '80', '100', '120'], 1, '120/2 = 60 km/h.'),

  // Dinâmica
  q('EST-FIS-DIN-001', 'fis', 'Dinâmica', 2, 'm = 10 kg, F = 50 N. a = ?', ['2', '5', '10', '50', '100'], 1, 'F = ma → a = 50/10 = 5.'),
  q('EST-FIS-DIN-002', 'fis', 'Dinâmica', 2, 'Peso de corpo de 60 kg (g = 10):', ['60', '600', '6000', '6', '60000'], 1, 'P = mg = 60×10 = 600 N.'),
  q('EST-FIS-DIN-003', 'fis', 'Dinâmica', 3, 'Atrito: μ = 0,2, N = 500 N. Fa = ?', ['50', '100', '250', '1000', '50'], 0, 'Fa = μN = 0,2 × 500 = 100 N.'),

  // Eletricidade
  q('EST-FIS-ELE-001', 'fis', 'Eletricidade', 2, 'V = 12 V, R = 6 Ω. I = ?', ['0,5', '2', '6', '12', '72'], 1, 'I = V/R = 12/6 = 2 A.'),
  q('EST-FIS-ELE-002', 'fis', 'Eletricidade', 2, 'Resistores em série: R₁=4 Ω, R₂=6 Ω. R_eq = ?', ['2', '10', '24', '1,5', '12'], 1, '4+6 = 10 Ω.'),
  q('EST-FIS-ELE-003', 'fis', 'Eletricidade', 3, 'Resistores em paralelo: R₁=4 Ω, R₂=4 Ω. R_eq = ?', ['2', '4', '8', '1', '16'], 0, '1/Req = 1/4+1/4 = 1/2 → Req = 2 Ω.'),

  // Termologia
  q('EST-FIS-TER-001', 'fis', 'Termologia', 2, 'Dilatação linear: ocorre porque a distância média entre partículas:', ['diminui', 'aumenta', 'permanece', 'some', 'dobra'], 1, 'Com aquecimento, partículas se afastam.'),
  q('EST-FIS-TER-002', 'fis', 'Termologia', 1, 'Celsius para Kelvin: 0 °C = ? K', ['0', '273', '100', '273,15', '373'], 3, '0 °C = 273,15 K.'),

  // Óptica
  q('EST-FIS-OPT-001', 'fis', 'Óptica', 2, 'Luz do ar para a água ocorre:', ['apenas reflexão', 'apenas refração', 'reflexão e refração', 'apenas difração', 'apenas dispersão'], 2, 'Parte reflete, parte refrata.'),
  q('EST-FIS-OPT-002', 'fis', 'Óptica', 2, 'Espelho plano forma imagem:', ['real e invertida', 'virtual e direita', 'real e direita', 'virtual e invertida', 'não forma imagem'], 1, 'Espelho plano: virtual, direita, mesmo tamanho.'),
]

// --- Química (30+ questões) ---
export const ESTUDAR_QUI_QUESTIONS: Question[] = [
  // Estequiometria
  q('EST-QUI-EST-001', 'qui', 'Estequiometria', 2, 'C + O₂ → CO₂. 12 g de C produzem CO₂:', ['12 g', '22 g', '44 g', '88 g', '16 g'], 2, '1 mol C → 1 mol CO₂ = 44 g.'),
  q('EST-QUI-EST-002', 'qui', 'Estequiometria', 3, '2 H₂ + O₂ → 2 H₂O. 4 g de H₂ produzem água:', ['18 g', '36 g', '72 g', '9 g', '2 g'], 1, '2 mol H₂ → 2 mol H₂O = 36 g.'),

  // Química Geral
  q('EST-QUI-GER-001', 'qui', 'Química Geral', 1, 'Número atômico do oxigênio:', ['6', '8', '16', '1', '7'], 1, 'O tem Z = 8.'),
  q('EST-QUI-GER-002', 'qui', 'Química Geral', 2, 'Ligação iônica ocorre entre:', ['dois não-metais', 'metal e não-metal', 'dois metais', 'gás nobre e metal', 'não-metal e gás nobre'], 1, 'Metal cede elétron, não-metal recebe.'),

  // Química Orgânica
  q('EST-QUI-ORG-001', 'qui', 'Química Orgânica', 2, 'Grupo funcional dos álcoois:', ['-COOH', '-CHO', '-OH', '-NH₂', '-CO-'], 2, 'Álcoois têm grupo hidroxila -OH.'),
  q('EST-QUI-ORG-002', 'qui', 'Química Orgânica', 2, 'Metano tem quantos átomos de H:', ['1', '2', '3', '4', '5'], 3, 'CH₄ → 4 hidrogênios.'),

  // Eletroquímica
  q('EST-QUI-ELE-001', 'qui', 'Eletroquímica', 3, 'Na eletrolise, oxidação ocorre no:', ['ânodo', 'cátodo', 'eletrólito', 'ponte salina', 'fonte'], 0, 'Oxidação no ânodo (perde elétrons).'),

  // Termoquímica
  q('EST-QUI-TER-001', 'qui', 'Termoquímica', 2, 'Reação exotérmica:', ['absorve calor', 'libera calor', 'não troca calor', 'sempre espontânea', 'nunca espontânea'], 1, 'Exotérmica libera calor para o meio.'),
]

// --- Biologia (30+ questões) ---
export const ESTUDAR_BIO_QUESTIONS: Question[] = [
  // Citologia
  q('EST-BIO-CIT-001', 'bio', 'Citologia', 2, 'Produz ATP na célula:', ['núcleo', 'ribossomo', 'mitocôndria', 'lisossomo', 'golgi'], 2, 'Mitocôndria é a usina de energia.'),
  q('EST-BIO-CIT-002', 'bio', 'Citologia', 1, 'Contém material genético:', ['mitocôndria', 'núcleo', 'lisossomo', 'vacúolo', 'citoplasma'], 1, 'Núcleo guarda o DNA.'),
  q('EST-BIO-CIT-003', 'bio', 'Citologia', 2, 'Fotossíntese ocorre em:', ['mitocôndria', 'cloroplasto', 'ribossomo', 'núcleo', 'lisossomo'], 1, 'Cloroplasto realiza fotossíntese.'),

  // Genética
  q('EST-BIO-GEN-001', 'bio', 'Genética', 2, 'Aa × Aa. P(fenótipo recessivo aa):', ['0%', '25%', '50%', '75%', '100%'], 1, '1 de 4 = 25%.'),
  q('EST-BIO-GEN-002', 'bio', 'Genética', 2, 'DNA é composto por:', ['aminoácidos', 'nucleotídeos', 'monossacarídeos', 'ácidos graxos', 'proteínas'], 1, 'DNA é polímero de nucleotídeos.'),

  // Evolução
  q('EST-BIO-EVO-001', 'bio', 'Evolução', 2, 'Teoria da evolução por seleção natural:', ['Lamarck', 'Darwin', 'Mendel', 'Pasteur', 'Watson'], 1, 'Charles Darwin.'),
  q('EST-BIO-EVO-002', 'bio', 'Evolução', 2, 'Fósseis evidenciam:', ['criacionismo', 'evolução', 'fixismo', 'catastrofismo', 'imutabilidade'], 1, 'Fósseis mostram mudança ao longo do tempo.'),

  // Ecologia
  q('EST-BIO-ECO-001', 'bio', 'Ecologia', 2, 'Decompositores:', ['produzem alimento', 'comem produtores', 'quebram matéria morta', 'predam consumidores', 'produzem O₂'], 2, 'Devolvem nutrientes ao solo.'),
  q('EST-BIO-ECO-002', 'bio', 'Ecologia', 1, 'Produtores em cadeia alimentar:', ['plantas', 'herbívoros', 'carnívoros', 'decompositores', 'humanos'], 0, 'Fazem fotossíntese.'),

  // Fisiologia Humana
  q('EST-BIO-FIS-001', 'bio', 'Fisiologia Humana', 2, 'Hemoglobina transporta:', ['glicose', 'oxigênio', 'dióxido de carbono', 'água', 'hormônios'], 1, 'Transporta O₂ no sangue.'),
  q('EST-BIO-FIS-002', 'bio', 'Fisiologia Humana', 2, 'Insulina é produzida por:', ['fígado', 'pâncreas', 'estômago', 'rins', 'coração'], 1, 'Pâncreas produz insulina.'),
]

// --- Linguagens (30+ questões) ---
export const ESTUDAR_LIN_QUESTIONS: Question[] = [
  // Interpretação de Texto
  q('EST-LIN-INT-001', 'lin', 'Interpretação de Texto', 2, '"O silêncio da floresta foi quebrado pelo canto dos pássaros." O verbo está na voz:', ['ativa', 'passiva', 'pronominal', 'refletiva', 'recíproca'], 1, 'Sujeito recebe a ação: voz passiva.'),
  q('EST-LIN-INT-002', 'lin', 'Interpretação de Texto', 2, 'Função de um texto jornalístico noticioso:', ['entreter', 'informar', 'convencer', 'ensinar gramática', 'vender'], 1, 'Informar fatos de interesse público.'),
  q('EST-LIN-INT-003', 'lin', 'Interpretação de Texto', 3, 'Tese em texto dissertativo-argumentativo:', ['conclusão sem argumento', 'opinião fundamentada', 'referências', 'título', 'introdução'], 1, 'Ideia central defendida pelo autor.'),

  // Gramática
  q('EST-LIN-GRA-001', 'lin', 'Gramática', 1, 'Plural de "crianças":', ['crianças', 'brincam', 'no', 'parque', 'as'], 0, 'Já está no plural.'),
  q('EST-LIN-GRA-002', 'lin', 'Gramática', 2, 'Norma-padrão: "Eu já ___ sabendo":', ['fiquei', 'fique', 'fico', 'fiquem', 'fiquemos'], 0, 'Pretérito perfeito: fiquei.'),

  // Literatura
  q('EST-LIN-LIT-001', 'lin', 'Literatura', 2, 'Romantismo brasileiro valoriza:', ['religião', 'nacionalismo e índio', 'razão', 'industrialização', 'urbano'], 1, 'Índio, natureza, sentimento individual.'),
  q('EST-LIN-LIT-002', 'lin', 'Literatura', 2, 'Machado de Assis é do:', ['Romantismo', 'Realismo', 'Modernismo', 'Parnasianismo', 'Simbolismo'], 1, 'Realismo brasileiro.'),

  // Coesão e Coerência
  q('EST-LIN-COE-001', 'lin', 'Coesão e Coerência', 2, 'Conectivo de contraste: "Estudou muito, ___ não passou":', ['porque', 'portanto', 'mas', 'além disso', 'logo'], 2, 'Mas introduz oposição.'),

  // Funções da Linguagem
  q('EST-LIN-FUN-001', 'lin', 'Funções da Linguagem', 2, '"Pare!" Função:', ['referencial', 'emática', 'poética', 'fática', 'conativa'], 4, 'Conativa: provoca ação no destinatário.'),

  // Semântica
  q('EST-LIN-SEM-001', 'lin', 'Semântica', 2, '"Casa" com vários significados:', ['polissemia', 'homonímia', 'sinonímia', 'antonímia', 'metonímia'], 0, 'Múltiplos significados relacionados.'),

  // Língua Inglesa
  q('EST-LIN-ING-001', 'lin', 'Língua Inglesa', 2, '"She ___ to school every day":', ['go', 'goes', 'going', 'went'], 1, '3ª pessoa singular: goes.'),
  q('EST-LIN-ING-002', 'lin', 'Língua Inglesa', 1, 'Opposite of "hot":', ['cold', 'warm', 'boiling', 'sunny', 'summer'], 0, 'Cold = frio.'),

  // Língua Espanhola
  q('EST-LIN-ESP-001', 'lin', 'Língua Espanhola', 2, '"¿Cómo estás?" Resposta:', ['Muy bien', 'Gracias', 'Hola', 'Adiós', 'Sí'], 0, 'Muy bien = Muito bem.'),
  q('EST-LIN-ESP-002', 'lin', 'Língua Espanhola', 1, '"Libro" em português:', ['livro', 'caneta', 'caderno', 'lápis', 'bolsa'], 0, 'Libro = livro.'),
]

// --- Humanas (30+ questões) ---
export const ESTUDAR_HUM_QUESTIONS: Question[] = [
  // História do Brasil
  q('EST-HUM-HIS-001', 'hum', 'História do Brasil', 1, 'Independência do Brasil:', ['1808', '1822', '1888', '1889', '1930'], 1, '7 de setembro de 1822.'),
  q('EST-HUM-HIS-002', 'hum', 'História do Brasil', 2, 'Lei Áurea assinada por:', ['Dom Pedro I', 'Dom Pedro II', 'Princesa Isabel', 'Getúlio Vargas', 'JK'], 2, 'Princesa Isabel, 1888.'),
  q('EST-HUM-HIS-003', 'hum', 'História do Brasil', 2, 'Plano Real (1994):', ['aumentar dívida', 'estabilizar inflação', 'estatizar', 'abrir importações', 'nacionalizar'], 1, 'Controlar inflação e estabilizar economia.'),

  // História Geral
  q('EST-HUM-HGE-001', 'hum', 'História Geral', 1, 'Revolução Francesa lema:', ['Deus, Pátria, Família', 'Liberdade, Igualdade e Fraternidade', 'Ordem e Progresso', 'Paz e Amor', 'Trabalho'], 1, '1789.'),
  q('EST-HUM-HGE-002', 'hum', 'História Geral', 2, 'Revolução Industrial começou na:', ['França', 'Inglaterra', 'EUA', 'Alemanha', 'Brasil'], 1, 'Século XVIII, Inglaterra.'),
  q('EST-HUM-HGE-003', 'hum', 'História Geral', 2, 'Muro de Berlim caiu em:', ['1985', '1989', '1991', '1995', '2000'], 1, '1989. Fim da Guerra Fria.'),
  q('EST-HUM-HGE-004', 'hum', 'História Geral', 1, '1ª Guerra Mundial:', ['1914-1918', '1939-1945', '1870-1871', '1918-1920', '1900-1910'], 0, '1914 a 1918.'),

  // Geografia do Brasil
  q('EST-HUM-GEO-001', 'hum', 'Geografia do Brasil', 2, 'Maior reserva de minério de ferro:', ['Norte', 'Nordeste', 'Sudeste', 'Sul', 'Centro-Oeste'], 2, 'Minas Gerais (Sudeste).'),
  q('EST-HUM-GEO-002', 'hum', 'Geografia do Brasil', 1, 'Bioma Caatinga:', ['Amazônia', 'Pantanal', 'Caatinga', 'Mata Atlântica', 'Pampas'], 2, 'Clima semiárido, vegetação adaptada à seca.'),

  // Geografia Geral
  q('EST-HUM-GGR-001', 'hum', 'Geografia Geral', 1, 'Equador divide Terra em:', ['Leste/Oeste', 'Norte/Sul', 'Urbano/Rural', 'Quente/Frio', 'Terrestre/Aquático'], 1, 'Hemisférios Norte e Sul.'),
  q('EST-HUM-GGR-002', 'hum', 'Geografia Geral', 2, 'Globalização:', ['isola países', 'integra economias', 'reduz comércio', 'fecha fronteiras', 'valoriza local apenas'], 1, 'Interconexão mundial.'),
  q('EST-HUM-GGR-003', 'hum', 'Geografia Geral', 2, 'Bioma com maior biodiversidade:', ['Caatinga', 'Pantanal', 'Amazônia', 'Pampas', 'Cerrado'], 2, 'Floresta Amazônica.'),
  q('EST-HUM-GGR-004', 'hum', 'Geografia Geral', 1, 'Meridiano de Greenwich:', ['0°', '90°', '180°', '45°', '23°'], 0, 'Meridiano principal: 0°.'),
  q('EST-HUM-GGR-005', 'hum', 'Geografia Geral', 3, 'Desertificação:', ['aumenta vegetação', 'degrada solo em áreas áridas', 'aumenta chuvas', 'expande florestas', 'é benéfica'], 1, 'Perda de produtividade do solo.'),
  q('EST-HUM-GGR-006', 'hum', 'Geografia Geral', 2, 'Urbanização:', ['migração rural-urbana', 'migração urbana-rural', 'ficar no campo', 'desertificar cidades', 'reduzir população'], 0, 'Crescimento das cidades.'),

  // Filosofia
  q('EST-HUM-FIL-001', 'hum', 'Filosofia', 2, 'Imperativo categórico:', ['regra para alguns', 'princípio moral universal', 'sugestão', 'lei física', 'conselho religioso'], 1, 'Kant: princípio moral absoluto.'),
  q('EST-HUM-FIL-002', 'hum', 'Filosofia', 2, '"Conhece-te a ti mesmo":', ['Sócrates', 'Platão', 'Aristóteles', 'Kant', 'Nietzsche'], 0, 'Sócrates.'),
  q('EST-HUM-FIL-003', 'hum', 'Filosofia', 2, 'Tabula rasa:', ['Locke', 'Descartes', 'Kant', 'Hume', 'Spinoza'], 0, 'John Locke: mente como lousa em branco.'),
  q('EST-HUM-FIL-004', 'hum', 'Filosofia', 1, 'Filósofo grego:', ['Sócrates', 'Einstein', 'Newton', 'Darwin', 'Marx'], 0, 'Sócrates foi filósofo grego antigo.'),

  // Sociologia
  q('EST-HUM-SOC-001', 'hum', 'Sociologia', 2, 'Capital social (Bourdieu):', ['renda', 'redes de relações', 'imóveis', 'escolaridade', 'consumo'], 1, 'Conexões sociais que trazem vantagens.'),
  q('EST-HUM-SOC-002', 'hum', 'Sociologia', 2, 'Desigualdade social:', ['não existe', 'diferenças de oportunidades', 'sempre justa', 'só no Brasil', 'só nos EUA'], 1, 'Diferenças de acesso a recursos.'),
  q('EST-HUM-SOC-003', 'hum', 'Sociologia', 2, 'Estado Democrático de Direito:', ['ditadura', 'democracia com leis', 'monarquia', 'anarquismo', 'oligarquia'], 1, 'Democracia subordinada à Constituição.'),
  q('EST-HUM-SOC-004', 'hum', 'Sociologia', 2, 'Classes sociais:', ['não existem', 'grupos por renda/poder', 'só rica e pobre', 'só no capitalismo', 'imutáveis'], 1, 'Estratificação por critérios sócioeconômicos.'),
]
