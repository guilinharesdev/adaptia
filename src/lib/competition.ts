import type { Medal } from './user-data'

export interface CompetitionProgress {
  xp: number
  level: number
  rank: number | null
  rankTotal: number
  streak: number
  bestStreak: number
  medals: Medal[]
}

export interface LeaderboardEntry {
  pos: number
  name: string
  avatar: string
  xp: number
  level: number
  questions: number
  accuracy: number
  isMe: boolean
}

export interface Leaderboard {
  ranking: LeaderboardEntry[]
  total: number
  me_pos: number | null
  xpHistory?: Array<{ date: string; xp: number }>
}

export type RankingPeriod = 'all' | 'week' | 'month'
