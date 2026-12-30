"use client";

import { useState, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { SUBJECTS, MOCK_USER } from '../lib/utils'
import { getUserData, getSubjectIcon, getSubjectColor, getSubjectName, type ReviewItem } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { Avatar } from '../components/ui/Avatar'
import { Skeleton } from '../components/ui/Skeleton'
import { Separator } from '../components/ui/Separator'
import { cn, iconTint } from '../lib/utils'
import {
  RotateCcw,
  X,
  Clock,
  Calendar,
  CheckCircle,
  AlertCircle,
  Brain,
  Zap,
  ArrowRight,
  ChevronDown,
  PlayCircle,
  BookOpen,
  Star,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  Globe,
} from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

export function Revisao() {
  gsap.registerPlugin(ScrollTrigger)

  const { user } = useAuth()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<'all' | 'today' | 'overdue' | 'upcoming'>('all')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [topicFilter, setTopicFilter] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [selectedItems, setSelectedItems] = useState<ReviewItem['id'][]>([])
  const [mounted, setMounted] = useState(false)

  // Get real user data
  const userData = getUserData(user)
  const { reviews: allReviews } = userData
  const subjects = [...new Set(allReviews.map(item => item.subject))]
  const topics = [...new Set(allReviews.filter(item => !subjectFilter || item.subject === subjectFilter)
    .map(item => item.topic))].sort((a, b) => a.localeCompare(b, 'pt-BR'))

  useEffect(() => {
    setMounted(true)
    const ctx = gsap.context(() => {
      gsap.fromTo('.review-card', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.04, ease: 'power3.out' })
      gsap.fromTo('.stat-card', { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.4, stagger: 0.05, ease: 'back.out(1.5)', delay: 0.1 })
    })
    return () => ctx.revert()
  }, [])

  const filteredReviews = allReviews.filter(r => {
    if (subjectFilter && r.subject !== subjectFilter) return false
    if (topicFilter && r.topic !== topicFilter) return false
    if (difficultyFilter && r.question?.difficulty !== Number(difficultyFilter)) return false
    if (filter === 'all') return true
    if (filter === 'today') return r.dueDate === 'Hoje' || r.overdue
    if (filter === 'overdue') return r.overdue
    if (filter === 'upcoming') return r.dueDate !== 'Hoje' && !r.overdue
    return true
  })

  const todayCount = allReviews.filter(r => r.dueDate === 'Hoje' || r.overdue).length
  const overdueCount = allReviews.filter(r => r.overdue).length
  const upcomingCount = allReviews.filter(r => r.dueDate !== 'Hoje' && !r.overdue).length

  const handleToggleItem = (id: ReviewItem['id']) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const handleStartReview = (ids: ReviewItem['id'][]) => {
    const items = allReviews.filter(review => ids.includes(review.id))
    const questionRefs = items.flatMap(({ question }) =>
      question ? [{ questionId: question.questionId, bank: question.bank }] : [],
    )
    if (!questionRefs.length) {
      navigate('/estudar')
      return
    }
    navigate('/quiz', {
      state: { mode: 'review', subject: questionRefs[0].bank, topics: [], difficulty: 'mixed', count: questionRefs.length, questionRefs },
    })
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} variant="elevated" className="stat-card animate-pulse" padding="lg" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <Badge variant="primary" className="mb-3">Revisão Espaçada</Badge>
          <h1 className="font-display text-display-lg text-text">Hora de <span className="text-gradient">revisar</span></h1>
          <p className="text-text-muted mt-2 max-w-xl">
            A curva de esquecimento não perdoa. Revise no momento exato para fixar o conhecimento permanentemente.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="elevated" className="stat-card p-5 text-center group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative w-12 h-12 mx-auto mb-3 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
            <RotateCcw className="w-6 h-6 text-accent-blue" />
          </div>
          <div className="relative font-display text-display-md text-text tabular-nums">{todayCount}</div>
          <div className="relative text-ui-sm text-text-muted">Para Revisar Hoje</div>
          {overdueCount > 0 && <Badge variant="warning" className="mt-2 inline-flex group-hover:scale-105 transition-transform">{overdueCount} atrasados</Badge>}
        </Card>
        <Card variant="elevated" className="stat-card p-5 text-center group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative w-12 h-12 mx-auto mb-3 rounded-radius-lg bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
            <AlertCircle className="w-6 h-6 text-amber-500" />
          </div>
          <div className="relative font-display text-display-md text-text tabular-nums">{overdueCount}</div>
          <div className="relative text-ui-sm text-text-muted">Itens Atrasados</div>
          {overdueCount > 0 && <Badge variant="danger" className="mt-2 inline-flex group-hover:scale-105 transition-transform">Urgente!</Badge>}
        </Card>
        <Card variant="elevated" className="stat-card p-5 text-center group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative w-12 h-12 mx-auto mb-3 rounded-radius-lg bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
            <Calendar className="w-6 h-6 text-blue-400" />
          </div>
          <div className="relative font-display text-display-md text-text">{upcomingCount}</div>
          <div className="relative text-ui-sm text-text-muted">Próximos 7 Dias</div>
        </Card>
        <Card variant="elevated" className="stat-card p-5 text-center group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative w-12 h-12 mx-auto mb-3 rounded-radius-lg bg-emerald-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-base">
            <CheckCircle className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="relative font-display text-display-md text-text">{allReviews.length}</div>
          <div className="relative text-ui-sm text-text-muted">Total na Fila</div>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6" role="tablist">
        {(['all', 'today', 'overdue', 'upcoming'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            role="tab"
            aria-selected={filter === f}
            className={cn(
              'px-4 py-2 rounded-radius-lg text-ui-sm font-medium transition-all group',
              filter === f
                ? 'bg-accent-blue text-white'
                : 'bg-bg-soft text-text-muted hover:text-text hover:bg-bg-card'
            )}
          >
            {f === 'all' && 'Todos'}
            {f === 'today' && `Hoje (${todayCount})`}
            {f === 'overdue' && `Atrasados (${overdueCount})`}
            {f === 'upcoming' && `Próximos (${upcomingCount})`}
          </button>
        ))}
      </div>

      <section aria-label="Filtros das questões erradas" className="space-y-3">
        <h2 className="text-lg font-semibold">Questões erradas</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1">Matéria
            <select className="rounded-lg border border-border bg-bg-soft p-2" value={subjectFilter}
              onChange={event => { setSubjectFilter(event.target.value); setTopicFilter(''); setSelectedItems([]) }}>
              <option value="">Todas</option>
              {subjects.map(subject => <option key={subject} value={subject}>{getSubjectName(subject)}</option>)}
            </select>
          </label>
          <label className="grid gap-1">Assunto
            <select className="rounded-lg border border-border bg-bg-soft p-2" value={topicFilter}
              onChange={event => { setTopicFilter(event.target.value); setSelectedItems([]) }}>
              <option value="">Todos</option>
              {topics.map(topic => <option key={topic}>{topic}</option>)}
            </select>
          </label>
          <label className="grid gap-1">Dificuldade
            <select className="rounded-lg border border-border bg-bg-soft p-2" value={difficultyFilter}
              onChange={event => { setDifficultyFilter(event.target.value); setSelectedItems([]) }}>
              <option value="">Todas</option>
              <option value="1">Fácil</option>
              <option value="2">Média</option>
              <option value="3">Difícil</option>
            </select>
          </label>
        </div>
        <p role="status" className="text-sm text-text-muted">{filteredReviews.length} questões encontradas</p>
      </section>

      {/* Review List */}
      <div className="space-y-3">
        {filteredReviews.length === 0 ? (
          <Card variant="elevated" className="p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent" />
            <div className="relative">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-emerald-400" />
              <h3 className="font-display text-display-sm text-text mb-2">Tudo em dia! 🎉</h3>
              <p className="text-text-muted">Nenhum item de revisão para este filtro. Aproveite para avançar conteúdo novo.</p>
              <Link to="/estudar" className="btn-primary mt-4 inline-flex group">
                <BookOpen className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Estudar Novo
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {filteredReviews.map((review, i) => {
              const subjectColor = getSubjectColor(review.subject)
              const SubjectIcon = getSubjectIcon(review.subject)
              const priorityConfig = {
                critical: { variant: 'danger' as const, label: 'Crítico' },
                high: { variant: 'warning' as const, label: 'Hoje' },
                medium: { variant: 'default' as const, label: review.dueDate },
                low: { variant: 'default' as const, label: review.dueDate },
              }
              const priority = priorityConfig[review.priority as keyof typeof priorityConfig] || { variant: 'default' as const, label: review.dueDate }

              return (
                <Card key={review.id} variant="interactive" className="review-card group relative overflow-hidden" padding="md" style={{ transitionDelay: `${i * 30}ms` }}>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(review.id)}
                    onChange={() => handleToggleItem(review.id)}
                    className="absolute top-4 left-4 w-4 h-4 rounded border-border text-accent-blue focus:ring-accent-blue"
                  />
                  <div className="relative flex items-start gap-4 pl-12">
                    <div className="w-12 h-12 rounded-radius-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform" style={iconTint(subjectColor)}>
                      {SubjectIcon && <SubjectIcon className="w-6 h-6 text-current" />}
                    </div>
                    <div className="relative flex-1 min-w-0 pt-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-text truncate pr-4 group-hover:text-accent-blue transition-colors">{review.topic}</h4>
                        <div className="flex items-center gap-2">
                          {review.overdue && <Badge variant="danger" className="text-ui-xs group-hover:scale-105 transition-transform">⚠️ Atrasado</Badge>}
                          {review.priority === 'critical' && <Badge variant="danger" className="text-ui-xs group-hover:scale-105 transition-transform">Crítico</Badge>}
                          {review.priority === 'high' && <Badge variant="warning" className="text-ui-xs group-hover:scale-105 transition-transform">Hoje</Badge>}
                          <Badge variant={priority.variant} className="text-ui-xs group-hover:scale-105 transition-transform">{priority.label}</Badge>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-2 text-ui-sm text-text-muted">
                        <Badge variant="outline" className="text-ui-xs">{getSubjectName(review.subject)}</Badge>
                        <span>θ {review.theta}/10</span>
                        <span>{review.accuracy}% acerto</span>
                        <span>{review.attempts} tentativas</span>
                        {review.question ? <span>Questão {review.question.questionId}</span> : <span>Próxima: {review.nextInterval}</span>}
                      </div>
                    </div>
                    <div className="relative flex items-center gap-2">
                      <Progress value={100 - review.accuracy} max={100} size="sm" className="w-32" variant={review.accuracy < 50 ? 'warning' : 'primary'} />
                      <button onClick={() => handleStartReview([review.id])} className="btn-primary text-ui-sm px-3 py-1.5 group" style={{ minWidth: 'auto' }}>
                        <PlayCircle className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Revisar
                      </button>
                    </div>
                  </div>
                </Card>
              )
            })}
          </>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedItems.length > 0 && (
        <div className="fixed bottom-6 left-6 right-6 lg:static lg:relative lg:mb-0 lg:ml-auto lg:w-auto flex flex-col lg:flex-row gap-3 p-4 lg:p-0 bg-bg-card border border-border rounded-radius-xl shadow-glow-blue lg:shadow-none lg:bg-transparent animate-slide-down">
          <div className="text-ui-sm text-text-muted">
            {selectedItems.length} item{selectedItems.length > 1 ? 's' : ''} selecionado{selectedItems.length > 1 ? 's' : ''}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelectedItems([])} className="group">Cancelar <X className="w-4 h-4 ml-1 group-hover:rotate-90 transition-transform" /></Button>
            <Button size="sm" onClick={() => handleStartReview(selectedItems)} className="group">
              <PlayCircle className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Revisar Selecionados ({selectedItems.length})
            </Button>
          </div>
        </div>
      )}

      {/* Upcoming Schedule */}
      <section className="mt-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Badge variant="default" className="mb-2">Agenda</Badge>
            <h2 className="font-display text-display-sm text-text">Próximas Revisões Programadas</h2>
          </div>
        </div>

        <Card variant="elevated" className="relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-accent-blue/5 to-transparent rounded-full blur-3xl" />
          <div className="relative p-6">
            <div className="space-y-4">
              {['Hoje', 'Amanhã', 'Em 2 dias', 'Em 3 dias', 'Em 4 dias', 'Em 5 dias', 'Em 6 dias', 'Em 7 dias'].map((day, i) => {
                const items = allReviews.filter(r => r.dueDate === day || (day === 'Hoje' && r.overdue))
                if (items.length === 0) return null
                return (
                  <div key={day} className="border-t border-border/50 pt-4 first:border-0 first:pt-0 group">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className={cn('font-medium', i === 0 ? 'text-accent-blue' : 'text-text')}>{day}</span>
                        {items.some(r => r.overdue) && <Badge variant="danger" className="text-ui-xs">{items.filter(r => r.overdue).length} atrasados</Badge>}
                        <Badge variant="default" className="text-ui-xs">{items.length} itens</Badge>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleStartReview(items.map(r => r.id))} className="group">
                        <PlayCircle className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" /> Revisar tudo ({items.length})
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {items.map((review) => {
                        const subjectColor = getSubjectColor(review.subject)
                        const SubjectIcon = getSubjectIcon(review.subject)
                        return (
                          <button key={review.id} onClick={() => handleStartReview([review.id])} className="card-interactive p-3 text-left group relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative flex items-center gap-3">
                              <div className="w-8 h-8 rounded-radius-md flex items-center justify-center group-hover:scale-110 transition-transform" style={iconTint(subjectColor)}>
                                {SubjectIcon && <SubjectIcon className="w-6 h-6 text-current" />}
                              </div>
                              <div className="relative flex-1 min-w-0">
                                <h4 className="font-medium text-text truncate group-hover:text-accent-blue transition-colors">{review.topic}</h4>
                                <p className="text-ui-xs text-text-muted">θ {review.theta} • {review.accuracy}%{review.nextInterval && ` • ${review.nextInterval}`}</p>
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Card>
      </section>
    </div>
  )
}
