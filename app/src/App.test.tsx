import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('EasyFlow task workflow', () => {
  it('starts empty with the add button disabled', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Make room for what’s next.' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'A clear start' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add task/i })).toBeDisabled()
  })

  it('adds, completes, filters, and deletes a task', async () => {
    const user = userEvent.setup()
    render(<App />)

    const input = screen.getByLabelText('New task')
    await user.type(input, 'Write project brief')
    await user.click(screen.getByRole('button', { name: /add task/i }))

    expect(screen.getByText('Write project brief')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('1 task to do')

    await user.click(screen.getByRole('checkbox', { name: 'Complete task: Write project brief' }))
    expect(screen.getByRole('status')).toHaveTextContent('0 tasks to do')

    await user.click(screen.getByRole('button', { name: 'Completed' }))
    expect(screen.getByText('Write project brief')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'To do' }))
    expect(screen.queryByText('Write project brief')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /all tasks/i }))
    await user.click(screen.getByRole('button', { name: 'Delete task: Write project brief' }))
    expect(screen.queryByText('Write project brief')).not.toBeInTheDocument()
  })
})
