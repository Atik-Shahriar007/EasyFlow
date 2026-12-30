import type { Project, ProjectColor, Task } from './types'

export const PROJECT_COLORS: ProjectColor[] = ['violet', 'green', 'orange', 'blue']

export const PROJECT_COLOR_LABELS: Record<ProjectColor, string> = {
  violet: 'Violet',
  green: 'Green',
  orange: 'Orange',
  blue: 'Blue',
}

export function isProjectColor(value: string): value is ProjectColor {
  return (PROJECT_COLORS as string[]).includes(value)
}

export interface ProjectProgress {
  total: number
  completed: number
  open: number
  percent: number
}

export function getProjectProgress(projectId: string, tasks: Task[]): ProjectProgress {
  const projectTasks = tasks.filter((task) => task.projectId === projectId)
  const completed = projectTasks.filter((task) => task.completedAt !== null).length
  const total = projectTasks.length
  return {
    total,
    completed,
    open: total - completed,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  }
}

/** Case-insensitive duplicate-name check (optionally ignoring one project). */
export function isProjectNameTaken(
  projects: Project[],
  name: string,
  excludeId?: string,
): boolean {
  const normalised = name.trim().toLowerCase()
  return projects.some(
    (project) =>
      project.id !== excludeId && project.name.trim().toLowerCase() === normalised,
  )
}

/** Active projects first (alphabetical), archived projects last. */
export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    const aArchived = a.archivedAt !== null
    const bArchived = b.archivedAt !== null
    if (aArchived !== bArchived) return aArchived ? 1 : -1
    return a.name.localeCompare(b.name)
  })
}

/** Case-insensitive search over project names and descriptions. */
export function searchProjects(projects: Project[], query: string): Project[] {
  const normalised = query.trim().toLowerCase()
  if (!normalised) return projects
  return projects.filter((project) =>
    `${project.name} ${project.description}`.toLowerCase().includes(normalised),
  )
}
