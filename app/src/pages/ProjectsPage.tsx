import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useData } from '../data/data-context'
import { toLocalISODate } from '../domain/date'
import { getProjectProgress, sortProjects } from '../domain/projects'
import { isTaskOpen, sortTasks } from '../domain/tasks'
import type { Project, Task } from '../domain/types'
import { ProjectFormDialog } from '../features/projects/ProjectFormDialog'
import { TaskFormDialog } from '../features/tasks/TaskFormDialog'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { PageHeader } from '../ui/PageHeader'
import styles from './Projects.module.css'
import pageStyles from './pages.module.css'

const BAR_CLASS: Record<Project['color'], string> = {
  violet: styles.barViolet!,
  green: styles.barGreen!,
  orange: styles.barOrange!,
  blue: styles.barBlue!,
}

interface ProjectDialogState {
  project?: Project
}

function ProjectCard({
  project,
  tasks,
  today,
  onAddTask,
}: {
  project: Project
  tasks: Task[]
  today: string
  onAddTask: (projectId: string) => void
}) {
  const progress = getProjectProgress(project.id, tasks)
  const openTasks = sortTasks(
    tasks.filter((task) => task.projectId === project.id && isTaskOpen(task)),
    today,
  )
  const archived = project.archivedAt !== null

  return (
    <article className={styles.card}>
      <div className={styles.cardTop}>
        <span className={`${styles.tile} ${styles[project.color]}`} aria-hidden="true">
          {project.name.slice(0, 1).toUpperCase()}
        </span>
        {archived && <Badge tone="warning">Archived</Badge>}
      </div>
      <h2 className={styles.cardTitle}>
        <Link to={`/projects/${project.id}`}>{project.name}</Link>
      </h2>
      {project.description && <p className={styles.description}>{project.description}</p>}
      <div>
        <div className={styles.progressLabel}>
          <span>Progress</span>
          <b>{progress.percent}%</b>
        </div>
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
      </div>
      <p className={styles.cardMeta}>
        {progress.open} open · {progress.completed} done
      </p>
      {openTasks[0] && (
        <p className={styles.nextUp}>
          <span>Next up</span>
          <b>{openTasks[0].title}</b>
        </p>
      )}
      <div className={styles.cardFooter}>
        {!archived ? (
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Add task to ${project.name}`}
            onClick={() => onAddTask(project.id)}
          >
            Add task
          </Button>
        ) : (
          <span />
        )}
        <Link to={`/projects/${project.id}`} className={styles.cardTitle}>
          <span className={styles.cardMeta}>Open project →</span>
        </Link>
      </div>
    </article>
  )
}

export function ProjectsPage() {
  const data = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const [projectDialog, setProjectDialog] = useState<ProjectDialogState | null>(null)
  const [taskDialog, setTaskDialog] = useState<{ projectId: string } | null>(null)
  const today = toLocalISODate()
  const newParam = searchParams.get('new')
  const handledNewRef = useRef(false)

  useEffect(() => {
    if (newParam !== '1') {
      handledNewRef.current = false
      return
    }
    if (handledNewRef.current) return
    handledNewRef.current = true
    setProjectDialog({})
  }, [newParam])

  function closeProjectDialog() {
    // Keep the deep link suppressed until the URL param actually clears.
    handledNewRef.current = true
    setProjectDialog(null)
    if (newParam) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('new')
          return next
        },
        { replace: true },
      )
    }
  }

  const sorted = sortProjects(data.projects)
  const active = sorted.filter((project) => project.archivedAt === null)
  const archived = sorted.filter((project) => project.archivedAt !== null)

  function addTask(projectId: string) {
    setTaskDialog({ projectId })
  }

  return (
    <>
      <PageHeader
        eyebrow="Big picture, small steps"
        title="Projects"
        description="Group related tasks under a lightweight project and see progress at a glance."
        actions={<Button onClick={() => setProjectDialog({})}>New project</Button>}
      />

      {data.projects.length === 0 ? (
        <section className={pageStyles.panel}>
          <EmptyState
            icon="projects"
            title="No projects yet"
            description="Create a project when a few tasks belong together. Keep it light and add the next step as you go."
            action={
              <Button variant="secondary" onClick={() => setProjectDialog({})}>
                Start your first project
              </Button>
            }
          />
        </section>
      ) : (
        <>
          {active.length > 0 ? (
            <ul className={styles.grid}>
              {active.map((project) => (
                <li key={project.id}>
                  <ProjectCard
                    project={project}
                    tasks={data.tasks}
                    today={today}
                    onAddTask={addTask}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>No active projects. Restore an archived project to continue.</p>
          )}

          {archived.length > 0 && (
            <>
              <h2 className={styles.sectionTitle}>Archived projects</h2>
              <ul className={styles.grid}>
                {archived.map((project) => (
                  <li key={project.id}>
                    <ProjectCard
                      project={project}
                      tasks={data.tasks}
                      today={today}
                      onAddTask={addTask}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {projectDialog && (
        <ProjectFormDialog
          project={projectDialog.project ?? null}
          onClose={closeProjectDialog}
        />
      )}
      {taskDialog && (
        <TaskFormDialog
          initialProjectId={taskDialog.projectId}
          onClose={() => setTaskDialog(null)}
        />
      )}
    </>
  )
}
