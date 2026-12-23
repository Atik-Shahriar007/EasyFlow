import { useId, useState, type FormEvent } from 'react'
import { useData } from '../../data/data-context'
import { isDueDateUrgent } from '../../domain/tasks'
import { toLocalISODate } from '../../domain/date'
import { sortProjects } from '../../domain/projects'
import type { Project, RepeatRule, Task } from '../../domain/types'
import { taskDraftSchema, toFieldErrors, type FieldErrors } from '../../domain/validation'
import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import { Select, TextArea, TextInput } from '../../ui/Field'
import { useToast } from '../../ui/toast-context'
import formStyles from '../forms.module.css'

type UrgencyChoice = 'auto' | 'urgent' | 'not-urgent'
type RepeatChoice = RepeatRule

function urgencyChoiceFromTask(task: Task | null): UrgencyChoice {
  if (!task || task.urgencyOverride === null) return 'auto'
  return task.urgencyOverride ? 'urgent' : 'not-urgent'
}

export interface TaskFormDialogProps {
  task?: Task | null
  initialProjectId?: string | null
  initialPlannedFor?: string | null
  onClose: () => void
}

export function TaskFormDialog({
  task = null,
  initialProjectId = null,
  initialPlannedFor = null,
  onClose,
}: TaskFormDialogProps) {
  const data = useData()
  const { notify } = useToast()
  const formId = useId()
  const today = toLocalISODate()

  const [title, setTitle] = useState(task?.title ?? '')
  const [details, setDetails] = useState(task?.details ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const [plannedFor, setPlannedFor] = useState(
    task?.plannedFor ?? initialPlannedFor ?? '',
  )
  const [projectId, setProjectId] = useState(
    task?.projectId ?? initialProjectId ?? '',
  )
  const [repeatRule, setRepeatRule] = useState<RepeatChoice>(task?.repeatRule ?? 'none')
  const [estimateText, setEstimateText] = useState(
    task?.estimateMinutes != null ? String(task.estimateMinutes) : '',
  )
  const [isImportant, setIsImportant] = useState(task?.isImportant ?? false)
  const [urgencyChoice, setUrgencyChoice] = useState<UrgencyChoice>(
    urgencyChoiceFromTask(task),
  )
  const [errors, setErrors] = useState<FieldErrors>({})

  const currentProject = task?.projectId
    ? data.projects.find((project) => project.id === task.projectId)
    : undefined
  const projectOptions: Project[] = sortProjects(data.projects).filter(
    (project) => project.archivedAt === null || project.id === currentProject?.id,
  )

  const autoUrgent = isDueDateUrgent(dueDate || null, today)
  const urgencyHint =
    urgencyChoice === 'auto'
      ? `Automatic: ${autoUrgent ? 'urgent — due today, tomorrow, or overdue.' : 'not urgent — due later or undated.'}`
      : 'Manual override. Choose Automatic to follow the due date again.'

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedEstimate = estimateText.trim()
    const estimateMinutes = trimmedEstimate === '' ? null : Number(trimmedEstimate)
    const parsed = taskDraftSchema.safeParse({
      title,
      details,
      dueDate: dueDate || null,
      plannedFor: plannedFor || null,
      isImportant,
      urgencyOverride:
        urgencyChoice === 'auto' ? null : urgencyChoice === 'urgent' ? true : false,
      estimateMinutes,
      repeatRule,
      projectId: projectId || null,
    })
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error))
      return
    }
    setErrors({})
    if (task) {
      data.updateTask(task.id, parsed.data)
      notify('Task updated.')
    } else {
      data.createTask(parsed.data)
      notify('Task added.')
    }
    onClose()
  }

  function handleSkip() {
    if (!task) return
    data.skipTaskOccurrence(task.id)
    notify('Moved to the next occurrence.')
    onClose()
  }

  return (
    <Dialog
      open
      title={task ? 'Edit task' : 'Add a task'}
      description={
        task
          ? 'Update the task and save your changes.'
          : 'Capture it now; refine the details whenever you are ready.'
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            {task ? 'Save changes' : 'Add task'}
          </Button>
        </>
      }
    >
      <form id={formId} className={formStyles.form} onSubmit={handleSubmit} noValidate>
        <TextInput
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Review lecture notes"
          maxLength={120}
          error={errors.title}
          autoFocus
        />
        <TextArea
          label="Details"
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="Optional notes, links, or context"
          rows={3}
          error={errors.details}
        />
        <div className={formStyles.row}>
          <TextInput
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            hint="Deadline. Overdue, today, and tomorrow count as urgent."
            error={errors.dueDate}
          />
          <div>
            <TextInput
              label="Work on this day"
              type="date"
              value={plannedFor}
              onChange={(event) => setPlannedFor(event.target.value)}
              hint="Appears in Today and the upcoming agenda."
              error={errors.plannedFor}
            />
            <div style={{ marginTop: 'var(--space-2)' }}>
              <Button variant="ghost" size="sm" onClick={() => setPlannedFor(today)}>
                Use today
              </Button>
            </div>
          </div>
        </div>
        <div className={formStyles.row}>
          <Select
            label="Project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            error={errors.projectId}
          >
            <option value="">No project</option>
            {projectOptions.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
                {project.archivedAt ? ' (archived)' : ''}
              </option>
            ))}
          </Select>
          <Select
            label="Repeat"
            value={repeatRule}
            onChange={(event) => setRepeatRule(event.target.value as RepeatChoice)}
            error={errors.repeatRule}
          >
            <option value="none">Does not repeat</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </Select>
        </div>
        <div className={formStyles.row}>
          <Select
            label="Urgency"
            value={urgencyChoice}
            onChange={(event) => setUrgencyChoice(event.target.value as UrgencyChoice)}
            hint={urgencyHint}
            error={errors.urgencyOverride}
          >
            <option value="auto">Automatic (from due date)</option>
            <option value="urgent">Urgent</option>
            <option value="not-urgent">Not urgent</option>
          </Select>
          <TextInput
            label="Estimate (minutes)"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            step={5}
            value={estimateText}
            onChange={(event) => setEstimateText(event.target.value)}
            placeholder="e.g. 30"
            hint="Optional. Helps compare planned and actual focus time."
            error={errors.estimateMinutes}
          />
        </div>
        <label className={formStyles.checkboxField}>
          <input
            type="checkbox"
            checked={isImportant}
            onChange={(event) => setIsImportant(event.target.checked)}
          />
          <span className={formStyles.checkboxCopy}>
            <b>Important</b>
            <small>Mark what matters for your goals. It drives the priority board.</small>
          </span>
        </label>
        {task && task.repeatRule !== 'none' && task.completedAt === null && (
          <div className={formStyles.inlineActions}>
            <Button variant="secondary" size="sm" onClick={handleSkip}>
              Skip to next occurrence
            </Button>
            <span className={formStyles.checkboxCopy}>
              <small>
                Moves this task to its next due date without completing it.
              </small>
            </span>
          </div>
        )}
      </form>
    </Dialog>
  )
}
