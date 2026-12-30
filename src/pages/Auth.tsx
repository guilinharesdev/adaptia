"use client";

import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { apiRequest, useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input, Label } from '../components/ui/Input'
import { cn } from '../lib/utils'
import { LineGridStatic } from '../components/visual/LineGrid'
import { cssVars } from '../lib/design-tokens'
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  RotateCcw,
  AlertCircle,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import './auth.css'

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

const STUDY_PATH = [
  { icon: BookOpen, title: 'Pratique', description: 'Treine com questões de ENEM e SAT.' },
  { icon: RotateCcw, title: 'Revise', description: 'Reveja as questões em que teve dificuldade.' },
  { icon: BarChart3, title: 'Acompanhe', description: 'Veja seus acertos e o progresso das metas.' },
]

export function Auth() {
  const { login, register, startDemo, isAuthenticated, isLoading: restoring, sessionError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const activeTab = location.pathname === '/register' ? 'register' : 'login'
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    cssVars.initTheme()
  }, [])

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
    if (tab === activeTab) return
    setError(null)
    loginForm.reset()
    registerForm.reset()
    setShowPassword(false)
    setShowConfirmPassword(false)
    navigate(tab === 'login' ? '/login' : '/register', { state: location.state, replace: true })
  }

  return (
    <main className="auth-page min-h-screen bg-bg-soft text-text">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-4 px-4 py-5 sm:px-8 sm:py-8">
        <Link
          to="/"
          className="inline-flex min-h-11 w-fit items-center gap-3 rounded-md font-display text-lg font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue"
          aria-label="Voltar para página inicial"
        >
          <span className="grid h-9 w-9 place-items-center rounded-radius-md bg-accent-blue text-white dark:text-slate-950">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          AdaptIA
          <ArrowLeft className="ml-2 h-4 w-4 text-text-muted" aria-hidden="true" />
        </Link>

        <div className="mx-auto grid w-full max-w-lg flex-1 content-center gap-4 lg:max-w-none lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <aside className="auth-journey relative isolate hidden min-h-full overflow-hidden rounded-radius-xl p-10 text-slate-50 lg:flex lg:flex-col lg:justify-center xl:p-14">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 motion-safe:animate-fade-in">
              <LineGridStatic color="rgb(77, 163, 255)" opacity={0.16} gridSize={42} />
              <div className="auth-orbit absolute -right-28 -top-36 h-[29rem] w-[29rem] rounded-full border border-sky-300/20" />
            </div>
            <div className="max-w-sm">
              <p className="font-display text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                Seu próximo passo nos estudos.
              </p>
              <ol className="relative mt-8 space-y-5 before:absolute before:bottom-5 before:left-5 before:top-5 before:w-px before:bg-sky-300/30">
                {STUDY_PATH.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="relative flex items-center gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-md border border-sky-300/30 bg-[#14284a]">
                      <Icon className="h-5 w-5 text-sky-200" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold">{title}</p>
                      <p className="text-sm text-slate-300">{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
          <Card padding="none" className="auth-panel min-w-0 self-center rounded-radius-xl bg-bg-card shadow-card">
            <div className="mb-6">
              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-text sm:text-4xl">
                {activeTab === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}
              </h1>
              <p className="mt-2 text-sm text-text-muted">
                {activeTab === 'login'
                  ? 'Entre para continuar de onde parou.'
                  : 'Crie sua conta para salvar seu progresso.'}
              </p>
            </div>

            {/* Tabs */}
            <div className="mb-6 flex gap-1 rounded-radius-lg border border-border bg-bg-soft p-1" role="group" aria-label="Acessar conta">
              <button
                type="button"
                disabled={authLoading}
                aria-pressed={activeTab === 'login'}
                onClick={() => switchTab('login')}
                className={cn(
                  'flex min-h-11 flex-1 items-center justify-center rounded-radius-md text-sm font-semibold transition-colors',
                  activeTab === 'login'
                    ? 'bg-bg-card text-accent-blue shadow-sm'
                    : 'text-text-muted hover:text-text'
                )}
              >
                Entrar
              </button>
              <button
                type="button"
                disabled={authLoading}
                aria-pressed={activeTab === 'register'}
                onClick={() => switchTab('register')}
                className={cn(
                  'flex min-h-11 flex-1 items-center justify-center rounded-radius-md text-sm font-semibold transition-colors',
                  activeTab === 'register'
                    ? 'bg-bg-card text-accent-blue shadow-sm'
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
            <form onSubmit={handleSubmit} className="auth-form space-y-4" noValidate>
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
                      autoComplete="name"
                      placeholder="Seu nome"
                      className="pl-12"
                      {...registerForm.register('name')}
                      disabled={authLoading}
                      aria-invalid={!!registerForm.formState.errors.name}
                      aria-describedby={registerForm.formState.errors.name ? 'auth-name-error' : undefined}
                    />
                  </div>
                  {registerForm.formState.errors.name && (
                    <p id="auth-name-error" className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {registerForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
              )}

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
                    autoComplete="email"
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
                    autoComplete={activeTab === 'login' ? 'current-password' : 'new-password'}
                    placeholder="••••••••"
                    className="pl-12 pr-12"
                    {...(activeTab === 'login'
                      ? loginForm.register('password')
                      : registerForm.register('password'))}
                    disabled={authLoading}
                    aria-invalid={!!(activeTab === 'login'
                      ? loginForm.formState.errors.password
                      : registerForm.formState.errors.password)}
                    aria-describedby={(activeTab === 'login'
                      ? loginForm.formState.errors.password
                      : registerForm.formState.errors.password) ? 'auth-password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="auth-password-toggle"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {activeTab === 'login' && loginForm.formState.errors.password && (
                  <p id="auth-password-error" className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
                {activeTab === 'register' && registerForm.formState.errors.password && (
                  <p id="auth-password-error" className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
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
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="pl-12 pr-12"
                      {...registerForm.register('confirmPassword')}
                      disabled={authLoading}
                      aria-invalid={!!registerForm.formState.errors.confirmPassword}
                      aria-describedby={registerForm.formState.errors.confirmPassword ? 'auth-confirm-error' : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="auth-password-toggle"
                      aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      aria-pressed={showConfirmPassword}
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {registerForm.formState.errors.confirmPassword && (
                    <p id="auth-confirm-error" className="mt-1.5 text-ui-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {registerForm.formState.errors.confirmPassword.message}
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
                rightIcon={<ArrowRight className="h-5 w-5" />}
                className="auth-submit mt-1"
              >
                {activeTab === 'login' ? 'Entrar' : 'Criar Conta Grátis'}
              </Button>
            </form>

            <div className="mt-5 border-t border-border pt-4">
              <Button type="button" variant="secondary" fullWidth disabled={authLoading} onClick={startDemo}>
                Experimentar demonstração
              </Button>
              <p className="mt-2 text-center text-xs text-text-muted">Explore sem conta, com dados de exemplo.</p>
            </div>
          </Card>
        </div>
      </div>
    </main>
  )
}
