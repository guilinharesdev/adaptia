"use client";

import { useState, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAuth, type EssayRecord } from '../hooks/useAuth'
import { SUBJECTS, MOCK_USER } from '../lib/utils'
import { getUserData, getSubjectIcon, getSubjectColor, getSubjectName } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { Tabs, TabPanel } from '../components/ui/Tabs'
import { CircularProgress } from '../components/ui/Progress'
import { Skeleton } from '../components/ui/Skeleton'
import { Separator } from '../components/ui/Separator'
import { cn } from '../lib/utils'
import {
  BarChart3,
  TrendingUp,
  Target,
  Brain,
  Clock,
  CheckCircle,
  AlertCircle,
  Zap,
  ArrowRight,
  Filter,
  ChevronDown,
  Download,
  Eye,
  Settings,
  Calendar,
  Award,
  Trophy,
  FileText,
} from 'lucide-react'
import type { CompetenciaId } from '../lib/redacao-correcao'
import { corCompetencia, percentualTotal } from '../lib/redacao-correcao'

gsap.registerPlugin(ScrollTrigger)

const PERIODS = ['7d', '30d', '90d', '1a', 'Tudo'] as const

export function Desempenho() {
  gsap.registerPlugin(ScrollTrigger)

  const { user, loadEssays } = useAuth()
  const [period, setPeriod] = useState<typeof PERIODS[number]>('Tudo')
  const [activeTab, setActiveTab] = useState('overview')
  const containerRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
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

  // Get real user data
  const userData = getUserData(user)
  const { stats, topics: topicPerformance, activity, lastSimulado } = userData

  useEffect(() => {
    setMounted(true)
    const ctx = gsap.context(() => {
      gsap.fromTo('.perf-card', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' })
      gsap.fromTo('.stat-ring', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(1.5)' })
    }, containerRef.current ?? undefined)

    return () => ctx.revert()
  }, [])

  const globalStats = {
    totalQuestions: stats.totalQuestions,
    totalCorrect: stats.totalCorrect,
    totalTime: stats.totalTime,
    avgAccuracy: stats.avgAccuracy,
    streak: stats.currentStreak,
    level: stats.level,
  }

  const historyStart = new Date()
  if (period === '1a') historyStart.setFullYear(historyStart.getFullYear() - 1)
  else if (period !== 'Tudo') historyStart.setDate(historyStart.getDate() - Number.parseInt(period))
  const history = activity.filter(session => period === 'Tudo' || (session.timestamp && new Date(session.timestamp) >= historyStart))
  const weakTopics = topicPerformance.filter(t => t.state === 'weak')
  const strongTopics = topicPerformance.filter(t => t.state === 'strong')

  if (!mounted) {
    return (
      <div ref={containerRef} className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-4">
            <div className="h-6 w-32 bg-bg-soft rounded animate-pulse" />
            <div className="h-10 w-80 bg-bg-soft rounded animate-pulse" />
          </div>
          <div className="h-12 w-48 bg-bg-soft rounded animate-pulse" />
        </div>
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          {[...Array(5)].map((_, i) => (
            <Card key={i} variant="elevated" className="stat-ring animate-pulse" padding="lg" />
          ))}
        </section>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <Badge variant="primary" className="mb-3">Análise de Desempenho</Badge>
          <h1 className="font-display text-display-lg text-text">Sua <span className="text-gradient">radiografia completa</span></h1>
          <p className="text-text-muted mt-2 max-w-xl">
            Entenda seus padrões, identifique gargalos e trace o caminho mais eficiente para a aprovação.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" size="sm" className="group"><Eye className="w-4 h-4 group-hover:scale-110 transition-transform" /> Detalhado</Button>
          <Button variant="ghost" size="sm" className="group"><Download className="w-4 h-4 group-hover:scale-110 transition-transform" /> Exportar PDF</Button>
          <Button variant="ghost" size="sm" className="group"><Settings className="w-4 h-4 group-hover:rotate-90 transition-transform" /> Configurar</Button>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Card variant="elevated" className="p-6 text-center stat-ring perf-card group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <CircularProgress
              value={globalStats.avgAccuracy}
              size={100}
              strokeWidth={8}
              variant="gradient"
              showValue
            />
            <h3 className="font-medium text-text mt-3 mb-1">Acerto Global</h3>
            <p className="text-ui-sm text-text-muted">{globalStats.totalQuestions} questões</p>
          </div>
        </Card>
        <Card variant="elevated" className="p-6 text-center stat-ring perf-card group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <CircularProgress
              value={Math.min(globalStats.totalQuestions / 5000 * 100, 100)}
              size={100}
              strokeWidth={8}
              variant="primary"
              showValue
            />
            <h3 className="font-medium text-text mt-3 mb-1">Volume</h3>
            <p className="text-ui-sm text-text-muted">{globalStats.totalQuestions} questões</p>
          </div>
        </Card>
        <Card variant="elevated" className="p-6 text-center stat-ring perf-card group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <CircularProgress
              value={Math.min(globalStats.streak / 100 * 100, 100)}
              size={100}
              strokeWidth={8}
              variant="warning"
              showValue
            />
            <h3 className="font-medium text-text mt-3 mb-1">Consistência</h3>
            <p className="text-ui-sm text-text-muted">{globalStats.streak} dias streak</p>
          </div>
        </Card>
        <Card variant="elevated" className="p-6 text-center stat-ring perf-card group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <CircularProgress
              value={globalStats.level / 50 * 100}
              size={100}
              strokeWidth={8}
              variant="primary"
              showValue
            />
            <h3 className="font-medium text-text mt-3 mb-1">Nível</h3>
            <p className="text-ui-sm text-text-muted">Nível {globalStats.level}</p>
          </div>
        </Card>
        <Card variant="elevated" className="p-6 text-center stat-ring perf-card group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <CircularProgress
              value={topicPerformance.length ? strongTopics.length / topicPerformance.length * 100 : 0}
              size={100}
              strokeWidth={8}
              variant="success"
              showValue
            />
            <h3 className="font-medium text-text mt-3 mb-1">Domínio</h3>
            <p className="text-ui-sm text-text-muted">{strongTopics.length}/{topicPerformance.length} tópicos</p>
          </div>
        </Card>
      </section>

      {/* Tabs */}
      <Tabs tabs={[
        { value: 'overview', label: 'Visão Geral', icon: BarChart3 },
        { value: 'topics', label: 'Por Tópico', icon: Target },
        { value: 'evolution', label: 'Histórico', icon: Clock },
        { value: 'weakness', label: 'Pontos Fracos', icon: AlertCircle },
      ]} value={activeTab} onChange={setActiveTab} variant="pills" fullWidth />

      <div className="mt-6">
        <TabPanel value="overview" activeValue={activeTab}>
          {/* Último Simulado — nota na escala oficial derivada do θ (TRI) */}
          {lastSimulado && (
            <Card variant="elevated" className="lg:col-span-3 perf-card group relative overflow-hidden" padding="lg">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <Badge variant="default" className="mb-2">
                      {lastSimulado.type} · {new Date(lastSimulado.date).toLocaleDateString('pt-BR')}
                    </Badge>
                    <h3 className="font-display text-display-sm text-text mb-1">Nota na escala (TRI)</h3>
                    <p className="text-text-muted text-ui-sm">
                      Derivada da proficiência θ por Item Response Theory
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-display-lg text-text">
                      {lastSimulado.scaleScore !== null ? lastSimulado.scaleScore : '—'}
                    </div>
                    <div className="text-ui-xs text-text-muted">
                      {lastSimulado.type === 'ENEM' ? '0–1000' : '200–800 por seção'}
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-bg-soft rounded-radius-lg">
                    <span className="text-ui-sm text-text-muted">Acertos</span>
                    <span className="font-medium text-text">{lastSimulado.correct} / {lastSimulado.questions}</span>
                  </div>
                  {Object.entries(lastSimulado.sectionScores).length > 0 && (
                    <div className="space-y-2">
                      <p className="text-ui-xs text-text-muted">Por seção</p>
                      {Object.entries(lastSimulado.sectionScores).map(([secao, valor]) => (
                        <div key={secao} className="flex items-center justify-between text-ui-sm">
                          <span className="text-text-muted">{({ RW: 'Leitura e Escrita', MA: 'Matemática', LC: 'Linguagens', CH: 'Humanas', CN: 'Natureza', MT: 'Matemática' } as Record<string, string>)[secao] ?? secao}</span>
                          <span className="font-medium text-text">{valor}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <Progress
                    value={
                      lastSimulado.scaleScore !== null
                        ? lastSimulado.type === 'ENEM'
                          ? lastSimulado.scaleScore / 10
                          : (lastSimulado.scaleScore / (800 * Math.max(1, Object.keys(lastSimulado.sectionScores).length))) * 100
                        : 0
                    }
                    max={100}
                    size="md"
                    variant="primary"
                    className="mt-4"
                  />
                </div>
              </div>
            </Card>
          )}
          {/* Relatório de Redação ENEM */}
          {essayError && (
            <div className="flex flex-wrap items-center gap-3">
              <p role="alert" className="text-red-500">{essayError}</p>
              <Button size="sm" variant="secondary" onClick={() => setEssayRetry(retry => retry + 1)}>Tentar novamente</Button>
            </div>
          )}
          {ultimaRedacao && (
            <Card variant="elevated" className="lg:col-span-3 perf-card group relative overflow-hidden" padding="lg">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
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
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <Badge variant="default" className="mb-2">
                      {ultimaRedacao.anulado ? 'Anulada' : 'Corrigida'}
                    </Badge>
                    <h3 className="font-display text-display-sm text-text mb-1">
                      Redação ENEM — {ultimaRedacao.tema}
                    </h3>
                    <p className="text-text-muted text-ui-sm">
                      {ultimaRedacao.palavras} palavras • {ultimaRedacao.linhas} linhas
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={cn(
                      'font-display text-display-lg tabular-nums',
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

                {/* Breakdown por competência */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                  {[
                    { id: 'c1', label: 'C1', nome: 'Norma culta' },
                    { id: 'c2', label: 'C2', nome: 'Compreensão' },
                    { id: 'c3', label: 'C3', nome: 'Organização' },
                    { id: 'c4', label: 'C4', nome: 'Conectivos' },
                    { id: 'c5', label: 'C5', nome: 'Intervenção' },
                  ].map((comp) => {
                    const nota = ultimaRedacao!.competencias[comp.id as CompetenciaId]
                    return (
                      <div
                        key={comp.id}
                        className={cn(
                          'p-4 rounded-radius-lg border border-border bg-bg-soft/50 group relative overflow-hidden',
                          'border-l-4',
                          nota === 0 ? 'border-red-400 bg-red-50/50' : 'border-accent-blue/30',
                        )}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative z-10 flex items-center justify-between mb-2">
                          <span className="font-medium text-text-muted">{comp.label}</span>
                          <span className={cn('font-display font-medium', corCompetencia(nota))}>
                            {nota}
                          </span>
                        </div>
                        <div className="text-ui-xs text-text-muted">{comp.nome}</div>
                        <Progress
                          value={nota}
                          max={200}
                          size="sm"
                          variant={nota === 0 ? 'danger' : nota >= 150 ? 'success' : nota >= 100 ? 'warning' : 'danger'}
                          className="relative mt-2 h-1.5"
                        />
                        <p className="text-ui-xs text-text-muted mt-1 line-clamp-2">
                          {ultimaRedacao.feedback[comp.id as CompetenciaId]}
                        </p>
                      </div>
                    )
                  })}
                </div>

                {/* Feedback qualitativo detalhado */}
                <div className="space-y-3">
                  <h4 className="font-medium text-text mb-3">Feedback por competência</h4>
                  {[
                    { id: 'c1', nome: 'C1 — Norma culta da língua escrita' },
                    { id: 'c2', nome: 'C2 — Compreensão da proposta' },
                    { id: 'c3', nome: 'C3 — Organização e coerência' },
                    { id: 'c4', nome: 'C4 — Conectivos e linguagem' },
                    { id: 'c5', nome: 'C5 — Proposta de intervenção' },
                  ].map((comp) => {
                    const nota = ultimaRedacao!.competencias[comp.id as CompetenciaId]
                    return (
                      <div key={comp.id} className="p-3 rounded-radius-lg border border-border/50 bg-bg-soft/30">
                        <div className="flex items-center justify-between mb-1">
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

                {!ultimaRedacao.anulado && (
                  <div className="mt-6 p-4 rounded-radius-lg bg-blue-50 border border-blue-100 text-blue-800 text-ui-sm">
                    <FileText className="w-4 h-4 mr-2 inline" />
                    <strong>Nota total:</strong> {ultimaRedacao.total} / 1000
                    ({percentualTotal(ultimaRedacao.total)}% do máximo)
                  </div>
                )}
              </div>
            </Card>
          )}

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Accuracy by Subject */}
            <Card variant="elevated" className="lg:col-span-2 perf-card" padding="lg">
              <h3 className="font-display text-display-sm text-text mb-2">Acertos por Matéria</h3>
              <p className="text-text-muted mb-6">Performance detalhada por área de conhecimento</p>
              <div className="space-y-5">
                {SUBJECTS.map(subject => {
                  const SubjectIcon = getSubjectIcon(subject.id)
                  const topics = topicPerformance.filter(t => t.subject === subject.id)
                  if (!topics.length) return null
                  const avgTheta = topics.reduce((s, t) => s + t.theta, 0) / topics.length
                  const avgAcc = Math.round(topics.reduce((s, t) => s + t.accuracy, 0) / topics.length)
                  const totalQ = topics.reduce((s, t) => s + t.attempts, 0)
                  const totalC = topics.reduce((s, t) => s + t.correct, 0)
                  return (
                    <div key={subject.id} className="group relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative flex items-center justify-between mb-2">
                        <div className="relative flex items-center gap-3">
                          <div className={cn('w-8 h-8 rounded-radius-md flex items-center justify-center group-hover:scale-110 transition-transform', `bg-${subject.color}/10`)}>
                            {SubjectIcon && <SubjectIcon className="w-4 h-4" style={{ color: subject.color }} />}
                          </div>
                          <div>
                            <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">{subject.name}</h4>
                            <p className="text-ui-xs text-text-muted">{topics.length} tópicos • {totalQ} questões</p>
                          </div>
                        </div>
                        <div className="relative text-right">
                          <span className="font-display text-display-sm text-text">{Math.round(avgTheta * 10) / 10}/10</span>
                          <span className="text-ui-sm text-text-muted ml-2">{avgAcc}% acerto</span>
                        </div>
                      </div>
                      <Progress value={avgTheta} max={10} size="md" variant={avgTheta >= 6 ? 'success' : avgTheta >= 4 ? 'warning' : 'danger'} className="h-2 relative" />
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* Quick Stats */}
            <Card variant="elevated" className="perf-card" padding="lg">
              <h3 className="font-display text-display-sm text-text mb-2">Resumo do Período</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-bg-soft rounded-radius-lg group">
                  <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{globalStats.totalQuestions}</div>
                  <div className="text-ui-xs text-text-muted">Questões Respondidas</div>
                </div>
                <div className="p-4 bg-bg-soft rounded-radius-lg group">
                  <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{globalStats.avgAccuracy}%</div>
                  <div className="text-ui-xs text-text-muted">Acerto Médio</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="p-4 bg-bg-soft rounded-radius-lg group">
                  <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{globalStats.totalTime} min</div>
                  <div className="text-ui-xs text-text-muted">Tempo Total</div>
                </div>
                <div className="p-4 bg-bg-soft rounded-radius-lg group">
                  <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{globalStats.totalQuestions ? Math.round(activity.reduce((sum, session) => sum + session.seconds, 0) / globalStats.totalQuestions) : 0} s/questão</div>
                  <div className="text-ui-xs text-text-muted">Tempo Médio/Questão</div>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-text">Sessões concluídas</h4>
                  <p className="text-ui-sm text-text-muted">{activity.length} sessões no histórico</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setActiveTab('evolution')}>Ver histórico</Button>
              </div>
            </Card>
          </div>
        </TabPanel>

        <TabPanel value="topics" activeValue={activeTab}>
          <div className="p-6 perf-card">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-display text-display-sm text-text">Todos os Tópicos</h3>
                <p className="text-text-muted">Detalhamento completo por tópico, ordenado por prioridade</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border text-left text-ui-sm text-text-muted">
                    <th className="pb-3 px-4">Matéria</th>
                    <th className="pb-3 px-4">Tópico</th>
                    <th className="pb-3 px-4 text-center">θ</th>
                    <th className="pb-3 px-4 text-center">Acertos</th>
                    <th className="pb-3 px-4 text-center">Tent.</th>
                    <th className="pb-3 px-4 text-center">% Acerto</th>
                    <th className="pb-3 px-4 text-center">Última prática</th>
                    <th className="pb-3 px-4 text-center">Estado</th>
                    <th className="pb-3 px-4 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {topicPerformance
                    .sort((a, b) => a.theta - b.theta)
                    .map((topic) => {
                      const SubjectIcon = getSubjectIcon(topic.subject)
                      const subjectColor = getSubjectColor(topic.subject)
                      const subjectName = getSubjectName(topic.subject)
                      return (
                        <tr key={`${topic.subject}-${topic.topic}`} className="border-b border-border/50 hover:bg-bg-soft/50 group">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <div className={cn('w-6 h-6 rounded-radius flex items-center justify-center group-hover:scale-110 transition-transform', `bg-${subjectColor}/10`)}>
                                {SubjectIcon && <SubjectIcon className={cn('w-3 h-3', `text-${subjectColor}`)} />}
                              </div>
                              <span className="text-ui-xs text-text-muted">{subjectName}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4 font-medium text-text group-hover:text-accent-blue transition-colors">{topic.topic}</td>
                          <td className="py-4 px-4 text-center">
                            <span className={cn('font-display font-medium', topic.theta >= 6 ? 'text-emerald-500' : topic.theta >= 4 ? 'text-amber-500' : 'text-red-500')}>
                              {topic.theta.toFixed(1)}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center text-text-muted">{topic.correct}</td>
                          <td className="py-4 px-4 text-center text-text-muted">{topic.attempts}</td>
                          <td className="py-4 px-4 text-center">
                            <span className={cn('font-medium', topic.accuracy >= 80 ? 'text-emerald-500' : topic.accuracy >= 60 ? 'text-amber-500' : 'text-red-500')}>
                              {topic.accuracy}%
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="text-ui-sm text-text-muted">{topic.lastPracticed}</span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Badge variant={
                              topic.state === 'strong' ? 'success' :
                              topic.state === 'weak' ? 'warning' : 'default'
                            } className="text-ui-xs group-hover:scale-105 transition-transform">
                              {topic.state === 'strong' ? 'Forte' : topic.state === 'weak' ? 'Fraco' : 'Médio'}
                            </Badge>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Button variant="ghost" size="sm" className="px-3 py-1 group">
                              {topic.state === 'weak' ? 'Priorizar' : 'Revisar'}
                              <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </TabPanel>

        <TabPanel value="evolution" activeValue={activeTab}>
          <Card variant="elevated" padding="lg">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="font-display text-display-sm text-text">Histórico de sessões</h3>
              <div className="flex gap-2 bg-bg-soft p-1 rounded-radius-lg" role="group" aria-label="Período">
                {PERIODS.map(p => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={cn(
                      'px-4 py-2 rounded-radius-md text-ui-sm font-medium transition-all group',
                      period === p ? 'bg-accent-blue text-white' : 'text-text-muted hover:text-text hover:bg-bg-card'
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

        <TabPanel value="weakness" activeValue={activeTab}>
          <Card variant="elevated" className="perf-card">
            <div className="p-6 border-b border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-display-sm text-text">Pontos Críticos</h3>
                  <p className="text-text-muted">Tópicos com θ &lt; 4.0 que precisam de atenção imediata</p>
                </div>
                <Badge variant="warning" className="text-ui-sm">{weakTopics.length} tópicos</Badge>
              </div>
            </div>
            <div className="p-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {weakTopics.map((topic) => {
                  const SubjectIcon = getSubjectIcon(topic.subject)
                  const subjectColor = getSubjectColor(topic.subject)
                  const subjectName = getSubjectName(topic.subject)
                  return (
                    <Card key={`${topic.subject}-${topic.topic}`} variant="elevated" className="border-l-4 border-amber-500 relative overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative p-6">
                        <div className="relative flex items-start gap-4">
                          <div className={cn('w-12 h-12 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform', `bg-${subjectColor}/10`)}>
                            {SubjectIcon && <SubjectIcon className={cn('w-6 h-6', `text-${subjectColor}`)} />}
                          </div>
                          <div className="relative flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">{topic.topic}</h4>
                              <Badge variant="warning" className="text-ui-xs">{subjectName}</Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-4 mb-4">
                              <div className="text-center p-3 bg-bg-soft rounded-radius-lg group">
                                <div className="font-display text-display-sm text-red-500 group-hover:text-accent-blue transition-colors">{topic.theta.toFixed(1)}</div>
                                <div className="text-ui-xs text-text-muted">θ atual</div>
                              </div>
                              <div className="text-center p-3 bg-bg-soft rounded-radius-lg group">
                                <div className="font-display text-display-sm text-amber-500 group-hover:text-accent-blue transition-colors">{topic.accuracy}%</div>
                                <div className="text-ui-xs text-text-muted">Acerto</div>
                              </div>
                              <div className="text-center p-3 bg-bg-soft rounded-radius-lg group">
                                <div className="font-display text-display-sm text-text-muted group-hover:text-accent-blue transition-colors">{topic.attempts}</div>
                                <div className="text-ui-xs text-text-muted">Tentativas</div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" className="flex-1 group" variant="primary">
                                <Target className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Priorizar
                              </Button>
                              <Button size="sm" variant="ghost" className="flex-1 group">
                                <Brain className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Conceito
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </div>
          </Card>
        </TabPanel>
      </div>
    </div>
  )
}
