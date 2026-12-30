import { ArrowRight, BookOpen, RotateCcw, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Progress } from '../components/ui/Progress'
import { useAuth } from '../hooks/useAuth'
import { getSubjectColor, getSubjectIcon, getUserData } from '../lib/user-data'
import { iconTint, SUBJECTS } from '../lib/utils'

export function Dashboard() {
  const { user, isDemo } = useAuth()
  const { topics, reviews, activity } = getUserData(user)
  const dueReviews = reviews.filter(item => item.dueDate === 'Hoje' || item.overdue).length
  const focus = topics
    .filter(topic => topic.state === 'weak' && SUBJECTS.some(subject => subject.id === topic.subject))
    .sort((a, b) => a.theta - b.theta)[0]
  const next = dueReviews
    ? { title: 'Revise seus erros', description: `Você tem ${dueReviews} ${dueReviews === 1 ? 'questão para revisar.' : 'questões para revisar.'}`,
        to: '/revisao', label: 'Começar revisão', icon: RotateCcw }
    : focus
      ? { title: `Pratique ${focus.topic}`, description: 'Este é um dos tópicos que mais precisam de atenção.',
          to: '/estudar', label: 'Praticar tópico', icon: Target }
      : { title: 'Comece uma sessão de estudo', description: 'Escolha uma matéria e responda algumas questões.',
          to: '/estudar', label: 'Estudar agora', icon: BookOpen }
  const ActionIcon = next.icon
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
  const dailyQuestions = user?.studyOverview?.dailyQuestions
  const answeredToday = dailyQuestions?.[today] ?? 0
  const dailyGoal = user?.dailyGoal ?? 10
  const recent = activity.slice(0, 3)
  const name = user?.name?.trim().split(/\s+/)[0]

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-3">
        <Badge variant="outline">Painel de estudo</Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-display-lg break-words">
          {name ? <>Olá, <span className="text-gradient">{name}</span></> : <>Seu <span className="text-gradient">painel de estudo</span></>}
        </h1>
      </header>

      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="dashboard-next" className="rounded-radius-xl relative overflow-hidden border border-accent-blue/30 bg-gradient-to-br from-accent-blue/10 via-bg-card to-bg-card shadow-glow-blue p-5 sm:p-6">
          <span className="mb-4 grid h-12 w-12 place-items-center rounded-radius-lg bg-accent-blue/10 text-accent-blue">
            <ActionIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 id="dashboard-next" className="font-display text-xl font-semibold text-text">{next.title}</h2>
          <p className="mt-1 text-sm text-text-muted">{next.description}</p>
          <Link to={next.to} state={!dueReviews && focus ? { focus } : undefined}
            className="btn-primary mt-4 inline-flex">
            {next.label}<ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-accent-blue" />
        </section>

        <Card padding="none" className="space-y-3 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-lg bg-amber-100 text-amber-800">
              <Target className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-semibold text-text">Meta de hoje</h2>
          </div>
          {dailyQuestions ? (
            <>
              <p className="text-sm tabular-nums">{answeredToday} de {dailyGoal} questões respondidas</p>
              <Progress aria-label="Progresso da meta diária" value={Math.min(answeredToday, dailyGoal)} max={dailyGoal} animate={false} />
              <p className="text-sm text-text-muted">
                {answeredToday >= dailyGoal ? 'Meta atingida!' : `Faltam ${dailyGoal - answeredToday} questões.`}
              </p>
              <Link to="/perfil" className="inline-block text-sm font-medium text-accent-blue hover:underline">Ajustar meta</Link>
            </>
          ) : (
            <p className="text-sm text-text-muted">{isDemo
              ? 'Entre em uma conta para acompanhar sua meta diária.'
              : 'Os dados da meta estão indisponíveis agora.'}</p>
          )}
        </Card>
      </div>

      <Card padding="none" className="space-y-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-text">Atividade recente</h2>
          <Link to="/desempenho" className="text-sm font-medium text-accent-blue hover:underline">Ver desempenho</Link>
        </div>
        {recent.length === 0 ? <p className="text-sm text-text-muted">Suas sessões concluídas aparecerão aqui.</p> : (
          <ul className="divide-y divide-border">
            {recent.map(item => {
              const Icon = getSubjectIcon(item.subject) ?? BookOpen
              return (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-radius-md" style={iconTint(getSubjectColor(item.subject))}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium">{item.topic}</p>
                    <p className="text-xs text-text-muted">{item.date}</p>
                  </div>
                  <span className="shrink-0 text-right text-sm tabular-nums text-text-muted">{item.correct}/{item.questions} acertos</span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
