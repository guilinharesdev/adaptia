"use client";

import { useState, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAuth } from '../hooks/useAuth'
import { getUserData, getSubjectIcon, getSubjectColor, getSubjectName } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Progress } from '../components/ui/Progress'
import { Avatar } from '../components/ui/Avatar'
import { Input } from '../components/ui/Input'
import { Tabs, TabPanel } from '../components/ui/Tabs'
import { Modal } from '../components/ui/Modal'
import { Progress as CircularProgress } from '../components/ui/Progress'
import { Select } from '../components/ui/Select'
import { Separator } from '../components/ui/Separator'
import {
  User,
  Award,
  Flame,
  Zap,
  Shield,
  Bell,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Camera,
  Edit,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  Trash2,
  Download,
  Settings,
  Palette,
  Image,
  Link2,
  Moon,
  Sun,
  Monitor,
  Smartphone,
  Globe,
  Key,
  Activity,
  Heart,
  Star,
  Target,
  Trophy,
  Medal,
  Crown,
  Diamond,
  RotateCcw,
  FileText,
  Calendar,
} from 'lucide-react'
import { cn } from '../lib/utils'
import { MOCK_USER } from '../lib/utils'

gsap.registerPlugin(ScrollTrigger)

const AVATARS = [
  '🧠', '🚀', '🎯', '📚', '💡', '⚡', '🌟', '🔥',
  '🎓', '🏆', '💎', '🧪', '📐', '🌈', '🦋', '🦁',
  '🐯', '🦅', '🐺', '🦉', '🐧', '🐨', '🦊', '🐻',
  '🐼', '🐷', '🐸', '🐵', '🐔', '🐦', '🐤', '🦄',
]

const TIER_COLORS = {
  bronze: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30', icon: '🥉' },
  silver: { bg: 'bg-slate-400/15', text: 'text-slate-300', border: 'border-slate-400/30', icon: '🥈' },
  gold: { bg: 'bg-yellow-500/15', text: 'text-yellow-400', border: 'border-yellow-500/30', icon: '🥇' },
  platinum: { bg: 'bg-slate-300/15', text: 'text-slate-200', border: 'border-slate-300/30', icon: '💎' },
  diamond: { bg: 'bg-cyan-400/15', text: 'text-cyan-300', border: 'border-cyan-400/30', icon: '💠' },
}

export function Perfil() {
  gsap.registerPlugin(ScrollTrigger)

  const { user, isDemo, updateProfile, changePassword, deleteAccount } = useAuth()
  const [activeTab, setActiveTab] = useState('perfil')
  const [editMode, setEditMode] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showAvatarModal, setShowAvatarModal] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    avatar: user?.avatar || '🧠',
    studyGoal: user?.studyGoal ?? 'ENEM',
    dailyGoal: user?.dailyGoal ?? 10,
    notifications: true,
    weeklyReport: true,
    theme: 'dark',
  })
  const [passwordData, setPasswordData] = useState({ current: '', new: '', confirm: '' })
  const [profilePassword, setProfilePassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [operation, setOperation] = useState<'profile' | 'password' | 'delete' | null>(null)
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [mounted, setMounted] = useState(false)
  const changingEmail = !isDemo && formData.email.trim().toLowerCase() !== user?.email

  // Get real user data
  const userData = getUserData(user)
  const { medals, stats } = userData

  useEffect(() => {
    setMounted(true)
    gsap.fromTo('.profile-card', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' })
  }, [])

  const cancelProfile = () => {
    setFormData(current => ({
      ...current,
      name: user?.name ?? '',
      email: user?.email ?? '',
      avatar: user?.avatar ?? '🧠',
      studyGoal: user?.studyGoal ?? 'ENEM',
      dailyGoal: user?.dailyGoal ?? 10,
    }))
    setProfilePassword('')
    setEditMode(false)
  }

  const handleSaveProfile = async () => {
    if (operation) return
    setOperation('profile')
    setNotice(null)
    const { name, email, avatar, studyGoal, dailyGoal } = formData
    try {
      await updateProfile({
        name: name.trim(), avatar, studyGoal, dailyGoal,
        ...(changingEmail || isDemo ? { email: email.trim().toLowerCase() } : {}),
        currentPassword: changingEmail ? profilePassword : undefined,
      })
      setFormData(previous => ({ ...previous, name: name.trim(), email: email.trim().toLowerCase() }))
      setProfilePassword('')
      setEditMode(false)
      setNotice({ error: false, text: 'Perfil atualizado.' })
    } catch (error) {
      setNotice({ error: true, text: error instanceof Error ? error.message : 'Não foi possível salvar o perfil.' })
    } finally {
      setOperation(null)
    }
  }

  const handleChangePassword = async () => {
    if (operation || isDemo) return
    if (passwordData.new !== passwordData.confirm) {
      setNotice({ error: true, text: 'As senhas não conferem.' })
      return
    }
    if (passwordData.new.length < 6) {
      setNotice({ error: true, text: 'A nova senha deve ter pelo menos 6 caracteres.' })
      return
    }
    setOperation('password')
    setNotice(null)
    try {
      await changePassword(passwordData.current, passwordData.new)
      setPasswordData({ current: '', new: '', confirm: '' })
      setNotice({ error: false, text: 'Senha alterada. As outras sessões foram encerradas.' })
    } catch (error) {
      setNotice({ error: true, text: error instanceof Error ? error.message : 'Não foi possível alterar a senha.' })
    } finally {
      setOperation(null)
    }
  }

  const handleAvatarSelect = async (avatar: string) => {
    if (operation) return
    if (editMode) {
      setFormData(prev => ({ ...prev, avatar }))
      setShowAvatarModal(false)
      return
    }
    setOperation('profile')
    setNotice(null)
    try {
      await updateProfile({ avatar })
      setFormData(prev => ({ ...prev, avatar }))
      setShowAvatarModal(false)
      setNotice({ error: false, text: 'Avatar atualizado.' })
    } catch (error) {
      setShowAvatarModal(false)
      setNotice({ error: true, text: error instanceof Error ? error.message : 'Não foi possível atualizar o avatar.' })
    } finally {
      setOperation(null)
    }
  }

  const closeDeleteModal = () => {
    if (operation === 'delete') return
    setShowDeleteModal(false)
    setDeletePassword('')
    setDeleteError('')
  }

  const handleDeleteAccount = async () => {
    if (operation || isDemo || !deletePassword) return
    setOperation('delete')
    setDeleteError('')
    try {
      await deleteAccount(deletePassword)
      setShowDeleteModal(false)
      setDeletePassword('')
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Não foi possível excluir a conta.')
    } finally {
      setOperation(null)
    }
  }

  const tierProgress = (earned: boolean, progress: number, target: number) => {
    if (earned) return 100
    return Math.min((progress / target) * 100, 100)
  }

  if (!mounted) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-4">
            <div className="h-6 w-32 bg-bg-soft rounded animate-pulse" />
            <div className="h-10 w-80 bg-bg-soft rounded animate-pulse" />
          </div>
          <div className="h-12 w-48 bg-bg-soft rounded animate-pulse" />
        </div>
        <Card variant="gradient-border" className="animate-pulse" padding="lg" />
        <Tabs tabs={[
          { value: 'perfil', label: 'Perfil', icon: User },
          { value: 'medalhas', label: 'Medalhas', icon: Award },
          { value: 'conta', label: 'Conta', icon: Settings },
          { value: 'preferencias', label: 'Preferências', icon: Palette },
          { value: 'dados', label: 'Dados', icon: Download },
        ]} value={activeTab} onChange={setActiveTab} variant="pills" fullWidth />
        <div className="mt-6 space-y-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i} variant="elevated" className="animate-pulse" padding="lg" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <Badge variant="primary" className="mb-3">Perfil & Configurações</Badge>
          <h1 className="font-display text-display-lg text-text">Seu <span className="text-gradient">perfil</span></h1>
          <p className="text-text-muted mt-2 max-w-xl">
            Gerencie sua identidade, conquistas, conta e preferências de estudo.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" size="sm" className="group"><Download className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Exportar Dados</Button>
          <Button variant="ghost" size="sm" className="group"><Settings className="w-4 h-4 mr-1 group-hover:rotate-90 transition-transform" /> Avançado</Button>
        </div>
      </div>

      {notice && (
        <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-red-500' : 'text-emerald-500'}>
          {notice.text}
        </p>
      )}

      {/* Profile Header */}
      <Card variant="gradient-border" className="profile-card relative overflow-hidden" padding="lg">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-accent-blue/10 to-transparent rounded-full blur-3xl" />
        <div className="relative">
          <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-8">
            <div className="relative flex-shrink-0 group">
              <Avatar name={formData.name} avatar={formData.avatar} size="2xl" border className="group-hover:scale-105 transition-transform duration-base" />
              {editMode && (
                <button
                  onClick={() => setShowAvatarModal(true)}
                  className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-accent-blue text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"
                  aria-label="Alterar avatar"
                >
                  <Camera className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="flex-1 text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start gap-3 mb-2">
                <h1 className="font-display text-display-lg text-text">{formData.name}</h1>
                {editMode && (
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-48 px-3 py-2 bg-bg-soft border border-border rounded-radius-md text-text text-center font-display text-display-sm"
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-ui-sm text-text-muted">
                <span className="flex items-center gap-1 group"><Award className="w-4 h-4 group-hover:text-accent-blue transition-colors" /> Nível {user?.level}</span>
                <span className="flex items-center gap-1 group"><Zap className="w-4 h-4 group-hover:text-accent-blue transition-colors" /> {user?.xp?.toLocaleString()} XP</span>
                <span className="flex items-center gap-1 group"><Flame className="w-4 h-4 group-hover:text-accent-blue transition-colors" /> {user?.streak} dias streak</span>
                <span className="flex items-center gap-1 group"><Trophy className="w-4 h-4 group-hover:text-accent-blue transition-colors" /> Rank #{user?.rank}</span>
              </div>
              <div className="flex flex-wrap items-center justify-center lg:justify-end gap-3">
                {editMode ? (
                  <>
                    <Button variant="secondary" onClick={cancelProfile} disabled={operation !== null} className="group"><X className="w-4 h-4 mr-1 group-hover:rotate-90 transition-transform" /> Cancelar</Button>
                    <Button onClick={handleSaveProfile} loading={operation === 'profile'} disabled={changingEmail && !profilePassword} className="group"><Save className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Salvar</Button>
                  </>
                ) : (
                  <Button variant="ghost" onClick={() => setEditMode(true)} className="group"><Edit className="w-4 h-4 mr-1 group-hover:rotate-90 transition-transform" /> Editar Perfil</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs tabs={[
        { value: 'perfil', label: 'Perfil', icon: User },
        { value: 'medalhas', label: 'Medalhas', icon: Award },
        { value: 'conta', label: 'Conta', icon: Settings },
        { value: 'preferencias', label: 'Preferências', icon: Palette },
        { value: 'dados', label: 'Dados', icon: Download },
      ]} value={activeTab} onChange={setActiveTab} variant="pills" fullWidth />

      <div className="mt-6">
        {/* Perfil Tab */}
        <TabPanel value="perfil" activeValue={activeTab}>
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Main Info */}
            <div className="lg:col-span-2 space-y-6">
              <Card variant="elevated" className="profile-card relative overflow-hidden group" padding="lg">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Informações Básicas</h3>
                  <div className="space-y-6">
                    {editMode ? (
                      <>
                        <Input label="Nome Completo" value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} />
                        <Input label="E-mail" type="email" value={formData.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} />
                        {changingEmail && (
                          <Input label="Senha atual para alterar o e-mail" type="password" autoComplete="current-password"
                            value={profilePassword} onChange={event => setProfilePassword(event.target.value)} />
                        )}
                        <div className="grid grid-cols-2 gap-4">
                          <Select
                            label="Meta Principal"
                            value={formData.studyGoal}
                            onChange={studyGoal => setFormData(p => ({ ...p, studyGoal }))}
                            options={[
                              { value: 'ENEM', label: 'ENEM' },
                              { value: 'SAT', label: 'SAT Digital' },
                              { value: 'VESTIBULAR', label: 'Vestibulares' },
                              { value: 'GERAL', label: 'Estudos Gerais' },
                            ]}
                          />
                          <Input label="Meta Diária (questões)" type="number" min={1} max={500}
                            value={formData.dailyGoal || ''} onChange={e => setFormData(p => ({ ...p, dailyGoal: Number(e.target.value) }))} />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="group">
                            <label className="label">Nome</label>
                            <p className="text-text group-hover:text-accent-blue transition-colors">{formData.name}</p>
                          </div>
                          <div className="group">
                            <label className="label">E-mail</label>
                            <p className="text-text-muted group-hover:text-accent-blue transition-colors">{formData.email}</p>
                            {!isDemo && (user?.emailVerified
                              ? <span className="text-sm text-text-muted">E-mail confirmado</span>
                              : <a href="/confirmar-email" className="text-sm text-accent-blue hover:underline">Confirmar e-mail</a>)}
                          </div>
                          <div className="group">
                            <label className="label">Meta Principal</label>
                            <Badge variant="primary" className="group-hover:scale-105 transition-transform">{formData.studyGoal}</Badge>
                          </div>
                          <div className="group">
                            <label className="label">Meta Diária</label>
                            <p className="text-text group-hover:text-accent-blue transition-colors">{formData.dailyGoal} questões/dia</p>
                          </div>
                        </div>
                      </>
                    )}
                    <div className="pt-4 border-t border-border flex gap-3">
                      {editMode ? (
                        <>
                          <Button variant="secondary" onClick={cancelProfile} disabled={operation !== null} className="group"><X className="w-4 h-4 mr-1 group-hover:rotate-90 transition-transform" /> Cancelar</Button>
                          <Button onClick={handleSaveProfile} loading={operation === 'profile'} disabled={changingEmail && !profilePassword} className="group"><Save className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Salvar Alterações</Button>
                        </>
                      ) : (
                        <Button variant="ghost" onClick={() => setEditMode(true)} className="group"><Edit className="w-4 h-4 mr-1 group-hover:rotate-90 transition-transform" /> Editar</Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" className="profile-card relative overflow-hidden group" padding="lg">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Avatar</h3>
                  <div className="flex items-center gap-6 mb-6">
                    <Avatar name={formData.name} avatar={formData.avatar} size="2xl" border className="group-hover:scale-105 transition-transform duration-base" />
                    <div className="group">
                      <h4 className="font-medium text-text mb-2 group-hover:text-accent-blue transition-colors">Seu avatar atual</h4>
                      <p className="text-text-muted">Escolha um emoji que te represente</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-8 gap-3">
                    {AVATARS.map((avatar) => (
                      <button
                        key={avatar}
                        onClick={() => handleAvatarSelect(avatar)}
                        className={cn(
                          'w-12 h-12 rounded-radius-lg text-2xl flex items-center justify-center transition-all group relative overflow-hidden',
                          formData.avatar === avatar
                            ? 'border-2 border-accent-blue bg-accent-blue/10 scale-110 shadow-glow-blue'
                            : 'bg-bg-soft border border-border hover:border-accent-blue/50 hover:scale-105'
                        )}
                        aria-label={`Avatar ${avatar}`}
                        aria-pressed={formData.avatar === avatar}
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="relative">{avatar}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            </div>

            {/* Stats Sidebar */}
            <div className="space-y-6">
              <Card variant="elevated" className="profile-card relative overflow-hidden group" padding="lg">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Estatísticas Rápidas</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{user?.level}</div>
                      <div className="text-ui-xs text-text-muted">Nível Atual</div>
                    </div>
                    <div className="p-4 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{user?.xp?.toLocaleString()}</div>
                      <div className="text-ui-xs text-text-muted">XP Total</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="p-4 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{user?.streak}</div>
                      <div className="text-ui-xs text-text-muted">Dias Streak</div>
                    </div>
                    <div className="p-4 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text group-hover:text-accent-blue transition-colors">#{user?.rank}</div>
                      <div className="text-ui-xs text-text-muted">Ranking Global</div>
                    </div>
                  </div>
                  <Separator className="my-4" />
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{medals.filter(m => m.earned).length}</div>
                      <div className="text-ui-xs text-text-muted">Medalhas Conquistadas</div>
                    </div>
                    <div className="p-4 bg-bg-soft rounded-radius-lg group">
                      <div className="font-display text-display-sm text-text tabular-nums group-hover:text-accent-blue transition-colors">{medals.filter(m => !m.earned).length}</div>
                      <div className="text-ui-xs text-text-muted">Medalhas Pendentes</div>
                    </div>
                  </div>
                </div>
              </Card>

              <Card variant="elevated" className="profile-card relative overflow-hidden group" padding="lg">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Próximos Marcos</h3>
                  <div className="space-y-4">
                    {medals.filter(m => !m.earned).slice(0, 3).map((medal) => (
                      <div key={medal.id} className="p-4 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative flex items-center justify-between mb-3">
                          <div className="relative flex items-center gap-3">
                            <span className="text-2xl group-hover:scale-110 transition-transform">{TIER_COLORS[medal.tier].icon}</span>
                            <div>
                              <h4 className="font-medium text-text group-hover:text-accent-blue transition-colors">{medal.name}</h4>
                              <p className="text-ui-xs text-text-muted">{medal.description}</p>
                            </div>
                          </div>
                          <Badge variant={medal.tier === 'diamond' ? 'info' : medal.tier === 'platinum' ? 'default' : medal.tier === 'gold' ? 'warning' : medal.tier === 'silver' ? 'default' : 'warning'} className="text-ui-xs group-hover:scale-105 transition-transform">
                            {medal.tier}
                          </Badge>
                        </div>
                        <Progress value={medal.progress ?? 0} max={medal.target} size="sm" variant="primary" className="relative" />
                        <p className="relative text-ui-xs text-text-muted mt-1 group-hover:text-accent-blue transition-colors">{medal.progress?.toLocaleString() ?? '-'} / {medal.target?.toLocaleString() ?? '-'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </TabPanel>

        {/* Medalhas Tab */}
        <TabPanel value="medalhas" activeValue={activeTab}>
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-display-sm text-text">Suas Conquistas</h3>
                <p className="text-text-muted">{medals.filter(m => m.earned).length} de {medals.length} conquistadas</p>
              </div>
              <Progress value={medals.filter(m => m.earned).length} max={medals.length} className="w-48" variant="primary" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {medals.map((medal) => {
                const colors = TIER_COLORS[medal.tier]
                return (
                  <Card key={medal.id} variant="elevated" className={cn('profile-card relative overflow-hidden group', medal.earned ? '' : 'opacity-60')}>
                    <div className={cn("absolute inset-0 bg-gradient-to-bl from-transparent to-current opacity-10", colors.text)} />
                    <div className="relative p-6">
                      <div className="relative flex items-start justify-between mb-4">
                        <div className={cn('w-14 h-14 rounded-radius-lg flex items-center justify-center text-3xl group-hover:scale-110 transition-transform', colors.bg)}>
                          {medal.icon}
                        </div>
                        <Badge variant={medal.tier === 'diamond' ? 'info' : medal.tier === 'platinum' ? 'default' : medal.tier === 'gold' ? 'warning' : medal.tier === 'silver' ? 'default' : 'warning'} className="text-ui-xs group-hover:scale-105 transition-transform">
                          {medal.tier.toUpperCase()}
                        </Badge>
                      </div>
                      <h4 className="font-medium text-text mb-1 group-hover:text-accent-blue transition-colors">{medal.name}</h4>
                      <p className="text-ui-sm text-text-muted mb-4">{medal.description}</p>
                      {medal.earned ? (
                        <div className="flex items-center gap-2 text-ui-xs text-emerald-500">
                          <CheckCircle className="w-4 h-4" />
                          <span>{medal.date ? `Conquistada em ${medal.date}` : 'Conquistada'}</span>
                        </div>
                      ) : (
                        <div>
                          <Progress value={medal.progress ?? 0} max={medal.target} size="sm" className="mb-2 relative" variant="primary" />
                          <p className="text-ui-xs text-text-muted">{medal.progress?.toLocaleString() ?? '-'} / {medal.target?.toLocaleString() ?? '-'}</p>
                        </div>
                      )}
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>
        </TabPanel>

        {/* Conta Tab */}
        <TabPanel value="conta" activeValue={activeTab}>
          <div className="space-y-6">
            <Card variant="elevated" className="profile-card relative overflow-hidden group" padding="lg">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Segurança da Conta</h3>
                <p className="text-text-muted mb-4">Gerencie suas credenciais e acesso</p>
                <div className="space-y-6">
                  <div>
                    <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Alterar Senha</h4>
                    <div className="grid gap-4 md:grid-cols-3">
                      <Input
                        label="Senha Atual"
                        type="password"
                        autoComplete="current-password"
                        disabled={isDemo || operation !== null}
                        value={passwordData.current}
                        onChange={e => setPasswordData(p => ({ ...p, current: e.target.value }))}
                      />
                      <Input
                        label="Nova Senha"
                        type="password"
                        autoComplete="new-password"
                        disabled={isDemo || operation !== null}
                        value={passwordData.new}
                        onChange={e => setPasswordData(p => ({ ...p, new: e.target.value }))}
                      />
                      <Input
                        label="Confirmar Nova Senha"
                        type="password"
                        autoComplete="new-password"
                        disabled={isDemo || operation !== null}
                        value={passwordData.confirm}
                        onChange={e => setPasswordData(p => ({ ...p, confirm: e.target.value }))}
                      />
                    </div>
                    <Button onClick={handleChangePassword} loading={operation === 'password'} disabled={isDemo || !passwordData.current || !passwordData.new || !passwordData.confirm} className="group">
                      <Lock className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Alterar Senha
                    </Button>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Autenticação de Dois Fatores (2FA)</h4>
                    <div className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg group">
                      <div className="relative">
                        <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Autenticação de Dois Fatores</h5>
                        <p className="text-ui-sm text-text-muted">Adicione uma camada extra de segurança</p>
                      </div>
                      <Button variant="secondary" className="group"><Shield className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Ativar 2FA</Button>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Sessões Ativas</h4>
                    <div className="space-y-3">
                      {[
                        { device: 'Chrome no Windows', location: 'São Paulo, BR', current: true, lastActive: 'Agora mesmo', icon: Monitor, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                        { device: 'Safari no iPhone', location: 'Rio de Janeiro, BR', current: false, lastActive: '2 horas atrás', icon: Smartphone, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                        { device: 'Chrome no Android', location: 'São Paulo, BR', current: false, lastActive: '1 dia atrás', icon: Smartphone, color: 'text-green-400', bg: 'bg-green-500/10' },
                      ].map((session, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div className="relative flex items-center gap-4">
                            <div className={cn('w-10 h-10 rounded-radius-lg flex items-center justify-center group-hover:scale-110 transition-transform', session.bg)}>
                              <session.icon className={cn('w-5 h-5', session.color)} />
                            </div>
                            <div>
                              <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">{session.device}</h5>
                              <p className="text-ui-sm text-text-muted">{session.location} • {session.lastActive}</p>
                            </div>
                          </div>
                          <div className="relative flex items-center gap-3">
                            {session.current && <Badge variant="primary" className="text-ui-xs group-hover:scale-105 transition-transform">Atual</Badge>}
                            {!session.current && (
                              <Button variant="ghost" size="sm" onClick={() => console.log('Revogar')} className="group">
                                <Trash2 className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Revogar
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <Card variant="gradient-border" className="profile-card border-l-4 border-red-500 relative overflow-hidden group" padding="lg">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Zona de Perigo</h3>
                <p className="text-text-muted mb-4">Ações irreversíveis</p>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/20 rounded-radius-lg group relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative">
                      <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Exportar Todos os Dados</h5>
                      <p className="text-ui-sm text-text-muted">Baixe uma cópia completa do seu histórico</p>
                    </div>
                    <Button variant="ghost" onClick={() => console.log('Exportar')} className="group">
                      <Download className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Exportar
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/20 rounded-radius-lg group relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative">
                      <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Excluir Conta Permanentemente</h5>
                      <p className="text-ui-sm text-text-muted">Esta ação não pode ser desfeita. Todos os dados serão apagados.</p>
                    </div>
                    <Button variant="danger" onClick={() => setShowDeleteModal(true)} disabled={isDemo || operation !== null} className="group">
                      <Trash2 className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Excluir Conta
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </TabPanel>

        {/* Preferências Tab */}
        <TabPanel value="preferencias" activeValue={activeTab}>
          <div className="space-y-6">
            <Card variant="elevated" className="profile-card relative overflow-hidden group" padding="lg">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Aparência</h3>
                <p className="text-text-muted mb-4">Personalize como a plataforma aparece para você</p>
                <div className="space-y-6">
                  <div>
                    <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Tema</h4>
                    <div className="grid grid-cols-3 gap-4">
                      {(['dark', 'light', 'system'] as const).map(theme => (
                        <button
                          key={theme}
                          onClick={() => setFormData(p => ({ ...p, theme }))}
                          className={cn(
                            'p-4 rounded-radius-lg border-2 transition-all group relative overflow-hidden',
                            formData.theme === theme
                              ? 'border-accent-blue bg-accent-blue/5'
                              : 'border-border hover:border-accent-blue/50'
                          )}
                        >
                          <div className="absolute inset-0 bg-gradient-to-br from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div className="relative w-16 h-16 mx-auto mb-3 rounded-radius-lg bg-gradient-to-br flex items-center justify-center" style={{
                            background: theme === 'dark' ? 'linear-gradient(135deg, #0A0F1A, #111827)' :
                            theme === 'light' ? 'linear-gradient(135deg, #F8FAFC, #E2E8F0)' :
                            'linear-gradient(135deg, #0A0F1A, #F8FAFC)'
                          }}>
                            {theme === 'dark' && <Moon className="w-8 h-8 text-yellow-400 group-hover:scale-110 transition-transform" />}
                            {theme === 'light' && <Sun className="w-8 h-8 text-yellow-400 group-hover:scale-110 transition-transform" />}
                            {theme === 'system' && <Monitor className="w-8 h-8 text-blue-400 group-hover:scale-110 transition-transform" />}
                          </div>
                          <p className="relative text-center font-medium capitalize group-hover:text-accent-blue transition-colors">{theme}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Notificações</h4>
                    <div className="space-y-4">
                      {[
                        { id: 'push', label: 'Notificações Push', desc: 'Receba lembretes no navegador', icon: Bell },
                        { id: 'email', label: 'Relatório Semanal por Email', desc: 'Resumo de desempenho toda segunda', icon: Mail },
                        { id: 'streak', label: 'Alerta de Streak em Risco', desc: 'Avisa quando sua ofensiva vai quebrar', icon: Flame },
                        { id: 'review', label: 'Revisão Espaçada Vencida', desc: 'Notifica quando há itens para revisar', icon: RotateCcw },
                        { id: 'mock', label: 'Simulados Agendados', desc: 'Lembrete 1 dia e 1 hora antes', icon: Calendar },
                        { id: 'ranking', label: 'Mudanças no Ranking', desc: 'Notifica quando subir/descer posições', icon: Trophy },
                      ].map(n => (
                        <label key={n.id} className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div className="relative flex items-center gap-4">
                            <div className="w-10 h-10 rounded-radius-lg bg-accent-blue/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <n.icon className="w-5 h-5 text-accent-blue" />
                            </div>
                            <div>
                              <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">{n.label}</h5>
                              <p className="text-ui-sm text-text-muted">{n.desc}</p>
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            defaultChecked={['push', 'email', 'streak', 'review', 'mock'].includes(n.id)}
                            className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Privacidade & Dados</h4>
                    <div className="space-y-4">
                      <label className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative">
                          <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Perfil Público</h5>
                          <p className="text-ui-sm text-text-muted">Permite que outros vejam seu nível e medalhas</p>
                        </div>
                        <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                      </label>
                      <label className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative">
                          <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Aparecer no Ranking</h5>
                          <p className="text-ui-sm text-text-muted">Seu nome e posição ficam visíveis para todos</p>
                        </div>
                        <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                      </label>
                      <label className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative">
                          <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Compartilhar Progresso com Amigos</h5>
                          <p className="text-ui-sm text-text-muted">Amigos podem ver suas estatísticas</p>
                        </div>
                        <input type="checkbox" className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                      </label>
                      <label className="flex items-center justify-between p-4 bg-bg-soft rounded-radius-lg group relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative">
                          <h5 className="font-medium text-text group-hover:text-accent-blue transition-colors">Dados de Uso para Melhoria da IA</h5>
                          <p className="text-ui-sm text-text-muted">Ajuda a melhorar as recomendações (anonimizado)</p>
                        </div>
                        <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-border text-accent-blue focus:ring-accent-blue group-hover:scale-110 transition-transform" />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </TabPanel>

        {/* Dados Tab */}
        <TabPanel value="dados" activeValue={activeTab}>
          <div className="space-y-6">
            <Card variant="elevated" className="profile-card relative overflow-hidden group" padding="lg">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <h3 className="font-display text-display-sm text-text mb-2 group-hover:text-accent-blue transition-colors">Exportar Seus Dados</h3>
                <p className="text-text-muted mb-4">Baixe uma cópia completa do seu histórico na plataforma</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button variant="primary" className="col-span-1 md:col-span-3 group" onClick={() => console.log('Exportar tudo')}>
                    <Download className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" /> Exportar Todos os Dados (JSON)
                  </Button>
                  <Button variant="secondary" className="group" onClick={() => console.log('Exportar CSV')}>
                    <FileText className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Histórico de Questões (CSV)
                  </Button>
                  <Button variant="secondary" className="group" onClick={() => console.log('Exportar PDF')}>
                    <FileText className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Relatório de Desempenho (PDF)
                  </Button>
                  <Button variant="secondary" className="group" onClick={() => console.log('Exportar Medalhas')}>
                    <Award className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Medalhas & Conquistas (JSON)
                  </Button>
                  <Button variant="secondary" className="group" onClick={() => console.log('Exportar Simulados')}>
                    <Target className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Simulados & Redações (PDF)
                  </Button>
                  <Button variant="secondary" className="group" onClick={() => console.log('Exportar Config')}>
                    <Settings className="w-4 h-4 mr-1 group-hover:scale-110 transition-transform" /> Configurações & Preferências (JSON)
                  </Button>
                </div>

                <Separator className="my-4" />

                <div>
                  <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">O que está incluído</h4>
                  <ul className="space-y-2 text-ui-sm text-text-muted">
                    <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" /> Perfil completo (nome, avatar, nível, XP)</li>
                    <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" /> Histórico completo de questões (tópico, dificuldade, tempo, acerto)</li>
                    <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" /> Simulados ENEM & SAT (respostas, tempos, notas TRI/SAT)</li>
                    <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" /> Redações (texto, competências, notas)</li>
                    <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" /> Medalhas, conquistas e histórico de ranking</li>
                    <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" /> Configurações, preferências e temas</li>
                    <li className="flex items-center gap-2 group"><CheckCircle className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" /> Sessões de estudo, revisões e streaks</li>
                  </ul>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium text-text mb-4 group-hover:text-accent-blue transition-colors">Formato & Privacidade</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card variant="elevated" className="p-4 group relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative">
                        <h5 className="font-medium text-text mb-2 group-hover:text-accent-blue transition-colors">Formatos Disponíveis</h5>
                        <ul className="space-y-1 text-ui-sm text-text-muted">
                          <li className="group">JSON completo (estruturado, ideal para desenvolvedores) <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                          <li className="group">CSV para planilhas (Excel, Google Sheets) <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                          <li className="group">PDF para relatórios visuais <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                          <li className="group">ZIP com todos os formatos <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                        </ul>
                      </div>
                    </Card>
                    <Card variant="elevated" className="p-4 group relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative">
                        <h5 className="font-medium text-text mb-2 group-hover:text-accent-blue transition-colors">Seus Direitos (LGPD)</h5>
                        <ul className="space-y-1 text-ui-sm text-text-muted">
                          <li className="group">✅ Acesso aos seus dados a qualquer momento <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                          <li className="group">✅ Portabilidade (exportar em formato padrão) <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                          <li className="group">✅ Retificação de dados incorretos <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                          <li className="group">✅ Exclusão completa (zona de perigo) <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                          <li className="group">✅ Revogação de consentimento <CheckCircle className="w-3 h-3 text-emerald-500 ml-1 inline group-hover:scale-110 transition-transform" /></li>
                        </ul>
                      </div>
                    </Card>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </TabPanel>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <Modal isOpen onClose={closeDeleteModal} title="Excluir conta permanentemente"
          description="A exclusão apaga sua conta, seu progresso e suas redações. Confirme com a senha atual."
          closeOnEscape={operation !== 'delete'} closeOnOverlayClick={operation !== 'delete'}>
          <form onSubmit={event => { event.preventDefault(); void handleDeleteAccount() }} className="space-y-4">
            <Input label="Senha atual para excluir a conta" type="password" autoComplete="current-password"
              disabled={operation === 'delete'} value={deletePassword} onChange={event => setDeletePassword(event.target.value)} />
            {deleteError && <p role="alert" className="text-red-500">{deleteError}</p>}
            <div className="flex flex-wrap gap-3 justify-end">
              <Button type="button" variant="secondary" onClick={closeDeleteModal} disabled={operation === 'delete'}>Cancelar</Button>
              <Button type="submit" variant="danger" disabled={!deletePassword} loading={operation === 'delete'}>Excluir minha conta</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Avatar Upload Modal */}
      {showAvatarModal && (
        <Modal
          isOpen={true}
          onClose={() => setShowAvatarModal(false)}
          title="Escolha seu Avatar"
          size="lg"
        >
          <div className="p-6">
            <p className="text-text-muted mb-6">Clique em um emoji para selecionar</p>
            <div className="grid grid-cols-8 gap-3 max-h-96 overflow-y-auto">
              {AVATARS.map((avatar) => (
                <button
                  key={avatar}
                  onClick={() => handleAvatarSelect(avatar)}
                  className={cn(
                    'w-14 h-14 rounded-radius-lg text-3xl flex items-center justify-center transition-all group relative overflow-hidden',
                    formData.avatar === avatar
                      ? 'border-2 border-accent-blue bg-accent-blue/10 scale-110 shadow-glow-blue'
                      : 'bg-bg-soft border border-border hover:border-accent-blue/50 hover:scale-105'
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-current/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="relative">{avatar}</span>
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
