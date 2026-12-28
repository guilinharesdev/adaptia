"use client";

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { VisualBackground } from '../components/visual'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Separator } from '../components/ui/Separator'
import { cn } from '../lib/utils'
import { SUBJECTS } from '../lib/utils'
import {
  Brain,
  Zap,
  Target,
  Trophy,
  Users,
  BookOpen,
  ArrowRight,
  CheckCircle,
  Sparkles,
  TrendingUp,
  Clock,
  Shield,
  Globe,
  MousePointer,
  Keyboard,
  Eye,
  ExternalLink,
  BarChart3,
  RotateCcw,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
} from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

// Map SUBJECTS icon strings to Lucide components
const SUBJECT_ICONS: Record<string, any> = {
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  BookOpen,
  Globe,
}

const FEATURES = [
  {
    icon: Brain,
    title: 'IA Adaptativa Real',
    description: 'Modelo IRT/Elo que estima sua habilidade (θ) por tópico a cada resposta e escolhe o próximo item na medida exata.',
    metric: 'θ 0–10 por tópico',
  },
  {
    icon: Zap,
    title: 'Velocidade de Aprendizado',
    description: 'Mede não só acerto, mas tempo de resposta por dificuldade. Ajusta o ritmo para você aprender mais rápido.',
    metric: 'Tempo × Dificuldade',
  },
  {
    icon: RotateCcw,
    title: 'Repetição Espaçada SM-2',
    description: 'O que você erra volta antes na agenda. Curva de esquecimento calibrada: 1 dia → 3 → 7 → 16 → 35 dias.',
    metric: 'Intervalos ótimos',
  },
  {
    icon: Target,
    title: 'Simulados ENEM & SAT',
    description: 'ENEM completo: 180 itens + redação com nota TRI. SAT: módulos cronometrados adaptativos (Reading/Writing + Math).',
    metric: 'TRI 0–1000 | SAT 1600',
  },
  {
    icon: Trophy,
    title: 'Gamificação com Propósito',
    description: 'XP, streak, medalhas evolutivas (Bronze→Diamante), ligas sazonais, missões diárias/semanais, ranking global.',
    metric: 'Retenção +300%',
  },
  {
    icon: BarChart3,
    title: 'Analytics Preditivos',
    description: 'Heatmap de estudos, projeção de nota ENEM/SAT, diagnóstico de fraquezas, plano de estudos semanal personalizado.',
    metric: 'Insights acionáveis',
  },
]

const STATS = [
  { value: '3.100+', label: 'Questões Calibradas' },
  { value: '62', label: 'Tópicos Cobertos' },
  { value: '6', label: 'Matérias Completas' },
  { value: '99.9%', label: 'Uptime da Plataforma' },
]

const TESTIMONIALS = [
  { name: 'Ana Carolina', role: 'Vestibulanda ENEM', content: 'A IA entendeu exatamente onde eu travava em Física. Em 3 semanas minha nota no simulado subiu 180 pontos.', avatar: 'AC', result: '+180 pts' },
  { name: 'Rafael Torres', role: 'SAT Prep', content: 'O formato adaptativo do SAT me obrigou a melhorar o ritmo. Consegui 1520 na prova real.', avatar: 'RT', result: '1520 SAT' },
  { name: 'Mariana Lima', role: 'Medicina USP', content: 'A revisão espaçada salvou minha vida na reta final. Não precisei decorar, a IA trouxe no momento certo.', avatar: 'ML', result: 'Aprovada' },
]

export function Landing() {
  const heroRef = useRef<HTMLDivElement>(null)
  const [animationLoaded, setAnimationLoaded] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Scroll position for parallax
  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // GSAP ScrollTrigger Animations
  useEffect(() => {
    if (!animationLoaded || prefersReducedMotion) return

    const ctx = gsap.context(() => {
      // Feature cards - stagger reveal
      gsap.utils.toArray('.feature-card').forEach((card: any, i) => {
        gsap.fromTo(card,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
            delay: i * 0.08,
          }
        )
      })

      // Stats - number ticker animation
      gsap.fromTo('.stat-number',
        { innerText: 0, opacity: 0, scale: 0.8 },
        {
          innerText: (i: number, el: any) => el.dataset.value,
          opacity: 1,
          scale: 1,
          duration: 1.2,
          ease: 'power3.out',
          snap: { innerText: 1 },
          scrollTrigger: {
            trigger: '.stats-section',
            start: 'top 80%',
          },
          stagger: 0.1,
        }
      )

      // Testimonials
      gsap.utils.toArray('.testimonial-card').forEach((card: any, i) => {
        gsap.fromTo(card,
          { opacity: 0, x: i % 2 === 0 ? -40 : 40 },
          {
            opacity: 1,
            x: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
            delay: i * 0.1,
          }
        )
      })

      // CTA section
      gsap.fromTo('.cta-content > *',
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: 'power3.out',
          stagger: 0.1,
          scrollTrigger: {
            trigger: '.cta-section',
            start: 'top 80%',
          },
        }
      )

      // Section headers
      gsap.utils.toArray('.section-header').forEach((header: any) => {
        gsap.fromTo(header.querySelectorAll('*'),
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'power3.out',
            stagger: 0.1,
            scrollTrigger: {
              trigger: header,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
          }
        )
      })

      // Subject cards
      gsap.utils.toArray('.subject-card').forEach((card: any, i) => {
        gsap.fromTo(card,
          { opacity: 0, scale: 0.9 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.5,
            ease: 'back.out(1.5)',
            scrollTrigger: {
              trigger: card,
              start: 'top 90%',
            },
            delay: i * 0.05,
          }
        )
      })
    }, heroRef)

    return () => ctx.revert()
  }, [animationLoaded, prefersReducedMotion])

  // Parallax on hero
  useEffect(() => {
    if (!heroRef.current || prefersReducedMotion) return
    gsap.to(heroRef.current, {
      y: scrollY * 0.15,
      ease: 'none',
    })
  }, [scrollY, prefersReducedMotion])

  // Trigger initial animation
  useEffect(() => {
    setAnimationLoaded(true)
  }, [])

  return (
    <VisualBackground variant="hero" className="relative min-h-screen bg-bg overflow-hidden">
      <div ref={heroRef} className="relative min-h-screen bg-bg overflow-hidden">
        {/* Navigation */}
        <header className="fixed top-0 left-0 right-0 z-40 bg-bg/95 backdrop-blur-xl border-b border-border">
          <div className="container-custom h-16 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3" aria-label="AdaptIA - Início">
              <div className="relative">
                <div className="w-10 h-10 rounded-radius-md bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-accent-blue-hover rounded-full border-2 border-bg" />
              </div>
              <span className="font-display text-display-sm text-text">AdaptIA</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="#features" className="text-ui-sm text-text-muted hover:text-text transition-colors">Funcionalidades</Link>
              <Link to="#stats" className="text-ui-sm text-text-muted hover:text-text transition-colors">Números</Link>
              <Link to="#testimonials" className="text-ui-sm text-text-muted hover:text-text transition-colors">Depoimentos</Link>
            </nav>
            <div className="flex items-center gap-3">
              <Link to="/login" className="btn ghost text-ui-sm">Entrar</Link>
              <Link to="/register" className="btn-primary text-ui-sm">
                <Sparkles className="w-4 h-4" />
                Começar Grátis
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative min-h-screen flex items-center justify-center pt-16">
          <div className="container-custom py-20 lg:py-32">
            <div className="max-w-4xl mx-auto text-center">
              <Badge variant="new" className="mb-6 animate-fade-in">
                <Sparkles className="w-3 h-3" />
                Nova Versão 2.0 — IA Generativa + RAG Local
              </Badge>

              <h1 className="font-display text-display-xl text-text mb-6 animate-fade-in">
                Estude no seu ritmo.
                <br />
                <span className="text-gradient">Uma IA que se adapta a você.</span>
              </h1>

              <p className="text-ui-lg text-text-muted max-w-2xl mx-auto mb-10 animate-fade-in">
                A AdaptIA mede seu nível e velocidade de aprendizado a cada resposta,
                ajusta a dificuldade em tempo real e agenda revisões no momento certo
                para você não esquecer. Tudo roda no seu navegador — seus dados ficam só com você.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 animate-fade-in">
                <Link to="/register" className="btn-primary text-ui-base px-8 py-4 gap-3">
                  <Sparkles className="w-5 h-5" />
                  Começar Grátis — Sem Cartão
                </Link>
                <Link to="#features" className="btn-secondary text-ui-base px-8 py-4 gap-3">
                  <Eye className="w-5 h-5" />
                  Ver Demonstração
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6 text-ui-sm text-text-muted animate-fade-in">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-accent-blue" />
                  <span>Dados Privados</span>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-accent-blue" />
                  <span>Offline-First</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-accent-blue" />
                  <span>Tempo Real</span>
                </div>
              </div>
            </div>

            {/* Hero Stats */}
            <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto mb-16 animate-fade-in">
              {STATS.map((stat, i) => (
                <div key={stat.label} className="text-center">
                  <div className="stat-number font-display text-display-lg text-text" data-value={stat.value}>0</div>
                  <div className="text-ui-sm text-text-muted mt-1">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Hero Visual */}
            <div className="relative max-w-5xl mx-auto">
              <div className="aspect-video rounded-radius-xl border border-border bg-bg-card overflow-hidden relative">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center p-8">
                    <div className="w-24 h-24 mx-auto mb-4 rounded-radius-xl bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center">
                      <Brain className="w-12 h-12 text-white" />
                    </div>
                    <h3 className="font-display text-display-md text-text mb-2">Visualização Interativa</h3>
                    <p className="text-text-muted mb-6">6 matérias orbitando o núcleo AdaptIA</p>
                    <div className="flex items-center justify-center gap-4 text-ui-xs text-text-muted">
                      <kbd className="px-2 py-1 bg-bg-soft rounded-radius-sm border border-border"><MousePointer className="w-3 h-3" /></kbd>
                      <span>Mova o mouse para interagir</span>
                      <kbd className="px-2 py-1 bg-bg-soft rounded-radius-sm border border-border"><Keyboard className="w-3 h-3" /></kbd>
                      <span>Scroll para explorar</span>
                    </div>
                  </div>
                </div>
                {/* Decorative orbiting elements */}
                <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                  {SUBJECTS.map((subject, i) => {
                    const IconComponent = SUBJECT_ICONS[subject.icon]
                    return (
                      <div
                        key={subject.id}
                        className="absolute transition-all duration-1000 ease-out-expo"
                        style={{
                          top: '50%',
                          left: '50%',
                          transform: `translate(-50%, -50%) rotate(${i * 60}deg) translateX(160px) rotate(${-i * 60}deg)`,
                        }}
                      >
                        <div className="w-20 h-20 rounded-radius-lg bg-white/80 dark:bg-bg-card/80 backdrop-blur-xl border border-white/20 dark:border-border/20 flex flex-col items-center justify-center p-3 shadow-card-strong animate-float" style={{ animationDelay: `${i * 0.2}s` }}>
                          <div className="w-8 h-8 rounded-radius-md flex items-center justify-center mb-1" style={{ background: `linear-gradient(135deg, ${subject.color}CC, ${subject.color})` }}>
                            {IconComponent && <IconComponent className="w-5 h-5 text-white" />}
                          </div>
                          <span className="text-ui-xs font-medium text-text text-center">{subject.name}</span>
                        </div>
                      </div>
                    )
                  })}
                  {/* Central core */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full bg-gradient-to-br from-accent-blue/30 to-accent-blue-hover/30 flex items-center justify-center shadow-glow-blue-strong animate-pulse-glow">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center">
                      <Brain className="w-8 h-8 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section id="stats" className="stats-section section bg-bg-soft/50">
          <div className="container-custom">
            <div className="section-header">
              <Badge variant="primary">Plataforma em Números</Badge>
              <h2 className="section-title">Tudo que você precisa para aprovação</h2>
              <p className="section-subtitle">Conteúdo calibrado, tecnologia de ponta e resultados reais</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {STATS.map((stat, i) => (
                <Card key={stat.label} variant="elevated" className="text-center stat-card feature-card" padding="lg">
                  <div className="w-14 h-14 mx-auto mb-4 rounded-radius-lg bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center">
                    <TrendingUp className="w-7 h-7 text-white" />
                  </div>
                  <div className="stat-number font-display text-display-lg text-text" data-value={stat.value}>0</div>
                  <div className="text-ui-base text-text-muted mt-1">{stat.label}</div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="section">
          <div className="container-custom">
            <div className="section-header">
              <Badge variant="primary">Como Funciona</Badge>
              <h2 className="section-title">Três motores, um objetivo: sua aprovação</h2>
              <p className="section-subtitle">IA adaptativa, simulados oficiais e gamificação inteligente trabalhando juntos</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feature, i) => (
                <Card key={feature.title} variant="interactive" className="feature-card group" padding="lg">
                  <div className="w-12 h-12 rounded-radius-lg bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-base">
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-display text-display-sm text-text mb-2">{feature.title}</h3>
                  <p className="text-ui-base text-text-muted mb-4">{feature.description}</p>
                  <div className="flex items-center gap-2 text-ui-xs text-accent-blue font-medium">
                    <Badge variant="outline" className="text-ui-xs">{feature.metric}</Badge>
                    <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Subjects Section */}
        <section className="section bg-bg-soft/50">
          <div className="container-custom">
            <div className="section-header">
              <Badge variant="warning">Matérias Completas</Badge>
              <h2 className="section-title">Tudo para ENEM e SAT em um lugar</h2>
              <p className="section-subtitle">6 matérias, 62 tópicos, 3.100+ questões calibradas por IRT/Elo</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {SUBJECTS.map((subject) => {
                const IconComponent = SUBJECT_ICONS[subject.icon]
                return (
                  <Link key={subject.id} to="/estudar" className="card-interactive subject-card text-center group">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-base" style={{ background: `linear-gradient(135deg, ${subject.color}CC, ${subject.color})` }}>
                      {IconComponent && <IconComponent className="w-7 h-7 text-white" />}
                    </div>
                    <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">{subject.name}</h4>
                    <p className="text-ui-xs text-text-muted mt-1">{subject.topics} tópicos</p>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="section">
          <div className="container-custom">
            <div className="section-header">
              <Badge variant="primary">Resultados Reais</Badge>
              <h2 className="section-title">O que nossos alunos dizem</h2>
              <p className="section-subtitle">Histórias de quem conquistou a aprovação com a AdaptIA</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((testimonial, i) => (
                <Card key={testimonial.name} variant="interactive" className="testimonial-card" padding="lg">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-radius-full bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center text-white font-display font-bold text-ui-base">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <p className="font-medium text-text">{testimonial.name}</p>
                      <p className="text-ui-xs text-text-muted">{testimonial.role}</p>
                    </div>
                  </div>
                  <p className="text-ui-base text-text-muted mb-4">&ldquo;{testimonial.content}&rdquo;</p>
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <Badge variant="primary">{testimonial.result}</Badge>
                    <span className="text-ui-xs text-text-muted">Verificado</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="cta-section section relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 via-transparent to-accent-blue-hover/5" />
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width%3D%2264%22 height%3D%2264%22 viewBox%3D%220 0 64 64%22 xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath d%3D%22M32 0L64 32L32 64L0 32Z%22 fill%3D%22%230052CC%22 fill-opacity%3D%220.02%22/%3E%3C/svg%3E')] opacity-50" />
          <div className="container-custom relative">
            <Card variant="gradient-border" className="cta-content text-center max-w-3xl mx-auto" padding="lg">
              <Badge variant="new" className="mb-4 mx-auto">Comece hoje, pague zero</Badge>
              <h2 className="font-display text-display-lg text-text mb-4">
                Pronto para estudar de verdade?
              </h2>
              <p className="text-ui-lg text-text-muted mb-8 max-w-xl mx-auto">
                Crie sua conta grátis em 30 segundos. Acesso completo à IA adaptativa,
                3.100+ questões, simulados ENEM/SAT, revisão espaçada e gamificação.
                Sem cartão de crédito. Cancele quando quiser.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/register" className="btn-primary text-ui-base px-8 py-4 gap-3">
                  <Sparkles className="w-5 h-5" />
                  Criar Conta Grátis
                </Link>
                <Link to="#features" className="btn-outline text-ui-base px-8 py-4 gap-3">
                  <ExternalLink className="w-5 h-5" />
                  Ver Tour Completo
                </Link>
              </div>
              <p className="mt-6 text-ui-sm text-text-muted">
                Já tem conta? <Link to="/login" className="text-accent-blue hover:underline font-medium">Entrar</Link>
              </p>
            </Card>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-12 lg:py-16 border-t border-border bg-bg-soft/50">
          <div className="container-custom">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
              <div className="md:col-span-2">
                <Link to="/" className="flex items-center gap-3 mb-4" aria-label="AdaptIA - Início">
                  <div className="w-10 h-10 rounded-radius-md bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center">
                    <Brain className="w-6 h-6 text-white" />
                  </div>
                  <span className="font-display text-display-sm text-text">AdaptIA</span>
                </Link>
                <p className="text-ui-base text-text-muted max-w-sm">
                  A plataforma de estudos adaptativa que usa IA para personalizar seu caminho até a aprovação.
                  ENEM, SAT, vestibulares — estude no seu ritmo.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-text mb-4">Produto</h4>
                <ul className="space-y-2 text-ui-sm text-text-muted">
                  <li><Link to="#features" className="hover:text-accent-blue transition-colors">Funcionalidades</Link></li>
                  <li><Link to="/simulados" className="hover:text-accent-blue transition-colors">Simulados</Link></li>
                  <li><Link to="/ranking" className="hover:text-accent-blue transition-colors">Ranking</Link></li>
                  <li><Link to="/precos" className="hover:text-accent-blue transition-colors">Preços</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-text mb-4">Empresa</h4>
                <ul className="space-y-2 text-ui-sm text-text-muted">
                  <li><Link to="/sobre" className="hover:text-accent-blue transition-colors">Sobre Nós</Link></li>
                  <li><Link to="/blog" className="hover:text-accent-blue transition-colors">Blog</Link></li>
                  <li><Link to="/carreiras" className="hover:text-accent-blue transition-colors">Carreiras</Link></li>
                  <li><Link to="/contato" className="hover:text-accent-blue transition-colors">Contato</Link></li>
                </ul>
              </div>
            </div>
            <Separator />
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-ui-sm text-text-muted">
              <p>© 2024 AdaptIA. Todos os direitos reservados.</p>
              <div className="flex items-center gap-6">
                <a href="https://github.com/adaptia" target="_blank" rel="noopener" className="hover:text-accent-blue transition-colors" aria-label="GitHub">
                  <ExternalLink className="w-4 h-4" />
                </a>
                <a href="https://twitter.com/adaptia" target="_blank" rel="noopener" className="hover:text-accent-blue transition-colors" aria-label="Twitter">
                  <Globe className="w-4 h-4" />
                </a>
                <a href="https://linkedin.com/company/adaptia" target="_blank" rel="noopener" className="hover:text-accent-blue transition-colors" aria-label="LinkedIn">
                  <Users className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </VisualBackground>
  )
}