/**
 * AdaptIA — Teoria de Resposta ao Item (TRI / IRT)
 *
 * Implementa o modelo logístico de 3 parâmetros (3PL) usado para pontuação
 * adaptativa tanto no ENEM (Brasil) quanto no SAT Digital (College Board).
 *
 * ============================================================================
 * 1. MODELO 3PL
 * ============================================================================
 *
 *   P(θ) = c + (1 - c) / (1 + exp(-a · (θ - b)))
 *
 * Parâmetros do item:
 *   a = discriminação   (tipicamente 0.5 – 2.5; quanto maior, melhor separa
 *                        sujeitos de habilidades vizinhas)
 *   b = dificuldade     (na escala de θ, tipicamente -3 a +3; ponto de
 *                        inflexão da curva característica do item)
 *   c = acerto casual   (0 a 0.35; "pseudo-chute", tipicamente 1/n das
 *                        alternativas: 0.20 p/ ENEM (5 alt.), 0.25 p/ SAT (4 alt.))
 *
 * ============================================================================
 * 2. ENEM — como o INEP usa TRI
 * ============================================================================
 * O INEP adota o modelo de 3 parâmetros (3PL) para calibrar itens e estimar a
 * proficiência (θ) dos candidatos. A escala de proficiência do ENEM vai de 0 a
 * 1000. O INEP não divulga os parâmetros item a item nem a transformação exata
 * θ → escala pública, então usamos estimativas razoáveis documentadas abaixo.
 *
 * Transformação adotada (estimativa): escala_ENEM = 500 + 100 × θ, limitada a [0, 1000].
 *   θ = 0   → 500   (médio)
 *   θ = +1  → 600
 *   θ = -1  → 400
 *   θ = +5  → 1000  (teto)
 *   θ = -5  → 0     (piso)
 *
 * ============================================================================
 * 3. SAT — como o College Board usa IRT
 * ============================================================================
 * O SAT Digital usa IRT dentro de um modelo Multistage Adaptive Testing (MST)
 * "1-2 design": cada seção (Reading & Writing e Math) tem dois módulos; o
 * módulo 2 (de maior ou menor dificuldade) é escolhido com base no desempenho
 * no módulo 1 (estimação EAP para o roteamento). A pontuação FINAL usa MLE
 * (Newton-Raphson) sobre todos os itens respondidos nas duas etapas.
 *
 * Fonte: Digital SAT Suite of Assessments Technical Manual (College Board).
 *   - Modelo base: 3PL para itens de escolha múltipla (constante de escala D = 1).
 *   - Estimativa final: MLE por Newton-Raphson.
 *   - Equating: pré-equating (parâmetros já na mesma métrica IRT).
 *   - Escala: 200–800 por seção (total 400–1600, intervalos de 10 pts).
 *
 * Transformação adotada (estimativa): escala_SAT_seção = 500 + 100 × θ, limitada a [200, 800].
 *   θ = 0   → 500   (midpoint da seção)
 *   θ = +3  → 800   (teto da seção)
 *   θ = -3  → 200   (piso da seção)
 *
 * Observação: o College Board não publica parâmetros item a item nem a tabela
 * exata θ → scaled score (depende do equating de cada administração). Os
 * valores abaixo são estimativas razoáveis para fins didáticos/adaptativos.
 */

export interface ItemParameters {
  a: number; // discriminação (tipicamente 0.5 a 2.5)
  b: number; // dificuldade (na escala de theta, tipicamente -3 a +3)
  c: number; // probabilidade de acerto casual (0 a 0.35, típico 0.20 para 3PL)
}

export interface TriResponse {
  item: ItemParameters;
  correct: boolean;
  count?: number;
}

// ---------------------------------------------------------------------------
// Constantes numéricas
// ---------------------------------------------------------------------------

const EPS = 1e-9; // evita log(0) e divisão por zero
const THETA_MIN = -6;
const THETA_MAX = 6;
const MAX_ITER = 60;
const CONV_TOL = 1e-4;
const MAX_STEP = 1.0; // limita o passo da iteração para evitar divergência

// ---------------------------------------------------------------------------
// Hash auxiliar (determinístico, usado para derivar parâmetros realistas)
// ---------------------------------------------------------------------------

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0; // 31 * h + char, forçado a int32
  }
  return h;
}

// ---------------------------------------------------------------------------
// Função logística 3PL
// ---------------------------------------------------------------------------

/**
 * Probabilidade de acerto P(θ) para um sujeito com proficiência θ no item.
 * P(θ) = c + (1 - c) / (1 + exp(-a · (θ - b)))
 */
export function itemProbability(theta: number, item: ItemParameters): number {
  const { a, b, c } = item;
  const z = a * (theta - b);
  // expit (logístico) estável numericamente
  let d: number;
  if (z >= 0) {
    d = 1 / (1 + Math.exp(-z));
  } else {
    const ez = Math.exp(z);
    d = ez / (1 + ez);
  }
  const p = c + (1 - c) * d;
  return Math.min(Math.max(p, EPS), 1 - EPS);
}

/**
 * Função de informação do item (3PL, aproximação).
 * I(θ) = a² × P(θ) × Q(θ), com Q(θ) = 1 − P(θ).
 * Usada para seleção adaptativa (máxima informação no θ atual).
 */
export function itemInformation(theta: number, item: ItemParameters): number {
  const p = itemProbability(theta, item);
  const q = 1 - p;
  const { a } = item;
  return a * a * p * q;
}

/**
 * Derivada primeira de P(θ) w.r.t. θ:
 *   dP/dθ = (1 - c) · a · D · (1 - D), onde D é a parte logística (2PL).
 */
function dP(theta: number, item: ItemParameters): number {
  const { a, b, c } = item;
  const z = a * (theta - b);
  let d: number;
  if (z >= 0) {
    d = 1 / (1 + Math.exp(-z));
  } else {
    const ez = Math.exp(z);
    d = ez / (1 + ez);
  }
  return (1 - c) * a * d * (1 - d);
}

/**
 * Derivada segunda de P(θ) w.r.t. θ:
 *   d²P/dθ² = (1 - c) · a² · D · (1 - D) · (1 - 2D).
 */
function d2P(theta: number, item: ItemParameters): number {
  const { a, b, c } = item;
  const z = a * (theta - b);
  let d: number;
  if (z >= 0) {
    d = 1 / (1 + Math.exp(-z));
  } else {
    const ez = Math.exp(z);
    d = ez / (1 + ez);
  }
  return (1 - c) * a * a * d * (1 - d) * (1 - 2 * d);
}

/**
 * Deriva parâmetros TRI realistas a partir do id da questão, dificuldade e
 * número de alternativas. Usado porque INEP e College Board não divulgam
 * parâmetros item a item publicamente.
 *
 *   - c  ≈ 1 / nAlternativas (chute); SPR (sem alternativas) → c ≈ 0.02
 *   - b  = base pela dificuldade (1=-0.8, 2=0.0, 3=+0.8) + jitter determinístico
 *   - a  = discriminação crescente com a dificuldade + jitter determinístico
 */
export function deriveItemParameters(
  id: string,
  difficulty: number,
  numOptions: number,
): ItemParameters {
  // c: acerto casual
  let c: number;
  if (numOptions <= 1) {
    // SPR / produção de resposta: praticamente não há chute
    c = 0.02;
  } else {
    c = 1 / numOptions; // ENEM (5 alt.) → 0.20 ; SAT MC (4 alt.) → 0.25
    c = Math.min(Math.max(c, 0.10), 0.35);
  }

  // b: dificuldade centrada na dificuldade da questão, com variação determinística
  const baseB: Record<number, number> = { 1: -0.8, 2: 0.0, 3: 0.8 };
  let b = baseB[difficulty] ?? 0.0;
  const j = (Math.abs(hashCode(id)) % 1000) / 1000; // [0, 1)
  b += (j - 0.5) * 0.6; // ±0.30
  b = Math.min(Math.max(b, -3.0), 3.0);

  // a: discriminação; itens mais difíceis tendem a discriminar melhor
  let a = 0.7 + 0.35 * difficulty + 0.5 * j;
  a = Math.min(Math.max(a, 0.5), 2.5);

  return { a, b, c };
}

// ---------------------------------------------------------------------------
// Estimativa de θ por Maximum Likelihood (Newton-Raphson)
// ---------------------------------------------------------------------------
//
// Log-verossimilhança:  l(θ) = Σ [ u·ln P  +  (1−u)·ln(1−P) ]
// Escore (1ª derivada):  l'(θ) = Σ (u − P)·P′ / [P·(1−P)]
// 2ª derivada observada: l''(θ) = Σ [ (−P′² + (u−P)·P″) / (P(1−P))
//                                   − l'_item · P′ · (1−2P) / (P(1−P)) ]
//
// Atualização Newton-Raphson: θ_{k+1} = θ_k − l'(θ_k) / l''(θ_k)
//                            = θ_k + l'(θ_k) / (−l''(θ_k))
//
// Quando a informação observada não é positiva (longe do ótimo), recorre-se à
// pontuação de Fisher (informação esperada), que é sempre ≥ 0 — esta é a
// abordagem padrão e estável usada na prática (incluindo o SAT).
//
// Respostas todas certas ou todas erradas → θ tende ao infinito; limitamos a
// [THETA_MIN, THETA_MAX] e limitamos o passo por iteração.

export function estimateTheta(
  responses: TriResponse[],
  initialTheta: number = 0,
): number {
  if (!responses || responses.length === 0) {
    return clampTheta(initialTheta);
  }

  let theta = clampTheta(initialTheta);

  for (let iter = 0; iter < MAX_ITER; iter++) {
    let score = 0; // l'(θ)
    let observedInfo = 0; // -l''(θ)
    let fisherInfo = 0; // I(θ) esperado (sempre ≥ 0)

    for (const r of responses) {
      const count = r.count ?? 1;
      const p = itemProbability(theta, r.item);
      const q = 1 - p;
      const pp = dP(theta, r.item);
      const p2 = d2P(theta, r.item);
      const u = r.correct ? 1 : 0;
      const denom = p * q;

      const itemScore = ((u - p) * pp) / denom;
      score += count * itemScore;

      // l''_item observada
      const itemSecond =
        (-pp * pp + (u - p) * p2) / denom -
        (itemScore * pp * (1 - 2 * p)) / denom;
      observedInfo -= count * itemSecond;

      // informação de Fisher do item (esperada)
      fisherInfo += count * (pp * pp) / denom;
    }

    // Newton-Raphson usa a informação observada; se não for positiva, usa Fisher.
    const info = Math.abs(observedInfo) > EPS ? observedInfo : fisherInfo;
    if (info < EPS) {
      break; // sem informação suficiente para se mover
    }

    let step = score / info;
    step = Math.min(Math.max(step, -MAX_STEP), MAX_STEP);
    const nextTheta = theta + step;

    if (Math.abs(step) < CONV_TOL) {
      theta = clampTheta(nextTheta);
      break;
    }

    theta = clampTheta(nextTheta);
  }

  return clampTheta(theta);
}

function clampTheta(t: number): number {
  return Math.min(Math.max(t, THETA_MIN), THETA_MAX);
}

// ---------------------------------------------------------------------------
// Conversões θ → escala oficial
// ---------------------------------------------------------------------------

/**
 * Converte θ para a escala de proficiência ENEM (0 a 1000).
 * Estimativa: ENEM = 500 + 100 × θ, limitada a [0, 1000].
 */
export function thetaToEnemScale(theta: number): number {
  return Math.round(clampScale(500 + 100 * theta, 0, 1000));
}

/**
 * Converte θ para a escala de uma seção do SAT (200 a 800).
 * Estimativa: SAT_seção = 500 + 100 × θ, limitada a [200, 800].
 * O parâmetro `section` ('RW' | 'MA') é mantido para futura diferenciação de
 * equating por seção; ambas usam a mesma transformação linear (200–800 cada),
 * totalizando 400–1600.
 */
export function thetaToSatScale(theta: number, section: 'RW' | 'MA'): number {
  void section; // reservado para equating específico por seção no futuro
  return Math.round(clampScale(500 + 100 * theta, 200, 800));
}

function clampScale(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// ---------------------------------------------------------------------------
// Seleção adaptativa do próximo item
// ---------------------------------------------------------------------------

/**
 * Seleciona o próximo item em modo adaptativo.
 *   - 'maxInformation': item com maior I(θ) no θ atual (máxima precisão).
 *   - 'minDistance': item com menor |θ − b| (dificuldade mais próxima do sujeito).
 */
export function selectNextItem(
  candidates: ItemParameters[],
  theta: number,
  strategy: 'maxInformation' | 'minDistance' = 'maxInformation',
): ItemParameters | null {
  if (!candidates || candidates.length === 0) {
    return null;
  }

  let best: ItemParameters | null = null;
  let bestScore = -Infinity;

  for (const item of candidates) {
    let score: number;
    if (strategy === 'maxInformation') {
      score = itemInformation(theta, item); // quanto maior, melhor
    } else {
      score = -Math.abs(theta - item.b); // menor distância → score maior
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best;
}
