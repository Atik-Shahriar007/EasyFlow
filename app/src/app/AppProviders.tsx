import type { ReactNode } from 'react'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../auth/AuthProvider'
import type { StorageLike } from '../data/localStore'
import { queryClient, queryPersister } from '../data/queryClient'
import type { WorkspaceBackend } from '../data/remoteBackend'
import { WorkspaceProvider } from '../data/WorkspaceProvider'
import type { BackupLists } from '../domain/types'
import { ThemeProvider } from '../theme/ThemeProvider'
import { ToastProvider } from '../ui/Toast'

export interface AppProvidersProps {
  children: ReactNode
  storage?: StorageLike | null
  backend?: WorkspaceBackend
  localDataForMigration?: BackupLists | null
}

export function AppProviders({
  children,
  storage,
  backend,
  localDataForMigration,
}: AppProvidersProps) {
  const content = (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <WorkspaceProvider
            storage={storage}
            backend={backend}
            localDataForMigration={localDataForMigration}
          >
            {children}
          </WorkspaceProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )

  if (!queryPersister) {
    return <QueryClientProvider client={queryClient}>{content}</QueryClientProvider>
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: 24 * 60 * 60 * 1000,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.queryKey[0] === 'workspace' && query.state.status === 'success',
        },
      }}
    >
      {content}
    </PersistQueryClientProvider>
  )
}
