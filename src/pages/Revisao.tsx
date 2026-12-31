import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, CheckCircle, ChevronDown, Filter, PlayCircle, RotateCcw } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { getUserData, getSubjectIcon, getSubjectColor, getSubjectName, type ReviewItem } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { cn, iconTint } from '../lib/utils'

const MAX_REVIEW_QUESTIONS = 300

export function Revisao() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<'all' | 'today' | 'overdue' | 'upcoming'>('all')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [topicFilter, setTopicFilter] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [selectedItems, setSelectedItems] = useState<ReviewItem['id'][]>([])

  const { reviews: allReviews } = getUserData(user)
  const subjects = [...new Set(allReviews.map(item => item.subject))]
  const topics = [...new Set(allReviews.filter(item => !subjectFilter || item.subject === subjectFilter)
    .map(item => item.topic))].sort((a, b) => a.localeCompare(b, 'pt-BR'))

  const filteredReviews = allReviews.filter(r => {
    if (subjectFilter && r.subject !== subjectFilter) return false
    if (topicFilter && r.topic !== topicFilter) return false
    if (difficultyFilter && r.question?.difficulty !== Number(difficultyFilter)) return false
    if (filter === 'all') return r.kind !== 'retention' || r.dueDate === 'Hoje' || r.overdue
    if (filter === 'today') return r.dueDate === 'Hoje' || r.overdue
    if (filter === 'overdue') return r.overdue
    if (filter === 'upcoming') return r.dueDate !== 'Hoje' && !r.overdue
    return true
  })

  const dueReviews = allReviews.filter(r => r.dueDate === 'Hoje' || r.overdue)
  const todayCount = dueReviews.length
  const todayBatch = dueReviews.slice(0, MAX_REVIEW_QUESTIONS)
  const overdueCount = allReviews.filter(r => r.overdue).length
  const upcomingCount = allReviews.filter(r => r.dueDate !== 'Hoje' && !r.overdue).length

  const handleToggleItem = (id: ReviewItem['id']) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const handleStartReview = (ids: ReviewItem['id'][]) => {
    const items = allReviews.filter(review => ids.includes(review.id))
    const questionRefs = items.flatMap(({ question }) =>
      question ? [{ questionId: question.questionId, bank: question.bank }] : [],
    ).slice(0, MAX_REVIEW_QUESTIONS)
    if (!questionRefs.length) {
      navigate('/estudar')
      return
    }
    navigate('/quiz', {
      state: { mode: 'review', subject: questionRefs[0].bank, topics: [], difficulty: 'mixed', count: questionRefs.length, questionRefs },
    })
  }

  const filters = [
    { id: 'all', label: 'Pendentes', count: todayCount },
    { id: 'today', label: 'Para hoje', count: todayCount },
    { id: 'overdue', label: 'Atrasadas', count: overdueCount },
    { id: 'upcoming', label: 'Próximas', count: upcomingCount },
  ] as const

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="space-y-3">
        <Badge variant="outline">Revisão espaçada</Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-display-lg">Hora de <span className="text-gradient">revisar</span></h1>
        <p className="max-w-xl text-text-muted">Corrija erros e retome questões já acertadas no momento previsto pelo seu histórico.</p>
      </header>

      {allReviews.length > 0 && (
        <section aria-labelledby="review-today" className="relative flex flex-wrap items-center gap-3 overflow-hidden rounded-radius-xl border border-accent-blue/30 bg-gradient-to-br from-accent-blue/10 to-bg-card p-4 shadow-glow-blue sm:p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-radius-lg bg-accent-blue/10 text-accent-blue">
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="review-today" className="font-display text-lg font-semibold">{todayCount ? `${todayCount} ${todayCount === 1 ? 'questão para hoje' : 'questões para hoje'}` : 'Revisões de hoje em dia'}</h2>
            {overdueCount > 0 && <p className="mt-1 text-xs font-medium text-amber-800">{overdueCount} {overdueCount === 1 ? 'questão atrasada' : 'questões atrasadas'}</p>}
          </div>
          {todayCount > 0 && (
            <Button type="button" className="min-h-11 w-full !text-white sm:w-auto"
              leftIcon={<PlayCircle className="h-4 w-4" aria-hidden="true" />}
              onClick={() => handleStartReview(todayBatch.map(review => review.id))}>
              {todayBatch.length < todayCount ? `Revisar ${todayBatch.length} agora` : 'Revisar agora'}
            </Button>
          )}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-accent-blue" />
        </section>
      )}

      <section aria-label="Filtros da fila de revisão" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-display-sm text-text">Fila de revisão</h2>
          {allReviews.length > 0 && <p role="status" className="text-sm text-text-muted">{filteredReviews.length} {filteredReviews.length === 1 ? 'questão encontrada' : 'questões encontradas'}</p>}
        </div>
        {allReviews.length > 0 && (
          <>
            <div role="group" aria-label="Prazo da revisão" className="flex flex-wrap gap-2">
              {filters.map(item => (
                <Button key={item.id} type="button" size="sm" aria-pressed={filter === item.id}
                  variant={filter === item.id ? 'primary' : 'secondary'}
                  className={cn('min-h-11', filter === item.id && '!text-white')}
                  onClick={() => { setFilter(item.id); setSelectedItems([]) }}>
                  {item.label} ({item.count})
                </Button>
              ))}
            </div>

            <details className="group overflow-hidden rounded-radius-md border border-border bg-bg-soft">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium marker:content-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
                <Filter className="h-4 w-4 text-accent-blue" aria-hidden="true" />
                <span className="flex-1">Filtrar por matéria, assunto ou dificuldade</span>
                {(subjectFilter || topicFilter || difficultyFilter) && <Badge variant="outline">Ativos</Badge>}
                <ChevronDown className="h-4 w-4 shrink-0 text-accent-blue group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="grid gap-3 border-t border-border bg-bg-card p-3 sm:grid-cols-3">
                <label className="grid min-w-0 gap-1 text-sm text-text-muted">Matéria
                  <select className="min-h-11 min-w-0 rounded-radius-md border border-border-strong bg-bg-card px-3 text-text" value={subjectFilter}
                    onChange={event => { setSubjectFilter(event.target.value); setTopicFilter(''); setSelectedItems([]) }}>
                    <option value="">Todas</option>
                    {subjects.map(subject => <option key={subject} value={subject}>{getSubjectName(subject)}</option>)}
                  </select>
                </label>
                <label className="grid min-w-0 gap-1 text-sm text-text-muted">Assunto
                  <select className="min-h-11 min-w-0 rounded-radius-md border border-border-strong bg-bg-card px-3 text-text" value={topicFilter}
                    onChange={event => { setTopicFilter(event.target.value); setSelectedItems([]) }}>
                    <option value="">Todos</option>
                    {topics.map(topic => <option key={topic}>{topic}</option>)}
                  </select>
                </label>
                <label className="grid min-w-0 gap-1 text-sm text-text-muted">Dificuldade
                  <select className="min-h-11 min-w-0 rounded-radius-md border border-border-strong bg-bg-card px-3 text-text" value={difficultyFilter}
                    onChange={event => { setDifficultyFilter(event.target.value); setSelectedItems([]) }}>
                    <option value="">Todas</option>
                    <option value="1">Fácil</option>
                    <option value="2">Média</option>
                    <option value="3">Difícil</option>
                  </select>
                </label>
              </div>
            </details>
          </>
        )}
      </section>

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-radius-md border border-accent-blue/20 bg-[var(--accent-blue-light)] p-3">
          <span className="flex-1 text-sm">{selectedItems.length} {selectedItems.length === 1 ? 'questão selecionada' : 'questões selecionadas'}</span>
          <Button type="button" size="sm" variant="secondary" onClick={() => setSelectedItems([])}>Limpar seleção</Button>
          <Button type="button" size="sm" className="!text-white" onClick={() => handleStartReview(selectedItems)}>
            {selectedItems.length > MAX_REVIEW_QUESTIONS ? `Revisar ${MAX_REVIEW_QUESTIONS} selecionadas` : 'Revisar selecionadas'}
          </Button>
        </div>
      )}

      {!filteredReviews.length ? (
        <Card padding="none" className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-md bg-emerald-100 text-emerald-800">
            <CheckCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold">{todayCount || filter === 'upcoming' ? 'Nenhuma questão com esses filtros' : 'Tudo em dia'}</h3>
            <p className="text-sm text-text-muted">{allReviews.length ? 'Escolha outro prazo ou ajuste os filtros.' : 'As questões que você errar durante os estudos aparecem aqui.'}</p>
          </div>
          {!allReviews.length && <Link to="/estudar" className="btn-primary inline-flex"><BookOpen className="h-4 w-4" aria-hidden="true" /> Estudar agora</Link>}
        </Card>
      ) : (
        <ul className="space-y-2">
          {filteredReviews.map(review => {
            const Icon = getSubjectIcon(review.subject)
            const checked = selectedItems.includes(review.id)
            return (
              <li key={review.id} className={cn('flex flex-wrap items-center gap-2 rounded-radius-lg border bg-bg-card p-3 sm:gap-3',
                checked ? 'border-accent-blue/50' : 'border-border')}>
                <label className="grid h-11 w-7 shrink-0 cursor-pointer place-items-center">
                  <input type="checkbox" className="h-4 w-4 accent-accent-blue" checked={checked}
                    aria-label={`Selecionar ${review.question?.questionId ?? review.topic}`} onChange={() => handleToggleItem(review.id)} />
                </label>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-radius-md" style={iconTint(getSubjectColor(review.subject))}>
                  {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-sm font-semibold text-text">{review.topic}</h3>
                  <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-text-muted">
                    <span>{getSubjectName(review.subject)}</span>
                    {review.question && <span>Questão {review.question.questionId}</span>}
                    {review.kind === 'retention' && <span>· Revisão de retenção</span>}
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Badge variant={review.overdue ? 'warning' : 'outline'}>
                    {review.overdue ? 'Atrasada' : review.dueDate}
                  </Badge>
                  <Button type="button" variant="secondary" size="sm" className="min-h-11"
                    onClick={() => handleStartReview([review.id])}>Revisar</Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
