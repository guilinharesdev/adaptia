import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react'
import { MOCK_USER } from '../lib/utils'
import type { CompetitionProgress, Leaderboard, RankingPeriod } from '../lib/competition'
import type { StudyHistoryPage, StudyHistoryPeriod, StudyOverview, StudySessionInput } from '../lib/study-progress'
import type { StudySession } from '../lib/study-progress'
import { getPendingStudies, queuePendingStudy, removePendingStudy } from '../lib/pending-study'
import type { RedacaoResultado } from '../lib/redacao-correcao'

export interface EssayRecord {
  id: string
  date: string
  result: RedacaoResultado
}

type ProfileFields = Pick<User, 'name' | 'email' | 'avatar' | 'studyGoal' | 'dailyGoal'>

export interface LastSimulado {
  type: 'ENEM' | 'SAT' | 'ESTUDO'
  score: number
  scaleScore: number | null
  sectionScores: Record<string, number>
  date: string
  questions: number
  correct: number
}

export interface User {
  id: string
  name: string
  email: string
  emailVerified?: boolean
  isAdmin?: boolean
  avatar: string
  studyGoal?: string
  dailyGoal?: number
  level: number
  xp: number
  streak: number
  rank: number
  medals: Array<{ id: string; name: string; icon: string; tier: string }>
  weakTopics: Array<{ subject: string; topic: string; theta: number; accuracy: number; attempts: number }>
  recentActivity: Array<{ date: string; subject: string; topic: string; questions: number; correct: number; time: number }>
  lastSimulado?: LastSimulado
  studySessions?: StudySession[]
  studyOverview?: StudyOverview
  studyHistoryUnavailable?: boolean
  competition?: CompetitionProgress
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  isDemo: boolean
  sessionError: string | null
  startDemo: () => void
  login: (email: string, password: string, remember?: boolean) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  updateProfile: (profile: Partial<ProfileFields> & { currentPassword?: string }) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  deleteAccount: (currentPassword: string) => Promise<void>
  loadEssays: () => Promise<EssayRecord[]>
  saveEssay: (id: string, result: RedacaoResultado) => Promise<EssayRecord>
  saveStudySession: (result: StudySessionInput) => Promise<void>
}

type Account = ProfileFields & { id: number; isAdmin?: boolean }
type AuthResponse = { user: Account }
type StudyState = Pick<User, 'weakTopics' | 'lastSimulado'> & { simulados?: LastSimulado[] }
type Session = { isDemo: boolean; user: User; demoEssays?: EssayRecord[] }

class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  if (options.method && options.method !== 'GET') headers.set('X-AdaptIA-Request', '1')

  let response: Response
  try {
    response = await fetch(path, {
      ...options,
      headers,
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.')
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      typeof data?.error === 'string' ? data.error : 'O servidor não conseguiu concluir a solicitação.',
      response.status,
    )
  }
  if (!data) throw new Error('O servidor retornou uma resposta inválida. Tente novamente.')
  return data
}

export function fetchLeaderboard(period: RankingPeriod = 'all') {
  return apiRequest<Leaderboard>(`/api/ranking?period=${period}`)
}

export function loadStudyHistory(period: StudyHistoryPeriod, exams: boolean, cursor?: string | null) {
  const params = new URLSearchParams({ period })
  if (cursor) params.set('cursor', cursor)
  if (exams) params.set('exams', '1')
  return apiRequest<StudyHistoryPage>(`/api/study-sessions?${params}`)
}

async function loadStudyState() {
  return apiRequest<{ state: Partial<StudyState> | null; studyOverview: StudyOverview }>('/api/state?overview=1')
}

async function loadUser(account: Account): Promise<User> {
  const user: User = {
    level: 1,
    xp: 0,
    streak: 0,
    rank: 9999,
    medals: [],
    recentActivity: [],
    weakTopics: [],
    ...account,
    id: String(account.id),
  }

  try {
    const { state, studyOverview } = await loadStudyState()
    user.studyOverview = studyOverview
    user.studyHistoryUnavailable = false
    if (Array.isArray(state?.weakTopics)) user.weakTopics = state.weakTopics
    user.lastSimulado = state?.lastSimulado ?? state?.simulados?.[0] ?? user.lastSimulado
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) throw error
    user.studyHistoryUnavailable = true
  }
  return user
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const studyRequests = useRef(new Map<string, Promise<void>>())

  useEffect(() => {
    let active = true
    for (const storage of [sessionStorage, localStorage]) {
      storage.removeItem('adaptia_token')
      storage.removeItem('adaptia_user')
    }

    async function restoreSession() {
      try {
        const { user: account } = await apiRequest<AuthResponse>('/api/me')
        const user = await loadUser(account)
        if (active) {
          setSession({ isDemo: false, user })
        }
      } catch (error) {
        if (!active) return
        if (!(error instanceof ApiError && error.status === 401)) {
          setSessionError('Não foi possível verificar sua sessão. Tente entrar novamente.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void restoreSession()
    return () => { active = false }
  }, [])

  const authenticate = async (
    path: '/api/login' | '/api/register',
    credentials: { email: string; password: string; name?: string },
    remember: boolean,
  ) => {
    setSessionError(null)
    const { user: account } = await apiRequest<AuthResponse>(path, {
      method: 'POST',
      body: JSON.stringify({ ...credentials, remember }),
    })
    const user = await loadUser(account)
    setSession({ isDemo: false, user })
  }

  const login = (email: string, password: string, remember = false) =>
    authenticate('/api/login', { email, password }, remember)

  const register = (name: string, email: string, password: string) =>
    authenticate('/api/register', { name, email, password }, false)

  const startDemo = () => {
    setSessionError(null)
    setSession({ isDemo: true, user: { ...MOCK_USER, id: 'demo', name: 'Visitante', email: '', avatar: 'V' } })
  }

  const updateProfile = async ({ currentPassword, ...profile }: Partial<ProfileFields> & { currentPassword?: string }) => {
    if (!session) throw new Error('Entre para atualizar o perfil.')
    const changes = session.isDemo ? profile : (await apiRequest<AuthResponse>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ ...profile, currentPassword }),
    })).user
    setSession(current => current?.user.id === session.user.id
      ? { ...current, user: { ...current.user, ...changes, id: current.user.id } }
      : current)
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!session || session.isDemo) throw new Error('Entre com sua conta para alterar a senha.')
    await apiRequest('/api/account/password', { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }) })
  }

  const deleteAccount = async (currentPassword: string) => {
    if (!session || session.isDemo) throw new Error('Entre com sua conta para excluí-la.')
    await apiRequest('/api/account', { method: 'DELETE', body: JSON.stringify({ currentPassword }) })
    setSession(current => current?.user.id === session.user.id ? null : current)
  }

  const accountId = session?.user.id
  const isDemo = session?.isDemo
  const demoEssays = session?.demoEssays
  const loadEssays = useCallback(async () => {
    if (!accountId) return []
    if (isDemo) return demoEssays ?? []
    return (await apiRequest<{ essays: EssayRecord[] }>('/api/essays')).essays
  }, [accountId, isDemo, demoEssays])

  const saveEssay = async (id: string, result: RedacaoResultado) => {
    if (!session) throw new Error('Entre para salvar a redação.')
    if (!session.isDemo) {
      return (await apiRequest<{ essay: EssayRecord }>('/api/essays', {
        method: 'POST', body: JSON.stringify({ id, result }),
      })).essay
    }
    const essay = { id, date: new Date().toISOString(), result }
    setSession(current => {
      if (!current?.isDemo) return current
      const history = current.demoEssays ?? []
      if (history.some(previous => previous.id === id)) return current
      return { ...current, demoEssays: [essay, ...history].slice(0, 50) }
    })
    return essay
  }

  const sendStudySession = useCallback((owner: string, result: StudySessionInput) => {
    const key = `${owner}:${result.id}`
    const existing = studyRequests.current.get(key)
    if (existing) return existing
    const request = (async () => {
      await apiRequest<{ session: StudySession }>('/api/study-sessions', {
        method: 'POST',
        body: JSON.stringify({ ...result, accountId: owner }),
      })
      await removePendingStudy(owner, result.id).catch(() => {})
      const state = await loadStudyState().catch(() => null)
      if (!state) return
      setSession(current => {
        if (!current || current.isDemo || current.user.id !== owner ||
          (current.user.studyOverview?.count ?? 0) > state.studyOverview.count) return current
        return { ...current, user: { ...current.user, studyOverview: state.studyOverview,
          studyHistoryUnavailable: false } }
      })
    })().finally(() => studyRequests.current.delete(key))
    studyRequests.current.set(key, request)
    return request
  }, [])

  useEffect(() => {
    if (!accountId || isDemo) return
    let active = true
    async function flushPending() {
      if (!accountId) return
      const pending = await getPendingStudies(accountId).catch(() => [])
      for (const { result } of pending) {
        if (!active) return
        await sendStudySession(accountId, result).catch(() => {})
      }
    }
    void flushPending()
    window.addEventListener('online', flushPending)
    return () => {
      active = false
      window.removeEventListener('online', flushPending)
    }
  }, [accountId, isDemo, sendStudySession])

  const saveStudySession = async (result: StudySessionInput) => {
    if (!session) throw new Error('Entre novamente para salvar seu estudo.')
    if (!session.isDemo) {
      const owner = session.user.id
      const queued = await queuePendingStudy(owner, result).then(() => true, () => false)
      try {
        await sendStudySession(owner, result)
      } catch (error) {
        if (!queued) throw new Error('Não foi possível guardar a sessão neste navegador. Mantenha a página aberta e tente novamente.')
        throw error
      }
      return
    }
    const saved = { ...result, date: new Date().toISOString() }

    setSession(current => {
      if (!current || current.isDemo !== session.isDemo || current.user.id !== session.user.id) return current
      const history = current.user.studySessions ?? []
      if (history.some(item => item.id === saved.id)) return current
      const studySessions = [saved, ...history].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
      return { ...current, user: { ...current.user, studySessions } }
    })
  }

  const logout = async () => {
    setSessionError(null)
    try {
      if (session && !session.isDemo) await apiRequest('/api/logout', { method: 'POST' })
      setSession(null)
    } catch {
      setSessionError('Não foi possível encerrar a sessão. Verifique a conexão e tente sair novamente.')
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        isAuthenticated: session !== null,
        isLoading,
        isDemo: session?.isDemo ?? false,
        sessionError,
        startDemo,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        deleteAccount,
        loadEssays,
        saveEssay,
        saveStudySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
