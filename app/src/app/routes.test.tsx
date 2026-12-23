import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ToastProvider } from '../ui/Toast'
import { routes } from './router'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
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
]

describe('app routes and shell', () => {
  it.each(sections)('renders %s with the %s heading', (path, heading) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  })

  it('provides a skip link to the main landmark', () => {
    renderAt('/')
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveAttribute('href', '#main-content')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
  })

  it('navigates between sections and marks the active link', async () => {
    const user = userEvent.setup()
    const router = renderAt('/')

    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(router.state.location.pathname).toBe('/tasks')
    expect(screen.getByRole('heading', { level: 1, name: 'Tasks' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current')
  })

  it('renders a not-found page for unknown routes and returns to Today', async () => {
    const user = userEvent.setup()
    renderAt('/does-not-exist')

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to Today' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
  })
})
