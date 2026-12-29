"use client";

import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { cn } from '../lib/utils'
import { cssVars } from '../lib/design-tokens'
import {
  LayoutDashboard,
  BookOpen,
  RotateCcw,
  BarChart3,
  Trophy,
  User,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Zap,
  Brain,
  Target,
  Users,
  Sun,
  Moon,
  Settings,
  Bell,
  Shield,
} from 'lucide-react'
import { useState, useEffect, useCallback } from 'react'
import { Button } from './ui/Button'
import { Badge } from './ui/Badge'
import { ErrorBoundary } from './ui/ErrorBoundary'

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Início', icon: LayoutDashboard, shortcut: 'H' },
  { path: '/estudar', label: 'Estudar', icon: BookOpen, shortcut: 'E' },
  { path: '/revisao', label: 'Revisão', icon: RotateCcw, shortcut: 'R' },
  { path: '/desempenho', label: 'Desempenho', icon: BarChart3, shortcut: 'D' },
  { path: '/simulados', label: 'Simulados', icon: Target, shortcut: 'S' },
  { path: '/ranking', label: 'Ranking', icon: Trophy, shortcut: 'K' },
  { path: '/perfil', label: 'Perfil', icon: User, shortcut: 'P' },
  { path: '/admin', label: 'Administração', icon: Shield, shortcut: '' },
] as const

export function Layout() {
  const { user, logout, isDemo, sessionError } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem('theme')
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const initialDark = stored ? stored === 'dark' : prefersDark
    setIsDark(initialDark)
    cssVars.setTheme(initialDark)
  }, [])

  const toggleTheme = useCallback(() => {
    const newDark = !isDark
    setIsDark(newDark)
    cssVars.toggleTheme()
  }, [isDark])

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    setProfileOpen(false)
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-bg font-ui">
        <div className="fixed inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-accent-blue/30 border-t-accent-blue rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  const headerClass = 'fixed top-0 left-0 right-0 z-40 h-16 border-b border-border bg-white/80 dark:bg-bg/80 backdrop-blur-xl lg:sticky lg:top-0 lg:h-16 lg:z-40' +
    (scrolled ? ' bg-white/90 dark:bg-bg/90' : '')

  return (
    <div className="min-h-screen bg-bg font-ui transition-colors duration-base">
      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-fast"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar - Fixed, full height */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 transition-all duration-base ease-out-expo',
          'bg-white/80 dark:bg-bg-card/80 backdrop-blur-xl border-r border-border',
          'shadow-card',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        aria-label="Menu lateral"
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 p-6 border-b border-border flex-shrink-0">
            <div className="relative">
              <div className="w-10 h-10 rounded-radius-md bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center shadow-glow-blue">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-accent-blue-hover rounded-full border-2 border-bg" />
            </div>
            <div>
              <h1 className="font-display text-display-sm text-text">AdaptIA</h1>
              <p className="text-ui-xs text-text-muted">Estudos Adaptativos</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto" role="navigation" aria-label="Menu principal">
            {NAV_ITEMS.filter(item => item.path !== '/admin' || user?.isAdmin).map((item) => {
              const isActive = location.pathname === item.path
              const Icon = item.icon
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-radius-md transition-all duration-fast ease-out-expo',
                    'group relative overflow-hidden',
                    isActive
                      ? 'bg-accent-blue/10 text-accent-blue border border-accent-blue/20 shadow-glow-blue'
                      : 'text-text-muted hover:text-text hover:bg-bg-soft'
                  )}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className={cn('w-5 h-5 flex-shrink-0 transition-colors duration-fast', isActive && 'text-accent-blue')} aria-hidden="true" />
                  <span className="font-medium">{item.label}</span>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-accent-blue rounded-r-full" />
                  )}
                  {item.shortcut && <kbd className="ml-auto text-ui-xs text-text-subtle opacity-0 group-hover:opacity-100 transition-opacity px-1.5 py-0.5 rounded bg-bg-soft">
                    {item.shortcut}
                  </kbd>}
                </NavLink>
              )
            })}
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-border flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-radius-full bg-gradient-to-br from-accent-blue to-accent-blue-hover flex items-center justify-center text-white font-display font-bold text-ui-base">
                {user?.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-text truncate">{user?.name}</p>
                <p className="text-ui-xs text-text-muted flex items-center gap-1">
                  <Zap className="w-3 h-3 text-accent-blue" aria-hidden="true" />
                  Nível {user?.level} • {user?.xp?.toLocaleString()} XP
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
                aria-label="Menu do usuário"
              >
                <ChevronDown className={cn('w-5 h-5 transition-transform duration-fast', profileOpen && 'rotate-180')} />
              </Button>
            </div>

            {/* Profile dropdown */}
            {profileOpen && (
              <div className="mt-3 animate-fade-in">
                <div className="rounded-radius-md bg-bg-card border border-border overflow-hidden shadow-card-strong">
                  <NavLink
                    to="/dashboard"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-left text-text hover:bg-bg-soft transition-colors"
                  >
                    <LayoutDashboard className="w-5 h-5 text-text-muted" />
                    <span>Dashboard</span>
                  </NavLink>
                  <NavLink
                    to="/ranking"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-left text-text hover:bg-bg-soft transition-colors"
                  >
                    <Trophy className="w-5 h-5 text-text-muted" />
                    <span>Ranking</span>
                  </NavLink>
                  <NavLink
                    to="/simulados"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-left text-text hover:bg-bg-soft transition-colors"
                  >
                    <Target className="w-5 h-5 text-text-muted" />
                    <span>Meus Simulados</span>
                  </NavLink>
                  <NavLink
                    to="/perfil"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-left text-text hover:bg-bg-soft transition-colors"
                  >
                    <User className="w-5 h-5 text-text-muted" />
                    <span>Configurações</span>
                  </NavLink>
                  <hr className="my-2 border-border" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-red-600 dark:text-red-400 hover:bg-bg-soft transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Sair</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile menu button */}
      <Button
        variant="primary"
        size="sm"
        className="lg:hidden fixed bottom-6 right-6 z-50 shadow-glow-blue"
        onClick={() => setMobileOpen(true)}
        aria-label="Abrir menu"
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </Button>

      {/* Main content - Simple flex layout */}
      <main className="ml-0 lg:ml-72 min-h-screen transition-all duration-base">
        {/* Top Header - Fixed height, sticky on desktop */}
        <header className={headerClass}>
          <div className="container-custom h-full flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="font-display text-display-sm text-text hidden sm:block">
                {NAV_ITEMS.find((i) => i.path === location.pathname)?.label || 'AdaptIA'}
              </h2>
              {isDemo && <span className="text-ui-xs text-text-muted">Demonstração</span>}
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="glass"
                size="sm"
                onClick={toggleTheme}
                aria-label={isDark ? 'Modo claro' : 'Modo escuro'}
                aria-pressed={isDark}
              >
                {isDark ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-text-muted" />}
              </Button>
              <Button variant="ghost" size="sm" aria-label="Notificações">
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-accent-blue rounded-full" />
              </Button>
              <Button variant="ghost" size="sm" aria-label="Configurações">
                <Settings className="w-5 h-5" />
              </Button>
              <div className="hidden sm:flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/70 dark:bg-bg-card/70 backdrop-blur-xl border border-border rounded-radius-full">
                  <Zap className="w-4 h-4 text-accent-blue" />
                  <span className="text-ui-sm font-medium text-text tabular-nums">{user?.xp?.toLocaleString()} XP</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/70 dark:bg-bg-card/70 backdrop-blur-xl border border-border rounded-radius-full">
                  <Target className="w-4 h-4 text-accent-blue" />
                  <span className="text-ui-sm font-medium text-text tabular-nums">{user?.streak} dias</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content - Starts after 64px header */}
        <div className="pt-16 pb-8 lg:pt-16 lg:pb-12">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            {user && sessionError && <p role="alert" className="mb-4 text-red-500">{sessionError}</p>}
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </div>
        </div>
      </main>
    </div>
  )
}
