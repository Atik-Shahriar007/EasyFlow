import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useData } from '../data/data-context'
import { toLocalISODate } from '../domain/date'
import { getProjectProgress } from '../domain/projects'
import { sortTasks } from '../domain/tasks'
import type { Task } from '../domain/types'
import { ProjectFormDialog } from '../features/projects/ProjectFormDialog'
import { TaskFormDialog } from '../features/tasks/TaskFormDialog'
import { TaskRow } from '../features/tasks/TaskRow'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { EmptyState } from '../ui/EmptyState'
import { Icon } from '../ui/Icon'
import { Menu, type MenuItem } from '../ui/Menu'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/toast-context'
import styles from './Projects.module.css'
import pageStyles from './pages.module.css'

const BAR_CLASS = {
  violet: styles.barViolet!,
  green: styles.barGreen!,
  orange: styles.barOrange!,
  blue: styles.barBlue!,
} as const

interface TaskDialogState {
  task?: Task
}

export function ProjectDetailPage() {
  const data = useData()
  const { notify } = useToast()
  const navigate = useNavigate()
  const { projectId } = useParams<{ projectId: string }>()
  const today = toLocalISODate()

  const [editingProject, setEditingProject] = useState(false)
  const [taskDialog, setTaskDialog] = useState<TaskDialogState | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const project = data.projects.find((candidate) => candidate.id === projectId)

  if (!project) {
    return (
      <>
        <PageHeader
          eyebrow="Project"
          title="Project not found"
          description="This project may have been deleted or the link may be out of date."
        />
        <Button variant="secondary" onClick={() => navigate('/projects')}>
          Back to projects
        </Button>
      </>
    )
  }

  const tasks = sortTasks(
    data.tasks.filter((task) => task.projectId === project.id),
    today,
  )
  const progress = getProjectProgress(project.id, data.tasks)
  const archived = project.archivedAt !== null

  const menuItems: MenuItem[] = [
    {
      id: 'edit',
      label: 'Edit project',
      icon: 'edit',
      onSelect: () => setEditingProject(true),
    },
    {
      id: 'archive',
      label: archived ? 'Restore project' : 'Archive project',
      icon: 'archive',
      onSelect: () => {
        data.setProjectArchived(project.id, !archived)
        notify(archived ? 'Project restored.' : 'Project archived.')
      },
    },
    {
      id: 'delete',
      label: 'Delete project',
      icon: 'trash',
      tone: 'danger',
      onSelect: () => setConfirmingDelete(true),
    },
  ]

  return (
    <>
      <Link to="/projects" className={styles.backLink}>
        <Icon name="chevron-right" size={14} className={styles.backIcon} />
        All projects
      </Link>

      <PageHeader
        eyebrow="Project"
        title={project.name}
        description={project.description || 'No description yet.'}
        actions={
          <>
            <Button onClick={() => setTaskDialog({})}>New task</Button>
            <Menu label={`Project actions: ${project.name}`} items={menuItems} />
          </>
        }
      />

      <section className={styles.summary} aria-label="Project progress">
        <div className={styles.summaryTop}>
          <p className={styles.summaryMeta}>
            {progress.open} open · {progress.completed} done · {progress.total} total
          </p>
          {archived && <Badge tone="warning">Archived</Badge>}
        </div>
        <div className={styles.summaryRow}>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label={`${project.name} progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
          >
            <span
              className={`${styles.progressFill} ${BAR_CLASS[project.color]}`}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <span className={styles.summaryPercent}>{progress.percent}%</span>
        </div>
      </section>

      <section className={pageStyles.panel} aria-labelledby="project-tasks-heading">
        <div className={pageStyles.panelHeader}>
          <div className={pageStyles.panelTitleRow}>
            <h2 id="project-tasks-heading" className={pageStyles.panelTitle}>
              Tasks
            </h2>
            <Badge tone="neutral">{tasks.length}</Badge>
          </div>
        </div>
        {tasks.length > 0 ? (
          <ul className={pageStyles.list}>
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                onEdit={(target) => setTaskDialog({ task: target })}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="tasks"
            title="No tasks in this project"
            description="Add a task to start moving this project forward."
            action={
              <Button variant="secondary" onClick={() => setTaskDialog({})}>
                Add a task
              </Button>
            }
          />
        )}
      </section>

      {editingProject && (
        <ProjectFormDialog project={project} onClose={() => setEditingProject(false)} />
      )}
      {taskDialog && (
        <TaskFormDialog
          task={taskDialog.task ?? null}
          initialProjectId={project.id}
          onClose={() => setTaskDialog(null)}
        />
      )}
      <ConfirmDialog
        open={confirmingDelete}
        title="Delete project?"
        description={`The project "${project.name}" will be removed. Its tasks stay in EasyFlow but are no longer linked to this project. This cannot be undone.`}
        confirmLabel="Delete project"
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => {
          setConfirmingDelete(false)
          data.deleteProject(project.id)
          notify('Project deleted.')
          navigate('/projects')
        }}
      />
    </>
  )
}
