import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../lib/cx'
import type { ToastAction, ToastOptions, ToastTone } from './toast-context'
import { ToastContext } from './toast-context'
import styles from './Toast.module.css'

interface ActiveToast {
  id: number
  message: string
  tone: ToastTone
  action?: ToastAction
  durationMs: number
}

const DEFAULT_DURATION_MS = 4500
const ACTION_DURATION_MS = 8000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ActiveToast | null>(null)
  const nextId = useRef(0)

  const notify = useCallback((message: string, options: ToastOptions = {}) => {
    nextId.current += 1
    setToast({
      id: nextId.current,
      message,
      tone: options.tone ?? 'neutral',
      action: options.action,
      durationMs: options.durationMs ?? (options.action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS),
    })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => {
      setToast((current) => (current && current.id === toast.id ? null : current))
    }, toast.durationMs)
    return () => window.clearTimeout(timer)
  }, [toast])

  const api = useMemo(() => ({ notify }), [notify])
  const action = toast?.action

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast &&
        createPortal(
          <div
            className={cx(styles.toast, toast.tone === 'error' && styles.error)}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            aria-atomic="true"
          >
            <span>{toast.message}</span>
            {action && (
              <button
                type="button"
                className={styles.action}
                onClick={() => {
                  setToast(null)
                  action.onClick()
                }}
              >
                {action.label}
              </button>
            )}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  )
}
