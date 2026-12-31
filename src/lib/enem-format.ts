export const ENEM_AREA_NAMES = {
  LC: 'Linguagens',
  CH: 'Ciências Humanas',
  CN: 'Ciências da Natureza',
  MT: 'Matemática',
} as const

export type EnemLanguage = 'ingles' | 'espanhol'

export type EnemArea = keyof typeof ENEM_AREA_NAMES

export const ENEM_FORMATS = {
  day1: { label: 'Dia 1', areas: ['LC', 'CH'], minutes: 330, essay: true },
  day2: { label: 'Dia 2', areas: ['CN', 'MT'], minutes: 300, essay: false },
  LC: { label: ENEM_AREA_NAMES.LC, areas: ['LC'], minutes: 150, essay: false },
  CH: { label: ENEM_AREA_NAMES.CH, areas: ['CH'], minutes: 150, essay: false },
  CN: { label: ENEM_AREA_NAMES.CN, areas: ['CN'], minutes: 150, essay: false },
  MT: { label: ENEM_AREA_NAMES.MT, areas: ['MT'], minutes: 150, essay: false },
  full: { label: 'Prova completa', areas: ['LC', 'CH', 'CN', 'MT'], minutes: 630, essay: true },
} as const satisfies Record<string, { label: string; areas: readonly EnemArea[]; minutes: number; essay: boolean }>

export type EnemFormat = keyof typeof ENEM_FORMATS
export const QUESTIONS_PER_ENEM_AREA = 45

export function enemDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}
