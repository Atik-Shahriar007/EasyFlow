import { useId, useState, type FormEvent } from 'react'
import { useData } from '../../data/data-context'
import { isProjectNameTaken, PROJECT_COLOR_LABELS } from '../../domain/projects'
import type { Project, ProjectColor } from '../../domain/types'
import { projectDraftSchema, toFieldErrors, type FieldErrors } from '../../domain/validation'
import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import { Select, TextArea, TextInput } from '../../ui/Field'
import { useToast } from '../../ui/toast-context'
import formStyles from '../forms.module.css'

export interface ProjectFormDialogProps {
  project?: Project | null
  onClose: () => void
}

export function ProjectFormDialog({ project = null, onClose }: ProjectFormDialogProps) {
  const data = useData()
  const { notify } = useToast()
  const formId = useId()

  const [name, setName] = useState(project?.name ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [color, setColor] = useState<ProjectColor>(project?.color ?? 'violet')
  const [errors, setErrors] = useState<FieldErrors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = projectDraftSchema.safeParse({ name, description, color })
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error))
      return
    }
    if (isProjectNameTaken(data.projects, parsed.data.name, project?.id)) {
      setErrors({ name: 'A project with this name already exists.' })
      return
    }
    setErrors({})
    if (project) {
      data.updateProject(project.id, parsed.data)
      notify('Project updated.')
    } else {
      data.createProject(parsed.data)
      notify('Project created.')
    }
    onClose()
  }

  return (
    <Dialog
      open
      title={project ? 'Edit project' : 'Start a project'}
      description="Keep it light — add tasks as the next steps become clear."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            {project ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id={formId} className={formStyles.form} onSubmit={handleSubmit} noValidate>
        <TextInput
          label="Project name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Semester 4"
          maxLength={45}
          error={errors.name}
          autoFocus
        />
        <TextArea
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="A short description (optional)"
          rows={3}
          error={errors.description}
        />
        <Select
          label="Colour"
          value={color}
          onChange={(event) => setColor(event.target.value as ProjectColor)}
          error={errors.color}
        >
          {(Object.keys(PROJECT_COLOR_LABELS) as ProjectColor[]).map((option) => (
            <option key={option} value={option}>
              {PROJECT_COLOR_LABELS[option]}
            </option>
          ))}
        </Select>
      </form>
    </Dialog>
  )
}
