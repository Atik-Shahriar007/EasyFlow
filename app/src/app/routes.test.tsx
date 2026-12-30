import { cleanup as cleanupRender, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { StorageLike } from '../data/localStore'
import { AppProviders } from './AppProviders'
import { routes } from './router'

function createMemoryStorage(): StorageLike {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    removeItem: (key) => {
      values.delete(key)
    },
  }
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders storage={createMemoryStorage()}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

const sections: [string, string][] = [
  ['/', 'Today'],
  ['/tasks', 'Tasks'],
  ['/notes', 'Notes'],
  ['/projects', 'Projects'],
  ['/priority', 'Priority'],
  ['/focus', 'Focus'],
  ['/settings', 'Settings'],
  ['/privacy', 'Privacy & support'],
  ['/sign-in', 'Sign in to EasyFlow'],
]

describe('app routes and shell', () => {
  it.each(sections)('renders %s with the %s heading', async (path, heading) => {
    renderAt(path)
    expect(
      await screen.findByRole('heading', { level: 1, name: heading }),
    ).toBeInTheDocument()
  })

  it('provides a skip link to the main landmark', async () => {
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Today' })
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveAttribute('href', '#main-content')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
  })

  it('navigates between sections and marks the active link', async () => {
    const user = userEvent.setup()
    const router = renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Today' })

    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(router.state.location.pathname).toBe('/tasks')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tasks' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current')
  })

  it('opens settings from the top bar and reports local save status', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Today' })

    expect(screen.getByText('Saved locally')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Data and settings' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument()
  })

  it('links to the sign-in page, which explains when cloud sync is unconfigured', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Today' })
    await user.click(screen.getByRole('link', { name: 'Sign in' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in to EasyFlow' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Cloud sync is not configured in this build.')).toBeInTheDocument()
  })

  it('links to privacy and support from settings and sign-in', async () => {
    const user = userEvent.setup()
    renderAt('/settings')
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    await user.click(screen.getByRole('link', { name: 'Privacy & support' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy & support' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'github.com/Atik-Shahriar007/EasyFlow/issues' }),
    ).toHaveAttribute('href', 'https://github.com/Atik-Shahriar007/EasyFlow/issues')

    cleanupRender()
    renderAt('/sign-in')
    await screen.findByRole('heading', { level: 1, name: 'Sign in to EasyFlow' })
    expect(screen.getByRole('link', { name: 'Privacy & support' })).toBeInTheDocument()
  })

  it('renders a not-found page for unknown routes and returns to Today', async () => {
    const user = userEvent.setup()
    renderAt('/does-not-exist')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to Today' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Today' }),
    ).toBeInTheDocument()
  })

  it('handles a missing project gracefully', async () => {
    const user = userEvent.setup()
    renderAt('/projects/does-not-exist')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Project not found' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to projects' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Projects' }),
    ).toBeInTheDocument()
  })
})
