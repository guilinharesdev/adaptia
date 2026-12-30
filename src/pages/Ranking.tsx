import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react'
import { fetchLeaderboard, useAuth } from '../hooks/useAuth'
import type { Leaderboard, RankingPeriod } from '../lib/competition'
import { generateRanking } from '../lib/user-data'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { cn } from '../lib/utils'
import { SeasonRanking } from '../components/SeasonRanking'

const PAGE_SIZE = 10
const PERIODS: Array<{ value: RankingPeriod; label: string }> = [
  { value: 'all', label: 'Geral' },
  { value: 'week', label: 'Esta semana' },
  { value: 'month', label: 'Este mês' },
]

export function Ranking() {
  const { user, isDemo } = useAuth()
  const [view, setView] = useState<'season' | 'xp'>('season')
  const showSeason = !isDemo && view === 'season'

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="space-y-3">
        <Badge variant="outline">{showSeason ? 'Temporada ativa' : 'Classificação por XP'}</Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-display-lg">Ranking <span className="text-gradient">de estudos</span></h1>
        <p className="max-w-xl text-text-muted">Acompanhe sua posição e o progresso da comunidade NEON.</p>
      </header>
      {!isDemo && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de classificação">
          <Button variant={showSeason ? 'primary' : 'secondary'} className={showSeason ? '!text-white' : undefined} aria-pressed={showSeason}
            onClick={() => setView('season')}>Temporada</Button>
          <Button variant={showSeason ? 'secondary' : 'primary'} className={!showSeason ? '!text-white' : undefined} aria-pressed={!showSeason}
            onClick={() => setView('xp')}>Ranking por XP</Button>
        </div>
      )}
      {showSeason ? <SeasonRanking key={user?.id} accountId={user?.id} /> : <XpRanking key={user?.id} />}
    </div>
  )
}

function XpRanking() {
  const { user, isDemo } = useAuth()
  const [leaderboard, setLeaderboard] = useState<Leaderboard | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [page, setPage] = useState(1)
  const [period, setPeriod] = useState<RankingPeriod>('all')

  useEffect(() => {
    if (isDemo) return
    let active = true
    fetchLeaderboard(period)
      .then(result => { if (active) setLeaderboard(result) })
      .catch((error: unknown) => {
        if (active) setError(error instanceof Error ? error.message : 'Ranking temporariamente indisponível.')
      })
    return () => { active = false }
  }, [isDemo, user?.id, attempt, period])

  const demoEntries = isDemo ? generateRanking(user).map(entry => ({ ...entry, pos: entry.rank })) : []
  const entries = isDemo ? demoEntries : leaderboard?.ranking ?? []
  const position = isDemo ? user?.rank : leaderboard?.me_pos
  const total = isDemo ? entries.length : leaderboard?.total
  const pageCount = Math.max(1, Math.ceil(entries.length / PAGE_SIZE))
  const pageEntries = entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const history = leaderboard?.xpHistory ?? []
  const maxXp = Math.max(1, ...history.map(day => day.xp))

  function retry() {
    setError('')
    setLeaderboard(null)
    setPage(1)
    setAttempt(previous => previous + 1)
  }

  return (
    <div className="space-y-4">
      {!isDemo && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Período do ranking">
          {PERIODS.map(({ value, label }) => (
            <Button key={value} variant={period === value ? 'primary' : 'secondary'}
              aria-pressed={period === value} onClick={() => {
                if (period === value) return
                setError('')
                setLeaderboard(null)
                setPage(1)
                setPeriod(value)
              }}>{label}</Button>
          ))}
        </div>
      )}

      <Card variant="elevated" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-display-sm text-text">Classificação por XP</h2>
          {position ? <Badge variant="primary"><Trophy className="mr-1 h-4 w-4" aria-hidden="true" />
            Sua posição #{position.toLocaleString('pt-BR')}</Badge> : null}
        </div>
        <p className="text-sm text-text-muted">Ganhe 2 XP por questão distinta respondida e 10 XP no primeiro acerto.</p>
        {period !== 'all' && <p className="text-sm text-text-muted">Semana começa na segunda-feira. Os períodos usam UTC.</p>}
        {error ? (
          <div className="space-y-3">
            <p role="alert" className="text-red-500">{error}</p>
            <Button size="sm" variant="secondary" onClick={retry}>Tentar novamente</Button>
          </div>
        ) : !isDemo && !leaderboard ? (
          <p role="status" className="text-text-muted">Carregando classificação…</p>
        ) : !entries.length ? (
          <p className="text-text-muted">Conclua uma sessão verificada para ganhar XP e entrar no ranking.</p>
        ) : (
          <>
            <p className="text-text-muted text-ui-sm">
              {total?.toLocaleString('pt-BR')} participantes{total && total > entries.length ? ` · Exibindo os ${entries.length} primeiros` : ''}
            </p>
            <div className="overflow-auto">
              <table className="w-full text-left text-ui-sm">
                <thead className="text-text-muted">
                  <tr>
                    <th scope="col" className="py-3 pr-4">Posição</th>
                    <th scope="col" className="py-3 pr-4">Estudante</th>
                    <th scope="col" className="py-3 pr-4 text-right">XP</th>
                    <th scope="col" className="py-3 pr-4 text-right">Questões</th>
                    <th scope="col" className="py-3 text-right">Acerto</th>
                  </tr>
                </thead>
                <tbody>
                  {pageEntries.map(entry => (
                    <tr key={entry.pos} className={cn('border-t border-border', entry.isMe && 'bg-accent-blue/10')}>
                      <td className="py-3 pr-4 tabular-nums">{entry.pos}</td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={entry.name} avatar={entry.avatar} size="sm" />
                          <span>{entry.name}</span>
                          {entry.isMe && <Badge variant="primary">Você</Badge>}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">{entry.xp.toLocaleString('pt-BR')}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{entry.questions.toLocaleString('pt-BR')}</td>
                      <td className="py-3 text-right tabular-nums">{entry.accuracy}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pageCount > 1 && (
              <nav aria-label="Páginas da classificação" className="flex items-center justify-end gap-3">
                <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Página anterior">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-ui-sm text-text-muted">{page} de {pageCount}</span>
                <Button size="sm" variant="ghost" disabled={page === pageCount} onClick={() => setPage(page + 1)} aria-label="Próxima página">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </nav>
            )}
          </>
        )}
      </Card>

      {!isDemo && history.length > 0 && (
        <Card variant="elevated" padding="lg" className="space-y-3">
          <h2 className="text-lg font-semibold">Seu XP nos últimos 7 dias</h2>
          {user?.competition && (
            <p className="text-sm text-text-muted">
              Sequência atual de {user.competition.streak} dias · Recorde de {user.competition.bestStreak} dias
            </p>
          )}
          <ul className="grid grid-cols-7 gap-1 sm:gap-3">
            {history.map(day => (
              <li key={day.date} className="min-w-0 text-center text-xs">
                <div className="flex h-16 items-end justify-center" aria-hidden="true">
                  <div className="w-2/3 max-w-10 rounded-t bg-accent-blue" style={{ height: `${day.xp / maxXp * 100}%` }} />
                </div>
                <p className="mt-1 tabular-nums">{day.xp.toLocaleString('pt-BR')} XP</p>
                <time className="text-text-muted" dateTime={day.date}>{day.date.slice(5).split('-').reverse().join('/')}</time>
              </li>
            ))}
          </ul>
          <p className="text-sm text-text-muted">Horário UTC · XP por dia registrado a partir desta atualização.</p>
        </Card>
      )}
    </div>
  )
}
