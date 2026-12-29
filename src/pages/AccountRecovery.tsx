import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input, Label } from '../components/ui/Input'
import { apiRequest } from '../hooks/useAuth'

export default function AccountRecovery() {
  const location = useLocation()
  const params = new URLSearchParams(location.hash.slice(1))
  const verify = location.pathname === '/confirmar-email' || params.has('verify')
  const purpose = verify ? 'verify' : 'reset'
  const token = params.get(purpose)
  const confirming = location.pathname === '/recuperar-conta'
  const [value, setValue] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/api/account/${confirming ? 'confirm' : 'link'}/${purpose}`, {
        method: 'POST',
        body: JSON.stringify(confirming ? { token, password: value } : { email: value }),
      })
      if (confirming) {
        window.history.replaceState(window.history.state, '', location.pathname)
        setMessage(verify ? 'E-mail confirmado.' : 'Senha redefinida. Entre com a nova senha.')
      } else {
        setMessage('Se houver um endereço que possa receber este link, o e-mail será enviado. Confira também a caixa de spam.')
      }
      setValue('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a solicitação.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen grid place-items-center p-4">
      <Card className="w-full max-w-md space-y-5 p-6">
        <h1 className="text-2xl font-semibold">{verify ? 'Confirmar e-mail' : confirming ? 'Redefinir senha' : 'Recuperar senha'}</h1>
        {message ? <p role="status">{message}</p> : confirming && !token ? (
          <p role="alert">Link inválido. Solicite um novo link.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {!verify && (
              <div className="space-y-2">
                <Label htmlFor="recovery-value">{confirming ? 'Nova senha' : 'E-mail'}</Label>
                <Input id="recovery-value" required type={confirming ? 'password' : 'email'}
                  autoComplete={confirming ? 'new-password' : 'email'}
                  minLength={confirming ? 6 : undefined}
                  value={value} onChange={event => setValue(event.target.value)} />
              </div>
            )}
            {error && <p role="alert">{error}</p>}
            <Button type="submit" disabled={busy}>
              {busy ? 'Aguarde…' : confirming ? (verify ? 'Confirmar e-mail' : 'Salvar nova senha') : 'Enviar link'}
            </Button>
          </form>
        )}
        <Link to={verify ? '/perfil' : '/login'} className="text-accent-blue hover:underline">
          {verify ? 'Voltar ao perfil' : 'Voltar ao login'}
        </Link>
        {confirming && !message && <Link to={verify ? '/confirmar-email' : '/recuperar-senha'} className="block text-accent-blue hover:underline">Solicitar novo link</Link>}
      </Card>
    </main>
  )
}
