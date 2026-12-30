import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from './ThemeProvider'
import { useTheme } from './theme-context'

function installMatchMedia(initialDark: boolean) {
  let dark = initialDark
  const listeners: Array<() => void> = []
  const matchMedia = vi.fn((query: string) => ({
    get matches() {
      return dark
    },
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: (_type: string, listener: () => void) => {
      listeners.push(listener)
    },
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  window.matchMedia = matchMedia as unknown as typeof window.matchMedia
  return {
    setDark(next: boolean) {
      dark = next
      listeners.forEach((listener) => listener())
    },
  }
}

function Consumer() {
  const theme = useTheme()
  return (
    <div>
      <span data-testid="mode">{theme.mode}</span>
      <span data-testid="resolved">{theme.resolvedTheme}</span>
      <button type="button" onClick={() => theme.setMode('dark')}>
        Dark
      </button>
      <button type="button" onClick={() => theme.setMode('system')}>
        System
      </button>
    </div>
  )
}

const originalMatchMedia = window.matchMedia

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

afterEach(() => {
  window.matchMedia = originalMatchMedia
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

describe('ThemeProvider', () => {
  it('throws when useTheme is used outside a provider', () => {
    const consoleError = console.error
    console.error = () => {}
    try {
      expect(() => render(<Consumer />)).toThrow(/ThemeProvider/)
    } finally {
      console.error = consoleError
    }
  })

  it('resolves system preference, persists explicit choices, and follows system changes', async () => {
    const media = installMatchMedia(false)
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('mode')).toHaveTextContent('system')
    expect(screen.getByTestId('resolved')).toHaveTextContent('light')
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('light'),
    )

    await user.click(screen.getByRole('button', { name: 'Dark' }))
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem('easyflow:theme')).toBe('dark')

    await user.click(screen.getByRole('button', { name: 'System' }))
    expect(document.documentElement.dataset.theme).toBe('light')

    media.setDark(true)
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('dark'),
    )
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark')
  })

  it('reads a previously stored theme on startup', async () => {
    installMatchMedia(false)
    window.localStorage.setItem('easyflow:theme', 'dark')
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>,
    )
    expect(screen.getByTestId('mode')).toHaveTextContent('dark')
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark')
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('dark'),
    )
  })
})
