import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from './Button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('EasyFlow crashed while rendering', error, info)
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          style={{
            display: 'grid',
            placeItems: 'center',
            minHeight: '100vh',
            padding: 'var(--space-6)',
            textAlign: 'center',
          }}
        >
          <div style={{ maxWidth: '44ch' }}>
            <h1 style={{ marginBottom: 'var(--space-2)' }}>Something went wrong</h1>
            <p style={{ margin: '0 0 var(--space-4)', color: 'var(--color-text-muted)' }}>
              EasyFlow hit an unexpected error. Reload the page to try again. Your saved
              data has not been changed.
            </p>
            <Button onClick={() => window.location.reload()}>Reload EasyFlow</Button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}
