import { useNavigate, useRouteError } from 'react-router'
import { Button } from '../ui/Button'

export function RouteError() {
  const error = useRouteError()
  const navigate = useNavigate()

  console.error('EasyFlow route error', error)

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
          EasyFlow could not open this view. Return to Today and try again.
        </p>
        <Button onClick={() => navigate('/')}>Back to Today</Button>
      </div>
    </main>
  )
}
