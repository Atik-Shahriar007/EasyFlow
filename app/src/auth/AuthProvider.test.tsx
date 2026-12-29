import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const listeners: Array<(event: string, session: unknown) => void> = []
  const session = {
    access_token: 'token-1',
    user: { id: 'user-1', email: 'user@example.com' },
  }
  const fakeSupabase = {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn((callback: (event: string, session: unknown) => void) => {
        listeners.push(callback)
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      }),
      signInWithOtp: vi.fn().mockResolvedValue({ error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    functions: { invoke: vi.fn().mockResolvedValue({ error: null }) },
    from: vi.fn(() => ({
      update: () => ({ eq: () => Promise.resolve({ error: null }) }),
    })),
  }
  return { listeners, session, fakeSupabase }
})

vi.mock('../data/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: mocks.fakeSupabase,
}))

import { AuthProvider } from './AuthProvider'
import { useAuth } from './auth-context'

function Consumer() {
  const auth = useAuth()
  return (
    <div>
      <span data-testid="status">{auth.status}</span>
      <span data-testid="email">{auth.user?.email ?? 'none'}</span>
      <span data-testid="configured">{String(auth.configured)}</span>
      <button
        type="button"
        onClick={() => void auth.signInWithEmail('user@example.com', 'https://app.example/')}
      >
        Sign in
      </button>
      <button type="button" onClick={() => void auth.signOut()}>
        Sign out
      </button>
      <button type="button" onClick={() => void auth.deleteAccount()}>
        Delete
      </button>
    </div>
  )
}

beforeEach(() => {
  mocks.listeners.length = 0
})

afterEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
})

describe('AuthProvider with configured Supabase', () => {
  it('requests magic links, tracks sessions, and clears cached workspace data', async () => {
    const user = userEvent.setup()
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-out'))
    expect(screen.getByTestId('configured')).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(mocks.fakeSupabase.auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'user@example.com',
      options: { emailRedirectTo: 'https://app.example/' },
    })

    window.localStorage.setItem('easyflow:query-cache', '{"cached":"data"}')
    act(() => {
      mocks.listeners.forEach((listener) => listener('SIGNED_IN', mocks.session))
    })
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-in'))
    expect(screen.getByTestId('email')).toHaveTextContent('user@example.com')
    expect(window.localStorage.getItem('easyflow:query-cache')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(mocks.fakeSupabase.auth.signOut).toHaveBeenCalled()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-out'))
  })

  it('invokes the delete-account function with the session token', async () => {
    const user = userEvent.setup()
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-out'))

    act(() => {
      mocks.listeners.forEach((listener) => listener('SIGNED_IN', mocks.session))
    })
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-in'))

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(mocks.fakeSupabase.functions.invoke).toHaveBeenCalledWith('delete-account', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-1' },
      }),
    )
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('signed-out'))
  })
})
