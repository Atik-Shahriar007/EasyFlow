import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  THEME_STORAGE_KEY,
  ThemeContext,
  type ResolvedTheme,
  type ThemeContextValue,
  type ThemeMode,
} from './theme-context'

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark'
}

function readStoredMode(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (isThemeMode(stored)) return stored
  } catch {
    // Storage can be blocked; fall back to the system preference.
  }
  return 'system'
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

interface ThemeState {
  mode: ThemeMode
  resolved: ResolvedTheme
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeState>(() => {
    const mode = readStoredMode()
    return { mode, resolved: resolveTheme(mode) }
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme.resolved
  }, [theme.resolved])

  useEffect(() => {
    if (theme.mode !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function handleChange() {
      setTheme((current) =>
        current.mode === 'system'
          ? { mode: 'system', resolved: media.matches ? 'dark' : 'light' }
          : current,
      )
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [theme.mode])

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode: theme.mode,
      resolvedTheme: theme.resolved,
      setMode: (mode: ThemeMode) => {
        try {
          window.localStorage.setItem(THEME_STORAGE_KEY, mode)
        } catch {
          // Persisting the preference is best-effort; the theme still applies.
        }
        setTheme({ mode, resolved: resolveTheme(mode) })
      },
    }),
    [theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
