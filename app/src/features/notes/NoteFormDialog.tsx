import { useId, useState, type FormEvent } from 'react'
import { useData } from '../../data/data-context'
import { NOTE_TAGS } from '../../domain/notes'
import type { Note, NoteTag } from '../../domain/types'
import { noteDraftSchema, toFieldErrors, type FieldErrors } from '../../domain/validation'
import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import { Select, TextArea, TextInput } from '../../ui/Field'
import { useToast } from '../../ui/toast-context'
import formStyles from '../forms.module.css'

export interface NoteFormDialogProps {
  note?: Note | null
  onClose: () => void
}

export function NoteFormDialog({ note = null, onClose }: NoteFormDialogProps) {
  const data = useData()
  const { notify } = useToast()
  const formId = useId()

  const [title, setTitle] = useState(note?.title ?? '')
  const [body, setBody] = useState(note?.body ?? '')
  const [tag, setTag] = useState<NoteTag>(note?.tag ?? 'Quick note')
  const [errors, setErrors] = useState<FieldErrors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = noteDraftSchema.safeParse({ title, body, tag })
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error))
      return
    }
    setErrors({})
    if (note) {
      data.updateNote(note.id, parsed.data)
    } else {
      data.createNote(parsed.data)
    }
    notify('Note saved.')
    onClose()
  }

  return (
    <Dialog
      open
      title={note ? 'Edit note' : 'Capture a thought'}
      description="Write freely now. You can organize it later."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            {note ? 'Save changes' : 'Save note'}
          </Button>
        </>
      }
    >
      <form id={formId} className={formStyles.form} onSubmit={handleSubmit} noValidate>
        <TextInput
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Give this thought a name"
          maxLength={90}
          error={errors.title}
          autoFocus
        />
        <TextArea
          label="Your note"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write freely. You can organize it later."
          rows={6}
          error={errors.body}
        />
        <Select
          label="Type"
          value={tag}
          onChange={(event) => setTag(event.target.value as NoteTag)}
          error={errors.tag}
        >
          {NOTE_TAGS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      </form>
    </Dialog>
  )
}
