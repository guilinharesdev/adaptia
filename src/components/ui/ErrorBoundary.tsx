"use client";

import { useState, ReactNode, ErrorInfo, Component } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: undefined }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Erro capturado:', error, errorInfo.componentStack)
  }

  render() {
    if (this.state.hasError) {
      const fallback = this.props.fallback || (
        <div className="min-h-screen flex items-center justify-center bg-bg-soft">
          <div className="text-center space-y-4 p-8 bg-bg-card border border-border rounded-radius-lg shadow-card-strong">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="font-display text-display-sm text-text mb-1">Erro ao carregar esta página</h2>
            <p className="text-ui-sm text-text-muted mb-3">{this.state.error?.message || 'Erro desconhecido'}</p>
            {this.state.error?.stack && (
              <details className="text-left text-xs text-text-muted mb-4 max-w-md mx-auto">
                <summary className="cursor-pointer mb-1">Detalhes do erro</summary>
                <pre className="bg-bg-soft p-3 rounded-radius-md overflow-x-auto text-text-subtle">{this.state.error.stack}</pre>
              </details>
            )}
            <button
              onClick={() => this.setState({ hasError: false, error: undefined })}
              className="btn-primary group"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      )
      return typeof this.props.fallback === 'function'
        ? (this.props.fallback as (error: Error, reset: () => void) => ReactNode)(this.state.error!, () =>
            this.setState({ hasError: false, error: undefined })
          )
        : fallback
    }
    return this.props.children
  }
}

export function withErrorBoundary(Component: React.ComponentType, fallback?: ReactNode) {
  return function Wrapped(props: Record<string, unknown>) {
    return (
      <ErrorBoundary fallback={fallback}>
        <Component {...(props as Record<string, unknown>)} />
      </ErrorBoundary>
    )
  }
}
