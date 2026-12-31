import { useEffect, useState } from 'react'
import { BookOpen, Clock, History, ListChecks, PlayCircle, Target, Trophy } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { loadStudyHistory, useAuth } from '../hooks/useAuth'
import { readExamDraft, type ExamMode } from '../lib/exam-draft'
import { ENEM_AREA_NAMES, ENEM_FORMATS, QUESTIONS_PER_ENEM_AREA, enemDuration, type EnemFormat, type EnemLanguage } from '../lib/enem-format'
import { MOCK_EXAM_EDITIONS, SAT_QUESTION_COUNT } from '../lib/mock-exams'
import type { StudySessionSummary } from '../lib/study-progress'

const EXAMS = {
  sat: {
    title: 'SAT Digital', start: 'Iniciar SAT Completo', count: SAT_QUESTION_COUNT, duration: '2 h 14 min',
    description: 'O segundo módulo de cada seção se adapta ao desempenho no primeiro. Há um intervalo de 10 minutos antes de Matemática.',
    sections: [
      { title: 'Reading & Writing 1', detail: '27 questões · 32 min' },
      { title: 'Reading & Writing 2', detail: '27 questões · 32 min' },
      { title: 'Math 1', detail: '22 questões · 35 min' },
      { title: 'Math 2', detail: '22 questões · 35 min' },
    ],
  },
} as const

const VIEWS = [
  { id: 'enem', label: 'ENEM', icon: Target },
  { id: 'sat', label: 'SAT Digital', icon: Trophy },
  { id: 'history', label: 'Histórico', icon: History },
] as const
type View = typeof VIEWS[number]['id']
type ExamResult = Pick<StudySessionSummary, 'id' | 'type' | 'enemFormat' | 'date' | 'scaleScore' | 'sectionScores' | 'questions' | 'correct'>
const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: 'America/Sao_Paulo' })
const AREAS: Record<string, string> = {
  ...ENEM_AREA_NAMES, RW: 'Reading & Writing', MA: 'Math',
}

function ExamHistory({ demoResults, onChooseExam }: {
  demoResults?: ExamResult[]
  onChooseExam: () => void
}) {
  const [results, setResults] = useState<ExamResult[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(!demoResults)
  const [error, setError] = useState('')
  const isDemo = demoResults !== undefined

  useEffect(() => {
    if (isDemo) return
    let active = true
    loadStudyHistory('Tudo', true, cursor).then(page => {
      if (!active) return
      setResults(previous => cursor ? [...previous, ...page.sessions] : page.sessions)
      setNextCursor(page.nextCursor)
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : 'Não foi possível carregar os simulados.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [cursor, attempt, isDemo])

  const entries = demoResults ?? results
  return (
    <Card padding="none" className="space-y-4 p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold text-text">Simulados concluídos</h2>
      {entries.length > 0 && (
        <ul className="divide-y divide-border">
          {entries.map(result => (
            <li key={result.id} className="py-3">
              <details>
                <summary className="cursor-pointer rounded-md px-2 py-2 text-sm marker:text-accent-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
                  <span className="ml-1 font-semibold">
                    Simulado {result.type}{result.enemFormat && ENEM_FORMATS[result.enemFormat] && ` · ${ENEM_FORMATS[result.enemFormat].label}`}
                  </span>
                  <span className="ml-2 text-text-muted">{DATE_FORMAT.format(new Date(result.date))}</span>
                </summary>
                <div className="space-y-2 px-2 pb-2 pt-1 text-sm text-text-muted">
                  <p>{result.correct}/{result.questions} acertos{result.type === 'SAT' && result.scaleScore !== null
                    ? ` · Pontuação estimada: ${result.scaleScore}` : ''}</p>
                  <ul className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-4">
                    {Object.entries(result.sectionScores).map(([area, score]) => (
                      <li key={area}>{AREAS[area] ?? area}: <strong className="text-text">{score}</strong></li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-text-muted">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => {
            setError(''); setLoading(true); setAttempt(value => value + 1)
          }}>Tentar novamente</Button>
        </div>
      ) : loading ? <p role="status" className="text-sm text-text-muted">Carregando histórico…</p> :
        entries.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-text-muted">Suas provas concluídas aparecerão aqui.</p>
            <Button variant="secondary" onClick={onChooseExam}>Escolher simulado</Button>
          </div>
        ) : nextCursor && (
          <Button variant="secondary" size="sm" onClick={() => { setLoading(true); setCursor(nextCursor) }}>
            Carregar mais simulados
          </Button>
        )}
    </Card>
  )
}

export function Simulados() {
  const { user, isDemo } = useAuth()
  const navigate = useNavigate()
  const [view, setView] = useState<View>('enem')
  const [editions, setEditions] = useState<Record<ExamMode, number>>({ enem: 0, sat: 0 })
  const [enemFormat, setEnemFormat] = useState<EnemFormat>('day1')
  const [enemLanguage, setEnemLanguage] = useState<EnemLanguage>('ingles')
  const format = ENEM_FORMATS[enemFormat]
  const includesLanguage = (format.areas as readonly string[]).includes('LC')
  const enem = {
    title: enemFormat === 'full' ? 'ENEM Completo' : `ENEM · ${format.label}`,
    start: enemFormat === 'full' ? 'Iniciar ENEM Completo' : `Iniciar ${format.label}`,
    count: format.areas.length * QUESTIONS_PER_ENEM_AREA,
    duration: enemDuration(format.minutes),
    description: enemFormat === 'full'
      ? 'Treino contínuo de 180 questões e redação. O tempo soma os dois dias oficiais.'
      : format.essay
        ? '90 questões e redação no mesmo cronômetro.'
        : format.areas.length === 1
          ? 'Tempo sugerido pela NEON. O Inep estabelece o tempo por dia, sem cronômetro por área.'
          : '90 questões de Ciências da Natureza e Matemática no mesmo cronômetro.',
    sections: format.areas.map(area => ({ title: ENEM_AREA_NAMES[area], detail: `${QUESTIONS_PER_ENEM_AREA} questões` })),
  }
  const owner = isDemo ? undefined : user?.id
  const exam = view === 'enem' ? enem : EXAMS.sat
  const draft = owner && view !== 'history' ? readExamDraft(owner, view, enemFormat) : null
  const demoResults = isDemo ? (user?.studySessions ?? []).filter(session => session.type === 'ENEM' || session.type === 'SAT')
    .map(session => ({ ...session, questions: session.answers.length, correct: session.answers.filter(answer => answer.correct).length })) : undefined

  function openExam(mode: ExamMode, edition: number, resumeExam = false) {
    if (!resumeExam && owner && readExamDraft(owner, mode, enemFormat) &&
      !window.confirm('Começar um novo simulado e substituir o progresso salvo desta prova?')) return
    navigate('/quiz', { state: {
      mode, subject: mode, topics: [], count: mode === 'enem' ? enem.count : EXAMS.sat.count,
      ...(mode === 'enem' && { enemFormat, enemLanguage }),
      difficulty: 'mixed', simuladoIndex: edition, resumeExam,
    } })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="space-y-3">
        <Badge variant="outline">ENEM e SAT</Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-display-lg">Simulados <span className="text-gradient">de treino</span></h1>
        <p className="max-w-xl text-text-muted">Pratique com cronômetro e acompanhe seus resultados por área.</p>
      </header>

      <div role="group" aria-label="Escolher prova ou histórico" className="flex flex-wrap gap-2">
        {VIEWS.map(item => (
          <Button key={item.id} type="button" aria-pressed={view === item.id}
            variant={view === item.id ? 'primary' : 'secondary'} size="sm"
            className={view === item.id ? 'min-h-11 !text-white' : 'min-h-11'}
            onClick={() => setView(item.id)}>
            <item.icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </Button>
        ))}
      </div>

      {view === 'enem' && (
        <div className="grid max-w-lg grid-cols-1 gap-3 min-[360px]:grid-cols-2">
          <label className="grid max-w-xs gap-1 text-sm font-medium text-text">
            Formato ENEM
            <select value={enemFormat} onChange={event => setEnemFormat(event.target.value as EnemFormat)}
              className="min-h-12 rounded-radius-md border border-border-strong bg-bg-card px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
              {(Object.keys(ENEM_FORMATS) as EnemFormat[]).map(key => (
                <option key={key} value={key}>
                  {ENEM_FORMATS[key].label}{owner && readExamDraft(owner, 'enem', key) ? ' · progresso salvo' : ''}
                </option>
              ))}
            </select>
          </label>
          {includesLanguage && (
            <label className="grid gap-1 text-sm font-medium text-text">
              Língua estrangeira
              <select value={enemLanguage} onChange={event => setEnemLanguage(event.target.value === 'espanhol' ? 'espanhol' : 'ingles')}
                className="min-h-12 rounded-radius-md border border-border-strong bg-bg-card px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
                <option value="ingles">Inglês</option>
                <option value="espanhol">Espanhol</option>
              </select>
            </label>
          )}
        </div>
      )}

      {view === 'history' ? <ExamHistory key={user?.id} demoResults={demoResults} onChooseExam={() => setView('enem')} /> :
        exam && (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <section aria-labelledby="exam-title" className="space-y-4 rounded-radius-xl relative overflow-hidden border border-accent-blue/30 bg-gradient-to-br from-accent-blue/10 via-bg-card to-bg-card shadow-glow-blue p-5 sm:p-6">
              <div>
                <h2 id="exam-title" className="font-display text-2xl font-semibold text-text">{exam.title}</h2>
                <p className="mt-1 text-sm text-text-muted">{exam.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline"><BookOpen className="h-4 w-4" aria-hidden="true" />{exam.count} questões</Badge>
                <Badge variant="outline"><Clock className="h-4 w-4" aria-hidden="true" />{exam.duration}{view === 'enem' && (enemFormat === 'full' || format.areas.length === 1) ? ' de treino' : ' de prova'}</Badge>
              </div>
              {draft && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-radius-lg border border-accent-blue/20 bg-bg-card p-3">
                  <div>
                    <p className="text-sm font-semibold text-text">{draft.finished ? 'Resultado pendente de envio' : 'Simulado em andamento'}</p>
                    <p className="text-xs text-text-muted">Simulado {draft.edition + 1} salvo neste navegador</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="!text-white" onClick={() => openExam(view, draft.edition, true)}>Continuar {view.toUpperCase()}</Button>
                    <Button size="sm" variant="secondary" onClick={() => openExam(view, draft.edition)}>Reiniciar</Button>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-end gap-3">
                <label className="grid min-w-36 flex-1 gap-1 text-sm font-medium text-text sm:flex-none">
                  Edição
                  <select value={editions[view]}
                    onChange={event => setEditions({ ...editions, [view]: Number(event.target.value) })}
                    className="min-h-12 rounded-radius-md border border-border-strong bg-bg-card px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
                    {Array.from({ length: MOCK_EXAM_EDITIONS }, (_, index) => (
                      <option key={index} value={index}>Simulado {index + 1}</option>
                    ))}
                  </select>
                </label>
                <Button variant={draft ? 'secondary' : 'primary'} onClick={() => openExam(view, editions[view])}
                  leftIcon={<PlayCircle className="h-5 w-5" />}
                  className={draft ? 'w-full sm:w-auto' : 'w-full !text-white sm:w-auto'}>
                  {exam.start}
                </Button>
              </div>
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-accent-blue" />
            </section>
            <Card padding="none" className="p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-lg bg-indigo-100 text-indigo-800">
                  <ListChecks className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-lg font-semibold text-text">Estrutura da prova</h3>
              </div>
              <ol className="mt-2 divide-y divide-border">
                {exam.sections.map((section, index) => (
                  <li key={section.title} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 py-2.5 text-sm">
                    <span className="font-medium text-text"><span className="mr-2 text-accent-blue">{index + 1}.</span>{section.title}</span>
                    <span className="text-xs text-text-muted">{section.detail}</span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        )}
    </div>
  )
}
