import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function iconTint(color = 'var(--accent-blue)') {
  return {
    backgroundColor: `color-mix(in srgb, ${color} 12%, var(--bg-card))`,
    color: `color-mix(in srgb, ${color} 65%, var(--text))`,
  }
}

export function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toString()
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 11)
}

export const SUBJECTS = [
  { id: 'mat', name: 'Matemática', icon: 'Calculator', color: '#00D4AA', topics: 12 },
  { id: 'fis', name: 'Física', icon: 'Atom', color: '#FF6B35', topics: 10 },
  { id: 'qui', name: 'Química', icon: 'FlaskConical', color: '#8B5CF6', topics: 11 },
  { id: 'bio', name: 'Biologia', icon: 'Dna', color: '#10B981', topics: 10 },
  { id: 'lin', name: 'Linguagens', icon: 'BookOpen', color: '#F59E0B', topics: 10 },
  { id: 'hum', name: 'Humanas', icon: 'Globe', color: '#EC4899', topics: 9 },
] as const

export type SubjectId = typeof SUBJECTS[number]['id']

export function getSubject(id: SubjectId) {
  return SUBJECTS.find((s) => s.id === id)
}

export const MOCK_USER = {
  id: '1',
  name: 'Maria Silva',
  email: 'maria@email.com',
  avatar: 'MS',
  level: 12,
  xp: 8450,
  streak: 23,
  rank: 147,
  medals: [
    { id: 'first-session', name: 'Primeiro Passo', icon: 'Award', tier: 'bronze' },
    { id: 'week-streak', name: 'Semana Firme', icon: 'Flame', tier: 'silver' },
    { id: 'hundred-questions', name: 'Centésima', icon: 'Target', tier: 'gold' },
    { id: 'perfect-session', name: 'Perfeccionista', icon: 'Star', tier: 'platinum' },
  ],
  weakTopics: [
    { subject: 'mat', topic: 'Geometria Espacial', theta: 3.2, accuracy: 42, attempts: 28 },
    { subject: 'fis', topic: 'Eletromagnetismo', theta: 3.8, accuracy: 48, attempts: 18 },
    { subject: 'qui', topic: 'Química Orgânica', theta: 4.1, accuracy: 51, attempts: 29 },
  ],
  recentActivity: [
    { date: '2024-01-15', subject: 'mat', topic: 'Funções Quadráticas', questions: 10, correct: 8, time: 12 },
    { date: '2024-01-14', subject: 'fis', topic: 'Cinemática', questions: 8, correct: 6, time: 10 },
    { date: '2024-01-13', subject: 'lin', topic: 'Interpretação', questions: 12, correct: 10, time: 15 },
    { date: '2024-01-12', subject: 'qui', topic: 'Estequiometria', questions: 8, correct: 5, time: 11 },
    { date: '2024-01-11', subject: 'bio', topic: 'Genética', questions: 10, correct: 7, time: 13 },
  ],
}
