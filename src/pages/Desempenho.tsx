import { proficiency } from '../lib/adaptive-learning'
import { useState, useEffect, useId } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, type EssayRecord } from '../hooks/useAuth'
import { SUBJECTS } from '../lib/utils'
import { getUserData, getSubjectIcon, getSubjectName } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Tabs, TabPanel } from '../components/ui/Tabs'
import { cn, iconTint } from '../lib/utils'
import { AlertCircle, ArrowRight, BarChart3, Clock, Target, Timer } from 'lucide-react'
import type { CompetenciaId } from '../lib/redacao-correcao'
import { corCompetencia } from '../lib/redacao-correcao'

const PERIODS = ['7d', '30d', '90d', '1a', 'Tudo'] as const

const NUMBER = new Intl.NumberFormat('pt-BR')
const TABS = [
  { value: 'overview', label: 'Visão geral', icon: BarChart3 },
  { value: 'topics', label: 'Por tópico', icon: Target },
  { value: 'evolution', label: 'Histórico', icon: Clock },
  { value: 'weakness', label: 'Pontos fracos', icon: AlertCircle },
]

function formatDuration(totalMinutes: number) {
  const minutes = Math.round(totalMinutes)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return hours ? `${NUMBER.format(hours)} h${rest ? ` ${rest} min` : ''}` : `${rest} min`
}

export function Desempenho() {
  const { user, loadEssays } = useAuth()
  const [period, setPeriod] = useState<typeof PERIODS[number]>('Tudo')
  const [activeTab, setActiveTab] = useState('overview')
  const subjectsTitle = useId()
  const [essayHistory, setEssayHistory] = useState<{ accountId: string; essays: EssayRecord[] } | null>(null)
  const [selectedEssayId, setSelectedEssayId] = useState('')
  const [essayError, setEssayError] = useState('')
  const [essayRetry, setEssayRetry] = useState(0)
  const accountId = user?.id
  const essays = essayHistory?.accountId === accountId ? essayHistory?.essays ?? [] : []
  const selectedEssay = essays.find(essay => essay.id === selectedEssayId) ?? essays[0]
  const ultimaRedacao = selectedEssay?.result

  useEffect(() => {
    if (!accountId) return
    let active = true
    setEssayError('')
    void loadEssays().then(
      recent => { if (active) setEssayHistory({ accountId, essays: recent }) },
      () => { if (active) setEssayError('Não foi possível carregar o histórico de redações.') },
    )
    return () => { active = false }
  }, [accountId, loadEssays, essayRetry])

  const { stats, topics: topicPerformance, activity, lastSimulado } = getUserData(user)

  const historyStart = new Date()
  if (period === '1a') historyStart.setFullYear(historyStart.getFullYear() - 1)
  else if (period !== 'Tudo') historyStart.setDate(historyStart.getDate() - Number.parseInt(period))
  const history = activity.filter(session => period === 'Tudo' || (session.timestamp && new Date(session.timestamp) >= historyStart))
  const weakTopics = topicPerformance.filter(t => t.state === 'weak')
  const strongTopics = topicPerformance.filter(t => t.state === 'strong')

  const subjects = SUBJECTS.flatMap(subject => {
    const topics = topicPerformance.filter(topic => topic.subject === subject.id)
    if (!topics.length) return []
    const attempts = topics.reduce((sum, topic) => sum + topic.attempts, 0)
    const correct = topics.reduce((sum, topic) => sum + topic.correct, 0)
    return [{ ...subject, topics: topics.length, attempts, accuracy: attempts ? Math.round(correct / attempts * 100) : 0 }]
  })
  const summary = [
    { label: 'Tempo de estudo', value: formatDuration(stats.totalTime) },
    { label: 'Média por questão', value: stats.totalQuestions ? `${NUMBER.format(Math.round(stats.totalTime * 60 / stats.totalQuestions))} s` : '—' },
    { label: 'Tópicos com domínio', value: `${strongTopics.length} de ${topicPerformance.length}` },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="space-y-3">
        <Badge variant="outline">Métricas de estudo</Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-display-lg">Seu <span className="text-gradient">desempenho</span></h1>
        <p className="max-w-xl text-text-muted">Acompanhe seus acertos e descubra o que revisar.</p>
      </header>

      <Tabs tabs={TABS} value={activeTab} onChange={setActiveTab} variant="underline"
        className="[&_[role=tablist]]:grid [&_[role=tablist]]:grid-cols-2 sm:[&_[role=tablist]]:flex [&_[role=tab]]:min-h-11 [&_[role=tab]]:justify-start [&_[role=tab]]:px-3 [&_[aria-selected=true]]:bg-[var(--accent-blue-light)] [&_[aria-selected=true]]:!text-accent-blue" />

      <TabPanel id="overview-panel" aria-labelledby="overview-trigger" value="overview" activeValue={activeTab} className="space-y-4 motion-reduce:animate-none">
        <section aria-label="Resumo geral" className="grid grid-cols-2 gap-3 rounded-radius-xl relative overflow-hidden border border-accent-blue/30 bg-gradient-to-br from-accent-blue/10 via-bg-card to-bg-card shadow-glow-blue p-4 sm:grid-cols-3 sm:gap-4 sm:p-5">
          {[
            { label: 'Taxa de acertos', icon: Target, tone: 'bg-accent-blue/10 text-accent-blue', value: stats.totalQuestions ? `${stats.avgAccuracy}%` : '—' },
            { label: 'Questões respondidas', icon: BarChart3, tone: 'bg-indigo-100 text-indigo-800', value: NUMBER.format(stats.totalQuestions) },
            { label: 'Sequência atual', icon: Clock, tone: 'bg-amber-100 text-amber-800', value: `${NUMBER.format(stats.currentStreak)} ${stats.currentStreak === 1 ? 'dia' : 'dias'}` },
          ].map(metric => (
            <div key={metric.label} className="min-w-0 space-y-1">
              <span className={cn('mb-2 grid h-9 w-9 place-items-center rounded-radius-md', metric.tone)}>
                <metric.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-medium text-text-muted sm:text-sm">{metric.label}</p>
              <p className="font-display text-2xl font-semibold tabular-nums text-text sm:text-3xl">{metric.value}</p>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card padding="none" className="p-4 sm:p-5">
            <h2 id={subjectsTitle} className="font-display text-display-sm text-text">Acertos por matéria</h2>
            {subjects.length ? (
              <ul aria-labelledby={subjectsTitle} className="mt-3 divide-y divide-border">
                {subjects.map(subject => {
                  const Icon = getSubjectIcon(subject.id)
                  return (
                    <li key={subject.id} className="space-y-2 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-radius-md" style={iconTint(subject.color)}>
                          {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-text">{subject.name}</p>
                          <p className="text-xs text-text-muted">
                            {subject.topics} {subject.topics === 1 ? 'tópico' : 'tópicos'} · {NUMBER.format(subject.attempts)} {subject.attempts === 1 ? 'questão' : 'questões'}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-text">{subject.accuracy}%</span>
                      </div>
                      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-bg-soft">
                        <div className="h-full rounded-full bg-accent-blue" style={{ width: `${subject.accuracy}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-text-muted">Responda questões para acompanhar seus acertos por matéria.</p>
                <Link to="/estudar" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-blue">Começar a estudar <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </div>
            )}
          </Card>

          <Card padding="none" className="space-y-3 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-lg bg-amber-100 text-amber-800">
                <Timer className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-semibold text-text">Ritmo de estudo</h2>
            </div>
            <dl className="divide-y divide-border">
              {summary.map(metric => (
                <div key={metric.label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3 text-sm">
                  <dt className="text-text-muted">{metric.label}</dt>
                  <dd className="font-semibold tabular-nums text-text">{metric.value}</dd>
                </div>
              ))}
            </dl>
            <Button variant="secondary" size="sm" className="min-h-11 w-full" onClick={() => setActiveTab('evolution')}>
              Ver histórico <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Card>
        </div>

        {lastSimulado && (
          <Card padding="none" className="p-4 sm:p-5">
            <div className="relative">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <Badge variant="default" className="mb-2">
                    {lastSimulado.type} · {new Date(lastSimulado.date).toLocaleDateString('pt-BR')}
                  </Badge>
                  <h3 className="font-display text-xl font-semibold text-text mb-1 break-words">{lastSimulado.type === 'ENEM' ? 'TRI estimada por área' : 'Pontuação SAT estimada'}</h3>
                  <p className="text-text-muted text-ui-sm">
                    Resultado do último simulado
                  </p>
                </div>
                {lastSimulado.type === 'SAT' && lastSimulado.scaleScore !== null && (
                  <p className="text-right font-display text-2xl font-semibold text-accent-blue">
                    {lastSimulado.scaleScore} <span className="text-sm font-medium text-text-muted">de 1600</span>
                  </p>
                )}
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-bg-soft rounded-radius-lg">
                  <span className="text-ui-sm text-text-muted">Acertos</span>
                  <span className="font-medium text-text">{lastSimulado.correct} / {lastSimulado.questions}</span>
                </div>
                {Object.entries(lastSimulado.sectionScores).length > 0 && (
                  <div className="space-y-2">
                    <p className="text-ui-xs text-text-muted">{lastSimulado.type === 'ENEM' ? 'Por área' : 'Por seção'}</p>
                    {Object.entries(lastSimulado.sectionScores).map(([secao, valor]) => (
                      <div key={secao} className="flex items-center justify-between text-ui-sm">
                        <span className="text-text-muted">{({ RW: 'Leitura e Escrita', MA: 'Matemática', LC: 'Linguagens', CH: 'Humanas', CN: 'Natureza', MT: 'Matemática' } as Record<string, string>)[secao] ?? secao}</span>
                        <span className="font-medium text-text">{valor}</span>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            </div>
          </Card>
        )}
        {essayError && (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-red-500">{essayError}</p>
            <Button size="sm" variant="secondary" onClick={() => setEssayRetry(retry => retry + 1)}>Tentar novamente</Button>
          </div>
        )}
        {ultimaRedacao && (
          <Card padding="none" className="p-4 sm:p-5">
            <div className="relative">
              {essays.length > 1 && (
                <label className="flex flex-col gap-2 mb-5 text-ui-sm text-text-muted">
                  Histórico recente de redações
                  <select
                    value={selectedEssay?.id}
                    onChange={event => setSelectedEssayId(event.target.value)}
                    className="w-full max-w-lg p-2 bg-bg-soft border border-border rounded-radius-md text-text"
                  >
                    {essays.map(essay => (
                      <option key={essay.id} value={essay.id}>{new Date(essay.date).toLocaleString('pt-BR')} · {essay.result.tema}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <Badge variant="default" className="mb-2">
                    {ultimaRedacao.anulado ? 'Anulada' : 'Corrigida'}
                  </Badge>
                  <h3 className="font-display text-xl font-semibold text-text mb-1 break-words">
                    Correção estimada · {ultimaRedacao.tema}
                  </h3>
                  <p className="text-text-muted text-ui-sm">
                    {ultimaRedacao.palavras} palavras · {ultimaRedacao.linhas} linhas estimadas
                  </p>
                </div>
                <div className="text-right">
                  <div className={cn(
                    'font-display text-3xl font-semibold tabular-nums',
                    ultimaRedacao.anulado
                      ? 'text-red-500'
                      : ultimaRedacao.total >= 800
                        ? 'text-emerald-600'
                        : ultimaRedacao.total >= 600
                          ? 'text-green-600'
                          : ultimaRedacao.total >= 400
                            ? 'text-amber-600'
                            : 'text-red-600',
                  )}>
                    {ultimaRedacao.anulado ? 0 : ultimaRedacao.total}
                  </div>
                  <div className="text-ui-xs text-text-muted">de 1000</div>
                </div>
              </div>

              {ultimaRedacao.anulado && ultimaRedacao.motivoAnulacao && (
                <div className="mb-6 p-4 rounded-radius-lg bg-red-50 border border-red-100 text-red-800 text-ui-sm">
                  <AlertCircle className="w-4 h-4 mr-2 inline" />
                  <strong>Redação anulada:</strong> {ultimaRedacao.motivoAnulacao}
                  {ultimaRedacao.fugaTema && ' (fuga total ao tema)'}
                </div>
              )}

              <div className="space-y-3">
                <h4 className="font-medium text-text mb-3">Feedback por competência</h4>
                {[
                  { id: 'c1', nome: 'C1 — Norma culta da língua escrita' },
                  { id: 'c2', nome: 'C2 — Compreensão da proposta' },
                  { id: 'c3', nome: 'C3 — Organização e coerência' },
                  { id: 'c4', nome: 'C4 — Conectivos e linguagem' },
                  { id: 'c5', nome: 'C5 — Proposta de intervenção' },
                ].map((comp) => {
                  const nota = ultimaRedacao.competencias[comp.id as CompetenciaId]
                  return (
                    <div key={comp.id} className="p-3 rounded-radius-lg border border-border/50 bg-bg-soft/30">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-1">
                        <span className="font-medium text-text">{comp.nome}</span>
                        <span className={cn('font-mono text-ui-xs font-bold', corCompetencia(nota))}>
                          {nota}/200
                        </span>
                      </div>
                      <p className="text-ui-sm text-text-muted">{ultimaRedacao.feedback[comp.id as CompetenciaId]}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </Card>
        )}

      </TabPanel>

      <TabPanel id="topics-panel" aria-labelledby="topics-trigger" value="topics" activeValue={activeTab} className="motion-reduce:animate-none">
        <Card padding="none" className="p-4 sm:p-5">
          <h2 className="font-display text-xl font-semibold text-text">Todos os tópicos</h2>
          <p className="mt-1 text-sm text-text-muted">Abra um tópico para acompanhar retenção, esquecimento e ritmo de aprendizado.</p>
          {topicPerformance.length ? (
            <ul className="mt-3 divide-y divide-border">
              {[...topicPerformance].sort((a, b) => a.theta - b.theta).map(topic => (
                <li key={`${topic.subject}-${topic.topic}`} className="grid min-w-0 gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <h3 className="break-words text-sm font-semibold text-text">{topic.topic}</h3>
                    <p className="mt-1 text-xs text-text-muted">{getSubjectName(topic.subject)} · {topic.lastPracticed}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-text-muted">
                    <span><strong className="text-text">{topic.accuracy}%</strong> · {topic.correct}/{topic.attempts} acertos</span>
                    <span>Proficiência <strong className="text-text">{NUMBER.format(Number(topic.theta.toFixed(1)))}/10</strong></span>
                    <Badge variant={topic.state === 'strong' ? 'success' : topic.state === 'weak' ? 'warning' : 'default'}>
                      {topic.state === 'strong' ? 'Forte' : topic.state === 'weak' ? 'Prioridade' : 'Em progresso'}
                    </Badge>
                  </div>
                  {topic.learning && (
                    <details className="rounded-radius-md bg-bg-soft px-3 py-2 sm:col-span-2">
                      <summary className="cursor-pointer text-xs font-semibold text-accent-blue">Estimativas de aprendizado</summary>
                      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                        <div><dt className="text-text-muted">Faixa de proficiência</dt><dd className="font-semibold text-text">
                          {NUMBER.format(Number(proficiency(topic.learning.theta - 1.28 * topic.learning.deviation).toFixed(1)))} a {NUMBER.format(Number(proficiency(topic.learning.theta + 1.28 * topic.learning.deviation).toFixed(1)))}/10
                          <span className="block font-normal text-text-muted">{topic.learning.observations} questões distintas no histórico recente</span>
                        </dd></div>
                        <div><dt className="text-text-muted">Retenção estimada dos acertos</dt><dd className="font-semibold text-text">
                          {topic.learning.retention === null ? 'Ainda sem acertos' : `${Math.round(topic.learning.retention * 100)}%`}
                        </dd></div>
                        <div><dt className="text-text-muted">Esquecimento estimado após 1 dia</dt><dd className="font-semibold text-text">
                          {topic.learning.delayedChecks < 3 ? 'Medindo' : `${Math.round(topic.learning.dailyForgetting * 100)}%`}
                          <span className="block font-normal text-text-muted">{topic.learning.delayedChecks} retomadas após pelo menos 1 dia</span>
                        </dd></div>
                        <div><dt className="text-text-muted">Ritmo de aprendizado estimado</dt><dd className="font-semibold text-text">
                          {topic.learning.pace === null ? 'Medindo' : `${topic.learning.pace > 0 ? '+' : ''}${NUMBER.format(Number(topic.learning.pace.toFixed(1)))} pts por 10 questões`}
                        </dd></div>
                        <div><dt className="text-text-muted">Tempo mediano de resposta</dt><dd className="font-semibold text-text">
                          {topic.learning.medianSeconds === null ? 'Medindo' : `${NUMBER.format(topic.learning.medianSeconds)} s`}
                        </dd></div>
                        <div><dt className="text-text-muted">Próxima revisão</dt><dd className="font-semibold text-text">
                          {topic.learning.nextReviewAt <= Date.now() ? 'Disponível' : topic.nextReview}
                        </dd></div>
                      </dl>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-text-muted">Os tópicos praticados aparecem aqui depois da primeira sessão.</p>}
        </Card>
      </TabPanel>

      <TabPanel id="evolution-panel" aria-labelledby="evolution-trigger" value="evolution" activeValue={activeTab} className="motion-reduce:animate-none">
        <Card padding="none" className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-xl font-semibold text-text">Histórico de sessões</h2>
            <div className="flex flex-wrap gap-1 bg-bg-soft p-1 rounded-radius-lg" role="group" aria-label="Período">
              {PERIODS.map(p => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={period === p}
                  onClick={() => setPeriod(p)}
                  className={cn(
                    'min-h-11 px-3 rounded-radius-md text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue',
                    period === p ? 'bg-accent-blue !text-white' : 'text-text-muted hover:text-text hover:bg-bg-card'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          {history.length === 0 ? (
            <p className="text-text-muted">{user?.studyHistoryUnavailable ? 'Histórico temporariamente indisponível.' : 'Nenhuma sessão registrada neste período.'}</p>
          ) : (
            <ul className="divide-y divide-border">
              {history.map(session => (
                <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium text-text">{session.topic}</p>
                    <p className="text-ui-xs text-text-muted">{session.date} · {session.type}</p>
                  </div>
                  <p className="text-ui-sm text-text-muted">{session.correct}/{session.questions} acertos · {session.time} min</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </TabPanel>

      <TabPanel id="weakness-panel" aria-labelledby="weakness-trigger" value="weakness" activeValue={activeTab} className="motion-reduce:animate-none">
        <Card padding="none" className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-text">Tópicos para revisar</h2>
            {weakTopics.length > 0 && <Badge variant="warning">{weakTopics.length} {weakTopics.length === 1 ? 'tópico' : 'tópicos'}</Badge>}
          </div>
          {weakTopics.length ? (
            <ul className="divide-y divide-border">
              {weakTopics.slice().sort((a, b) => a.theta - b.theta).map(topic => (
                <li key={`${topic.subject}-${topic.topic}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0">
                    <h3 className="break-words text-sm font-semibold text-text">{topic.topic}</h3>
                    <p className="mt-1 text-xs text-text-muted">{getSubjectName(topic.subject)}</p>
                  </div>
                  <span className="text-sm text-text-muted">{topic.correct}/{topic.attempts} acertos · {topic.accuracy}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-muted">{topicPerformance.length ? 'Nenhum tópico ficou abaixo de 4 em proficiência.' : 'Pratique para identificar os tópicos que precisam de revisão.'}</p>
          )}
          <Link to={weakTopics.length ? '/revisao' : '/estudar'} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-blue">
            {weakTopics.length ? 'Ir para Revisão' : 'Ir para Estudar'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </TabPanel>
    </div>
  )
}
