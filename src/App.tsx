import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Landing } from './pages/Landing'
import { ProtectedRoute } from './components/ProtectedRoute'

const Layout = lazy(() => import('./components/Layout').then(module => ({ default: module.Layout })))
const Auth = lazy(() => import('./pages/Auth').then(module => ({ default: module.Auth })))
const AccountRecovery = lazy(() => import('./pages/AccountRecovery'))
const Dashboard = lazy(() => import('./pages/Dashboard').then(module => ({ default: module.Dashboard })))
const Estudar = lazy(() => import('./pages/Estudar').then(module => ({ default: module.Estudar })))
const Quiz = lazy(() => import('./pages/Quiz').then(module => ({ default: module.Quiz })))
const Revisao = lazy(() => import('./pages/Revisao').then(module => ({ default: module.Revisao })))
const Desempenho = lazy(() => import('./pages/Desempenho').then(module => ({ default: module.Desempenho })))
const Simulados = lazy(() => import('./pages/Simulados').then(module => ({ default: module.Simulados })))
const Ranking = lazy(() => import('./pages/Ranking').then(module => ({ default: module.Ranking })))
const Perfil = lazy(() => import('./pages/Perfil').then(module => ({ default: module.Perfil })))
const Administracao = lazy(() => import('./pages/Administracao'))

export function App() {
  return (
    <Suspense fallback={<p role="status" className="p-8 text-center text-text-muted">Carregando página…</p>}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth />} />
        <Route path="/recuperar-senha" element={<AccountRecovery />} />
        <Route path="/recuperar-conta" element={<AccountRecovery />} />
        <Route path="/confirmar-email" element={<AccountRecovery />} />
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/estudar" element={<Estudar />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/revisao" element={<Revisao />} />
          <Route path="/desempenho" element={<Desempenho />} />
          <Route path="/simulados" element={<Simulados />} />
          <Route path="/ranking" element={<Ranking />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/admin" element={<Administracao />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
