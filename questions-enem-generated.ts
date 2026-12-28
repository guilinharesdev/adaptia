/**
 * AdaptIA - Questões ENEM Oficiais (ingestão automática via API enem.dev)
 * Fonte: https://api.enem.dev/v1 (enem.dev API)
 * Licença: GPL-2.0 | Domínio público (Art. 8º, Lei 9.610/98)
 * Gerado automaticamente - NÃO EDITAR MANUALMENTE
 */

import type { Question } from './questions-adaptia'

// ============================================================================
// Export consolidado - Todas as questões ENEM
// ============================================================================
export const ALL_ENEM_QUESTIONS: Question[] = [
];

// Helper: retornar questões ENEM por área
export function getEnemQuestionsByArea(area: 'LC' | 'CH' | 'CN' | 'MT'): Question[] {
  const map: Record<string, Question[]> = {
    LC: ENEM_LC_QUESTIONS,
    CH: ENEM_CH_QUESTIONS,
    CN: ENEM_CN_QUESTIONS,
    MT: ENEM_MT_QUESTIONS,
  };
  return map[area] || [];
}

// Helper: retornar todas as questões ENEM
export function getAllEnemQuestions(): Question[] {
  return [...ENEM_LC_QUESTIONS, ...ENEM_CH_QUESTIONS, ...ENEM_CN_QUESTIONS, ...ENEM_MT_QUESTIONS];
}

// Resumo: 0 questões totais | LC: 0 | CH: 0 | CN: 0 | MT: 0