"use client";

import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { SUBJECTS } from '../lib/utils'
import { getUserData, getSubjectIcon, getSubjectColor, getSubjectName } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { Avatar } from '../components/ui/Avatar'
import { ProgressSteps } from '../components/ui/Progress'
import { cn } from '../lib/utils'
import {
  Zap,
  Target,
  Trophy,
  TrendingUp,
  BookOpen,
  RotateCcw,
  BarChart3,
  Brain,
  ArrowRight,
  Flame,
  Award,
  Users,
  Clock,
  CheckCircle,
  Sparkles,
  Settings,
  Medal,
  Crown,
  Calendar,
  PlayCircle,
  Eye,
} from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

export function Dashboard() {
  gsap.registerPlugin(ScrollTrigger)

  const { user } = useAuth()
  const containerRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  // Get real user data
  const userData = getUserData(user)
  const { stats, topics, reviews, activity: recentActivity } = userData

  const xpToNext = 1000 - (user?.xp || 0) % 1000
  const xpProgress = ((user?.xp || 0) % 1000) / 1000 * 100

  useEffect(() => {
    setMounted(true)
    
    const ctx = gsap.context(() => {
      // Hero entrance
      gsap.fromTo('.hero-content',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }
      )

      // Stagger stat cards
      gsap.fromTo('.stat-card',
        { opacity: 0, scale: 0.9 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.4,
          ease: 'back.out(1.5)',
          stagger: 0.05,
          scrollTrigger: { trigger: '.stats-row', start: 'top 90%' },
        }
      )

      // Stagger main cards
      gsap.fromTo('.dash-card',
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          ease: 'power3.out',
          stagger: 0.06,
          scrollTrigger: { trigger: '.dash-grid', start: 'top 85%' },
        }
      )

      // Sidebar cards
      gsap.fromTo('.sidebar-card',
        { opacity: 0, x: 30 },
        {
          opacity: 1,
          x: 0,
          duration: 0.5,
          ease: 'power3.out',
          stagger: 0.08,
          scrollTrigger: { trigger: '.sidebar', start: 'top 90%' },
        }
      )

      // Quick actions
      gsap.fromTo('.quick-action',
        { opacity: 0, x: -20 },
        {
          opacity: 1,
          x: 0,
          duration: 0.4,
          ease: 'power3.out',
          stagger: 0.08,
          scrollTrigger: { trigger: '.quick-actions', start: 'top 90%' },
        }
      )
    }, containerRef)

    return () => ctx.revert()
  }, [])

  if (!mounted) {
    return (
      <div ref={containerRef} className="space-y-8 lg:space-y-12">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 via-transparent to-accent-blue-hover/5" />
          <div className="relative hero-content">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-6">
              <div className="space-y-4">
                <div className="h-8 w-48 bg-bg-soft rounded animate-pulse" />
                <div className="h-12 w-80 bg-bg-soft rounded animate-pulse" />
                <div className="h-6 w-64 bg-bg-soft rounded animate-pulse" />
              </div>
              <div className="h-12 w-48 bg-bg-soft rounded animate-pulse" />
            </div>
            <div className="stats-row grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => (
                <Card key={i} variant="elevated" className="stat-card p-5 text-center animate-pulse" />
              ))}
            </div>
          </div>
        </section>
        <div className="dash-grid grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {[...Array(3)].map((_, i) => (
              <Card key={i} variant="elevated" className="dash-card animate-pulse" padding="lg" />
            ))}
          </div>
          <div className="space-y-6 sidebar">
            {[...Array(5)].map((_, i) => (
              <Card key={i} variant="elevated" className="sidebar-card animate-pulse" padding="lg" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Progress steps for level progression
  const levelSteps = [
    { label: 'Iniciante', completed: (user?.level || 1) > 1, current: (user?.level || 1) === 1, icon: <Sparkles className="w-4 h-4" /> },
    { label: 'Intermediário', completed: (user?.level || 1) > 5, current: (user?.level || 1) === 5, icon: <Target className="w-4 h-4" /> },
    { label: 'Avançado', completed: (user?.level || 1) > 15, current: (user?.level || 1) === 15, icon: <Trophy className="w-4 h-4" /> },
    { label: 'Expert', completed: (user?.level || 1) > 30, current: (user?.level || 1) === 30, icon: <Crown className="w-4 h-4" /> },
    { label: 'Mestre', completed: false, current: (user?.level || 1) >= 50, icon: <Medal className="w-4 h-4" /> },
  ]

  const weakTopics = topics.filter(t => t.state === 'weak')
  const todayReviews = reviews.filter(r => r.dueDate === 'Hoje' || r.overdue)
  const criticalWeak = [...weakTopics]
    .filter(topic => SUBJECTS.some(subject => subject.id === topic.subject))
    .sort((a, b) => a.theta - b.theta)[0]
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
  const dailyQuestions = user?.studyOverview?.dailyQuestions
  const answeredToday = dailyQuestions?.[today] ?? 0
  const lastSevenDays = Object.values(dailyQuestions ?? {}).reduce((total, count) => total + count, 0)
  const dailyGoal = user?.dailyGoal ?? 10

  return (
    <div ref={containerRef} className="space-y-6 lg:space-y-8">
      <section aria-label="Plano de estudo de hoje" className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 space-y-2">
          <h2 className="text-lg font-semibold">Meta de hoje</h2>
          {dailyQuestions ? (
            <>
              <p>{answeredToday} de {dailyGoal} questões respondidas</p>
              <Progress value={Math.min(answeredToday, dailyGoal)} max={dailyGoal} />
              <p className="text-text-muted">{answeredToday >= dailyGoal
                ? 'Meta atingida!'
                : `Faltam ${dailyGoal - answeredToday} para a meta de hoje.`}</p>
              <p className="text-sm text-text-muted">{lastSevenDays} questões nos últimos 7 dias · horário de Brasília</p>
            </>
          ) : <p className="text-text-muted">Dados da meta indisponíveis nesta sessão.</p>}
          <Link to="/perfil" className="inline-block text-accent-blue hover:underline">Ajustar meta</Link>
        </Card>
        <Card className="p-5 space-y-2">
          <h2 className="text-lg font-semibold">O que estudar agora</h2>
          {todayReviews.length > 0 ? (
            <>
              <p className="text-text-muted">Você tem questões erradas para revisar hoje.</p>
              <Link to="/revisao" className="inline-block text-accent-blue hover:underline">Revisar questões erradas</Link>
            </>
          ) : criticalWeak ? (
            <>
              <p className="text-text-muted">Pratique {criticalWeak.topic}, um dos tópicos com menor desempenho.</p>
              <Link to="/estudar" state={{ focus: criticalWeak }} className="inline-block text-accent-blue hover:underline">
                Praticar {criticalWeak.topic}
              </Link>
            </>
          ) : (
            <>
              <p className="text-text-muted">Faça uma sessão para receber sugestões com base nas suas respostas.</p>
              <Link to="/estudar" className="inline-block text-accent-blue hover:underline">Escolher matéria</Link>
            </>
          )}
        </Card>
      </section>
      {/* Hero Header */}
      <section className="relative overflow-hidden">
        <div className="relative hero-content">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8 mb-8">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent-blue/5 border border-accent-blue/10 rounded-radius-lg mb-4">
                <div className="w-6 h-6 rounded-full bg-accent-blue flex items-center justify-center">
                  <Sparkles className="w-3 h-3 text-white" />
                </div>
                <Badge variant="new" className="inline-flex items-center gap-1 text-base">
                  Bem-vindo de volta, {user?.name?.split(' ')[0] || 'Estudante'}! 👋
                </Badge>
              </div>
              <h1 className="font-display text-display-lg text-text mb-4 tracking-tight">
                Seu painel de <span className="text-gradient">controle total</span>
              </h1>
              <p className="text-ui-lg text-text-muted max-w-2xl">
                Acompanhe seu progresso, veja o que estudar hoje e mantenha sua ofensiva ativa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/estudar" className="btn-primary group px-6 py-3 text-base">
                <BookOpen className="w-5 h-5 transition-transform group-hover:scale-110" />
                Estudar Agora
              </Link>
              <Link to="/revisao" className="btn-secondary group px-6 py-3 text-base">
                <RotateCcw className="w-5 h-5 transition-transform group-hover:rotate-90" />
                Revisão ({todayReviews.length})
              </Link>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="stats-row grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
            <Card variant="elevated" className="stat-card p-3 sm:p-4 lg:p-5 text-center group relative min-w-0 shadow-none border border-accent-blue/20 hover:border-accent-blue/40 transition-colors">
              <div className="relative w-10 h-10 mx-auto mb-2 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
                <Zap className="w-5 h-5 text-accent-blue" />
              </div>
              <div className="relative font-display text-display-md text-text tabular-nums leading-tight truncate">{user?.xp?.toLocaleString() || '0'}</div>
              <div className="relative text-ui-xs text-text-muted mt-1 truncate">XP Total</div>
              <Progress value={xpProgress} max={100} size="sm" className="mt-2 relative w-full max-w-xs mx-auto" variant="primary" />
              <p className="relative text-ui-[10px] text-text-muted mt-1 truncate">{xpToNext} XP para próximo nível</p>
            </Card>
            <Card variant="elevated" className="stat-card p-3 sm:p-4 lg:p-5 text-center group relative min-w-0 shadow-none border border-accent-blue/20 hover:border-accent-blue/40 transition-colors">
              <div className="relative w-10 h-10 mx-auto mb-2 rounded-radius-lg bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
                <Flame className="w-5 h-5 text-amber-500" />
              </div>
              <div className="relative font-display text-display-md text-text tabular-nums leading-tight truncate">{user?.streak || 0}</div>
              <div className="relative text-ui-xs text-text-muted mt-1 truncate">Dias de Streak</div>
              <Badge variant="warning" className="mt-1.5 inline-flex px-3 py-1 text-xs">🔥 Ofensiva Ativa</Badge>
            </Card>
            <Card variant="elevated" className="stat-card p-3 sm:p-4 lg:p-5 text-center group relative min-w-0 shadow-none border border-accent-blue/20 hover:border-accent-blue/40 transition-colors">
              <div className="relative w-10 h-10 mx-auto mb-2 rounded-radius-lg bg-purple-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
                <Trophy className="w-5 h-5 text-purple-400" />
              </div>
              <div className="relative font-display text-display-md text-text tabular-nums leading-tight truncate">#{user?.rank || 147}</div>
              <div className="relative text-ui-xs text-text-muted mt-1 truncate">Ranking Global</div>
              <Badge variant="success" className="mt-1.5 inline-flex px-3 py-1 text-xs">Top {Math.round((user?.rank || 147) / 10000 * 100)}%</Badge>
            </Card>
            <Card variant="elevated" className="stat-card p-3 sm:p-4 lg:p-5 text-center group relative min-w-0 shadow-none border border-accent-blue/20 hover:border-accent-blue/40 transition-colors">
              <div className="relative w-10 h-10 mx-auto mb-2 rounded-radius-lg bg-emerald-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="relative font-display text-display-md text-text tabular-nums leading-tight truncate">{user?.level || 1}</div>
              <div className="relative text-ui-xs text-text-muted mt-1 truncate">Nível Atual</div>
              <Progress value={xpProgress} max={100} size="sm" className="mt-1.5 relative w-full max-w-xs mx-auto" variant="gradient" />
            </Card>
            <Card variant="elevated" className="stat-card p-3 sm:p-4 lg:p-5 text-center group relative min-w-0 shadow-none border border-accent-blue/20 hover:border-accent-blue/40 transition-colors">
              <div className="relative w-10 h-10 mx-auto mb-2 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
                <Award className="w-5 h-5 text-accent-blue" />
              </div>
              <div className="relative font-display text-display-md text-text tabular-nums leading-tight truncate">{stats.medalsCount}</div>
              <div className="relative text-ui-xs text-text-muted mt-1 truncate">Medalhas</div>
              <div className="relative flex items-center justify-center gap-0.5 mt-1.5">
                <span className="text-amber-400 text-xs">★</span>
                <span className="text-amber-300 text-xs">★</span>
                <span className="text-gray-400 text-xs">★</span>
                <span className="text-gray-500 text-xs">★</span>
                <span className="text-gray-600 text-xs">★</span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="dash-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 w-full">
        {/* Left Column - Priority Actions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Priority */}
          <Card variant="elevated" className="dash-card relative overflow-hidden" padding="lg">
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-accent-blue/10 to-transparent rounded-full blur-3xl" />
            <div className="relative">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <Badge variant="primary" className="mb-2">Prioridade de Hoje</Badge>
                  <h2 className="font-display text-display-sm text-text">Revisão Espaçada + Fraquezas</h2>
                  <p className="text-text-muted mt-1">
                    {todayReviews.length} itens para revisar + {weakTopics.length} tópicos abaixo de θ 4.0
                  </p>
                </div>
                {todayReviews.length > 0 && <Badge variant="new">URGENTE</Badge>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <Link to="/revisao" className="card-interactive p-4 bg-bg-soft/50 rounded-radius-lg group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative flex items-center gap-4">
                    <div className="w-12 h-12 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <RotateCcw className="w-6 h-6 text-accent-blue" />
                    </div>
                    <div>
                      <h4 className="font-medium text-text">Revisão Espaçada</h4>
                      <p className="text-ui-sm text-text-muted">{todayReviews.length} itens vencidos hoje</p>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors ml-auto group-hover:translate-x-1" />
                </Link>

                {criticalWeak && (
                  <Link to="/estudar" state={{ focus: criticalWeak }} className="card-interactive p-4 bg-bg-soft/50 rounded-radius-lg group relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative flex items-center gap-4">
                      <div className="w-12 h-12 rounded-radius-lg bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Target className="w-6 h-6 text-amber-500" />
                      </div>
                      <div>
                        <h4 className="font-medium text-text">Fechar Fraqueza Crítica</h4>
                        <p className="text-ui-sm text-text-muted">{criticalWeak.topic} — θ {criticalWeak.theta}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors ml-auto group-hover:translate-x-1" />
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/revisao" className="btn-primary group">
                  <RotateCcw className="w-5 h-5 transition-transform group-hover:rotate-90" />
                  Iniciar Revisão ({todayReviews.length} itens)
                </Link>
                {criticalWeak && (
                  <Link to="/estudar" state={{ focus: criticalWeak }} className="btn-secondary group">
                    <Target className="w-5 h-5 transition-transform group-hover:scale-110" />
                    Estudar {criticalWeak.topic}
                  </Link>
                )}
                <Link to="/desempenho" className="btn-ghost group">
                  <BarChart3 className="w-5 h-5" />
                  Ver Detalhes
                </Link>
              </div>
            </div>
          </Card>

          {/* Weak Topics */}
          <Card variant="elevated" className="dash-card" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <div>
                <Badge variant="warning" className="mb-2">Atenção Necessária</Badge>
                <h2 className="font-display text-display-sm text-text">Tópicos Abaixo de θ 4.0</h2>
                <p className="text-text-muted mt-1">Estes precisam de atenção imediata para não atrapalharem seu desempenho</p>
              </div>
              {weakTopics.length > 0 && (
                <Badge variant="outline" className="text-ui-sm">
                  {weakTopics.length} crítico{weakTopics.length > 1 ? 's' : ''}
                </Badge>
              )}
            </div>

            <div className="space-y-3">
              {weakTopics.length > 0 ? (
                weakTopics.map((topic, i) => {
                  const subjectColor = getSubjectColor(topic.subject)
                  const SubjectIcon = getSubjectIcon(topic.subject)
                  const subjectName = getSubjectName(topic.subject)
                  const bgStyle = { background: `linear-gradient(135deg, ${subjectColor}CC, ${subjectColor})` } as React.CSSProperties
                  return (
                    <Link
                      key={`${topic.subject}:${topic.topic}`}
                      to="/estudar"
                      state={{ focus: topic }}
                      className="card-interactive p-4 bg-bg-soft/50 rounded-radius-lg group flex items-center gap-4 quick-action relative overflow-hidden"
                      style={{ transitionDelay: `${i * 50}ms` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative w-10 h-10 rounded-radius-lg bg-gradient-to-br flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform" style={bgStyle}>
                        {SubjectIcon && <SubjectIcon className="w-5 h-5 text-white" />}
                      </div>
                      <div className="relative flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium text-text truncate group-hover:text-accent-blue transition-colors">{topic.topic}</h4>
                          <Badge variant="outline" className="text-ui-xs ml-2">{subjectName}</Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <Progress value={100 - topic.accuracy} max={100} size="sm" className="flex-1 max-w-xs" variant="warning" />
                          <span className="text-ui-sm font-mono text-amber-500 font-medium tabular-nums">{topic.accuracy}% acerto</span>
                        </div>
                        <p className="text-ui-xs text-text-muted mt-1">{topic.theta}/10 θ • {topic.attempts} tentativas</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors group-hover:translate-x-1" />
                    </Link>
                  )
                })
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 mx-auto mb-3 text-emerald-400" />
                  <h4 className="font-medium text-text mb-1">Nenhuma fraqueza crítica! 🎉</h4>
                  <p className="text-text-muted">Todos seus tópicos estão acima de θ 4.0. Continue assim!</p>
                </div>
              )}
            </div>
          </Card>

          {/* Recent Activity */}
          <Card variant="elevated" className="dash-card" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <div>
                <Badge variant="default" className="mb-2">Atividade Recente</Badge>
                <h2 className="font-display text-display-sm text-text">Suas Últimas Sessões</h2>
              </div>
              <Link to="/desempenho" className="btn-ghost text-ui-sm group">
                Ver tudo <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

            <div className="space-y-3">
              {recentActivity.slice(0, 5).map((activity, i) => {
                const activityColor = getSubjectColor(activity.subject)
                const SubjectIcon = getSubjectIcon(activity.subject)
                const bgStyle = { background: `linear-gradient(135deg, ${activityColor}CC, ${activityColor})` } as React.CSSProperties
                const accuracy = activity.correct / activity.questions
                return (
                  <div
                    key={activity.id}
                    className="flex items-center gap-4 p-3 bg-bg-soft/50 rounded-radius-lg group relative overflow-hidden transition-all hover:bg-bg-soft"
                    style={{ transitionDelay: `${i * 30}ms` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative w-10 h-10 rounded-radius-lg bg-gradient-to-br flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform" style={bgStyle}>
                      {SubjectIcon && <SubjectIcon className="w-5 h-5 text-white" />}
                    </div>
                    <div className="relative flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-text truncate">{activity.topic}</h4>
                        <span className="text-ui-xs text-text-muted">{activity.date}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <Badge
                          variant={accuracy > 0.7 ? 'success' : accuracy > 0.5 ? 'warning' : 'default'}
                          className="text-ui-xs group-hover:scale-105 transition-transform"
                        >
                          {activity.correct}/{activity.questions} acertos
                        </Badge>
                        <span className="text-ui-xs text-text-muted">{activity.time} min</span>
                      </div>
                    </div>
                    <div className="relative flex items-center gap-2 text-text-muted">
                      <Clock className="w-4 h-4" />
                      <span className="text-ui-xs tabular-nums">{Math.round(activity.seconds / activity.questions)}s/questão</span>
                    </div>
                  </div>
                )
              })}
              {recentActivity.length === 0 && (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 mx-auto mb-3 text-text-muted/30" />
                  <h4 className="font-medium text-text mb-1">Nenhuma atividade recente</h4>
                  <p className="text-text-muted">Comece sua primeira sessão de estudos!</p>
                  <Link to="/estudar" className="btn-primary mt-4 inline-flex">
                    <PlayCircle className="w-4 h-4" /> Iniciar Sessão
                  </Link>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6 sidebar">
          {/* Profile Card */}
          <Card variant="gradient-border" className="overflow-hidden sidebar-card relative" padding="lg">
            <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/20 to-accent-blue-hover/20" />
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-accent-blue/10 to-transparent rounded-full blur-3xl" />
            <div className="relative z-10 pt-8 pb-8">
              <div className="flex items-center gap-4">
                <Avatar name={user?.name} size="xl" border className="group-hover:scale-105 transition-transform duration-base" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-display text-display-sm text-text">{user?.name}</h3>
                  <p className="text-ui-sm text-text-muted">Nível {user?.level ?? 1} • {user?.xp?.toLocaleString() ?? '0'} XP</p>
                </div>
              </div>
              <Progress value={xpProgress} max={100} className="mt-4" variant="gradient" />
              <p className="text-ui-xs text-text-muted mt-1">{xpToNext} XP para o nível {(user?.level ?? 1) + 1}</p>
            </div>
          </Card>

          {/* Level Progress */}
          <Card variant="elevated" className="sidebar-card" padding="lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <Badge variant="primary" className="mb-2">Progressão de Nível</Badge>
                <h3 className="font-display text-display-sm text-text">Nível {user?.level ?? 1} → {(user?.level ?? 1) + 1}</h3>
              </div>
              <div className="text-right">
                <span className="font-display text-display-sm text-accent-blue">{xpProgress.toFixed(0)}%</span>
                <span className="text-ui-xs text-text-muted ml-2">completo</span>
              </div>
            </div>
            <ProgressSteps steps={levelSteps} orientation="vertical" />
          </Card>

          {/* Streak Card */}
          <Card variant="elevated" className="sidebar-card relative overflow-hidden" padding="lg">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-amber-500/10 to-transparent rounded-full blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <Badge variant="warning" className="mb-2">Sua Ofensiva</Badge>
                  <h3 className="font-display text-display-sm text-text">{user?.streak} dias</h3>
                </div>
                <Flame className="w-8 h-8 text-amber-500/50" />
              </div>
              <div className="grid grid-cols-7 gap-2 mb-4">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-radius-md bg-bg-soft flex items-center justify-center group-hover:bg-accent-blue/10 group-hover:text-accent-blue transition-all"
                    style={{ transitionDelay: `${i * 50}ms` }}
                  >
                    <span className="text-ui-xs font-medium text-text-muted">D</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 text-ui-sm text-text-muted">
                <Flame className="w-4 h-4 text-amber-500" />
                <span>Melhor streak: 34 dias</span>
              </div>
            </div>
          </Card>

          {/* Next Milestone */}
          <Card variant="elevated" className="sidebar-card relative overflow-hidden" padding="lg">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-emerald-500/10 to-transparent rounded-full blur-2xl" />
            <div className="relative">
              <Badge variant="success" className="mb-3">Próximo Marco</Badge>
              <h3 className="font-display text-display-sm text-text mb-2">Nível {(user?.level ?? 1) + 1}</h3>
              <Progress value={xpProgress} max={100} variant="primary" />
              <p className="text-ui-sm text-text-muted mt-2">{xpToNext} XP restantes</p>
              <div className="mt-4 p-3 bg-bg-soft rounded-radius-lg">
                <p className="text-ui-sm text-text-muted">Recompensas do nível {(user?.level ?? 1) + 1}:</p>
                <ul className="mt-2 space-y-1 text-ui-xs text-text-muted">
                  <li className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-emerald-500" /> Nova medalha evolutiva</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-emerald-500" /> Avatar exclusivo</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-3 h-3 text-emerald-500" /> +500 XP bônus</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Quick Actions */}
          <Card variant="elevated" className="sidebar-card" padding="lg">
            <div className="mb-6">
              <Badge variant="default" className="mb-2">Ações Rápidas</Badge>
              <h3 className="font-display text-display-sm text-text">O que fazer agora?</h3>
            </div>
            <div className="space-y-3 quick-actions">
              <Link to="/estudar" className="card-interactive p-4 flex items-center gap-4 group quick-action relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative w-10 h-10 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <BookOpen className="w-5 h-5 text-accent-blue" />
                </div>
                <div className="relative">
                  <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">Sessão Adaptativa</h4>
                  <p className="text-ui-xs text-text-muted">IA escolhe o tópico ideal</p>
                </div>
                <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors ml-auto group-hover:translate-x-1" />
              </Link>
              <Link to="/revisao" className="card-interactive p-4 flex items-center gap-4 group quick-action relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative w-10 h-10 rounded-radius-lg bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <RotateCcw className="w-5 h-5 text-amber-500" />
                </div>
                <div className="relative">
                  <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">Revisão Espaçada</h4>
                  <p className="text-ui-xs text-text-muted">{todayReviews.length} itens prontos</p>
                </div>
                <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors ml-auto group-hover:translate-x-1" />
              </Link>
              <Link to="/simulados" className="card-interactive p-4 flex items-center gap-4 group quick-action relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative w-10 h-10 rounded-radius-lg bg-purple-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Target className="w-5 h-5 text-purple-400" />
                </div>
                <div className="relative">
                  <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">Simulado ENEM/SAT</h4>
                  <p className="text-ui-xs text-text-muted">Prova completa cronometrada</p>
                </div>
                <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors ml-auto group-hover:translate-x-1" />
              </Link>
              <Link to="/ranking" className="card-interactive p-4 flex items-center gap-4 group quick-action relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative w-10 h-10 rounded-radius-lg bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Trophy className="w-5 h-5 text-amber-500" />
                </div>
                <div className="relative">
                  <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">Ver Ranking</h4>
                  <p className="text-ui-xs text-text-muted">Sua posição: #{user?.rank}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-accent-blue transition-colors ml-auto group-hover:translate-x-1" />
              </Link>
            </div>
          </Card>

          {/* Upcoming Simulated */}
          <Card variant="elevated" className="sidebar-card relative overflow-hidden" padding="lg">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-purple-500/10 to-transparent rounded-full blur-2xl" />
            <div className="relative">
              <Badge variant="info" className="mb-3">Próximo Simulado Sugerido</Badge>
              <h3 className="font-display text-display-sm text-text mb-4">ENEM Completo - Dia 1</h3>
              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between p-3 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative flex items-center gap-3">
                    <div className="w-10 h-10 rounded-radius-lg bg-blue-500/10 flex items-center justify-center">
                      <BookOpen className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="font-medium text-text">Linguagens + Humanas</h4>
                      <p className="text-ui-xs text-text-muted">90 questões • 5h30</p>
                    </div>
                  </div>
                  <Badge variant="success">Recomendado</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative flex items-center gap-3">
                    <div className="w-10 h-10 rounded-radius-lg bg-emerald-500/10 flex items-center justify-center">
                      <BookOpen className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="font-medium text-text">Natureza + Matemática</h4>
                      <p className="text-ui-xs text-text-muted">90 questões • 5h30</p>
                    </div>
                  </div>
                  <Badge variant="default">Dia 2</Badge>
                </div>
              </div>
              <Link to="/simulados" className="btn-primary w-full group">
                <Calendar className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                Agendar Simulado
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  </div>
  )
}
