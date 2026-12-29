import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { QueryClient } from '@tanstack/react-query'

export const QUERY_CACHE_KEY = 'easyflow:query-cache'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 24 * 60 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 0,
    },
  },
})

export const queryPersister =
  typeof window !== 'undefined'
    ? createSyncStoragePersister({
        storage: window.localStorage,
        key: QUERY_CACHE_KEY,
        throttleTime: 500,
      })
    : undefined

/**
 * Remove all cached workspace data. Called on sign-out and account switches so
 * another person using the same browser cannot read cached records.
 */
export function clearQueryCache(): void {
  queryClient.clear()
  try {
    queryPersister?.removeClient()
  } catch {
    // Cache persistence is best-effort; clearing in-memory cache already ran.
  }
}
