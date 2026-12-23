import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import styles from './Field.module.css'

interface FieldShellProps {
  id: string
  label: string
  hideLabel?: boolean
  hint?: string
  error?: string
  children: ReactNode
}

function FieldShell({ id, label, hideLabel = false, hint, error, children }: FieldShellProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : styles.label}>
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}

export interface TextInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id?: string
  label: string
  hideLabel?: boolean
  hint?: string
  error?: string
}

export function TextInput({
  id,
  label,
  hideLabel,
  hint,
  error,
  className,
  ...props
}: TextInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <FieldShell id={inputId} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <input
        id={inputId}
        className={cx(styles.control, error && styles.invalid, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        {...props}
      />
    </FieldShell>
  )
}

export interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  id?: string
  label: string
  hideLabel?: boolean
  hint?: string
  error?: string
}

export function TextArea({
  id,
  label,
  hideLabel,
  hint,
  error,
  className,
  ...props
}: TextAreaProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <FieldShell id={inputId} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <textarea
        id={inputId}
        className={cx(styles.control, error && styles.invalid, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        {...props}
      />
    </FieldShell>
  )
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  id?: string
  label: string
  hideLabel?: boolean
  hint?: string
  error?: string
  children: ReactNode
}

export function Select({
  id,
  label,
  hideLabel,
  hint,
  error,
  className,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <FieldShell id={inputId} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <select
        id={inputId}
        className={cx(styles.control, error && styles.invalid, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  )
}
