import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Camera, CheckCircle, Download, Edit, Lock, Palette, Settings, Sun, Trash2, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { getUserData } from '../lib/user-data'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { Progress } from '../components/ui/Progress'
import { Select } from '../components/ui/Select'
import { Tabs, TabPanel } from '../components/ui/Tabs'
import { cn } from '../lib/utils'

const AVATARS = [
  '🧠', '🚀', '🎯', '📚', '💡', '⚡', '🌟', '🔥',
  '🎓', '🏆', '💎', '🧪', '📐', '🌈', '🦋', '🦁',
  '🐯', '🦅', '🐺', '🦉', '🐧', '🐨', '🦊', '🐻',
  '🐼', '🐷', '🐸', '🐵', '🐔', '🐦', '🐤', '🦄',
]

const TIER_LABELS = {
  bronze: 'Bronze', silver: 'Prata', gold: 'Ouro', platinum: 'Platina', diamond: 'Diamante',
}

const STUDY_GOALS = [
  { value: 'ENEM', label: 'ENEM' },
  { value: 'SAT', label: 'SAT Digital' },
  { value: 'VESTIBULAR', label: 'Vestibulares' },
  { value: 'GERAL', label: 'Estudos gerais' },
]

const TABS = [
  { value: 'perfil', label: 'Perfil', icon: User },
  { value: 'medalhas', label: 'Medalhas', icon: Award },
  { value: 'conta', label: 'Conta', icon: Settings },
  { value: 'preferencias', label: 'Preferências', icon: Palette },
  { value: 'dados', label: 'Dados', icon: Download },
]

const NUMBER = new Intl.NumberFormat('pt-BR')

export function Perfil() {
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
  })
  const [passwordData, setPasswordData] = useState({ current: '', new: '', confirm: '' })
  const [profilePassword, setProfilePassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [operation, setOperation] = useState<'profile' | 'password' | 'delete' | null>(null)
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const changingEmail = !isDemo && formData.email.trim().toLowerCase() !== user?.email

  const { medals } = getUserData(user)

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

  const earned = medals.filter(medal => medal.earned).length
  const upcoming = medals.filter(medal => !medal.earned).slice(0, 3)

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="space-y-3">
        <Badge variant="outline">Conta NEON</Badge>
        <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-display-lg">Seu <span className="text-gradient">perfil</span></h1>
        <p className="max-w-xl text-text-muted">Atualize suas metas de estudo e acompanhe suas conquistas.</p>
      </header>

      <Tabs tabs={TABS} value={activeTab} onChange={setActiveTab} variant="underline"
        className="[&_[role=tablist]]:flex-wrap [&_[role=tab]]:min-h-11 [&_[role=tab]]:px-3 [&_[aria-selected=true]]:bg-[var(--accent-blue-light)] [&_[aria-selected=true]]:!text-accent-blue" />

      {notice && (
        <p role={notice.error ? 'alert' : 'status'} className={cn(
          'rounded-radius-md border px-4 py-3 text-sm',
          notice.error ? 'border-red-200 bg-red-50 text-red-800' : 'border-accent-blue/20 bg-[var(--accent-blue-light)] text-text',
        )}>{notice.text}</p>
      )}

      <TabPanel id="perfil-panel" aria-labelledby="perfil-trigger" value="perfil" activeValue={activeTab} className="motion-reduce:animate-none">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card padding="none" className="min-w-0 overflow-hidden border-accent-blue/30 shadow-glow-blue">
            <div className="flex flex-wrap items-center gap-3 border-b border-accent-blue/20 bg-gradient-to-br from-accent-blue/15 via-accent-blue/5 to-bg-card p-4 sm:p-5">
              <Avatar name={formData.name} avatar={formData.avatar} size="xl" border className="shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 className="break-words font-display text-xl font-semibold text-text">{user?.name || 'Perfil'}</h2>
                <p className="text-sm text-text-muted">Nível {user?.level ?? 1} · {NUMBER.format(user?.xp ?? 0)} XP</p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setShowAvatarModal(true)} disabled={operation !== null}
                className="min-h-11" leftIcon={<Camera className="h-4 w-4" />}>Alterar avatar</Button>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-text">Dados e metas</h2>
                {!editMode && (
                  <Button type="button" variant="secondary" size="sm" className="min-h-11" onClick={() => setEditMode(true)}
                    leftIcon={<Edit className="h-4 w-4" />}>Editar perfil</Button>
                )}
              </div>
              {editMode ? (
                <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={event => { event.preventDefault(); void handleSaveProfile() }}>
                  <Input label="Nome completo" autoComplete="name" required value={formData.name}
                    onChange={event => setFormData(previous => ({ ...previous, name: event.target.value }))} />
                  <Input label="E-mail" type="email" autoComplete="email" required={!isDemo} value={formData.email}
                    onChange={event => setFormData(previous => ({ ...previous, email: event.target.value }))} />
                  {changingEmail && (
                    <Input label="Senha atual para alterar o e-mail" type="password" autoComplete="current-password" required className="sm:col-span-2"
                      value={profilePassword} onChange={event => setProfilePassword(event.target.value)} />
                  )}
                  <Select label="Meta principal" value={formData.studyGoal} options={STUDY_GOALS}
                    onChange={studyGoal => setFormData(previous => ({ ...previous, studyGoal }))} />
                  <Input label="Meta diária (questões)" type="number" required min={1} max={500} value={formData.dailyGoal || ''}
                    onChange={event => setFormData(previous => ({ ...previous, dailyGoal: Number(event.target.value) }))} />
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <Button type="submit" loading={operation === 'profile'} disabled={operation !== null || (changingEmail && !profilePassword)}
                      className="min-h-11 !text-white">Salvar alterações</Button>
                    <Button type="button" variant="secondary" disabled={operation !== null} className="min-h-11" onClick={cancelProfile}>Cancelar</Button>
                  </div>
                </form>
              ) : (
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <dt className="text-xs text-text-muted">E-mail</dt>
                    <dd className="mt-1 break-words text-sm text-text">{formData.email || 'Sem e-mail cadastrado'}</dd>
                    {!isDemo && (
                      <dd className="mt-1 text-xs text-text-muted">
                        {user?.emailVerified ? 'E-mail confirmado' : <Link to="/confirmar-email" className="font-medium text-accent-blue hover:underline">Confirmar e-mail</Link>}
                      </dd>
                    )}
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">Meta principal</dt>
                    <dd className="mt-1 text-sm text-text">{STUDY_GOALS.find(goal => goal.value === formData.studyGoal)?.label ?? formData.studyGoal}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">Meta diária</dt>
                    <dd className="mt-1 text-sm text-text">{formData.dailyGoal} {formData.dailyGoal === 1 ? 'questão por dia' : 'questões por dia'}</dd>
                  </div>
                </dl>
              )}
            </div>
          </Card>

          <Card padding="none" className="space-y-3 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-radius-lg bg-amber-100 text-amber-800">
                <Award className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-semibold text-text">Progresso</h2>
            </div>
            <dl className="divide-y divide-border text-sm">
              {([
                ['Sequência atual', `${user?.streak ?? 0} ${user?.streak === 1 ? 'dia' : 'dias'}`],
                ['Ranking global', <Link to="/ranking" className="font-medium text-accent-blue hover:underline">Ver posição</Link>],
                ['Medalhas', medals.length ? `${earned} de ${medals.length}` : 'Nenhuma conquistada'],
              ] as const).map(([label, value]) => (
                <div key={label} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2.5">
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="font-semibold tabular-nums text-text">{value}</dd>
                </div>
              ))}
            </dl>
            {upcoming.length > 0 && (
              <div className="space-y-2 border-t border-border pt-3">
                <h3 className="text-sm font-semibold text-text">Próximas medalhas</h3>
                <ul className="space-y-3">
                  {upcoming.map(medal => (
                    <li key={medal.id} className="space-y-1">
                      <p className="text-sm font-medium text-text"><span aria-hidden="true">{medal.icon} </span>{medal.name}</p>
                      <p className="text-xs text-text-muted">{medal.description}</p>
                      {medal.target != null && (
                        <>
                          <Progress value={medal.progress ?? 0} max={medal.target} size="sm" aria-label={medal.name} />
                          <p className="text-xs tabular-nums text-text-muted">{NUMBER.format(medal.progress ?? 0)} de {NUMBER.format(medal.target)}</p>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Button type="button" variant="secondary" size="sm" className="min-h-11 w-full" onClick={() => setActiveTab('medalhas')}>Ver medalhas</Button>
          </Card>
        </div>
      </TabPanel>

      <TabPanel id="medalhas-panel" aria-labelledby="medalhas-trigger" value="medalhas" activeValue={activeTab} className="space-y-4 motion-reduce:animate-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-text">Suas conquistas</h2>
            <p className="text-sm text-text-muted">{medals.length ? `${earned} de ${medals.length} conquistadas` : 'Suas medalhas aparecem aqui conforme você estuda.'}</p>
          </div>
          {medals.length > 0 && <Progress value={earned} max={medals.length} className="w-full sm:w-48" aria-label="Medalhas conquistadas" />}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {medals.map(medal => (
            <Card key={medal.id} padding="none" className={cn("space-y-2 p-4", medal.earned && "border-accent-blue/20 bg-gradient-to-br from-accent-blue/5 to-bg-card")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-radius-md bg-amber-100 text-xl">{medal.icon}</span>
                <Badge variant={medal.earned ? 'primary' : 'outline'}>{TIER_LABELS[medal.tier]}</Badge>
              </div>
              <h3 className="font-semibold text-text">{medal.name}</h3>
              <p className="text-sm text-text-muted">{medal.description}</p>
              {medal.earned ? (
                <p className="flex items-center gap-2 text-xs font-medium text-emerald-700"><CheckCircle className="h-4 w-4" aria-hidden="true" />{medal.date ? `Conquistada em ${medal.date}` : 'Conquistada'}</p>
              ) : medal.target != null ? (
                <div className="space-y-1">
                  <Progress value={medal.progress ?? 0} max={medal.target} size="sm" aria-label={medal.name} />
                  <p className="text-xs tabular-nums text-text-muted">{NUMBER.format(medal.progress ?? 0)} de {NUMBER.format(medal.target)}</p>
                </div>
              ) : <p className="text-xs text-text-muted">A conquistar</p>}
            </Card>
          ))}
        </div>
      </TabPanel>

      <TabPanel id="conta-panel" aria-labelledby="conta-trigger" value="conta" activeValue={activeTab} className="space-y-4 motion-reduce:animate-none">
        <Card padding="none" className="space-y-4 p-4 sm:p-5">
          <h2 className="font-display text-xl font-semibold text-text">Alterar senha</h2>
          {isDemo ? <p className="text-sm text-text-muted">Entre com sua conta para alterar a senha.</p> : (
            <form className="grid gap-4 md:grid-cols-3" onSubmit={event => { event.preventDefault(); void handleChangePassword() }}>
              <Input label="Senha atual" type="password" autoComplete="current-password" required disabled={operation !== null}
                value={passwordData.current} onChange={event => setPasswordData(previous => ({ ...previous, current: event.target.value }))} />
              <Input label="Nova senha" type="password" autoComplete="new-password" required disabled={operation !== null}
                value={passwordData.new} onChange={event => setPasswordData(previous => ({ ...previous, new: event.target.value }))} />
              <Input label="Confirmar nova senha" type="password" autoComplete="new-password" required disabled={operation !== null}
                value={passwordData.confirm} onChange={event => setPasswordData(previous => ({ ...previous, confirm: event.target.value }))} />
              <div className="md:col-span-3">
                <Button type="submit" loading={operation === 'password'} disabled={operation !== null} className="min-h-11 !text-white"
                  leftIcon={<Lock className="h-4 w-4" />}>Alterar senha</Button>
              </div>
            </form>
          )}
        </Card>

        <Card padding="none" className="flex flex-wrap items-center justify-between gap-3 border-red-200 p-4 sm:p-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-text">Excluir conta</h2>
            <p className="text-sm text-text-muted">A exclusão apaga a conta, o progresso e as redações.</p>
          </div>
          <Button type="button" variant="danger" onClick={() => setShowDeleteModal(true)} disabled={isDemo || operation !== null}
            className="min-h-11" leftIcon={<Trash2 className="h-4 w-4" />}>Excluir conta</Button>
        </Card>
      </TabPanel>

      <TabPanel id="preferencias-panel" aria-labelledby="preferencias-trigger" value="preferencias" activeValue={activeTab} className="motion-reduce:animate-none">
        <Card padding="none" className="space-y-3 p-4 sm:p-5">
          <h2 className="font-display text-xl font-semibold text-text">Aparência</h2>
          <div className="flex items-center gap-3 text-sm font-medium text-text">
            <Sun className="h-5 w-5 text-accent-blue" aria-hidden="true" /> Tema claro NEON
          </div>
        </Card>
      </TabPanel>

      <TabPanel id="dados-panel" aria-labelledby="dados-trigger" value="dados" activeValue={activeTab} className="motion-reduce:animate-none">
        <Card padding="none" className="space-y-2 p-4 sm:p-5">
          <h2 className="font-display text-xl font-semibold text-text">Exportação de dados</h2>
          <p className="text-sm text-text-muted">A exportação ainda está indisponível.</p>
        </Card>
      </TabPanel>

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

      {showAvatarModal && (
        <Modal isOpen onClose={() => setShowAvatarModal(false)} title="Escolha seu avatar"
          closeOnEscape={operation !== 'profile'} closeOnOverlayClick={operation !== 'profile'}>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {AVATARS.map(avatar => (
              <button key={avatar} type="button" onClick={() => void handleAvatarSelect(avatar)} disabled={operation !== null}
                aria-label={`Avatar ${avatar}`} aria-pressed={formData.avatar === avatar}
                className={cn(
                  'grid min-h-11 place-items-center rounded-radius-md border text-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-blue',
                  formData.avatar === avatar ? 'border-accent-blue bg-[var(--accent-blue-light)]' : 'border-border bg-bg-soft hover:border-accent-blue',
                )}>{avatar}</button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
