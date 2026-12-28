/**
 * AdaptIA - Banco de Questões Completo (CONSOLIDADO)
 *
 * Este arquivo consolida:
 *  - ABA ESTUDAR: Questões revisadas por matéria/tópico (Matemática, Física, Química,
 *    Biologia, Linguagens, Humanas, Inglês, Espanhol)
 *  - SIMULADO ENEM: 1.868 questões oficiais do INEP (2009-2023) via desafio_enem GitHub
 *    - LC: Linguagens e Códigos (479 questões)
 *    - CH: Ciências Humanas (569 questões)
 *    - CN: Ciências da Natureza (404 questões)
 *    - MT: Matemática (416 questões)
 *  - SIMULADO SAT: 3.770 questões oficiais do College Board via sat-question-bank GitHub
 *    - RW: Reading & Writing (1.845 questões)
 *    - MA: Math (1.925 questões)
 *
 * FORMATO: id, subject, topic, difficulty (1-3), text, options[], answer (0-based), explanation
 *
 * Fontes:
 *  - ENEM: https://github.com/Alexsantossp71/desafio_enem (domínio público, Art. 8º, Lei 9.610/98)
 *  - SAT:  https://github.com/developerstoicedu-lang/sat-question-bank (College Board)
 */

import type { Question } from './questions-adaptia'

// ============================================================================
// IMPORTAÇÕES DAS QUESTÕES OFICIAIS GERADAS
// ============================================================================

// ENEM oficial (1.868 questões)
import {
  ENEM_LC_QUESTIONS,
  ENEM_CH_QUESTIONS,
  ENEM_CN_QUESTIONS,
  ENEM_MT_QUESTIONS,
  getEnemQuestionsByArea as _getEnemQuestionsByArea,
  getAllEnemQuestions as _getAllEnemQuestions,
} from './questions-enem-generated';

// SAT oficial (3.770 questões)
import {
  SAT_RW_QUESTIONS,
  SAT_MATH_QUESTIONS,
  getSatQuestionsBySection as _getSatQuestionsBySection,
  getAllSatQuestions as _getAllSatQuestions,
} from './questions-sat-generated';

// Re-exportar para uso externo
export {
  ENEM_LC_QUESTIONS,
  ENEM_CH_QUESTIONS,
  ENEM_CN_QUESTIONS,
  ENEM_MT_QUESTIONS,
  SAT_RW_QUESTIONS,
  SAT_MATH_QUESTIONS,
};

// ============================================================================
// ABA ESTUDAR - Questões revisadas por matéria e tópico
// ============================================================================

import {
  ESTUDAR_MAT_QUESTIONS, ESTUDAR_FIS_QUESTIONS, ESTUDAR_QUI_QUESTIONS,
  ESTUDAR_BIO_QUESTIONS, ESTUDAR_LIN_QUESTIONS, ESTUDAR_HUM_QUESTIONS,
} from './questions-study'
export {
  ESTUDAR_MAT_QUESTIONS, ESTUDAR_FIS_QUESTIONS, ESTUDAR_QUI_QUESTIONS,
  ESTUDAR_BIO_QUESTIONS, ESTUDAR_LIN_QUESTIONS, ESTUDAR_HUM_QUESTIONS,
}

// ============================================================================
// EXPORTS CONSOLIDADOS
// ============================================================================

// Estudar - todos os subjects
export const ALL_ESTUDAR_QUESTIONS: Question[] = [
  ...ESTUDAR_MAT_QUESTIONS,
  ...ESTUDAR_FIS_QUESTIONS,
  ...ESTUDAR_QUI_QUESTIONS,
  ...ESTUDAR_BIO_QUESTIONS,
  ...ESTUDAR_LIN_QUESTIONS,
  ...ESTUDAR_HUM_QUESTIONS,
]

// ENEM - simulado completo (4 áreas, oficiais do INEP)
export const ALL_ENEM_QUESTIONS: Question[] = [
  ...ENEM_LC_QUESTIONS,
  ...ENEM_CH_QUESTIONS,
  ...ENEM_CN_QUESTIONS,
  ...ENEM_MT_QUESTIONS,
]

// SAT - simulado completo (oficiais do College Board)
export const ALL_SAT_QUESTIONS: Question[] = [
  ...SAT_RW_QUESTIONS,
  ...SAT_MATH_QUESTIONS,
]

// Helpers de busca
export function getEnemQuestionsByArea(area: 'LC' | 'CH' | 'CN' | 'MT'): Question[] {
  return _getEnemQuestionsByArea(area);
}

export function getAllEnemQuestions(): Question[] {
  return _getAllEnemQuestions();
}

export function getSatQuestionsBySection(section: 'RW' | 'MA'): Question[] {
  return _getSatQuestionsBySection(section);
}

export function getAllSatQuestions(): Question[] {
  return _getAllSatQuestions();
}

export function getEstudarQuestionsBySubject(subjectId: string): Question[] {
  const map: Record<string, Question[]> = {
    mat: ESTUDAR_MAT_QUESTIONS,
    fis: ESTUDAR_FIS_QUESTIONS,
    qui: ESTUDAR_QUI_QUESTIONS,
    bio: ESTUDAR_BIO_QUESTIONS,
    lin: ESTUDAR_LIN_QUESTIONS,
    hum: ESTUDAR_HUM_QUESTIONS,
  }
  return map[subjectId] || []
}

// ============================================================================
// RESUMO DE COBERTURA
// ============================================================================

/**
 * Resumo:
 * - Estudar Matemática:    ${ESTUDAR_MAT_QUESTIONS.length} questões
 * - Estudar Física:        ${ESTUDAR_FIS_QUESTIONS.length} questões
 * - Estudar Química:       ${ESTUDAR_QUI_QUESTIONS.length} questões
 * - Estudar Biologia:      ${ESTUDAR_BIO_QUESTIONS.length} questões
 * - Estudar Linguagens:    ${ESTUDAR_LIN_QUESTIONS.length} questões
 * - Estudar Humanas:       ${ESTUDAR_HUM_QUESTIONS.length} questões
 * - ENEM Linguagens (LC):  ${ENEM_LC_QUESTIONS.length} questões oficiais (suficiente para simulado 45q)
 * - ENEM Humanas (CH):     ${ENEM_CH_QUESTIONS.length} questões oficiais (suficiente para simulado 45q)
 * - ENEM Natureza (CN):    ${ENEM_CN_QUESTIONS.length} questões oficiais (suficiente para simulado 45q)
 * - ENEM Matemática (MT):  ${ENEM_MT_QUESTIONS.length} questões oficiais (suficiente para simulado 45q)
 * - SAT Reading & Writing: ${SAT_RW_QUESTIONS.length} questões oficiais (suficiente para módulo 27q)
 * - SAT Math:              ${SAT_MATH_QUESTIONS.length} questões oficiais (suficiente para módulo 22q)
 * - TOTAL:                 ${ALL_ESTUDAR_QUESTIONS.length + ALL_ENEM_QUESTIONS.length + ALL_SAT_QUESTIONS.length} questões
 */
