"use client";

import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { apiRequest, useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input, Label } from '../components/ui/Input'
import { Separator } from '../components/ui/Separator'
import { cn } from '../lib/utils'
import { VisualBackground } from '../components/visual'
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Sparkles,
  Shield,
  Globe,
  Zap,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

gsap.registerPlugin(ScrollTrigger)

// Validation schemas
const loginSchema = z.object({
  email: z.string().min(1, 'Email é obrigatório').email('Email inválido'),
  password: z.string().min(1, 'Senha é obrigatória').min(6, 'Mínimo 6 caracteres'),
  remember: z.boolean().optional(),
})

const registerSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').min(2, 'Mínimo 2 caracteres').max(40, 'Máximo 40 caracteres'),
  email: z.string().min(1, 'Email é obrigatório').email('Email inválido'),
  password: z.string().min(1, 'Senha é obrigatória').min(6, 'Mínimo 6 caracteres'),
  confirmPassword: z.string().min(1, 'Confirme a senha'),
  terms: z.boolean().refine((v) => v === true, 'Você deve aceitar os termos'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem',
  path: ['confirmPassword'],
})

type LoginForm = z.infer<typeof loginSchema>
type RegisterForm = z.infer<typeof registerSchema>

const FEATURES = [
  { icon: Shield, title: 'Conta pessoal', desc: 'Acesse sua conta para continuar de onde parou' },
  { icon: Globe, title: 'Demonstração', desc: 'Explore com dados de exemplo. A sessão termina ao fechar ou recarregar a página.' },
  { icon: Zap, title: 'Tempo Real', desc: 'IA adapta dificuldade a cada resposta instantaneamente' },
]

export function Auth() {
  const { login, register, startDemo, isAuthenticated, isLoading: restoring, sessionError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [animationLoaded, setAnimationLoaded] = useState(false)
  const heroRef = useRef<HTMLDivElement>(null)

  // Determine initial tab from URL
  useEffect(() => {
    setActiveTab(location.pathname === '/register' ? 'register' : 'login')
  }, [location.pathname])

  // GSAP Entrance Animations
  useEffect(() => {
    if (!animationLoaded) return

    const ctx = gsap.context(() => {
      gsap.fromTo('.auth-card',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }
      )

      gsap.fromTo('.auth-header > *',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.1, delay: 0.2 }
      )

      gsap.fromTo('.auth-tab',
        { opacity: 0, x: -20 },
        { opacity: 1, x: 0, duration: 0.4, ease: 'power3.out', stagger: 0.08, delay: 0.4 }
      )

      gsap.fromTo('.form-field',
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.06, delay: 0.5 }
      )

      gsap.fromTo('.auth-footer > *',
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.08, delay: 0.7 }
      )

      gsap.fromTo('.feature-item',
        { opacity: 0, x: -20 },
        { opacity: 1, x: 0, duration: 0.4, ease: 'power3.out', stagger: 0.1, delay: 0.8 }
      )
    }, heroRef)

    return () => ctx.revert()
  }, [animationLoaded, activeTab])

  // Login form
  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
  })

  // Register form
  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '', terms: false },
  })

  const authLoading = restoring || loginForm.formState.isSubmitting || registerForm.formState.isSubmitting
  const from = (location.state as { from?: { pathname: string; search: string; hash: string } })?.from
  const errorMessage = error ?? sessionError

  useEffect(() => {
    if (isAuthenticated) navigate(from ?? '/dashboard', { replace: true })
  }, [isAuthenticated, from, navigate])

  const handleLogin = async (data: LoginForm) => {
    setError(null)
    try {
      await login(data.email, data.password, data.remember)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar. Tente novamente.')
    }
  }

  const handleRegister = async (data: RegisterForm) => {
    setError(null)
    try {
      await register(data.name, data.email, data.password)
      void apiRequest('/api/account/link/verify', { method: 'POST' }).catch(() => {
        // A confirmação pode ser solicitada novamente no perfil.
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar conta. Tente novamente.')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (authLoading) return
    if (activeTab === 'login') {
      loginForm.handleSubmit(handleLogin)(e)
    } else {
      registerForm.handleSubmit(handleRegister)(e)
    }
  }

  const switchTab = (tab: 'login' | 'register') => {
    setActiveTab(tab)
    setError(null)
    loginForm.reset()
    registerForm.reset()
    // Trigger re-animation
    setAnimationLoaded(false)
    setTimeout(() => setAnimationLoaded(true), 10)
  }

  // Trigger initial animation
  useEffect(() => {
    setAnimationLoaded(true)
  }, [])

  return (
    <VisualBackground variant="auth" className="min-h-screen flex items-center justify-center py-12 px-4">
      <div ref={heroRef} className="w-full max-w-md">
        {/* Back to Landing link */}
        <Link
          to="/"
          className="absolute top-6 left-6 z-10 flex items-center gap-2 text-text-muted hover:text-text transition-colors"
          aria-label="Voltar para página inicial"
        >
          <span className="text-ui-sm font-medium">← AdaptIA</span>
        </Link>

        {/* Auth Card */}
        <Card variant="gradient-border" className="auth-card relative overflow-hidden">
          {/* Header */}
          <div className="auth-header text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-radius-xl bg-gradient-to-br from-accent-blue to-accent-blue-hover mb-4">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <h1 className="font-display text-display-lg text-text mb-2">
              {activeTab === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}
            </h1>
            <p className="text-ui-base text-text-muted">
              {activeTab === 'login'
                ? 'Entre para continuar seus estudos adaptativos'
                : 'Comece grátis — sem cartão, cancele quando quiser'}
            </p>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-6 bg-bg-soft rounded-radius-lg p-1" role="tablist">
            <button
              role="tab"
              disabled={authLoading}
              aria-selected={activeTab === 'login'}
              onClick={() => switchTab('login')}
              className={cn(
                'auth-tab flex-1 py-2.5 rounded-radius-md text-ui-sm font-medium transition-all duration-fast',
                activeTab === 'login'
                  ? 'bg-accent-blue/15 text-accent-blue shadow-sm'
                  : 'text-text-muted hover:text-text'
              )}
            >
              Entrar
            </button>
            <button
              role="tab"
              disabled={authLoading}
              aria-selected={activeTab === 'register'}
              onClick={() => switchTab('register')}
              className={cn(
                'auth-tab flex-1 py-2.5 rounded-radius-md text-ui-sm font-medium transition-all duration-fast',
                activeTab === 'register'
                  ? 'bg-accent-blue/15 text-accent-blue shadow-sm'
                  : 'text-text-muted hover:text-text'
              )}
            >
              Cadastrar
            </button>
          </div>

          {errorMessage && (
            <div
              className="mb-6 p-4 rounded-radius-lg flex items-center gap-3 bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800"
              role="alert"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-ui-sm">{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email */}
            <div className="form-field relative">
              <Label htmlFor={activeTab === 'login' ? 'email-login' : 'email-register'} className="mb-2">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" aria-hidden="true" />
                <Input
                  id={activeTab === 'login' ? 'email-login' : 'email-register'}
                  type="email"
                  placeholder="seu@email.com"
                  className="pl-12"
                  {...(activeTab === 'login'
                    ? loginForm.register('email')
                    : registerForm.register('email'))}
                  disabled={authLoading}
                  aria-invalid={!!(activeTab === 'login'
                    ? loginForm.formState.errors.email
                    : registerForm.formState.errors.email)}
                  aria-describedby={activeTab === 'login'
                    ? loginForm.formState.errors.email
                      ? 'email-login-error'
                      : undefined
                    : registerForm.formState.errors.email
                    ? 'email-register-error'
                    : undefined}
                />
              </div>
              {activeTab === 'login' && loginForm.formState.errors.email && (
                <p id="email-login-error" className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {loginForm.formState.errors.email.message}
                </p>
              )}
              {activeTab === 'register' && registerForm.formState.errors.email && (
                <p id="email-register-error" className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {registerForm.formState.errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="form-field relative">
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor={activeTab === 'login' ? 'password-login' : 'password-register'}>
                  Senha
                </Label>
                {activeTab === 'login' && (
                  <Link to="/recuperar-senha" className="text-ui-xs text-accent-blue hover:underline">
                    Esqueci a senha
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" aria-hidden="true" />
                <Input
                  id={activeTab === 'login' ? 'password-login' : 'password-register'}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="pl-12 pr-12"
                  {...(activeTab === 'login'
                    ? loginForm.register('password')
                    : registerForm.register('password'))}
                  disabled={authLoading}
                  aria-invalid={!!(activeTab === 'login'
                    ? loginForm.formState.errors.password
                    : registerForm.formState.errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text transition-colors"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {activeTab === 'login' && loginForm.formState.errors.password && (
                <p className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {loginForm.formState.errors.password.message}
                </p>
              )}
              {activeTab === 'register' && registerForm.formState.errors.password && (
                <p className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {registerForm.formState.errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password (Register only) */}
            {activeTab === 'register' && (
              <div className="form-field relative">
                <Label htmlFor="confirm-password" className="mb-2">
                  Confirmar Senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" aria-hidden="true" />
                  <Input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className="pl-12 pr-12"
                    {...registerForm.register('confirmPassword')}
                    disabled={authLoading}
                    aria-invalid={!!registerForm.formState.errors.confirmPassword}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text transition-colors"
                    aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {registerForm.formState.errors.confirmPassword && (
                  <p className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {registerForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            )}

            {/* Name (Register only) */}
            {activeTab === 'register' && (
              <div className="form-field relative">
                <Label htmlFor="name" className="mb-2">
                  Nome Completo
                </Label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" aria-hidden="true" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Seu nome"
                    className="pl-12"
                    {...registerForm.register('name')}
                    disabled={authLoading}
                    aria-invalid={!!registerForm.formState.errors.name}
                  />
                </div>
                {registerForm.formState.errors.name && (
                  <p className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {registerForm.formState.errors.name.message}
                  </p>
                )}
              </div>
            )}

            {/* Terms (Register only) */}
            {activeTab === 'register' && (
              <div className="form-field">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 w-4 h-4 rounded border-border bg-bg-soft text-accent-blue focus:ring-accent-blue focus:ring-2"
                    {...registerForm.register('terms')}
                    disabled={authLoading}
                  />
                  <span className="text-ui-sm text-text-muted leading-relaxed">
                    Aceito os <Link to="/termos" className="text-accent-blue hover:underline">Termos de Uso</Link> e a
                    <Link to="/privacidade" className="text-accent-blue hover:underline ml-1">Política de Privacidade</Link>
                  </span>
                </label>
                {registerForm.formState.errors.terms && (
                  <p className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {registerForm.formState.errors.terms.message}
                  </p>
                )}
              </div>
            )}

            {/* Remember me (Login only) */}
            {activeTab === 'login' && (
              <div className="form-field flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-border bg-bg-soft text-accent-blue focus:ring-accent-blue focus:ring-2"
                    {...loginForm.register('remember')}
                    disabled={authLoading}
                  />
                  <span className="text-ui-sm text-text-muted">Lembrar-me</span>
                </label>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={authLoading}
              leftIcon={authLoading ? <Loader2 className="w-5 h-5" /> : (activeTab === 'login' ? <Sparkles className="w-5 h-5" /> : <User className="w-5 h-5" />)}
              className="mt-2"
            >
              {activeTab === 'login' ? 'Entrar' : 'Criar Conta Grátis'}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <Separator />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg-card px-3 text-ui-xs text-text-muted">
              ou explore sem conta
            </span>
          </div>

          <Button type="button" variant="outline" fullWidth disabled={authLoading} onClick={startDemo}>
            Experimentar demonstração
          </Button>

          {/* Features */}
          <div className="auth-footer space-y-3 border-t border-border pt-6">
            {FEATURES.map((feature, i) => (
              <div key={i} className="feature-item flex items-center gap-3 p-3 rounded-radius-lg bg-bg-soft/50 hover:bg-bg-soft transition-colors">
                <div className="w-9 h-9 rounded-radius-md bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center flex-shrink-0">
                  <feature.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-medium text-text text-ui-sm">{feature.title}</p>
                  <p className="text-ui-xs text-text-muted">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Switch Tab Link */}
          <p className="text-center text-ui-sm text-text-muted mt-6">
            {activeTab === 'login' ? "Não tem conta?" : 'Já tem conta?'} {' '}
            <button
              disabled={authLoading}
              onClick={() => switchTab(activeTab === 'login' ? 'register' : 'login')}
              className="font-medium text-accent-blue hover:underline transition-colors"
            >
              {activeTab === 'login' ? 'Cadastre-se grátis' : 'Faça login'}
            </button>
          </p>
        </Card>

        {/* Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-4 mt-6 text-ui-xs text-text-muted">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-accent-blue" />
            <span>Seguro</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-accent-blue" />
            <span>Privado</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-accent-blue" />
            <span>Instantâneo</span>
          </div>
        </div>
      </div>
    </VisualBackground>
  )
}
