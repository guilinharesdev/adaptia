import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../hooks/useAuth'
import { Avatar } from './ui/Avatar'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { Progress } from './ui/Progress'

const SEASON_STYLES = [
  { icon: '🗺️', accent: 'border-sky-400/40 bg-sky-500/5', route: '/estudar' },
  { icon: '🪶', accent: 'border-teal-400/40 bg-teal-500/5', route: '/revisao' },
  { icon: '🌅', accent: 'border-amber-400/40 bg-amber-500/5', route: '/estudar' },
  { icon: '🧭', accent: 'border-violet-400/40 bg-violet-500/5', route: '/estudar' },
  { icon: '⚒️', accent: 'border-orange-400/40 bg-orange-500/5', route: '/estudar' },
  { icon: '🌊', accent: 'border-cyan-400/40 bg-cyan-500/5', route: '/revisao' },
  { icon: '🔥', accent: 'border-rose-400/40 bg-rose-500/5', route: '/estudar' },
  { icon: '📜', accent: 'border-yellow-400/40 bg-yellow-500/5', route: '/estudar' },
  { icon: '🍊', accent: 'border-emerald-400/40 bg-emerald-500/5', route: '/estudar' },
  { icon: '🏆', accent: 'border-indigo-400/40 bg-indigo-500/5', route: '/estudar' },
  { icon: '👁️', accent: 'border-fuchsia-400/40 bg-fuchsia-500/5', route: '/simulados' },
  { icon: '🌠', accent: 'border-blue-400/40 bg-blue-500/5', route: '/estudar' },
]

function dateLabel(month: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' })
    .format(new Date(`${month}-01T00:00:00Z`))
}

interface SeasonBoard {
  season: string
  currentSeason: string
  seasons: Array<{ month: string; title: string }>
  mission: {
    title: string
    name: string
    description: string
    emblem: string
    target: number
    progress: number
    earned: boolean
    premise: string
    chapters: Array<{ name: string; target: number; complete: boolean }>
    endsOn: string
  }
  ranking: Array<{ pos: number; name: string; avatar: string; points: number; correct: number; isMe: boolean }>
  total: number
  me_pos: number | null
}

export function SeasonRanking({ accountId }: { accountId?: string }) {
  const [month, setMonth] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [board, setBoard] = useState<SeasonBoard>()
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (!accountId) return
    let active = true
    apiRequest<SeasonBoard>(`/api/ranking/seasons${month ? `?month=${encodeURIComponent(month)}` : ''}`)
      .then(data => { if (active) setBoard(data) })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : 'Temporada indisponível.') })
    return () => { active = false }
  }, [accountId, month, attempt])

  function selectMonth(value: string) {
    setBoard(undefined)
    setError('')
    setPage(1)
    setMonth(value)
  }

  const style = board ? SEASON_STYLES[Number(board.season.slice(5)) - 1] : null
  const pageCount = Math.ceil((board?.ranking.length ?? 0) / 10)
  const rows = board?.ranking.slice((page - 1) * 10, page * 10) ?? []

  return (
    <Card variant="gradient-border" padding="lg" className="space-y-4">
      <h2 className="font-display text-display-sm">Temporadas AdaptIA</h2>
      {error ? (
        <div className="space-y-2">
          <p role="alert">{error}</p>
          <Button variant="secondary" onClick={() => { setError(''); setAttempt(value => value + 1) }}>
            Tentar novamente
          </Button>
        </div>
      ) : !board ? <p role="status">Carregando temporada…</p> : (
        <>
          <div className="flex flex-wrap gap-3 items-start justify-between">
            <div>
              <Badge variant="primary">{board.season === board.currentSeason ? 'Em andamento' : 'Encerrada'}</Badge>
              <h3 className="mt-2 font-display text-2xl">{board.mission.title}</h3>
              <p className="text-text-muted">{dateLabel(board.season, { month: 'long', year: 'numeric' })} · horário UTC</p>
              {board.season === board.currentSeason && (
                <p className="text-sm text-text-muted">Encerra em <time dateTime={`${board.mission.endsOn}T00:00:00Z`}>
                  {dateLabel(board.mission.endsOn.slice(0, 7), { day: 'numeric', month: 'long' })} à 00h UTC
                </time></p>
              )}
            </div>
            <label className="grid gap-1 text-sm">Escolher temporada
              <select className="rounded-lg border border-border bg-bg-soft p-2" value={board.season}
                onChange={event => selectMonth(event.target.value)}>
                {(board.seasons.some(item => item.month === board.season)
                  ? board.seasons
                  : [...board.seasons, { month: board.season, title: board.mission.title }]).map(item => (
                  <option key={item.month} value={item.month}>{item.title} · {item.month}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <section aria-labelledby="season-standing-title" className="min-w-0 space-y-3 rounded-lg border border-border p-4">
              <h4 id="season-standing-title" className="text-lg font-semibold">Classificação da temporada</h4>
              <p className="text-sm text-text-muted">Cada questão diferente que você acertar vale 10 pontos nesta temporada.</p>
              {board.me_pos != null && <p className="font-semibold">Sua posição {board.season === board.currentSeason ? 'atual' : 'final'} é #{board.me_pos}.</p>}
              {board.ranking.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="text-text-muted">
                      <th scope="col" className="py-2 pr-3">Posição</th>
                      <th scope="col" className="py-2">Estudante</th>
                      <th scope="col" className="py-2 pl-3 text-right">Pontos</th>
                    </tr></thead>
                    <tbody>
                      {rows.map((entry, index) => (
                        <tr key={index} className="border-t border-border">
                          <td className="py-2 pr-3">{entry.pos}</td>
                          <td className="py-2"><span className="flex items-center gap-2">
                            <Avatar name={entry.name} avatar={entry.avatar} size="sm" />
                            {entry.name}{entry.isMe && <Badge variant="primary">Você</Badge>}
                          </span></td>
                          <td className="py-2 pl-3 text-right">{entry.points.toLocaleString('pt-BR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-2 text-sm text-text-muted">{board.total} participantes{board.total > board.ranking.length ? ' · 50 primeiros exibidos' : ''}</p>
                </div>
              ) : <p className="text-text-muted">Ainda não há pontuação nesta temporada.</p>}
              {pageCount > 1 && (
                <nav aria-label="Páginas da temporada" className="flex flex-wrap items-center justify-between gap-2">
                  <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</Button>
                  <span className="text-sm text-text-muted">{page} de {pageCount}</span>
                  <Button size="sm" variant="secondary" disabled={page === pageCount} onClick={() => setPage(page + 1)}>Próxima</Button>
                </nav>
              )}
              {board.season === board.currentSeason && <Link to="/estudar" className="btn-primary inline-flex">Estudar e pontuar</Link>}
            </section>
            {style && (
              <section aria-label="Missão da temporada" className={`space-y-3 rounded-lg border p-4 ${style.accent}`}>
                <h4 className="text-lg font-semibold"><span aria-hidden="true">{style.icon} </span>{board.mission.name}</h4>
                <p className="text-sm text-text-muted">{board.mission.premise}</p>
                <p className="text-text-muted">{board.mission.description}</p>
                <Progress value={board.mission.progress} max={board.mission.target} />
                <p className="text-sm tabular-nums">{board.mission.progress} de {board.mission.target}</p>
                <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1" aria-label="Capítulos da missão">
                  {board.mission.chapters.map(chapter => (
                    <li key={chapter.name} className="rounded-md border border-border bg-bg-soft px-3 py-2 text-sm">
                      <p className="font-medium">{chapter.name}</p>
                      <p className="text-xs text-text-muted">{chapter.complete ? 'Concluído' : `Meta ${chapter.target}`}</p>
                    </li>
                  ))}
                </ol>
                <p className="text-sm">
                  {board.mission.earned ? 'Emblema conquistado' : 'Emblema da missão'} · {board.mission.emblem}
                </p>
                {board.season === board.currentSeason && !board.mission.earned && (
                  <Link to={style.route} className="btn-secondary inline-flex">Avançar na missão</Link>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </Card>
  )
}
