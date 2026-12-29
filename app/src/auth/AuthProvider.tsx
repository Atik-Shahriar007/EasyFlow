import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { clearQueryCache } from '../data/queryClient'
import { isSupabaseConfigured, supabase } from '../data/supabase'
import { AuthContext, type AuthContextValue, type AuthStatus } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<AuthStatus>(
    isSupabaseConfigured ? 'loading' : 'signed-out',
  )
  const lastUserIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      const next = data.session ?? null
      if (lastUserIdRef.current === null) {
        lastUserIdRef.current = next?.user.id ?? null
      }
      setSession((current) => current ?? next)
      setStatus(next ? 'signed-in' : 'signed-out')
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      const next = nextSession ?? null
      if (!next) {
        if (lastUserIdRef.current !== null) clearQueryCache()
        lastUserIdRef.current = null
      } else {
        const previousUserId = lastUserIdRef.current
        if (event === 'SIGNED_IN' && previousUserId !== next.user.id) {
          clearQueryCache()
        }
        lastUserIdRef.current = next.user.id
      }
      setSession(next)
      setStatus(next ? 'signed-in' : 'signed-out')
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  // Keep the profile timezone current so future reminders and stats can use it.
  useEffect(() => {
    if (!supabase || !session?.user) return
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (!timezone) return
    void supabase
      .from('profiles')
      .update({ timezone, updated_at: new Date().toISOString() })
      .eq('id', session.user.id)
      .then(({ error }) => {
        if (error) console.warn('Could not update profile timezone:', error.message)
      })
  }, [session?.user])

  const signInWithEmail = useCallback(
    async (email: string, redirectTo?: string) => {
      if (!supabase) {
        return { error: 'Cloud sync is not configured in this build.' }
      }
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: redirectTo ?? `${window.location.origin}/` },
      })
      return { error: error ? error.message : null }
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    clearQueryCache()
    lastUserIdRef.current = null
    setSession(null)
    setStatus('signed-out')
  }, [])

  const deleteAccount = useCallback(async () => {
    if (!supabase || !session) {
      return { error: 'You are not signed in.' }
    }
    const accessToken = session.access_token
    const { error } = await supabase.functions.invoke('delete-account', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (error) {
      return { error: error.message || 'Could not delete your account. Please try again.' }
    }
    await signOut()
    return { error: null }
  }, [session, signOut])

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      status,
      session,
      user: session?.user ?? null,
      signInWithEmail,
      signOut,
      deleteAccount,
    }),
    [status, session, signInWithEmail, signOut, deleteAccount],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
