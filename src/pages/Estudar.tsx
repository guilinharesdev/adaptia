"use client";

import { useState, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { SUBJECTS, MOCK_USER } from '../lib/utils'
import { getUserData, getSubjectIcon, getSubjectColor, getSubjectName, SUBJECT_ICONS } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { Tabs, TabPanel } from '../components/ui/Tabs'
import { Avatar } from '../components/ui/Avatar'
import { Skeleton } from '../components/ui/Skeleton'
import { Separator } from '../components/ui/Separator'
import { cn } from '../lib/utils'
import {
  BookOpen,
  Brain,
  Zap,
  Target,
  TrendingUp,
  ArrowRight,
  Filter,
  ChevronDown,
  CheckCircle,
  Clock,
  PlayCircle,
  Settings,
  RefreshCw,
  Star,
  Trophy,
} from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

const STUDY_MODES = [
  { id: 'adaptive', name: 'Adaptativo', desc: 'IA escolhe tópico e dificuldade baseada no seu θ', icon: Brain, color: 'accent-blue', recommended: true },
  { id: 'review', name: 'Revisão Dirigida', desc: 'Foca nos seus tópicos mais fracos (θ < 4.0)', icon: Target, color: 'amber', recommended: false },
  { id: 'weakness', name: 'Correção de Falhas', desc: 'Sessão intensiva no seu tópico mais crítico', icon: Zap, color: 'red', recommended: false },
  { id: 'custom', name: 'Personalizado', desc: 'Você escolhe matéria, tópico e dificuldade', icon: Settings, color: 'purple', recommended: false },
]

const TOPICS_BY_SUBJECT = {
  mat: ['Porcentagem', 'Regra de Três', 'Funções', 'Geometria Plana', 'Geometria Espacial', 'Probabilidade', 'Estatística', 'Análise Combinatória', 'Equações', 'Logaritmos'],
  fis: ['Cinemática', 'Dinâmica', 'Trabalho e Energia', 'Eletrostática', 'Eletrodinâmica', 'Ondas', 'Óptica', 'Termodinâmica', 'Hidrostática', 'Física Moderna'],
  qui: ['Estequiometria', 'Soluções', 'Ácidos e Bases', 'Eletroquímica', 'Química Orgânica', 'Ligações Químicas', 'Termoquímica', 'Cinética Química', 'Equilíbrio', 'Química Ambiental'],
  bio: ['Citologia', 'Genética', 'Evolução', 'Ecologia', 'Fisiologia Humana', 'Botânica', 'Zoologia', 'Biologia Molecular', 'Biotech', 'Parasitologia'],
  lin: ['Interpretação', 'Gramática', 'Redação', 'Literatura', 'Língua Inglesa', 'Língua Espanhola', 'Semântica', 'Sintaxe', 'Morfologia', 'Fonologia'],
  hum: ['História do Brasil', 'História Geral', 'Geografia do Brasil', 'Geografia Geral', 'Filosofia', 'Sociologia', 'Geopolítica', 'Economia', 'Direitos Humanos', 'Meio Ambiente'],
}

export function Estudar() {
  gsap.registerPlugin(ScrollTrigger)

  const { user } = useAuth()
  const navigate = useNavigate()
  const [activeMode, setActiveMode] = useState('adaptive')
  const [activeSubject, setActiveSubject] = useState<(typeof SUBJECTS)[number]['id']>('mat')
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])
  const [questionCount, setQuestionCount] = useState(10)
  const [difficulty, setDifficulty] = useState<'mixed' | 'easy' | 'medium' | 'hard'>('mixed')
  const [isStarting, setIsStarting] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Get real user data
  const userData = getUserData(user)
  const { topics: topicPerformance, reviews } = userData
  const weakTopics = topicPerformance.filter(t => t.state === 'weak')
  const currentSubject = SUBJECTS.find(s => s.id === activeSubject)
  const subjectTopics = TOPICS_BY_SUBJECT[activeSubject as keyof typeof TOPICS_BY_SUBJECT] || []
  const subjectWeakTopics = weakTopics.filter(w => w.subject === activeSubject)

  useEffect(() => {
    setMounted(true)
    const ctx = gsap.context(() => {
      gsap.fromTo('.study-card', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' })
      gsap.fromTo('.mode-card', { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 0.3, stagger: 0.04, ease: 'back.out(1.5)' })
      gsap.fromTo('.subject-btn', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.03, ease: 'power3.out', delay: 0.1 })
    })
    return () => ctx.revert()
  }, [])

  const handleStartSession = async () => {
    setIsStarting(true)
    await new Promise(r => setTimeout(r, 800))
    setIsStarting(false)
    let topics = selectedTopics
    if (activeMode === 'adaptive' && topics.length === 0) {
      // Modo adaptativo sem tópicos escolhidos: foca nos mais fracos (θ mais baixo),
      // ou seja, onde há maior ganho esperado com prática direcionada.
      const sorted = [...subjectWeakTopics].sort((a, b) => a.theta - b.theta)
      topics = sorted.slice(0, 3).map(w => w.topic)
      if (topics.length === 0) topics = subjectTopics
    }
    navigate('/quiz', { state: { mode: activeMode, subject: activeSubject, topics, count: questionCount, difficulty } })
  }

  const toggleTopic = (topic: string) => {
    setSelectedTopics(prev => prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic])
  }

  const colorMap: Record<string, string> = {
    'accent-blue': 'var(--accent-blue)',
    'amber': 'var(--accent-amber, #f59e0b)',
    'red': 'var(--accent-red, #ef4444)',
    'purple': 'var(--accent-purple, #a855f7)',
    'teal': 'var(--accent-teal, #00D4AA)',
    'orange': 'var(--accent-orange, #FF6B35)',
  }

  if (!mounted) {
    return (
      <div className="space-y-6 lg:space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-4">
            <div className="h-6 w-32 bg-bg-soft rounded animate-pulse" />
            <div className="h-10 w-80 bg-bg-soft rounded animate-pulse" />
          </div>
          <div className="h-12 w-48 bg-bg-soft rounded animate-pulse" />
        </div>
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i} variant="elevated" className="mode-card animate-pulse" padding="lg" />
            ))}
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <Badge variant="primary" className="mb-3">Modo Estudo</Badge>
          <h1 className="font-display text-display-lg text-text">O que vamos <span className="text-gradient">estudar hoje</span>?</h1>
          <p className="text-text-muted mt-2 max-w-xl">Escolha um modo, a IA cuida do resto. Dificuldade, tópico e ritmo — tudo calibrado no seu θ.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" size="sm" className="group"><Filter className="w-4 h-4 group-hover:rotate-90 transition-transform" /> Filtros</Button>
          <Button variant="ghost" size="sm" className="group"><RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform" /> Resetar</Button>
        </div>
      </div>

      {/* Study Modes */}
      <section className="study-card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Badge variant="default" className="mb-2">Escolha seu Modo</Badge>
            <h2 className="font-display text-display-sm text-text">Como você quer estudar?</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STUDY_MODES.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setActiveMode(mode.id)}
              className={cn(
                'mode-card card-interactive p-6 text-left relative overflow-hidden group',
                activeMode === mode.id
                  ? 'border-accent-blue/50 bg-accent-blue/5 shadow-glow-blue'
                  : 'hover:border-accent-blue/30'
              )}
            >
              {mode.recommended && (
                <Badge variant="new" className="absolute -top-2 -right-2 group-hover:scale-105 transition-transform">Recomendado</Badge>
              )}
              <div className={cn('w-12 h-12 rounded-radius-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform', `bg-${mode.color}/10`)}>
                <mode.icon className={cn('w-6 h-6', `text-${mode.color}`)} />
              </div>
              <h3 className="font-medium text-text mb-1">{mode.name}</h3>
              <p className="text-ui-sm text-text-muted mb-4">{mode.desc}</p>
              {activeMode === mode.id && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-accent-blue" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Subject Selection */}
      <section className="study-card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Badge variant="default" className="mb-2">Matéria</Badge>
            <h2 className="font-display text-display-sm text-text">{currentSubject?.name}</h2>
            <p className="text-text-muted mt-1">{currentSubject?.topics} tópicos disponíveis</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {SUBJECTS.map((subject) => {
            const SubjectIcon = subject.icon ? SUBJECT_ICONS[subject.icon] : null
            return (
              <button
                key={subject.id}
                onClick={() => { setActiveSubject(subject.id); setSelectedTopics([]); }}
                className={cn(
                  'subject-btn card-interactive p-4 text-center relative overflow-hidden group',
                  activeSubject === subject.id
                    ? 'border-accent-blue bg-accent-blue/5 shadow-glow-blue'
                    : 'hover:border-accent-blue/30'
                )}
              >
                <div className={cn('w-10 h-10 mx-auto mb-2 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform', `bg-${subject.color}/10`)}>
                  {SubjectIcon && <SubjectIcon className={cn('w-5 h-5', `text-${subject.color}`)} />}
                </div>
                <span className="text-ui-sm font-medium text-text">{subject.name}</span>
                {activeSubject === subject.id && <div className="absolute bottom-0 left-0 right-0 h-1 bg-accent-blue" />}
              </button>
            )
          })}
        </div>

        {/* Topic Selection (when custom mode) */}
        {(activeMode === 'custom' || activeMode === 'adaptive') && (
          <Card variant="elevated" className="mb-6 study-card">
            <div className="p-6 border-b border-border">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <Badge variant="default" className="mb-2">Tópicos de {currentSubject?.name}</Badge>
                  <h3 className="font-display text-display-sm text-text">Selecione os tópicos</h3>
                  <p className="text-text-muted mt-1">{subjectWeakTopics.length} tópicos fracos detectados • {subjectTopics.length} total</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedTopics(selectedTopics.length === subjectTopics.length ? [] : subjectTopics)} className="group">
                  {selectedTopics.length === subjectTopics.length ? 'Desmarcar todos' : 'Marcar todos'}
                  <ChevronDown className="w-4 h-4 ml-1 transition-transform group-hover:rotate-180" />
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {subjectTopics.map((topic) => {
                  const weak = subjectWeakTopics.find(w => w.topic === topic)
                  const isWeak = !!weak
                  return (
                    <label key={topic} className={cn(
                      'card-interactive p-3 flex items-center gap-3 relative overflow-hidden group',
                      selectedTopics.includes(topic)
                        ? 'border-accent-blue bg-accent-blue/5'
                        : isWeak
                        ? 'border-amber-500/30 bg-amber-500/5'
                        : ''
                    )}>
                      <input
                        type="checkbox"
                        checked={selectedTopics.includes(topic)}
                        onChange={() => toggleTopic(topic)}
                        className="w-4 h-4 rounded border-border text-accent-blue focus:ring-accent-blue"
                      />
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-text truncate">{topic}</span>
                          {isWeak && <Badge variant="warning" className="text-ui-xs group-hover:scale-105 transition-transform">θ {weak?.theta}</Badge>}
                        </div>
                        {isWeak && <p className="text-ui-xs text-amber-500 mt-0.5">⚠️ {weak?.accuracy}% acerto • {weak?.attempts} tentativas</p>}
                      </div>
                      {selectedTopics.includes(topic) && (
                        <CheckCircle className="w-5 h-5 text-accent-blue group-hover:scale-110 transition-transform" />
                      )}
                    </label>
                  )
                })}
              </div>
            </div>
          </Card>
        )}

        {/* Weak Topics Quick Access */}
        {subjectWeakTopics.length > 0 && (
          <Card variant="elevated" className="mb-6 study-card">
            <div className="p-6 border-b border-border">
              <Badge variant="warning" className="mb-2">⚠ Tópicos Críticos (θ &lt; 4.0)</Badge>
              <h3 className="font-display text-display-sm text-text">Foque aqui para maior ganho</h3>
            </div>
            <div className="p-6 space-y-3">
              {subjectWeakTopics.slice(0, 3).map((weak, i) => (
                <button
                  key={weak.topic}
                  onClick={() => { setSelectedTopics([weak.topic]); setActiveMode('weakness'); }}
                  className="card-interactive p-4 flex items-center gap-4 group relative overflow-hidden"
                  style={{ transitionDelay: `${i * 50}ms` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative w-10 h-10 rounded-radius-lg bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Target className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="relative flex-1 min-w-0">
                    <h4 className="font-medium text-text truncate group-hover:text-accent-blue transition-colors">{weak.topic}</h4>
                    <div className="flex items-center gap-3 mt-1">
                      <Badge variant="warning" className="text-ui-xs">θ {weak.theta}</Badge>
                      <span className="text-ui-xs text-text-muted">{weak.accuracy}% acerto • {weak.attempts} tentativas</span>
                    </div>
                  </div>
                  <div className="relative flex items-center gap-2">
                    <Progress value={100 - weak.accuracy} max={100} size="sm" className="flex-1 max-w-xs" variant="warning" />
                    <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors group-hover:translate-x-1" />
                  </div>
                </button>
              ))}
            </div>
          </Card>
        )}
      </section>

      {/* Session Config */}
      <section className="study-card">
        <Card variant="elevated">
          <div className="p-6 border-b border-border">
            <Badge variant="primary" className="mb-2">Configurar Sessão</Badge>
            <h2 className="font-display text-display-sm text-text">Ajuste os parâmetros</h2>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="label">Número de Questões</label>
                <div className="flex items-center gap-4">
                  <Button variant="ghost" size="sm" onClick={() => setQuestionCount(Math.max(3, questionCount - 1))} aria-label="Diminuir" className="group">
                    <svg className="w-5 h-5 group-hover:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" /></svg>
                  </Button>
                  <div className="w-20 text-center">
                    <span className="font-display text-display-sm text-text">{questionCount}</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setQuestionCount(Math.min(30, questionCount + 1))} aria-label="Aumentar" className="group">
                    <svg className="w-5 h-5 group-hover:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  </Button>
                </div>
                <p className="text-ui-xs text-text-muted mt-1">Entre 3 e 30 questões</p>
              </div>

              <div>
                <label className="label">Dificuldade</label>
                <div className="flex flex-wrap gap-2">
                  {(['mixed', 'easy', 'medium', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDifficulty(d)}
                      className={cn(
                        'px-4 py-2 rounded-radius-lg text-ui-sm font-medium transition-all',
                        difficulty === d
                          ? 'bg-accent-blue text-white'
                          : 'bg-bg-soft text-text-muted hover:text-text hover:bg-bg-card'
                      )}
                    >
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Modo Atual</label>
                <div className="flex items-center gap-3 p-3 bg-bg-soft rounded-radius-lg group">
                  {(() => {
                    const mode = STUDY_MODES.find(m => m.id === activeMode)
                    return (
                      <div className="flex items-center gap-3">
                        <div className={cn('w-10 h-10 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform', `bg-${mode?.color}/10`)}>
                          {mode?.icon && <mode.icon className={cn('w-5 h-5', `text-${mode?.color}`)} />}
                        </div>
                        <div>
                          <h4 className="font-medium text-text">{mode?.name}</h4>
                          <p className="text-ui-xs text-text-muted">{mode?.desc}</p>
                        </div>
                      </div>
                    )
                  })()}
                </div>
              </div>
            </div>

            {/* Summary */}
            <Separator className="my-4" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-3 bg-bg-soft rounded-radius-lg group">
                <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">{questionCount}</div>
                <div className="text-ui-xs text-text-muted">Questões</div>
              </div>
              <div className="p-3 bg-bg-soft rounded-radius-lg group">
                <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">{activeMode === 'custom' ? selectedTopics.length : 'IA'}</div>
                <div className="text-ui-xs text-text-muted">Tópicos</div>
              </div>
              <div className="p-3 bg-bg-soft rounded-radius-lg group">
                <div className="font-display text-display-sm text-text capitalize group-hover:text-accent-blue transition-colors">{difficulty}</div>
                <div className="text-ui-xs text-text-muted">Dificuldade</div>
              </div>
              <div className="p-3 bg-bg-soft rounded-radius-lg group">
                <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">~{Math.round(questionCount * 1.5)} min</div>
                <div className="text-ui-xs text-text-muted">Tempo estimado</div>
              </div>
            </div>

            {/* Start Button */}
            <div className="pt-4 border-t border-border">
              <Button
                size="lg"
                className="w-full group"
                onClick={handleStartSession}
                disabled={isStarting || (activeMode === 'custom' && selectedTopics.length === 0)}
              >
                {isStarting ? (
                  <>
                    <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                    Preparando...
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                    Iniciar Sessão de {questionCount} Questões
                  </>
                )}
              </Button>
              <p className="text-center text-ui-xs text-text-muted mt-3">
                Modo: <strong>{STUDY_MODES.find(m => m.id === activeMode)?.name}</strong> •
                {activeMode === 'custom' ? `${selectedTopics.length} tópicos selecionados` : 'IA seleciona automaticamente'}
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* Recommended Sessions */}
      <section className="study-card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Badge variant="default" className="mb-2">Sessões Sugeridas</Badge>
            <h2 className="font-display text-display-sm text-text">Baseado no seu perfil</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card variant="elevated" className="card-interactive p-6 group relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative flex items-start gap-4">
              <div className="w-12 h-12 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Brain className="w-6 h-6 text-accent-blue" />
              </div>
              <div className="relative flex-1">
                <h3 className="font-medium text-text mb-1 group-hover:text-accent-blue transition-colors">Sessão Adaptativa Pura</h3>
                <p className="text-ui-sm text-text-muted">IA escolhe tudo: tópico, dificuldade, ordem. Ideal para progresso contínuo.</p>
              </div>
            </div>
            <Button variant="ghost" className="mt-4 w-full group" onClick={() => { setActiveMode('adaptive'); handleStartSession(); }}>
              <Zap className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Iniciar Agora
            </Button>
          </Card>

          <Card variant="elevated" className="card-interactive p-6 group relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative flex items-start gap-4">
              <div className="w-12 h-12 rounded-radius-lg bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Target className="w-6 h-6 text-amber-500" />
              </div>
              <div className="relative flex-1">
                <h3 className="font-medium text-text mb-1 group-hover:text-accent-blue transition-colors">Correção de Falhas</h3>
                <p className="text-ui-sm text-text-muted">Foco total no seu tópico mais fraco: {weakTopics[0]?.topic || '—'}</p>
              </div>
            </div>
            <Button variant="ghost" className="mt-4 w-full group" onClick={() => { setActiveMode('weakness'); handleStartSession(); }}>
              <Target className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Corrigir Agora
            </Button>
          </Card>

          <Card variant="elevated" className="card-interactive p-6 group relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative flex items-start gap-4">
              <div className="w-12 h-12 rounded-radius-lg bg-purple-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Trophy className="w-6 h-6 text-purple-400" />
              </div>
              <div className="relative flex-1">
                <h3 className="font-medium text-text mb-1 group-hover:text-accent-blue transition-colors">Simulado Rápido</h3>
                <p className="text-ui-sm text-text-muted">20 questões cronometradas no estilo ENEM/SAT. Teste seu ritmo.</p>
              </div>
            </div>
            <Button variant="ghost" className="mt-4 w-full group" onClick={() => navigate('/simulados')}>
              <Trophy className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Ver Simulados
            </Button>
          </Card>
        </div>
      </section>
    </div>
  )
}