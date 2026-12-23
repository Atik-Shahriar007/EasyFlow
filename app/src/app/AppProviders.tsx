import type { ReactNode } from 'react'
import { DataProvider } from '../data/DataProvider'
import type { StorageLike } from '../data/localStore'
import { ToastProvider } from '../ui/Toast'

export interface AppProvidersProps {
  children: ReactNode
  storage?: StorageLike | null
}

export function AppProviders({ children, storage }: AppProvidersProps) {
  return (
    <ToastProvider>
      <DataProvider storage={storage}>{children}</DataProvider>
    </ToastProvider>
  )
}
