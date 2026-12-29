"use client";

import { useState, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { readExamDraft, type ExamMode } from '../lib/exam-draft'
import { ENEM_QUESTION_COUNT, MOCK_EXAM_EDITIONS, SAT_QUESTION_COUNT } from '../lib/mock-exams'
import { getUserData, getSubjectIcon, getSubjectColor, getSubjectName, SUBJECT_ICONS } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { Tabs, TabPanel } from '../components/ui/Tabs'
import { Progress as CircularProgress } from '../components/ui/Progress'
import { Skeleton } from '../components/ui/Skeleton'
import { Separator } from '../components/ui/Separator'
import { cn } from '../lib/utils'
import {
  Target,
  Trophy,
  Clock,
  Calendar,
  CheckCircle,
  AlertCircle,
  Brain,
  Zap,
  ArrowRight,
  PlayCircle,
  Flag,
  Star,
  Award,
  BookOpen,
  FileText,
  Timer,
  TrendingUp,
  Filter,
  Download,
  Eye,
  Settings,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

const ENEM_AREAS = [
  { id: 'linguagens', name: 'Linguagens', icon: BookOpen, color: '#F59E0B', questions: 45, time: '1h30', weight: 25 },
  { id: 'humanas', name: 'Humanas', icon: Trophy, color: '#EC4899', questions: 45, time: '1h30', weight: 25 },
  { id: 'natureza', name: 'Natureza', icon: Target, color: '#10B981', questions: 45, time: '1h30', weight: 25 },
  { id: 'matematica', name: 'Matemática', icon: Target, color: '#0052CC', questions: 45, time: '1h30', weight: 25 },
]

const SAT_MODULES = [
  { id: 'rw1', name: 'Reading & Writing - Módulo 1', icon: BookOpen, color: '#8B5CF6', questions: 27, time: '32 min', adaptive: true },
  { id: 'rw2', name: 'Reading & Writing - Módulo 2', icon: BookOpen, color: '#8B5CF6', questions: 27, time: '32 min', adaptive: true },
  { id: 'math1', name: 'Math - Módulo 1', icon: Target, color: '#0052CC', questions: 22, time: '35 min', adaptive: true },
  { id: 'math2', name: 'Math - Módulo 2', icon: Target, color: '#0052CC', questions: 22, time: '35 min', adaptive: true },
]

export function Simulados() {
  gsap.registerPlugin(ScrollTrigger)

  const { user, isDemo } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('enem')
  const [satSimuladoIndex, setSatSimuladoIndex] = useState(0) // 0-9 para os 10 simulados SAT
  const [enemSimuladoIndex, setEnemSimuladoIndex] = useState(0) // 0-9 para os 10 simulados ENEM
  const [mounted, setMounted] = useState(false)
  const owner = isDemo ? undefined : user?.id
  const drafts = (['enem', 'sat'] as const).flatMap(mode => {
    const draft = owner ? readExamDraft(owner, mode) : null
    return draft ? [{ mode, draft }] : []
  })

  function openExam(mode: ExamMode, edition: number, resumeExam = false) {
    if (!resumeExam && owner && readExamDraft(owner, mode) &&
      !window.confirm('Começar um novo simulado e substituir o progresso salvo desta prova?')) return
    navigate('/quiz', { state: {
      mode, subject: mode, topics: [], count: mode === 'enem' ? ENEM_QUESTION_COUNT : SAT_QUESTION_COUNT,
      difficulty: 'mixed', simuladoIndex: edition, resumeExam,
    } })
  }

  // Get real user data
  const userData = getUserData(user)
  const { simulados: simuladoHistory } = userData

  useEffect(() => {
    setMounted(true)
    gsap.fromTo('.simulados-card', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' })
  }, [])

  const enemTotalQuestions = ENEM_AREAS.reduce((s, a) => s + a.questions, 0)
  const enemTotalTime = ENEM_AREAS.reduce((s, a) => s + parseInt(a.time), 0)
  const satTotalQuestions = SAT_MODULES.reduce((s, m) => s + m.questions, 0)
  const satTotalTime = SAT_MODULES.reduce((s, m) => s + parseInt(m.time), 0)

  const lastEnem = simuladoHistory.find(s => s.type === 'ENEM')
  const lastSat = simuladoHistory.find(s => s.type === 'SAT')

  if (!mounted) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-4">
            <div className="h-6 w-32 bg-bg-soft rounded animate-pulse" />
            <div className="h-10 w-80 bg-bg-soft rounded animate-pulse" />
          </div>
          <div className="h-12 w-48 bg-bg-soft rounded animate-pulse" />
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card variant="elevated" className="simulados-card animate-pulse" padding="lg" />
            <Card variant="elevated" className="animate-pulse" padding="lg" />
          </div>
          <div className="space-y-6">
            <Card variant="elevated" className="animate-pulse" padding="lg" />
            <Card variant="elevated" className="animate-pulse" padding="lg" />
            <Card variant="elevated" className="animate-pulse" padding="lg" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {drafts.map(({ mode, draft }) => (
        <Card key={mode} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-semibold">{mode.toUpperCase()} — edição {draft.edition + 1}</p>
            <p className="text-sm text-text-muted">
              {draft.finished ? 'Resultado pendente de envio' : 'Progresso salvo neste navegador'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => openExam(mode, draft.edition, true)}>Continuar {mode.toUpperCase()}</Button>
            <Button variant="secondary" onClick={() => openExam(mode, draft.edition)}>Reiniciar</Button>
          </div>
        </Card>
      ))}
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <Badge variant="primary" className="mb-3">Simulados Oficiais</Badge>
          <h1 className="font-display text-display-lg text-text">Teste seu <span className="text-gradient">desempenho real</span></h1>
          <p className="text-text-muted mt-2 max-w-xl">
            Simulados de treino ENEM e SAT com cronômetro, correção automática e relatório.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" size="sm" className="group"><Download className="w-4 h-4 group-hover:scale-110 transition-transform" /> Baixar Gabaritos</Button>
          <Button variant="ghost" size="sm" className="group"><Eye className="w-4 h-4 group-hover:scale-110 transition-transform" /> Ver Gabaritos</Button>
          <Button variant="ghost" size="sm" className="group"><Settings className="w-4 h-4 group-hover:rotate-90 transition-transform" /> Configurar</Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={[
        { value: 'enem', label: 'ENEM Completo', icon: Target, count: 2 },
        { value: 'sat', label: 'SAT Digital', icon: Trophy, count: 1 },
        { value: 'history', label: 'Histórico', icon: Clock, count: simuladoHistory.length },
        { value: 'config', label: 'Configurações', icon: Settings },
      ]} value={activeTab} onChange={setActiveTab} variant="pills" fullWidth />

      <div className="mt-6">
        {/* ENEM Tab */}
        <TabPanel value="enem" activeValue={activeTab}>
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Main Card */}
            <div className="lg:col-span-2 space-y-6">
              {/* ENEM Main Card */}
              <Card variant="elevated" className="simulados-card relative overflow-hidden" padding="lg">
                <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-accent-blue/10 to-transparent rounded-full blur-3xl" />
                <div className="relative">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <Badge variant="primary" className="mb-2">ENEM Oficial</Badge>
                      <h2 className="font-display text-display-lg text-text">Simulado ENEM Completo</h2>
                      <p className="text-text-muted mt-2">180 questões em quatro áreas • 5h de prova objetiva • Redação opcional e nota TRI estimada</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-display text-display-md text-text">180</div>
                        <div className="text-ui-xs text-text-muted">Questões</div>
                      </div>
                      <div className="w-px h-12 bg-border mx-4" />
                      <div className="text-right">
                        <div className="font-display text-display-md text-text">5h</div>
                        <div className="text-ui-xs text-text-muted">Duração Total</div>
                      </div>
                    </div>
                  </div>

                  {/* Areas */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    {ENEM_AREAS.map((area) => {
                      const Icon = area.icon
                      return (
                        <div key={area.id} className="p-4 bg-bg-soft rounded-radius-lg border border-border/50 hover:border-accent-blue/30 transition-colors group relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-br from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div className="relative flex items-center gap-3 mb-3">
                            <div className={cn("w-10 h-10 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform", `bg-${area.color}/10`)}>
                              <Icon className={cn("w-5 h-5", `text-${area.color}`)} />
                            </div>
                          <div>
                            <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">{area.name}</h4>
                            <p className="text-ui-xs text-text-muted">{area.questions} questões • {area.time}</p>
                          </div>
                        </div>
                        <Progress value={area.weight} max={100} size="sm" variant={area.color === '#0052CC' ? 'primary' : 'default'} className="relative" />
                        <div className="relative flex items-center justify-between text-ui-xs text-text-muted mt-2">
                          <span>Peso: {area.weight}%</span>
                          <span>{area.questions} questões</span>
                        </div>
                      </div>
                    )
                  })}
                  </div>

                  {/* Redação */}
                  <div className="p-4 bg-gradient-to-r from-accent-blue/10 to-amber-500/10 rounded-radius-lg border border-accent-blue/20 mb-6 group relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative flex items-center justify-between">
                      <div className="relative flex items-center gap-3">
                        <div className="w-10 h-10 rounded-radius-lg bg-gradient-to-br from-accent-blue to-amber-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <FileText className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">Redação de treino ENEM</h4>
                          <p className="text-ui-xs text-text-muted">Proposta de intervenção social • 5 competências × 200 pts</p>
                        </div>
                      </div>
                      <Badge variant="primary" className="group-hover:scale-105 transition-transform">Opcional</Badge>
                    </div>
                  </div>

                  {/* Start Button */}
                  <div className="flex flex-wrap gap-3">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-ui-xs text-text-muted">Selecionar simulado:</span>
                        <select
                          value={enemSimuladoIndex}
                          onChange={(e) => setEnemSimuladoIndex(parseInt(e.target.value))}
                          className="text-ui-xs text-text bg-bg-soft border border-border rounded px-2 py-1"
                        >
                          {[...Array(MOCK_EXAM_EDITIONS)].map((_, i) => (
                            <option key={i} value={i}>Simulado {i + 1}</option>
                          ))}
                        </select>
                      </div>
                      <Button size="lg" className="flex-1 min-w-[200px] group" onClick={() => openExam('enem', enemSimuladoIndex)}>
                        <PlayCircle className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                        Iniciar ENEM Completo
                      </Button>
                    </div>
                    <Button variant="secondary" className="group" onClick={() => console.log('Schedule ENEM')}>
                      <Calendar className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                      Agendar
                    </Button>
                    <Button variant="ghost" className="group" onClick={() => console.log('Simulated ENEM')}>
                      <Eye className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                      Ver Gabarito
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Tips Card */}
              <Card variant="elevated" className="border-l-4 border-accent-blue relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-r from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative p-6">
                  <div className="relative flex items-start gap-4">
                    <div className="w-10 h-10 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                      <Brain className="w-5 h-5 text-accent-blue" />
                    </div>
                    <div className="relative">
                      <h3 className="font-medium text-text mb-2 group-hover:text-accent-blue transition-colors">Dicas para o ENEM</h3>
                      <ul className="space-y-2 text-ui-sm text-text-muted">
                        <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-accent-blue flex-shrink-0 group-hover:scale-110 transition-transform" /> Leia a redação primeiro (20 min) para ativar o cérebro</li>
                        <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-accent-blue flex-shrink-0 group-hover:scale-110 transition-transform" /> Faça as fáceis primeiro, marque as difíceis para voltar</li>
                        <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-accent-blue flex-shrink-0 group-hover:scale-110 transition-transform" /> Controle o tempo: ~1min/questão nas exatas, ~1:30 nas humanas</li>
                        <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-accent-blue flex-shrink-0 group-hover:scale-110 transition-transform" /> Redação: agente + modo + efeito + detalhamento = 200 pts</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Last Result */}
              <Card variant="elevated" className="relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative p-6 border-b border-border">
                  <Badge variant="default" className="mb-2">Último Resultado</Badge>
                  <h3 className="font-display text-display-sm text-text">Simulado ENEM</h3>
                </div>
                <div className="relative p-6">
                  {lastEnem && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-accent-blue/10 to-amber-500/10 rounded-radius-lg group relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative">
                          <div className="font-display text-display-lg text-text">{lastEnem.score}</div>
                          <div className="text-ui-sm text-text-muted">Média TRI • {lastEnem.date}</div>
                        </div>
                        <div className="relative text-right">
                          <div className="font-display text-display-md text-amber-500">
                          {lastEnem.redação?.total ?? 880}
                        </div>
                          <div className="text-ui-xs text-text-muted">Redação</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        {ENEM_AREAS.map(area => (
                          <div key={area.id} className="p-3 bg-bg-soft rounded-radius-lg text-center group">
                            <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">{lastEnem.areas[area.id]}</div>
                            <div className="text-ui-xs text-text-muted">{area.name}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <Button variant="ghost" className="w-full mt-4 group" onClick={() => console.log('Ver detalhes')}>
                    <Eye className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Ver Relatório Completo
                  </Button>
                </div>
              </Card>

              {/* Next Simulation */}
              <Card variant="elevated" className="border-l-4 border-amber-500 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative p-6">
                  <div className="relative flex items-start gap-4">
                    <div className="w-12 h-12 rounded-radius-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                      <Calendar className="w-6 h-6 text-amber-500" />
                    </div>
                    <div className="relative">
                      <h3 className="font-medium text-text mb-2 group-hover:text-accent-blue transition-colors">Próximo Simulado Sugerido</h3>
                      <p className="text-text-muted mb-4">Baseado no seu ritmo, o ideal é fazer um simulado completo a cada 2 semanas.</p>
                      <div className="flex items-center gap-4 text-ui-sm text-text-muted">
                        <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> Próximo: Sábado</span>
                        <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> 08:00 - 13:30</span>
                      </div>
                    </div>
                  </div>
                  <Button variant="secondary" className="mt-4 w-full group">Agendar Próximo <Calendar className="w-4 h-4 ml-2 group-hover:scale-110 transition-transform" /></Button>
                </div>
              </Card>

              {/* Quick Stats */}
              <Card variant="elevated" className="relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative p-6">
                  <h3 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Suas Estatísticas ENEM</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">{simuladoHistory.filter(s => s.type === 'ENEM').length}</div>
                      <div className="text-ui-xs text-text-muted">Simulados Feitos</div>
                    </div>
                    <div className="p-3 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">{lastEnem ? Math.max(0, lastEnem.score - (simuladoHistory.find(s => s.type === 'ENEM' && s.id !== lastEnem.id)?.score || 0)) : 0} pts</div>
                      <div className="text-ui-xs text-text-muted">Evolução Total</div>
                    </div>
                    <div className="p-3 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">{lastEnem ? Math.round(Object.values(lastEnem.areas).reduce((a, b) => a + b, 0) / 4 / 1000 * 100) : 0}%</div>
                      <div className="text-ui-xs text-text-muted">Acerto Médio</div>
                    </div>
                    <div className="p-3 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">5h 12min</div>
                      <div className="text-ui-xs text-text-muted">Tempo Médio/Dia</div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </TabPanel>

        {/* SAT Tab */}
        <TabPanel value="sat" activeValue={activeTab}>
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card variant="elevated" className="relative overflow-hidden" padding="lg">
                <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-purple-500/10 to-transparent rounded-full blur-3xl" />
                <div className="relative">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <Badge variant="primary" className="mb-2">SAT Digital</Badge>
                      <h2 className="font-display text-display-lg text-text">Simulado SAT Digital</h2>
                      <p className="text-text-muted mt-2">Duas seções, quatro módulos cronometrados e nota estimada</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-display text-display-md text-text">{satTotalQuestions}</div>
                        <div className="text-ui-xs text-text-muted">Questões</div>
                      </div>
                      <div className="w-px h-12 bg-border mx-4" />
                      <div className="text-right">
                        <div className="font-display text-display-md text-text">2h14</div>
                        <div className="text-ui-xs text-text-muted">Duração Total</div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    {SAT_MODULES.map((module, i) => (
                      <div key={module.id} className={cn('p-4 rounded-radius-lg border transition-colors group relative overflow-hidden', i < 2 ? 'border-purple-500/30 bg-purple-500/5' : 'border-accent-blue/30 bg-accent-blue/5')}>
                        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative flex items-center gap-3 mb-3">
                          <div className={cn("w-10 h-10 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform", `bg-${module.color}/10`)}>
                            {module.icon && <module.icon className={cn("w-5 h-5", `text-${module.color}`)} />}
                          </div>
                          <div className="relative flex-1">
                            <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">{module.name}</h4>
                            <p className="text-ui-xs text-text-muted">{module.questions} questões • {module.time}</p>
                          </div>
                        </div>
                        <div className="relative flex items-center gap-2">
                          <Badge variant="primary" className="text-ui-xs group-hover:scale-105 transition-transform">Cronometrado</Badge>
                          <Progress value={50} max={100} size="sm" className="w-24 relative" variant="primary" />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-ui-xs text-text-muted">Selecionar simulado:</span>
                        <select
                          value={satSimuladoIndex}
                          onChange={(e) => setSatSimuladoIndex(parseInt(e.target.value))}
                          className="text-ui-xs text-text bg-bg-soft border border-border rounded px-2 py-1"
                        >
                          {[...Array(MOCK_EXAM_EDITIONS)].map((_, i) => (
                            <option key={i} value={i}>Simulado {i + 1}</option>
                          ))}
                        </select>
                      </div>
                      <Button size="lg" className="flex-1 min-w-[200px] group" onClick={() => openExam('sat', satSimuladoIndex)}>
                        <PlayCircle className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                        Iniciar SAT Completo
                      </Button>
                    </div>
                    <Button variant="secondary" className="group" onClick={() => console.log('Schedule SAT')}>
                      <Calendar className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                      Agendar
                    </Button>
                    <Button variant="ghost" className="group" onClick={() => console.log('Practice SAT')}>
                      <Target className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                      Módulo Avulso
                    </Button>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" className="border-l-4 border-purple-500 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative p-6">
                  <div className="relative flex items-start gap-4">
                    <div className="w-10 h-10 rounded-radius-lg bg-purple-500/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                      <Brain className="w-5 h-5 text-purple-400" />
                    </div>
                    <div className="relative">
                      <h3 className="font-medium text-text mb-2 group-hover:text-accent-blue transition-colors">Como funciona o simulado SAT</h3>
                      <ul className="space-y-2 text-ui-sm text-text-muted">
                        <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-purple-400 flex-shrink-0 group-hover:scale-110 transition-transform" /> Cada edição tem módulos definidos antes do início</li>
                        <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-purple-400 flex-shrink-0 group-hover:scale-110 transition-transform" /> Ritmo é crucial: 1:11 min/questão (R&W) e 1:35 (Math)</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </TabPanel>

        {/* History Tab */}
        <TabPanel value="history" activeValue={activeTab}>
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <Badge variant="default" className="mb-2">Histórico Completo</Badge>
                <h2 className="font-display text-display-sm text-text">Todos os seus simulados</h2>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="group"><Filter className="w-4 h-4 group-hover:rotate-90 transition-transform" /> Filtrar</Button>
                <Button variant="ghost" size="sm" className="group"><Download className="w-4 h-4 group-hover:scale-110 transition-transform" /> Exportar CSV</Button>
              </div>
            </div>

            <div className="space-y-4">
              {simuladoHistory.map((sim, i) => {
                const typeColor = sim.type === 'ENEM' ? 'accent-blue' : 'purple'
                const TypeIcon = sim.type === 'ENEM' ? Target : Trophy
                return (
                  <Card key={sim.id} variant="elevated" className="simulados-card group relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative p-6">
                      <div className="relative flex items-center justify-between">
                        <div className="relative flex items-center gap-4">
                          <div className={cn("w-12 h-12 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform", `bg-${typeColor}/10`)}>
                            {TypeIcon && <TypeIcon className={cn("w-6 h-6", `text-${typeColor}`)} />}
                          </div>
                          <div className="relative">
                            <div className="flex items-center gap-3">
                              <Badge variant={sim.type === 'ENEM' ? 'primary' : 'info'} className="group-hover:scale-105 transition-transform">{sim.type}</Badge>
                              <span className="font-medium text-text group-hover:text-accent-blue transition-colors">{sim.type === 'ENEM' ? `Média TRI: ${sim.score}` : `Total: ${sim.score}`}</span>
                            </div>
                            <p className="text-ui-sm text-text-muted">{sim.date} • {sim.status}</p>
                          </div>
                        </div>
                        <div className="relative flex items-center gap-3">
                          {sim.type === 'ENEM' && (
                            <div className="relative flex items-center gap-4">
                              {ENEM_AREAS.map(a => (
                                <div key={a.id} className="relative text-center group">
                                  <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">{sim.areas[a.id] ?? '—'}</div>
                                  <div className="text-ui-xs text-text-muted">{a.name.slice(0,3)}</div>
                                </div>
                              ))}
                            </div>
                          )}
                          {sim.type === 'SAT' && (
                            <div className="relative flex items-center gap-4">
                              <div className="relative text-center group">
                                <div className="font-display text-display-sm text-purple-400 group-hover:text-accent-blue transition-colors">{sim.areas.rw ?? '—'}</div>
                                <div className="text-ui-xs text-text-muted">R&W</div>
                              </div>
                              <div className="w-px h-8 bg-border mx-4" />
                              <div className="relative text-center group">
                                <div className="font-display text-display-sm text-accent-blue group-hover:text-purple-400 transition-colors">{sim.areas.math ?? '—'}</div>
                                <div className="text-ui-xs text-text-muted">Math</div>
                              </div>
                            </div>
                          )}
                          <div className="relative flex items-center gap-3">
                            {sim.redação && (
                              <div className="relative flex items-center gap-1 group">
                                <FileText className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                                <span className="font-medium text-text group-hover:text-accent-blue transition-colors">
                                  {sim.redação.total}
                                </span>
                              </div>
                            )}
                            <div className="relative flex gap-2">
                              <Button variant="ghost" size="sm" className="group" onClick={() => console.log('Ver detalhes')}>
                                <Eye className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Ver
                              </Button>
                              <Button variant="ghost" size="sm" className="group" onClick={() => console.log('Baixar')}>
                                <Download className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> PDF
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                )
              })}
              {simuladoHistory.length === 0 && (
                <Card variant="elevated" className="p-12 text-center group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative">
                    <Target className="w-16 h-16 mx-auto mb-4 text-text-muted/30" />
                    <h3 className="font-display text-display-sm text-text mb-2">Nenhum simulado realizado</h3>
                    <p className="text-text-muted mb-6">Faça seu primeiro simulado para acompanhar sua evolução</p>
                    <Button variant="primary" className="group" onClick={() => setActiveTab('enem')}>
                      <PlayCircle className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Iniciar Primeiro Simulado
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </TabPanel>

        {/* Config Tab */}
        <TabPanel value="config" activeValue={activeTab}>
          <div className="space-y-6">
            <Card variant="elevated" className="relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-6 border-b border-border">
                <h3 className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">Configurações de Simulados</h3>
                <p className="text-text-muted mt-1">Personalize como os simulados funcionam para você</p>
              </div>
              <div className="relative p-6 space-y-6">
                <div>
                  <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Tempo & Cronômetro</h4>
                  <div className="space-y-4">
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Cronômetro Visível</h5>
                        <p className="text-ui-sm text-text-muted">Mostra tempo restante durante o simulado</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Alertas de Tempo</h5>
                        <p className="text-ui-sm text-text-muted">Avisa quando restam 30min, 15min, 5min</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Auto-pausar ao sair da aba</h5>
                        <p className="text-ui-sm text-text-muted">Pausa automático se trocar de janela</p>
                      </div>
                      <input type="checkbox" className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Correção & Feedback</h4>
                  <div className="space-y-4">
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Correção Imediata</h5>
                        <p className="text-ui-sm text-text-muted">Mostra gabarito logo após cada questão</p>
                      </div>
                      <input type="checkbox" className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Explicação Detalhada</h5>
                        <p className="text-ui-sm text-text-muted">Mostra resolução passo a passo após erro</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Relatório de Competências (ENEM)</h5>
                        <p className="text-ui-sm text-text-muted">Análise por competência cognitiva</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Notificações & Agendamento</h4>
                  <div className="space-y-4">
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Lembrete de Simulado Agendado</h5>
                        <p className="text-ui-sm text-text-muted">Notifica 1 dia e 1 hora antes</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Sugestão Semanal de Simulado</h5>
                        <p className="text-ui-sm text-text-muted">IA sugere melhor dia baseada no seu ritmo</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                    <label className="flex items-center justify-between group relative">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Relatório Semanal por Email</h5>
                        <p className="text-ui-sm text-text-muted">Resumo de desempenho enviado toda segunda</p>
                      </div>
                      <input type="checkbox" className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                    </label>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </TabPanel>
      </div>
    </div>
  )
}
