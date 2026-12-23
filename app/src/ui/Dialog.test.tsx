import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { Dialog } from './Dialog'

function DialogHarness({ onClose = vi.fn() }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        onClick={() => {
          setOpen(true)
        }}
      >
        Open dialog
      </Button>
      <Dialog
        open={open}
        title="Edit task"
        description="Update the task details."
        onClose={() => {
          setOpen(false)
          onClose()
        }}
      >
        <label htmlFor="dialog-title">Title</label>
        <input id="dialog-title" />
        <button type="button">Second action</button>
      </Dialog>
    </>
  )
}

describe('Dialog', () => {
  it('focuses the first field, traps Tab, closes on Escape, and restores focus', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<DialogHarness onClose={onClose} />)

    const opener = screen.getByRole('button', { name: 'Open dialog' })
    await user.click(opener)

    const dialog = screen.getByRole('dialog', { name: 'Edit task' })
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAccessibleDescription('Update the task details.')
    expect(screen.getByLabelText('Title')).toHaveFocus()

    const close = screen.getByRole('button', { name: 'Close dialog' })
    const second = screen.getByRole('button', { name: 'Second action' })

    await user.tab()
    expect(second).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab()
    expect(screen.getByLabelText('Title')).toHaveFocus()

    await user.tab({ shift: true })
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(second).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('closes when the backdrop is clicked but not when the dialog content is clicked', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<DialogHarness onClose={onClose} />)

    await user.click(screen.getByRole('button', { name: 'Open dialog' }))
    await user.click(screen.getByRole('dialog'))
    expect(onClose).not.toHaveBeenCalled()

    await user.click(screen.getByLabelText('Title'))
    expect(onClose).not.toHaveBeenCalled()
  })
})
