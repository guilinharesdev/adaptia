import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest, useAuth } from '../hooks/useAuth'
import { getSubjectName } from '../lib/user-data'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

interface AdminOverview {
  accounts: number
  newAccounts: number
  activeStudents: number
  studySessions: number
  answers: number
  exams: number
  loginSessions: number
  catalog: Record<string, number> | null
}

export default function Administracao() {
  const { user } = useAuth()
  const allowed = Boolean(user?.isAdmin)
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!allowed) return
    let active = true
    apiRequest<AdminOverview>('/api/admin/overview')
      .then(data => { if (active) setOverview(data) })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Painel temporariamente indisponível.')
      })
    return () => { active = false }
  }, [allowed, user?.id, refresh])

  if (!allowed) {
    return (
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Acesso restrito</h1>
        <p>Este painel é reservado às contas autorizadas.</p>
        <Link className="text-accent-blue hover:underline" to="/dashboard">Voltar ao início</Link>
      </section>
    )
  }

  function refreshOverview() {
    setOverview(null)
    setError('')
    setRefresh(value => value + 1)
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="font-display text-display-lg">Administração</h1>
          <p className="text-text-muted">Visão de uso e catálogo do AdaptIA.</p>
        </div>
        <Button variant="secondary" onClick={refreshOverview} disabled={!overview && !error}>Atualizar dados</Button>
      </header>
      {error ? <p role="alert">{error}</p> : !overview ? <p role="status">Carregando métricas…</p> : (
        <>
          <section aria-labelledby="admin-overview-title" className="space-y-3">
            <h2 id="admin-overview-title" className="text-lg font-semibold">Visão geral</h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Card className="p-4"><dt>Contas cadastradas</dt><dd>{overview.accounts.toLocaleString('pt-BR')}</dd></Card>
              <Card className="p-4"><dt>Sessões de login válidas</dt><dd>{overview.loginSessions.toLocaleString('pt-BR')}</dd></Card>
            </dl>
          </section>
          <section aria-labelledby="admin-activity-title" className="space-y-3">
            <h2 id="admin-activity-title" className="text-lg font-semibold">Últimos 7 dias</h2>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['Novas contas', overview.newAccounts],
                ['Estudantes com atividade', overview.activeStudents],
                ['Sessões de estudo e revisão', overview.studySessions - overview.exams],
                ['Respostas registradas', overview.answers],
                ['Simulados registrados', overview.exams],
              ].map(([label, value]) => (
                <Card key={label} className="p-4">
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="mt-1 text-2xl font-semibold">{value.toLocaleString('pt-BR')}</dd>
                </Card>
              ))}
            </dl>
          </section>
          <Card className="space-y-3 p-5">
            <h2 className="text-lg font-semibold">Catálogo publicado</h2>
            {overview.catalog ? <ul className="divide-y divide-border">
              {Object.entries(overview.catalog).map(([bank, size]) => (
                <li key={bank} className="flex justify-between gap-3 py-2">
                  <span>{bank === 'enem' || bank === 'sat' ? bank.toUpperCase() : getSubjectName(bank)}</span>
                  <span>{size.toLocaleString('pt-BR')} questões</span>
                </li>
              ))}
            </ul> : <p role="status">O catálogo de validação está indisponível.</p>}
          </Card>
        </>
      )}
    </div>
  )
}
