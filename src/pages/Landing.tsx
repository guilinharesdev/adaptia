import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowDown, ArrowRight, BarChart3, BookOpen, Brain, ChevronDown,
  CircleCheck, Clock, RotateCcw, Target, Trophy,
} from 'lucide-react'
import { NeonBrand } from '../components/NeonBrand'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { useAuth } from '../hooks/useAuth'
import { SUBJECT_ICONS } from '../lib/user-data'
import { cn, iconTint, SUBJECTS } from '../lib/utils'

const SECTIONS = [
  { id: 'como-funciona', label: 'Como funciona' },
  { id: 'recursos', label: 'Recursos' },
  { id: 'provas', label: 'ENEM e SAT' },
]

const PREVIEWS = {
  study: { label: 'Estudar', icon: Brain, color: 'var(--accent-blue)', title: 'Escolha seu modo',
    description: 'Escolha a matéria e deixe a NEON ajustar a prática ao seu nível ou configure a sessão.',
    items: [
      { title: 'Adaptativo', detail: 'Questões ajustadas ao seu nível', icon: Brain, color: 'var(--accent-blue)' },
      { title: 'Personalizado', detail: 'Você escolhe os tópicos e a dificuldade', icon: Target, color: '#7E22CE' },
    ],
  },
  review: { label: 'Revisão', icon: RotateCcw, color: '#B45309', title: 'Hora de revisar',
    description: 'Refaça questões que errou e acompanhe suas próximas revisões.',
    items: [
      { title: 'Questões erradas', detail: 'Encontre o que precisa reforçar', icon: RotateCcw, color: '#B45309' },
      { title: 'Revisões de hoje', detail: 'Comece pelas questões pendentes', icon: Clock, color: '#0F766E' },
    ],
  },
  exam: { label: 'Simulados', icon: Target, color: '#7E22CE', title: 'Simulados de treino',
    description: 'Pratique com cronômetro e confira o desempenho por área.',
    items: [
      { title: 'ENEM', detail: 'Dia 1, Dia 2 ou por área', icon: BookOpen, color: 'var(--accent-blue)' },
      { title: 'SAT Digital', detail: 'Leitura, escrita e matemática', icon: Target, color: '#7E22CE' },
    ],
  },
} as const
type Preview = keyof typeof PREVIEWS

const RESOURCES = [
  { title: 'Estudo adaptativo', icon: Brain, color: 'var(--accent-blue)',
    description: 'Pratique com questões ajustadas à sua proficiência ou monte uma sessão com os tópicos que você quer estudar.' },
  { title: 'Revisão espaçada', icon: RotateCcw, color: '#B45309',
    description: 'Volte às questões que errou e filtre a fila por matéria, assunto ou dificuldade.' },
  { title: 'Desempenho por matéria', icon: BarChart3, color: '#0F766E',
    description: 'Compare seus acertos, consulte o histórico e veja quais tópicos precisam de reforço.' },
  { title: 'Medalhas e temporadas', icon: Trophy, color: '#7E22CE',
    description: 'Ganhe XP ao praticar, desbloqueie medalhas e acompanhe a classificação de cada temporada.' },
]

const STEPS = [
  { title: 'Escolha uma matéria', text: 'Comece no modo adaptativo ou personalize os tópicos, a dificuldade e a quantidade de questões.' },
  { title: 'Pratique e corrija', text: 'Responda às questões e use o gabarito para entender seus erros.' },
  { title: 'Volte ao que precisa de atenção', text: 'Use a fila de revisão e o painel de desempenho para decidir o próximo passo.' },
]

const FAQ = [
  { question: 'Posso experimentar antes de criar uma conta?', answer: 'Sim. A demonstração abre a plataforma com dados de exemplo. Crie uma conta para salvar seu próprio progresso.' },
  { question: 'Posso fazer só um dia ou uma área do ENEM?', answer: 'Sim. Você pode treinar o Dia 1, o Dia 2, uma área com 45 questões ou as quatro áreas em uma sessão completa.' },
  { question: 'Como são calculadas as notas dos simulados?', answer: 'A plataforma fornece estimativas de desempenho para orientar o treino. As notas oficiais são emitidas pelas instituições responsáveis pelas provas.' },
]

export function Landing() {
  const [preview, setPreview] = useState<Preview>('study')
  const { isAuthenticated, isLoading, startDemo } = useAuth()
  const navigate = useNavigate()
  const active = PREVIEWS[preview]

  function openDemo() {
    if (!isAuthenticated) startDemo()
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-bg text-text">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-radius-md focus:bg-bg-card focus:p-3 focus:text-accent-blue">
        Ir para o conteúdo
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" aria-label="NEON — Início"><NeonBrand className="!w-24 min-[360px]:!w-[7.5rem]" /></Link>
          <nav aria-label="Navegação principal" className="hidden items-center gap-6 md:flex">
            {SECTIONS.map(section => <a key={section.id} href={`#${section.id}`} className="text-sm font-medium text-text-muted hover:text-accent-blue">{section.label}</a>)}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            {isAuthenticated ? <Link to="/dashboard" className="btn-primary min-h-11 !px-4 !text-white">Meu painel</Link> : (
              <>
                <Link to="/login" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold hover:text-accent-blue">Entrar</Link>
                <Link to="/register" className="btn-primary min-h-11 !px-3 !text-sm !text-white sm:!px-4">Criar conta</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="conteudo">
        <section aria-labelledby="intro" className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:px-8 lg:py-20">
          <div className="space-y-4 sm:space-y-5">
            <Badge variant="outline">Preparação para ENEM e SAT</Badge>
            <h1 id="intro" className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-text sm:text-display-lg lg:text-[clamp(2.75rem,4.15vw,3.5rem)]">
              Estude no seu ritmo.<br />
              <span className="text-gradient">Evolua a cada sessão.</span>
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-text-muted sm:text-lg">
              Pratique com questões adaptadas ao seu nível, revise o que errou e acompanhe seu progresso até o dia da prova.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={isAuthenticated ? '/estudar' : '/register'} className="btn-primary min-h-11 !text-white">
                {isAuthenticated ? 'Voltar aos estudos' : 'Começar a estudar'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {!isAuthenticated && <button type="button" className="btn-secondary min-h-11" disabled={isLoading} onClick={openDemo}>
                Experimentar demonstração
              </button>}
            </div>
            <a href="#como-funciona" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-blue hover:underline">
              Entenda como funciona <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <section aria-label="Prévia interativa da plataforma" className="relative min-w-0 overflow-hidden rounded-radius-xl border border-accent-blue/30 bg-gradient-to-br from-accent-blue/10 via-bg-card to-bg-card shadow-glow-blue">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent-blue/15 px-4 py-3 sm:px-5">
              <NeonBrand compact />
              <span className="text-xs font-medium text-text-muted">Prévia da plataforma</span>
            </div>
            <div className="space-y-4 p-4 sm:p-5">
              <div role="group" aria-label="Área da prévia" className="flex flex-wrap gap-1.5">
                {(Object.keys(PREVIEWS) as Preview[]).map(id => {
                  const item = PREVIEWS[id]
                  return (
                    <button type="button" key={id} aria-pressed={preview === id} onClick={() => setPreview(id)}
                      className={cn('flex min-h-11 items-center gap-1.5 rounded-radius-md border px-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue',
                        preview === id ? 'border-accent-blue/25 bg-[var(--accent-blue-light)] text-accent-blue' : 'border-transparent text-text-muted hover:bg-bg-soft')}>
                      <item.icon className="hidden h-4 w-4 min-[400px]:block" aria-hidden="true" /> {item.label}
                    </button>
                  )
                })}
              </div>
              <div aria-live="polite" className="space-y-3">
                <h2 className="font-display text-display-sm text-text">{active.title}</h2>
                <p className="max-w-md text-sm leading-relaxed text-text-muted">{active.description}</p>
                <ul className="grid gap-2">
                  {active.items.map(item => (
                    <li key={item.title} className="flex items-center gap-3 rounded-radius-lg border border-border bg-bg-card p-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-md" style={iconTint(item.color)}>
                        <item.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold">{item.title}</h3>
                        <p className="mt-0.5 text-xs text-text-muted">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-accent-blue" />
          </section>
        </section>

        <section id="como-funciona" aria-labelledby="steps-heading" className="scroll-mt-24 border-y border-border bg-bg-soft">
          <div className="mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <h2 id="steps-heading" className="font-display text-display-md">Como a NEON ajuda você a estudar</h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-3 rounded-radius-lg border border-border bg-bg-card p-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-radius-md bg-[var(--accent-blue-light)] text-sm font-semibold text-accent-blue" aria-hidden="true">{index + 1}</span>
                  <div className="space-y-1">
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="recursos" aria-labelledby="resources-heading" className="mx-auto max-w-7xl scroll-mt-24 space-y-5 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <h2 id="resources-heading" className="font-display text-display-md">Seu estudo em <span className="text-gradient">um só lugar</span></h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {RESOURCES.map(resource => (
              <Card key={resource.title} padding="none" className="space-y-2 p-4 sm:p-5">
                <span className="mb-3 grid h-11 w-11 place-items-center rounded-radius-lg" style={iconTint(resource.color)}>
                  <resource.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-lg font-semibold">{resource.title}</h3>
                <p className="text-sm leading-relaxed text-text-muted">{resource.description}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="provas" aria-labelledby="exams-heading" className="mx-auto max-w-7xl scroll-mt-24 space-y-5 px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
          <h2 id="exams-heading" className="font-display text-display-md">Treine para o <span className="text-gradient">ENEM e o SAT</span></h2>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { name: 'ENEM', icon: BookOpen, color: 'var(--accent-blue)', options: ['Dia 1 com Linguagens, Humanas e redação opcional', 'Dia 2 com Natureza e Matemática', 'Treino por área ou simulado de 180 questões'] },
              { name: 'SAT Digital', icon: Target, color: '#7E22CE', options: ['Módulos de Reading & Writing e Math', 'Cronômetro por módulo', 'Correção e estimativa de pontuação'] },
            ].map(exam => (
              <Card key={exam.name} padding="none" className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-radius-lg" style={iconTint(exam.color)}><exam.icon className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="font-display text-xl font-semibold">{exam.name}</h3>
                </div>
                <ul className="space-y-2 text-sm text-text-muted">
                  {exam.options.map(option => <li key={option} className="flex items-start gap-2"><CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-blue" aria-hidden="true" />{option}</li>)}
                </ul>
              </Card>
            ))}
          </div>
          <ul aria-label="Matérias da plataforma" className="flex flex-wrap gap-2">
            {SUBJECTS.map(subject => {
              const Icon = subject.icon ? SUBJECT_ICONS[subject.icon] : null
              return (
                <li key={subject.id} className="flex items-center gap-2 rounded-radius-full border border-border px-3 py-1.5 text-xs">
                  {Icon && <span style={{ color: subject.color }}><Icon className="h-4 w-4" aria-hidden="true" /></span>}{subject.name}
                </li>
              )
            })}
          </ul>
        </section>

        <section id="perguntas" aria-labelledby="faq-heading" className="scroll-mt-24 border-y border-border bg-bg-soft">
          <div className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:px-8">
            <h2 id="faq-heading" className="font-display text-display-md">Perguntas frequentes</h2>
            <div className="space-y-2">
              {FAQ.map(item => (
                <details key={item.question} className="group rounded-radius-lg border border-border bg-bg-card">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold marker:content-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue">
                    {item.question}<ChevronDown className="h-4 w-4 shrink-0 text-accent-blue group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="border-t border-border px-4 py-3 text-sm leading-relaxed text-text-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="start-heading" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-radius-xl border border-accent-blue/25 bg-gradient-to-br from-accent-blue/10 to-bg-card p-5 sm:p-8">
            <div className="space-y-2">
              <h2 id="start-heading" className="font-display text-display-md">Tudo pronto para <span className="text-gradient">sua próxima sessão</span></h2>
              <p className="text-text-muted">{isAuthenticated ? 'Escolha uma matéria e retome sua preparação.' : 'Crie uma conta para salvar suas sessões e acompanhar sua evolução.'}</p>
            </div>
            <Link to={isAuthenticated ? '/estudar' : '/register'} className="btn-primary min-h-11 !text-white">
              {isAuthenticated ? 'Estudar agora' : 'Criar conta'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="space-y-2">
            <Link to="/" aria-label="NEON — Início"><NeonBrand /></Link>
            <p className="text-xs text-text-muted">Neural Educational Optimization Network</p>
          </div>
          <nav aria-label="Links do rodapé" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-text-muted">
            {SECTIONS.map(section => <a key={section.id} href={`#${section.id}`} className="hover:text-accent-blue">{section.label}</a>)}
            <a href="#perguntas" className="hover:text-accent-blue">Perguntas frequentes</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
