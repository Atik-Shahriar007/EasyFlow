import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './auth-context'

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

describe('AuthProvider without cloud configuration', () => {
  it('throws when useAuth is used outside a provider', () => {
    const consoleError = console.error
    console.error = () => {}
    try {
      expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/)
    } finally {
      console.error = consoleError
    }
  })

  it('starts signed out, reports unconfigured, and rejects account actions', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.status).toBe('signed-out'))
    expect(result.current.configured).toBe(false)
    expect(result.current.user).toBeNull()

    const signIn = await result.current.signInWithEmail('user@example.com')
    expect(signIn.error).toMatch(/not configured/i)

    const deletion = await result.current.deleteAccount()
    expect(deletion.error).toMatch(/not signed in/i)

    await expect(result.current.signOut()).resolves.toBeUndefined()
  })
})
