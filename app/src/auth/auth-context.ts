import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export type AuthStatus = 'loading' | 'signed-out' | 'signed-in'

export interface AuthContextValue {
  configured: boolean
  status: AuthStatus
  session: Session | null
  user: User | null
  signInWithEmail: (
    email: string,
    redirectTo?: string,
  ) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<{ error: string | null }>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
