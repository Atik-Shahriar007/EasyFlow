import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Menu, type MenuItem } from './Menu'

function makeItems(onEdit = vi.fn(), onDelete = vi.fn()): MenuItem[] {
  return [
    { id: 'edit', label: 'Edit', icon: 'edit', onSelect: onEdit },
    { id: 'delete', label: 'Delete', icon: 'trash', tone: 'danger', onSelect: onDelete },
  ]
}

describe('Menu', () => {
  it('opens with keyboard, moves focus between items, and selects with Enter', async () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const user = userEvent.setup()
    render(<Menu label="Task actions" items={makeItems(onEdit, onDelete)} />)

    const trigger = screen.getByRole('button', { name: 'Task actions' })
    trigger.focus()
    await user.keyboard('{ArrowDown}')

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menu', { name: 'Task actions' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus()
    await user.keyboard('{ArrowUp}')
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(onDelete).toHaveBeenCalledOnce()
    expect(onEdit).not.toHaveBeenCalled()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('closes on Escape and on outside pointer interactions', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <button type="button">Outside</button>
        <Menu label="Task actions" items={makeItems()} />
      </div>,
    )

    const trigger = screen.getByRole('button', { name: 'Task actions' })
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: 'Outside' }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
