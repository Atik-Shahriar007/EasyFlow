import { useMemo, type ReactNode } from 'react'
import { useAuth } from '../auth/auth-context'
import type { BackupLists } from '../domain/types'
import { CloudDataProvider } from './CloudDataProvider'
import { LocalDataProvider } from './LocalDataProvider'
import type { StorageLike } from './localStore'
import { createSupabaseBackend, type WorkspaceBackend } from './remoteBackend'
import { supabase } from './supabase'

export interface WorkspaceProviderProps {
  children: ReactNode
  storage?: StorageLike | null
  backend?: WorkspaceBackend
  localDataForMigration?: BackupLists | null
}

export function WorkspaceProvider({
  children,
  storage,
  backend,
  localDataForMigration,
}: WorkspaceProviderProps) {
  const auth = useAuth()
  const remoteBackend = useMemo(
    () => backend ?? (supabase ? createSupabaseBackend(supabase) : null),
    [backend],
  )

  if (auth.status === 'loading') {
    return (
      <main
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '100vh',
          padding: 'var(--space-6)',
        }}
      >
        <p role="status" style={{ color: 'var(--color-text-muted)' }}>
          Checking your session…
        </p>
      </main>
    )
  }

  if (auth.status === 'signed-in' && auth.user && remoteBackend) {
    return (
      <CloudDataProvider
        userId={auth.user.id}
        backend={remoteBackend}
        localDataForMigration={localDataForMigration}
        onSignOut={auth.signOut}
      >
        {children}
      </CloudDataProvider>
    )
  }

  return <LocalDataProvider storage={storage}>{children}</LocalDataProvider>
}
