import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from './Toast'
import { useToast } from './toast-context'

function ToastHarness() {
  const { notify } = useToast()
  return (
    <>
      <button type="button" onClick={() => notify('Task saved.')}>
        Notify
      </button>
      <button
        type="button"
        onClick={() =>
          notify('Task deleted.', { action: { label: 'Undo', onClick: () => notify('Restored.') } })
        }
      >
        Notify with undo
      </button>
    </>
  )
}

function renderHarness() {
  return render(
    <ToastProvider>
      <ToastHarness />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('ToastProvider', () => {
  it('throws if useToast is used outside a provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<ToastHarness />)).toThrow(/ToastProvider/)
    consoleError.mockRestore()
  })

  it('announces a toast and auto-dismisses it', () => {
    vi.useFakeTimers()
    renderHarness()
    fireEvent.click(screen.getByRole('button', { name: 'Notify' }))

    expect(screen.getByRole('status')).toHaveTextContent('Task saved.')
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('runs a toast action and dismisses the toast', () => {
    renderHarness()
    fireEvent.click(screen.getByRole('button', { name: 'Notify with undo' }))

    const undo = screen.getByRole('button', { name: 'Undo' })
    fireEvent.click(undo)
    expect(screen.getByRole('status')).toHaveTextContent('Restored.')
  })
})
