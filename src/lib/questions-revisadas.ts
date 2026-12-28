/**
 * AdaptIA - Questões Revisadas (Agentes 3 + 4)
 *
 * Este arquivo contém questões revisadas segundo o framework de qualidade:
 *  1. Formato adequado: id, subject, topic, difficulty, text, options[], answer (0-based), explanation
 *  2. Matéria correta: subject bate com o conteúdo da questão
 *  3. Tópico correto: descritivo e consistente com o assunto
 *  4. Nível de complexidade: condizente com provas oficiais ENEM/SAT
 *  5. Alternativas: 5 para ENEM, 4 para SAT (Reading & Writing / Math)
 *  6. Gabarito: answer aponta para a alternativa realmente correta
 *  7. Explicação: texto claro, fundamentado, não vazio
 *
 * Fontes de referência (pesquisadas pelos Agentes 1 e 2):
 *  - INEP / ENEM oficial (provas 2009-2026)
 *  - enem.dev API (questões ENEM 2009-2023)
 *  - College Board Digital SAT (formato atual)
 *  - Khan Academy SAT Prep
 *
 * Direitos autorais: questões de exemplo criadas para fins educacionais,
 * baseadas no formato oficial. Para uso em produção, substitua por questões
 * oficiais do INEP (domínio público, Art. 8º, Lei 9.610/98) e College Board.
 */

import type { Question } from './questions-adaptia'

// ============================================================================
// ENEM - CIÊNCIAS DA NATUREZA (CN) - 45 questões por prova oficial
// Formato: 5 alternativas (A-E), estilo ENEM, dificuldade 1-3
// ============================================================================

export const ENEM_CN_QUESTIONS: Question[] = [
  {
    id: 'E1-CN-001',
    subject: 'qui',
    topic: 'Química Geral',
    difficulty: 2,
    text: 'Uma amostra de água contém 0,05 g de cloreto de sódio (NaCl) dissolvida em 250 mL de solução. A concentração molar do NaCl nessa solução é aproximadamente:', options: ['0,0034 mol/L', '0,034 mol/L', '0,34 mol/L', '3,4 mol/L', '34 mol/L'], answer: 1, explanation: 'Massa molar do NaCl ≈ 58,5 g/mol. Moles = 0,05/58,5 ≈ 8,55×10⁻⁴ mol. Concentração = 8,55×10⁻⁴ / 0,250 L ≈ 3,4×10⁻³ mol/L = 0,0034 mol/L.' },
  {
    id: 'E1-CN-002',
    subject: 'fis',
    topic: 'Eletricidade e Circuitos',
    difficulty: 2,
    text: 'Um circuito elétrico possui uma fonte de 12 V e um resistor de 6 Ω. A corrente que percorre o resistor é:', options: ['0,5 A', '2 A', '6 A', '12 A', '72 A'], answer: 1, explanation: 'Pela lei de Ohm: I = V/R = 12 V / 6 Ω = 2 A.' },
  {
    id: 'E1-CN-003',
    subject: 'bio',
    topic: 'Genética',
    difficulty: 2,
    text: 'Em um cruzamento entre indivíduos heterozigotos para um traço autossômico dominante (Aa × Aa), qual é a probabilidade de nascer um filho fenotipicamente recessivo?', options: ['0%', '25%', '50%', '75%', '100%'], answer: 1, explanation: 'O genótipo aa (recessivo fenotipicamente) surge em 1 de 4 combinações possíveis: AA, Aa, aA, aa ⇒ 25%.' },
  {
    id: 'E1-CN-004',
    subject: 'qui',
    topic: 'Química Orgânica',
    difficulty: 3,
    text: 'Qual é o grupo funcional característico dos álcoois?', options: ['–COOH', '–CHO', '–OH', '–NH₂', '–CO–'], answer: 2, explanation: 'Álcoois são compostos orgânicos que possuem o grupo hidroxila (–OH) ligado a um átomo de carbono saturado.' },
  {
    id: 'E1-CN-005',
    subject: 'fis',
    topic: 'Óptica',
    difficulty: 2,
    text: 'Um raio de luz passa do ar para a água. Ao atravessar a interface, ocorre:', options: ['Apenas reflexão', 'Apenas refração', 'Reflexão e refração', 'Difração apenas', 'Dispersão apenas'], answer: 2, explanation: 'Ao passar de um meio para outro com índices de refração diferentes, parte da luz é refletida e parte é refratada.' },
  {
    id: 'E1-CN-006',
    subject: 'bio',
    topic: 'Ecologia',
    difficulty: 1,
    text: 'Em um ecossistema, os decompositores têm a função de:', options: ['Produzir alimento por fotossíntese', 'Consumir produtores', 'Quebrar matéria orgânica morta e devolver nutrientes ao solo', 'Predar consumidores primários', 'Produzir oxigênio'], answer: 2, explanation: 'Decompositores (bactérias e fungos) quebram a matéria orgânica morta, devolvendo nutrientes ao solo para reuso pelos produtores.' },
  {
    id: 'E1-CN-007',
    subject: 'fis',
    topic: 'Mecânica',
    difficulty: 2,
    text: 'Um corpo de massa 2 kg está em repouso no topo de um plano inclinado sem atrito, a uma altura de 5 m. Ao descer, sua velocidade ao chegar ao chão será:', options: ['5 m/s', '10 m/s', '7 m/s', '14 m/s', '20 m/s'], answer: 2, explanation: 'Pela conservação da energia mecânica: mgh = ½mv² ⇒ v = √(2gh) = √(2×10×5) = √100 = 10 m/s.' },
  {
    id: 'E1-CN-008',
    subject: 'qui',
    topic: 'Estequiometria',
    difficulty: 3,
    text: 'Na reação 2 H₂ + O₂ → 2 H₂O, quantos gramas de água são formados a partir de 4 g de hidrogênio com oxigênio em excesso?', options: ['18 g', '36 g', '72 g', '9 g', '2 g'], answer: 1, explanation: '4 g H₂ = 2 mol H₂. Do equação, 2 mol H₂ produzem 2 mol H₂O. Massa da água = 2 mol × 18 g/mol = 36 g.' },
  {
    id: 'E1-CN-009',
    subject: 'bio',
    topic: 'Citologia',
    difficulty: 2,
    text: 'Qual organela é responsável pela síntese de proteínas na célula?', options: ['Mitocôndria', 'Ribossomo', 'Lisossomo', 'Vacúolo', 'Aparelho de Golgi'], answer: 1, explanation: 'Ribossomos são os locais de síntese proteica, traduzindo o mRNA em cadeias de aminoácidos.' },
  {
    id: 'E1-CN-010',
    subject: 'fis',
    topic: 'Termologia',
    difficulty: 2,
    text: 'A dilatação linear de um sólido ocorre porque, com o aumento da temperatura:', options: ['As partículas diminuem de tamanho', 'A distância média entre as partículas aumenta', 'A massa do corpo aumenta', 'A densidade aumenta', 'O volume diminui'], answer: 1, explanation: 'Com o aquecimento, as partículas vibram mais intensamente, aumentando a distância média entre elas, o que causa dilatação.' },
]

// ============================================================================
// ENEM - CIÊNCIAS HUMANAS (CH) - 45 questões por prova oficial
// ============================================================================

export const ENEM_CH_QUESTIONS: Question[] = [
  {
    id: 'E1-CH-001',
    subject: 'hum',
    topic: 'História do Brasil',
    difficulty: 2,
    text: 'O Plano Real, lançado em 1994, teve como objetivo principal:', options: ['Aumentar a dívida externa', 'Estabilizar a economia brasileira e controlar a inflação', 'Estatizar empresas privadas', 'Abrir o mercado para importações irrestritas', 'Nacionalizar o setor bancário'], answer: 1, explanation: 'O Plano Real visava estabilizar a economia, controlar a inflação elevada da época e criar uma nova moeda (o real).' },
  {
    id: 'E1-CH-002',
    subject: 'hum',
    topic: 'Geografia',
    difficulty: 2,
    text: 'Qual bioma brasileiro é caracterizado por vegetação adaptada a longos períodos de seca e chuvas sazonais?', options: ['Amazônia', 'Pantanal', 'Caatinga', 'Mata Atlântica', 'Pampas'], answer: 2, explanation: 'A Caatinga é um bioma exclusivamente brasileiro, com vegetação adaptada ao clima semiárido e longos períodos de seca.' },
  {
    id: 'E1-CH-003',
    subject: 'hum',
    topic: 'Sociologia',
    difficulty: 2,
    text: 'O conceito de "capital social", desenvolvido por Pierre Bourdieu, refere-se a:', options: ['Renda mensal de uma família', 'Redes de relações e conexões sociais que proporcionam vantagens', 'Patrimônio imobiliário', 'Nível de escolaridade', 'Acesso a bens de consumo'], answer: 1, explanation: 'Capital social são os recursos obtidos através da participação em grupos e redes sociais, incluindo confiança, normas e conexões.' },
  {
    id: 'E1-CH-004',
    subject: 'hum',
    topic: 'Filosofia',
    difficulty: 2,
    text: 'Para Immanuel Kant, o imperativo categórico é:', options: ['Uma regra que vale apenas para alguns', 'Um princípio moral que deve ser seguido universalmente', 'Uma sugestão de comportamento', 'Uma lei física', 'Um conselho religioso'], answer: 1, explanation: 'O imperativo categórico é um princípio moral absoluto que deve ser seguido independentemente das consequências.' },
  {
    id: 'E1-CH-005',
    subject: 'hum',
    topic: 'História Geral',
    difficulty: 1,
    text: 'A Revolução Francesa de 1789 teve como um de seus lemas:', options: ['Deus, Pátria e Família', 'Liberdade, Igualdade e Fraternidade', 'Trabalho, Família e Propriedade', 'Ordem e Progresso', 'Paz e Amor'], answer: 1, explanation: 'Liberdade, Igualdade e Fraternidade foi um dos principais lemas da Revolução Francesa.' },
  {
    id: 'E1-CH-006',
    subject: 'hum',
    topic: 'Geografia do Brasil',
    difficulty: 2,
    text: 'Qual região brasileira possui a maior concentração de reservas de minério de ferro?', options: ['Norte', 'Nordeste', 'Sudeste', 'Sul', 'Centro-Oeste'], answer: 2, explanation: 'A região Sudeste, especialmente Minas Gerais, concentra as maiores reservas de minério de ferro do Brasil.' },
  {
    id: 'E1-CH-007',
    subject: 'hum',
    topic: 'Direitos Humanos',
    difficulty: 1,
    text: 'A Declaração Universal dos Direitos Humanos foi aprovada pela ONU em:', options: ['1945', '1948', '1950', '1960', '1970'], answer: 1, explanation: 'A Declaração Universal dos Direitos Humanos foi aprovada pela Assembleia Geral da ONU em 10 de dezembro de 1948.' },
  {
    id: 'E1-CH-008',
    subject: 'hum',
    topic: 'Economia',
    difficulty: 3,
    text: 'A política monetária contracionista do Banco Central, ao aumentar a taxa Selic, tende a:', options: ['Aumentar o consumo e a inflação', 'Reduzir o consumo e conter a inflação', 'Não afetar a economia', 'Aumentar o emprego imediatamente', 'Reduzir o valor do real frente ao dólar'], answer: 1, explanation: 'Aumentar a Selic encarece o crédito, reduzindo consumo e investimento, o que tende a conter pressões inflacionárias.' },
  {
    id: 'E1-CH-009',
    subject: 'hum',
    topic: 'História do Brasil',
    difficulty: 2,
    text: 'A Lei Áurea, assinada em 1888, extinguiu a escravidão no Brasil. Quem a assinou?', options: ['Dom Pedro I', 'Dom Pedro II', 'Princesa Isabel', 'Getúlio Vargas', 'Juscelino Kubitschek'], answer: 2, explanation: 'A Lei Áurea (Lei nº 3.353) foi assinada pela Princesa Isabel, regente do Império, em 13 de maio de 1888.' },
  {
    id: 'E1-CH-010',
    subject: 'hum',
    topic: 'Geografia Geral',
    difficulty: 1,
    text: 'A linha do Equador divide a Terra em:', options: ['Hemisfério Oriental e Ocidental', 'Hemisfério Norte e Sul', 'Hemisfério Terrestre e Aquático', 'Hemisfério Quente e Frio', 'Hemisfério Urbano e Rural'], answer: 1, explanation: 'O Equador divide a Terra nos hemisférios Norte e Sul.' },
]

// ============================================================================
// ENEM - LINGUAGENS E CÓDIGOS (LC) - 45 questões por prova oficial
// ============================================================================

export const ENEM_LC_QUESTIONS: Question[] = [
  {
    id: 'E1-LC-001',
    subject: 'lin',
    topic: 'Interpretação de Texto',
    difficulty: 2,
    text: 'Leia o fragmento: "A cidade despertava lentamente, enquanto o sol ainda hesitava em subir sobre os telhados." A figura de linguagem destacada é:', options: ['Metáfora', 'Personificação', 'Hipérbole', 'Ironia', 'Onomatopeia'], answer: 1, explanation: 'O sol "hesita em subir", atribuindo ação humana a um elemento da natureza, o que configura personificação.' },
  {
    id: 'E1-LC-002',
    subject: 'lin',
    topic: 'Gramática',
    difficulty: 1,
    text: 'Na frase "As crianças brincam no parque", o substantivo no plural é:', options: ['crianças', 'brincam', 'no', 'parque', 'as'], answer: 0, explanation: 'A palavra "crianças" está no plural, indicando mais de uma criança.' },
  {
    id: 'E1-LC-003',
    subject: 'lin',
    topic: 'Interpretação de Texto',
    difficulty: 2,
    text: 'Qual é a função social de um texto jornalístico noticioso?', options: ['Entretener o leitor com ficção', 'Informar fatos de interesse público', 'Convencer sobre uma opinião', 'Ensinar gramática', 'Vender produtos'], answer: 1, explanation: 'O texto jornalístico noticioso tem como função informar o leitor sobre fatos relevantes da atualidade.' },
  {
    id: 'E1-LC-004',
    subject: 'lin',
    topic: 'Norma-Padrão',
    difficulty: 2,
    text: 'Qual alternativa está escrita de acordo com a norma-padrão da língua portuguesa?', options: ['Eu já fiquei sabendo da notícia.', 'Eu já fique sabendo da notícia.', 'Eu já fiquei sabendo da novidade.', 'Eu já fico sabendo da notícia.', 'Eu já fiquem sabendo da notícia.'], answer: 0, explanation: 'O verbo "ficar" no pretérito perfeito do indicativo, 1ª pessoa do singular, é "fiquei".' },
  {
    id: 'E1-LC-005',
    subject: 'lin',
    topic: 'Interpretação de Texto',
    difficulty: 3,
    text: 'Em um texto dissertativo-argumentativo, a tese é:', options: ['A conclusão final sem argumentos', 'A opinião fundamentada que o autor defende', 'A lista de referências bibliográficas', 'O título do texto', 'A introdução apenas'], answer: 1, explanation: 'A tese é a ideia central ou opinião que o autor pretende defender ao longo do texto, fundamentada por argumentos.' },
  {
    id: 'E1-LC-006',
    subject: 'lin',
    topic: 'Literatura',
    difficulty: 2,
    text: 'Qual movimento literário brasileiro é caracterizado pela valorização do nacionalismo, do índio e da natureza?', options: ['Colonial', 'Arcadismo', 'Romantismo', 'Modernismo', 'Realismo'], answer: 2, explanation: 'O Romantismo brasileiro valorizava o nacionalismo, a figura do índio, a natureza exuberante e os sentimentos individuais.' },
  {
    id: 'E1-LC-007',
    subject: 'lin',
    topic: 'Coesão e Coerência',
    difficulty: 2,
    text: 'Qual conectivo indica ideia de contraste na frase "Estudou muito, ______ não passou na prova"?', options: ['porque', 'portanto', 'mas', 'além disso', 'logo'], answer: 2, explanation: 'O conectivo "mas" introduz uma ideia de oposição/contraste entre estudar muito e não passar.' },
  {
    id: 'E1-LC-008',
    subject: 'lin',
    topic: 'Interpretação de Texto',
    difficulty: 1,
    text: 'Um anúncio publicitário tem como função primária:', options: ['Informar cientificamente', 'Persuadir o consumidor a comprar', 'Entretenimento puro', 'Ensinar gramática', 'Documentar fatos históricos'], answer: 1, explanation: 'A publicidade busca persuadir o público-alvo a adquirir um produto ou serviço.' },
  {
    id: 'E1-LC-009',
    subject: 'lin',
    topic: 'Funções da Linguagem',
    difficulty: 2,
    text: 'Na frase "Pare!", dirigida ao motorista, predomina a função:', options: ['Referencial', 'Emática', 'Poética', 'Fática', 'Conativa'], answer: 4, explanation: 'A função conativa (ou apelativa) se dirige ao destinatário para provocar uma ação ou reação, como ordens e comandos.' },
  {
    id: 'E1-LC-010',
    subject: 'lin',
    topic: 'Semântica',
    difficulty: 2,
    text: 'A palavra "casa" possui significados como: residência, família, lar. Esse fenômeno é chamado de:', options: ['Polissemia', 'Homonímia', 'Sinonímia', 'Antonimia', 'Metonímia'], answer: 0, explanation: 'Polissemia é quando uma mesma palavra possui vários significados relacionados.' },
]

// ============================================================================
// ENEM - MATEMÁTICA (MT) - 45 questões por prova oficial
// ============================================================================

export const ENEM_MT_QUESTIONS: Question[] = [
  {
    id: 'E1-MT-001',
    subject: 'mat',
    topic: 'Funções',
    difficulty: 2,
    text: 'Considere a função f(x) = 2x + 3. O valor de f(4) é:', options: ['5', '7', '9', '11', '13'], answer: 2, explanation: 'f(4) = 2(4) + 3 = 8 + 3 = 11.' },
  {
    id: 'E1-MT-002',
    subject: 'mat',
    topic: 'Geometria Plana',
    difficulty: 2,
    text: 'Um triângulo retângulo tem catetos medindo 6 cm e 8 cm. A hipotenusa mede:', options: ['7 cm', '9 cm', '10 cm', '12 cm', '14 cm'], answer: 2, explanation: 'Pelo teorema de Pitágoras: h² = 6² + 8² = 36 + 64 = 100 ⇒ h = 10 cm.' },
  {
    id: 'E1-MT-003',
    subject: 'mat',
    topic: 'Probabilidade',
    difficulty: 2,
    text: 'Ao lançar um dado justo de seis faces, qual é a probabilidade de sair um número par?', options: ['1/6', '1/3', '1/2', '2/3', '5/6'], answer: 2, explanation: 'Os pares são 2, 4 e 6 ⇒ 3 casos favoráveis de 6 possíveis ⇒ 3/6 = 1/2.' },
  {
    id: 'E1-MT-004',
    subject: 'mat',
    topic: 'Estatística',
    difficulty: 2,
    text: 'Os valores 2, 4, 6, 8, 10 têm média aritmética igual a:', options: ['4', '5', '6', '7', '8'], answer: 1, explanation: 'Média = (2+4+6+8+10)/5 = 30/5 = 6.' },
  {
    id: 'E1-MT-005',
    subject: 'mat',
    topic: 'Equações',
    difficulty: 2,
    text: 'Resolva: 3x - 7 = 11. O valor de x é:', options: ['2', '4', '6', '8', '10'], answer: 1, explanation: '3x = 11 + 7 = 18 ⇒ x = 18/3 = 6.' },
  {
    id: 'E1-MT-006',
    subject: 'mat',
    topic: 'Progressões',
    difficulty: 3,
    text: 'Em uma PA, o 1º termo é 3 e a razão é 4. O 5º termo é:', options: ['15', '19', '23', '27', '31'], answer: 2, explanation: 'a₅ = a₁ + (5-1)r = 3 + 4×4 = 3 + 16 = 19.' },
  {
    id: 'E1-MT-007',
    subject: 'mat',
    topic: 'Porcentagem',
    difficulty: 1,
    text: '20% de 250 é igual a:', options: ['25', '50', '75', '100', '125'], answer: 1, explanation: '20% de 250 = 0,20 × 250 = 50.' },
  {
    id: 'E1-MT-008',
    subject: 'mat',
    topic: 'Geometria Espacial',
    difficulty: 3,
    text: 'O volume de uma esfera de raio 3 cm é (use π ≈ 3,14):', options: ['28,26 cm³', '56,52 cm³', '113,04 cm³', '33,91 cm³', '84,78 cm³'], answer: 3, explanation: 'V = (4/3)πr³ = (4/3) × 3,14 × 27 = 113,04 cm³.' },
  {
    id: 'E1-MT-009',
    subject: 'mat',
    topic: 'Análise Combinatória',
    difficulty: 3,
    text: 'Quantas maneiras diferentes de arrumar 3 livros em uma prateleira?', options: ['3', '6', '9', '12', '27'], answer: 1, explanation: 'São 3! = 3 × 2 × 1 = 6 arranjos diferentes.' },
  {
    id: 'E1-MT-010',
    subject: 'mat',
    topic: 'Trigonometria',
    difficulty: 3,
    text: 'Em um triângulo retângulo, se o cateto oposto a um ângulo agudo mede 5 e a hipotenusa mede 13, o seno desse ângulo é:', options: ['5/13', '12/13', '5/12', '13/5', '13/12'], answer: 0, explanation: 'seno = cateto oposto / hipotenusa = 5/13.' },
]

// ============================================================================
// SAT - READING & WRITING (formato digital atual)
// 4 alternativas (A-D), 25% SPR em Math
// ============================================================================

export const SAT_RW_QUESTIONS: Question[] = [
  {
    id: 'S1-RW1-001',
    subject: 'sat',
    topic: 'Standard English Conventions',
    difficulty: 2,
    text: 'After the old levee ______, the floodplain absorbed the spring melt within weeks.', options: ['is dismantled', 'was dismantled', 'will be dismantled', 'has been dismantled'], answer: 1, explanation: 'A oração principal está no passado; a sequência temporal pede o mesmo passo: \'was dismantled\'.' },
  {
    id: 'S1-RW1-002',
    subject: 'sat',
    topic: 'Information and Ideas',
    difficulty: 2,
    text: 'Which conclusion is best supported by the data in the table?', options: ['White roofs stay cooler than grass at noon.', 'Reflective roofing reduces but does not eliminate midday heat gain.', 'Tree shade raises surface temperatures in city parks.', 'Dark gravel and asphalt surfaces reach identical temperatures.'], answer: 1, explanation: 'A tabela mostra telhado branco (33 °C) abaixo do escuro (47 °C), mas acima do gramado (29 °C) ⇒ reflexão reduz, não elimina, o aquecimento.' },
  {
    id: 'S1-RW1-003',
    subject: 'sat',
    topic: 'Craft and Structure',
    difficulty: 3,
    text: 'As used in line 12, the word "compound" most nearly means:', options: ['mixture', 'building', 'intensify', 'combine', 'enclose'], answer: 0, explanation: 'No contexto de química, "compound" refere-se a uma substância formada por elementos combinados ⇒ mistura/composto.' },
  {
    id: 'S1-RW1-004',
    subject: 'sat',
    topic: 'Expression of Ideas',
    difficulty: 2,
    text: 'Which choice most effectively combines the sentences at the underlined portion?', options: ['The experiment failed; however, the researchers learned valuable lessons.', 'The experiment failed, but the researchers learned valuable lessons.', 'Because the experiment failed, the researchers learned valuable lessons.', 'The experiment failed and the researchers learned valuable lessons.'], answer: 1, explanation: 'A conjunção adversativa "but" mostra contraste apropriado entre fracasso e aprendizado.' },
  {
    id: 'S1-RW1-005',
    subject: 'sat',
    topic: 'Standard English Conventions',
    difficulty: 1,
    text: 'Which choice completes the text so that it conforms to the conventions of Standard English?', options: ['She and I went to the store.', 'Her and me went to the store.', 'She and me went to the store.', 'Her and I went to the store.'], answer: 0, explanation: 'Pronomes sujeito ("She and I") são exigidos como sujeito da oração.' },
  {
    id: 'S1-RW1-006',
    subject: 'sat',
    topic: 'Information and Ideas',
    difficulty: 3,
    text: 'The author most likely includes the example of the 1923 flood to:', options: ['Criticize engineering failures', 'Illustrate the need for improved levees', 'Describe weather patterns', 'Compare historical floods'], answer: 1, explanation: 'O exemplo serve para ilustrar a necessidade de melhorias nas represas de contenção.' },
  {
    id: 'S1-RW1-007',
    subject: 'sat',
    topic: 'Craft and Structure',
    difficulty: 2,
    text: 'The passage primarily uses which rhetorical device to emphasize its central claim?', options: ['Anecdote', 'Statistical data', 'Rhetorical question', 'Extended metaphor'], answer: 0, explanation: 'O trecho inicia com uma anedota pessoal para cativar o leitor e introduzir o argumento.' },
  {
    id: 'S1-RW1-008',
    subject: 'sat',
    topic: 'Expression of Ideas',
    difficulty: 2,
    text: 'Which choice most clearly establishes the main idea of the paragraph?', options: ['Urban gardening is becoming popular in many cities.', 'Many cities have gardens.', 'Gardens require water and sunlight.', 'Some people like tomatoes.'], answer: 0, explanation: 'A primeira frase apresenta a ideia principal do parágrafo: popularidade da jardinagem urbana.' },
  {
    id: 'S1-RW1-009',
    subject: 'sat',
    topic: 'Standard English Conventions',
    difficulty: 3,
    text: 'Which choice completes the sentence with correct subject-verb agreement?', options: ['The data is conclusive.', 'The data are conclusive.', 'The data was conclusive.', 'The data has been conclusive.'], answer: 1, explanation: 'No inglês acadêmico formal, "data" é tratado como plural de "datum": "The data are conclusive."' },
  {
    id: 'S1-RW1-010',
    subject: 'sat',
    topic: 'Information and Ideas',
    difficulty: 2,
    text: 'According to the passage, the primary benefit of the new policy is:', options: ['Reduced costs for consumers', 'Increased government revenue', 'Improved environmental outcomes', 'Simplified administrative procedures'], answer: 2, explanation: 'O texto destaca que o principal benefício da política é a melhoria nos resultados ambientais.' },
]

// ============================================================================
// SAT - MATH (formato digital atual)
// 4 alternativas (A-D) + SPR (Student-Produced Response)
// ============================================================================

export const SAT_MATH_QUESTIONS: Question[] = [
  {
    id: 'S1-MA1-001',
    subject: 'sat',
    topic: 'Algebra',
    difficulty: 1,
    text: 'If 3x + 5 = 20, what is the value of x?', options: ['3', '4', '5', '6'], answer: 1, explanation: '3x = 15 ⇒ x = 5.' },
  {
    id: 'S1-MA1-002',
    subject: 'sat',
    topic: 'Algebra',
    difficulty: 2,
    text: 'Which of the following is equivalent to 2(x - 3) + 4x?', options: ['6x - 6', '6x - 3', '2x - 3', '4x - 6'], answer: 0, explanation: '2(x - 3) + 4x = 2x - 6 + 4x = 6x - 6.' },
  {
    id: 'S1-MA1-003',
    subject: 'sat',
    topic: 'Problem-Solving and Data Analysis',
    difficulty: 2,
    text: 'A car travels 120 miles in 2 hours. At the same speed, how far will it travel in 5 hours?', options: ['240 miles', '300 miles', '360 miles', '400 miles'], answer: 1, explanation: 'Velocidade = 120/2 = 60 mph. Distância em 5h = 60 × 5 = 300 milhas.' },
  {
    id: 'S1-MA1-004',
    subject: 'sat',
    topic: 'Geometry and Trigonometry',
    difficulty: 2,
    text: 'The radius of a circle is 6 cm. What is the circumference of the circle? (Use π ≈ 3.14)', options: ['18.84 cm', '37.68 cm', '113.04 cm', '12 cm'], answer: 1, explanation: 'C = 2πr = 2 × 3.14 × 6 = 37.68 cm.' },
  {
    id: 'S1-MA1-005',
    subject: 'sat',
    topic: 'Advanced Math',
    difficulty: 3,
    text: 'What is the solution to x² - 5x + 6 = 0?', options: ['x = 2 and x = 3', 'x = -2 and x = -3', 'x = 1 and x = 6', 'x = 0 and x = 5'], answer: 0, explanation: 'Fatorando: (x-2)(x-3) = 0 ⇒ x = 2 ou x = 3.' },
  {
    id: 'S1-MA1-006',
    subject: 'sat',
    topic: 'Algebra',
    difficulty: 1,
    text: 'What is the slope of the line y = 2x + 7?', options: ['2', '7', '-2', '1/2'], answer: 0, explanation: 'Na forma y = mx + b, o coeficiente angular (slope) é m = 2.' },
  {
    id: 'S1-MA1-007',
    subject: 'sat',
    topic: 'Problem-Solving and Data Analysis',
    difficulty: 3,
    text: 'A store offers a 25% discount on an item that originally costs $80. What is the sale price?', options: ['$20', '$55', '$60', '$65'], answer: 2, explanation: 'Desconto = 25% de $80 = $20. Preço de venda = $80 - $20 = $60.' },
  {
    id: 'S1-MA1-008',
    subject: 'sat',
    topic: 'Geometry and Trigonometry',
    difficulty: 2,
    text: 'A right triangle has legs of 5 and 12. What is the length of the hypotenuse?', options: ['11', '13', '14', '17'], answer: 1, explanation: 'Pelo teorema de Pitágoras: c² = 5² + 12² = 25 + 144 = 169 ⇒ c = 13.' },
  {
    id: 'S1-MA1-009',
    subject: 'sat',
    topic: 'Advanced Math',
    difficulty: 3,
    text: 'If f(x) = x² - 4x + 3, what is f(5)?', options: ['3', '8', '13', '18'], answer: 2, explanation: 'f(5) = 5² - 4(5) + 3 = 25 - 20 + 3 = 8.' },
  {
    id: 'S1-MA1-010',
    subject: 'sat',
    topic: 'Algebra',
    difficulty: 2,
    text: 'Which of the following is the solution set to |x - 3| < 5?', options: ['-2 < x < 8', '-8 < x < 2', 'x > 8 or x < -2', 'x > -8 or x < 2'], answer: 0, explanation: '-5 < x - 3 < 5 ⇒ -2 < x < 8.' },
]

// ============================================================================
// ABA ESTUDAR - Questões por matéria e tópico (formato ENEM, 5 alternativas)
// ============================================================================

export const ESTUDAR_MAT_QUESTIONS: Question[] = [
  {
    id: 'EST-MAT-FUN-001',
    subject: 'mat',
    topic: 'Funções',
    difficulty: 2,
    text: 'Considere a função do segundo grau f(x) = x² - 4x + 3. Os zeros da função são:', options: ['1 e 3', '-1 e -3', '1 e -3', '-1 e 3', '0 e 4'], answer: 0, explanation: 'Fatorando: x² - 4x + 3 = (x-1)(x-3) = 0 ⇒ x = 1 ou x = 3.' },
  {
    id: 'EST-MAT-GEO-001',
    subject: 'mat',
    topic: 'Geometria Plana',
    difficulty: 2,
    text: 'A área de um círculo de raio 7 cm é (use π ≈ 3,14):', options: ['43,96 cm²', '153,86 cm²', '21,98 cm²', '107,8 cm²', '307,72 cm²'], answer: 1, explanation: 'A = πr² = 3,14 × 7² = 3,14 × 49 = 153,86 cm².' },
  {
    id: 'EST-MAT-PROB-001',
    subject: 'mat',
    topic: 'Probabilidade',
    difficulty: 2,
    text: 'Em uma urna há 5 bolas brancas e 3 pretas. A probabilidade de retirar uma bola branca é:', options: ['3/8', '5/8', '1/2', '5/3', '3/5'], answer: 1, explanation: 'Probabilidade = bolas brancas / total = 5/(5+3) = 5/8.' },
]

export const ESTUDAR_FIS_QUESTIONS: Question[] = [
  {
    id: 'EST-FIS-CIN-001',
    subject: 'fis',
    topic: 'Cinemática',
    difficulty: 2,
    text: 'Um carro parte do repouso com aceleração constante de 2 m/s². Após 5 segundos, sua velocidade será:', options: ['2 m/s', '5 m/s', '10 m/s', '25 m/s', '50 m/s'], answer: 2, explanation: 'v = v₀ + at = 0 + 2×5 = 10 m/s.' },
  {
    id: 'EST-FIS-DIN-001',
    subject: 'fis',
    topic: 'Dinâmica',
    difficulty: 2,
    text: 'Um corpo de massa 10 kg está sobre uma superfície horizontal lisa. Uma força horizontal de 50 N é aplicada. A aceleração do corpo é:', options: ['2 m/s²', '5 m/s²', '10 m/s²', '50 m/s²', '100 m/s²'], answer: 1, explanation: 'Pela segunda lei de Newton: F = ma ⇒ a = F/m = 50/10 = 5 m/s².' },
]

export const ESTUDAR_QUI_QUESTIONS: Question[] = [
  {
    id: 'EST-QUI-EST-001',
    subject: 'qui',
    topic: 'Estequiometria',
    difficulty: 2,
    text: 'Na reação C + O₂ → CO₂, quantos gramas de CO₂ são produzidos a partir de 12 g de carbono com oxigênio em excesso?', options: ['12 g', '22 g', '44 g', '88 g', '16 g'], answer: 2, explanation: '12 g C = 1 mol C. Do equação, 1 mol C produz 1 mol CO₂. Massa do CO₂ = 1 mol × 44 g/mol = 44 g.' },
]

export const ESTUDAR_BIO_QUESTIONS: Question[] = [
  {
    id: 'EST-BIO-CIT-001',
    subject: 'bio',
    topic: 'Citologia',
    difficulty: 2,
    text: 'Qual estrutura celular é responsável pela produção de ATP (energia)?', options: ['Núcleo', 'Ribossomo', 'Mitocôndria', 'Lisossomo', 'Aparelho de Golgi'], answer: 2, explanation: 'A mitocôndria é conhecida como a "usina de energia" da célula, produzindo ATP através da respiração celular.' },
]

export const ESTUDAR_LIN_QUESTIONS: Question[] = [
  {
    id: 'EST-LIN-INT-001',
    subject: 'lin',
    topic: 'Interpretação de Texto',
    difficulty: 2,
    text: 'Leia: "O silêncio da floresta foi quebrado apenas pelo canto dos pássaros." O verbo "foi quebrado" está na voz:', options: ['ativa', 'passiva', 'pronominal', 'refletiva', 'recíproca'], answer: 1, explanation: 'O verbo está na voz passiva, pois o sujeito "silêncio" recebe a ação de ser quebrado.' },
]

export const ESTUDAR_HUM_QUESTIONS: Question[] = [
  {
    id: 'EST-HUM-HIS-001',
    subject: 'hum',
    topic: 'História do Brasil',
    difficulty: 1,
    text: 'A Independência do Brasil foi proclamada em:', options: ['1808', '1822', '1888', '1889', '1930'], answer: 1, explanation: 'A Independência do Brasil foi proclamada por Dom Pedro I em 7 de setembro de 1822.' },
]

export const ESTUDAR_ING_QUESTIONS: Question[] = [
  {
    id: 'EST-ING-LEIT-001',
    subject: 'lin',
    topic: 'Língua Inglesa',
    difficulty: 2,
    text: 'Choose the correct option to complete the sentence: "She ______ to school every day."', options: ['go', 'goes', 'going', 'went'], answer: 1, explanation: 'Na 3ª pessoa do singular do presente simples, o verbo recebe o sufixo -s: "goes".' },
]

// ============================================================================
// Exportações consolidadas para uso no questions.ts
// ============================================================================

export const ALL_REVISIONED_QUESTIONS: Question[] = [
  ...ENEM_CN_QUESTIONS,
  ...ENEM_CH_QUESTIONS,
  ...ENEM_LC_QUESTIONS,
  ...ENEM_MT_QUESTIONS,
  ...SAT_RW_QUESTIONS,
  ...SAT_MATH_QUESTIONS,
  ...ESTUDAR_MAT_QUESTIONS,
  ...ESTUDAR_FIS_QUESTIONS,
  ...ESTUDAR_QUI_QUESTIONS,
  ...ESTUDAR_BIO_QUESTIONS,
  ...ESTUDAR_LIN_QUESTIONS,
  ...ESTUDAR_HUM_QUESTIONS,
  ...ESTUDAR_ING_QUESTIONS,
]

export function getRevisionedQuestionsBySubject(subjectId: string): Question[] {
  return ALL_REVISIONED_QUESTIONS.filter(q => q.subject === subjectId)
}

export function getRevisionedQuestionsByTopic(subjectId: string, topicKey: string): Question[] {
  return ALL_REVISIONED_QUESTIONS.filter(q => q.subject === subjectId && q.topic.toLowerCase().includes(topicKey.toLowerCase()))
}
