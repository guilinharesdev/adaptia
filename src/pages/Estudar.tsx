import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Brain, ChevronDown, PlayCircle, Settings, Target, Zap } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { SUBJECTS, cn, iconTint } from '../lib/utils'
import { getQuestionsBySubject } from '../lib/questions'
import { getUserData, SUBJECT_ICONS } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'

const DIFFICULTY = [
  { id: 'mixed', label: 'Mista' },
  { id: 'easy', label: 'Fácil' },
  { id: 'medium', label: 'Média' },
  { id: 'hard', label: 'Difícil' },
] as const

const STUDY_MODES = [
  { id: 'adaptive', name: 'Adaptativo', desc: 'Ajusta as questões ao seu nível.', icon: Brain, color: 'var(--accent-blue)' },
  { id: 'review', name: 'Revisão Dirigida', desc: 'Pratique os tópicos com menor proficiência.', icon: Target, color: '#B45309' },
  { id: 'weakness', name: 'Correção de Falhas', desc: 'Concentre-se no tópico mais crítico.', icon: Zap, color: '#B91C1C' },
  { id: 'custom', name: 'Personalizado', desc: 'Escolha os tópicos e a dificuldade.', icon: Settings, color: '#7E22CE' },
]

export function Estudar() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const focus = useLocation().state?.focus
  const focusSubject = SUBJECTS.find(subject => subject.id === focus?.subject)?.id
  const focusTopic = focusSubject && getQuestionsBySubject(focusSubject)
    .find(question => question.topic === focus?.topic)?.topic
  const [activeMode, setActiveMode] = useState(focusTopic ? 'custom' : 'adaptive')
  const [activeSubject, setActiveSubject] = useState<(typeof SUBJECTS)[number]['id']>(focusSubject ?? 'mat')
  const [selectedTopics, setSelectedTopics] = useState<string[]>(focusTopic ? [focusTopic] : [])
  const [topicSearch, setTopicSearch] = useState('')
  const [questionCount, setQuestionCount] = useState(10)
  const [difficulty, setDifficulty] = useState<'mixed' | 'easy' | 'medium' | 'hard'>('mixed')

  const weakTopics = getUserData(user).topics.filter(topic => topic.state === 'weak')
  const subjectTopics = [...new Set(getQuestionsBySubject(activeSubject).map(question => question.topic))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const visibleTopics = subjectTopics.filter(topic => normalize(topic).includes(normalize(topicSearch.trim())))
  const subjectWeakTopics = weakTopics.filter(topic => topic.subject === activeSubject)
  const practiceFocus = weakTopics.sort((a, b) => a.theta - b.theta).find(topic => {
    const subject = SUBJECTS.find(item => item.id === topic.subject)
    return subject && getQuestionsBySubject(subject.id).some(question => question.topic === topic.topic)
  })

  const handleStartSession = () => {
    const mode = activeMode
    let topics = selectedTopics
    if (mode === 'adaptive' && topics.length === 0) {
      // Modo adaptativo sem tópicos escolhidos: foca nos mais fracos (θ mais baixo),
      // ou seja, onde há maior ganho esperado com prática direcionada.
      const sorted = subjectWeakTopics.filter(topic => subjectTopics.includes(topic.topic)).sort((a, b) => a.theta - b.theta)
      topics = sorted.slice(0, 3).map(w => w.topic)
      if (topics.length === 0) topics = subjectTopics
    }
    navigate('/quiz', { state: { mode, subject: activeSubject, topics, count: questionCount, difficulty } })
  }

  const toggleTopic = (topic: string) => {
    setSelectedTopics(prev => prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic])
  }

  const custom = activeMode === 'custom'

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="space-y-3">
        <Badge variant="outline">Modo estudo</Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-display-lg">
          O que vamos <span className="text-gradient">estudar hoje</span>?
        </h1>
      </header>

      <section aria-labelledby="study-mode-heading" className="space-y-3">
        <h2 id="study-mode-heading" className="font-display text-display-sm text-text">Escolha seu modo</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STUDY_MODES.map(mode => (
            <button key={mode.id} type="button" aria-pressed={activeMode === mode.id} onClick={() => setActiveMode(mode.id)}
              className={cn('mode-card card-interactive group relative overflow-hidden p-3 text-left sm:p-4',
                activeMode === mode.id && 'border-accent-blue/50 bg-accent-blue/5 shadow-glow-blue')}>
              <span className="mb-2 grid h-9 w-9 place-items-center rounded-radius-md" style={iconTint(mode.color)}>
                <mode.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <strong className="block text-sm font-semibold text-text">{mode.name}</strong>
              <span className="mt-1 block text-xs text-text-muted sm:text-sm">{mode.desc}</span>
              {activeMode === mode.id && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-accent-blue" />}
            </button>
          ))}
        </div>
      </section>

      <Card padding="none" className="space-y-4 p-4 sm:p-5">
        <section aria-labelledby="study-subject-heading" className="space-y-3">
          <h2 id="study-subject-heading" className="font-display text-display-sm text-text">Matéria</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {SUBJECTS.map(subject => {
              const Icon = subject.icon ? SUBJECT_ICONS[subject.icon] : null
              return (
                <button key={subject.id} type="button" aria-pressed={activeSubject === subject.id}
                  onClick={() => { setActiveSubject(subject.id); setSelectedTopics([]); setTopicSearch('') }}
                  className={cn('subject-btn card-interactive relative flex min-h-11 min-w-0 items-center gap-2 overflow-hidden px-2 py-2 text-left text-xs sm:text-sm',
                    activeSubject === subject.id && 'border-accent-blue/50 bg-accent-blue/5')}>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-radius-md" style={iconTint(subject.color)}>
                    {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  {subject.name}
                  {activeSubject === subject.id && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-accent-blue" />}
                </button>
              )
            })}
          </div>
        </section>

        {(custom || activeMode === 'adaptive') && (
          <details key={activeMode} open={custom} className="group rounded-radius-md border border-border bg-bg-soft">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium marker:content-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
              {selectedTopics.length ? `Tópicos (${selectedTopics.length} selecionados)` : 'Escolher tópicos'}
              <ChevronDown className="h-4 w-4 shrink-0 text-accent-blue group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-3 border-t border-border p-3">
              <div className="flex flex-wrap gap-2">
                <input type="search" aria-label="Buscar assunto" placeholder="Buscar assunto" value={topicSearch}
                  onChange={event => setTopicSearch(event.target.value)}
                  className="min-h-11 min-w-0 flex-1 rounded-radius-md border border-border-strong bg-bg-card px-3 text-sm text-text" />
                <Button type="button" variant="secondary" size="sm" className="min-h-11"
                  onClick={() => setSelectedTopics(selectedTopics.length === subjectTopics.length ? [] : subjectTopics)}>
                  {selectedTopics.length === subjectTopics.length ? 'Desmarcar todos' : 'Marcar todos'}
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {visibleTopics.map(topic => {
                  const weak = subjectWeakTopics.some(item => item.topic === topic)
                  return (
                    <label key={topic} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-radius-md border border-border bg-bg-card px-3 py-2 text-sm">
                      <input type="checkbox" checked={selectedTopics.includes(topic)} onChange={() => toggleTopic(topic)} className="accent-accent-blue" />
                      <span className="min-w-0 flex-1 break-words">{topic}</span>
                      {weak && <Badge variant="warning">Reforçar</Badge>}
                    </label>
                  )
                })}
              </div>
              {!visibleTopics.length && <p className="text-sm text-text-muted">Nenhum tópico encontrado.</p>}
            </div>
          </details>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" className="min-h-11 w-full !text-white sm:w-auto"
            leftIcon={<PlayCircle className="h-5 w-5" aria-hidden="true" />}
            onClick={handleStartSession} disabled={custom && !selectedTopics.length}>
            Iniciar Sessão de {questionCount} Questões
          </Button>
          {custom && selectedTopics.length === 0 && <p className="text-xs text-text-muted">Escolha pelo menos um tópico.</p>}
        </div>

        <details className="group rounded-radius-md border border-border bg-bg-soft">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium marker:content-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
            <Settings className="h-4 w-4 text-accent-blue" aria-hidden="true" />
            <span className="flex-1">Ajustar sessão</span>
            <span className="text-xs text-text-muted">{questionCount} questões · {DIFFICULTY.find(item => item.id === difficulty)?.label}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-accent-blue group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-3 border-t border-border p-3 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm font-medium">Número de questões</p>
              <div className="flex items-center gap-3">
                <Button type="button" variant="secondary" size="sm" aria-label="Diminuir" disabled={questionCount === 3}
                  onClick={() => setQuestionCount(count => count - 1)}>−</Button>
                <output className="min-w-8 text-center tabular-nums">{questionCount}</output>
                <Button type="button" variant="secondary" size="sm" aria-label="Aumentar" disabled={questionCount === 30}
                  onClick={() => setQuestionCount(count => count + 1)}>+</Button>
              </div>
            </div>
            <div role="group" aria-label="Dificuldade" className="flex flex-wrap items-end gap-2">
              {DIFFICULTY.map(item => (
                <Button key={item.id} type="button" size="sm" aria-pressed={difficulty === item.id}
                  variant={difficulty === item.id ? 'primary' : 'secondary'} className={difficulty === item.id ? '!text-white' : undefined}
                  onClick={() => setDifficulty(item.id)}>{item.label}</Button>
              ))}
            </div>
          </div>
        </details>
      </Card>

      {practiceFocus && (
        <Card padding="none" className="flex flex-wrap items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-md bg-amber-100 text-amber-800">
            <Target className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold">Tópico para reforçar</h2>
            <p className="break-words text-sm text-text-muted">{practiceFocus.topic}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/quiz', { state: {
            mode: 'weakness', subject: practiceFocus.subject, topics: [practiceFocus.topic],
            count: questionCount, difficulty: 'mixed',
          } })}>Praticar tópico</Button>
        </Card>
      )}
    </div>
  )
}
