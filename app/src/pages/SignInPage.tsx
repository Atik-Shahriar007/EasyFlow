import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { Button } from '../ui/Button'
import { TextInput } from '../ui/Field'
import styles from './SignInPage.module.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignInPage() {
  const auth = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  if (auth.status === 'signed-in') {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const value = email.trim()
    if (!EMAIL_PATTERN.test(value)) {
      setError('Enter a valid email address.')
      return
    }
    setSending(true)
    const result = await auth.signInWithEmail(value)
    setSending(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setSentTo(value)
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <Link to="/" className={styles.brand} aria-label="EasyFlow home">
          <span className={styles.brandMark} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className={styles.brandName}>easyflow</span>
        </Link>

        <h1 className={styles.title}>Sign in to EasyFlow</h1>
        <p className={styles.copy}>
          Sync your tasks, notes, and projects across devices with a magic sign-in link.
          No password to remember.
        </p>

        {!auth.configured ? (
          <div className={styles.notice} role="status">
            <p>Cloud sync is not configured in this build.</p>
            <p>
              Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in
              <code> app/.env.local</code> (and in your hosting environment) to enable
              accounts. The app works locally without them.
            </p>
            <Link to="/" className={styles.backLink}>
              Continue with a local workspace
            </Link>
          </div>
        ) : sentTo ? (
          <div className={styles.sent} role="status">
            <h2 className={styles.subheading}>Check your email</h2>
            <p>
              We sent a sign-in link to <strong>{sentTo}</strong>. Open it on this device
              to finish signing in.
            </p>
            <button
              type="button"
              className={styles.linkButton}
              onClick={() => {
                setSentTo(null)
                setError('')
              }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <TextInput
              label="Email address"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              error={error}
              autoFocus
            />
            <Button type="submit" disabled={sending}>
              {sending ? 'Sending link…' : 'Send magic link'}
            </Button>
          </form>
        )}

        <p className={styles.footnote}>
          Prefer not to sign in? <Link to="/">Continue with a local workspace</Link> stored
          only in this browser. See <Link to="/privacy">Privacy &amp; support</Link> for
          how data is handled.
        </p>
      </div>
    </main>
  )
}
