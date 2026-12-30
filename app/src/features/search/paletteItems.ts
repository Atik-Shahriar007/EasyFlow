import type { IconName } from '../../ui/Icon'
import { filterNotes } from '../../domain/notes'
import { searchProjects, sortProjects } from '../../domain/projects'
import { searchTasks, sortTasks } from '../../domain/tasks'
import type { BackupLists } from '../../domain/types'

export type PaletteAction =
  | 'new-task'
  | 'new-note'
  | 'new-project'
  | 'go-today'
  | 'go-tasks'
  | 'go-notes'
  | 'go-projects'
  | 'go-priority'
  | 'go-focus'
  | 'go-settings'
  | 'shortcuts'

export type PaletteItemKind = 'action' | 'task' | 'note' | 'project'

export interface PaletteItem {
  id: string
  kind: PaletteItemKind
  label: string
  detail?: string
  icon: IconName
  action?: PaletteAction
  taskId?: string
  noteId?: string
  projectId?: string
}

export interface PaletteGroup {
  id: string
  label: string
  items: PaletteItem[]
}

interface ActionDefinition {
  id: PaletteAction
  label: string
  icon: IconName
  keywords: string
}

const ACTIONS: ActionDefinition[] = [
  { id: 'new-task', label: 'New task', icon: 'plus', keywords: 'add create capture task' },
  { id: 'new-note', label: 'New note', icon: 'notes', keywords: 'add create capture note' },
  { id: 'new-project', label: 'New project', icon: 'projects', keywords: 'add create project' },
  { id: 'go-today', label: 'Go to Today', icon: 'today', keywords: 'home daily plan' },
  { id: 'go-tasks', label: 'Go to Tasks', icon: 'tasks', keywords: 'list' },
  { id: 'go-notes', label: 'Go to Notes', icon: 'notes', keywords: 'list' },
  { id: 'go-projects', label: 'Go to Projects', icon: 'projects', keywords: 'list' },
  { id: 'go-priority', label: 'Go to Priority', icon: 'priority', keywords: 'matrix important urgent' },
  { id: 'go-focus', label: 'Go to Focus', icon: 'focus', keywords: 'timer' },
  { id: 'go-settings', label: 'Go to Settings', icon: 'settings', keywords: 'account backup export import data' },
  { id: 'shortcuts', label: 'Keyboard shortcuts', icon: 'help', keywords: 'help keys' },
]

export function buildPaletteGroups(
  data: Pick<BackupLists, 'tasks' | 'notes' | 'projects'>,
  query: string,
  today: string,
): PaletteGroup[] {
  const normalised = query.trim().toLowerCase()
  const groups: PaletteGroup[] = []

  const matchingActions = ACTIONS.filter(
    (action) =>
      !normalised ||
      action.label.toLowerCase().includes(normalised) ||
      action.keywords.includes(normalised),
  ).map<PaletteItem>((action) => ({
    id: `action-${action.id}`,
    kind: 'action',
    label: action.label,
    icon: action.icon,
    action: action.id,
  }))

  if (matchingActions.length > 0) {
    groups.push({ id: 'actions', label: 'Quick actions', items: matchingActions })
  }

  if (!normalised) return groups

  const projectNames = new Map(data.projects.map((project) => [project.id, project.name]))
  const matchingTasks = sortTasks(
    searchTasks(data.tasks, normalised, data.projects),
    today,
  )
    .slice(0, 5)
    .map<PaletteItem>((task) => {
      const projectName = task.projectId ? projectNames.get(task.projectId) : undefined
      return {
        id: `task-${task.id}`,
        kind: 'task',
        label: task.title,
        detail: projectName ?? (task.completedAt ? 'Completed task' : 'Task'),
        icon: 'tasks',
        taskId: task.id,
      }
    })

  if (matchingTasks.length > 0) {
    groups.push({ id: 'tasks', label: 'Tasks', items: matchingTasks })
  }

  const matchingNotes = filterNotes(data.notes, { query: normalised })
    .slice(0, 5)
    .map<PaletteItem>((note) => ({
      id: `note-${note.id}`,
      kind: 'note',
      label: note.title,
      detail: note.tag,
      icon: 'notes',
      noteId: note.id,
    }))

  if (matchingNotes.length > 0) {
    groups.push({ id: 'notes', label: 'Notes', items: matchingNotes })
  }

  const matchingProjects = searchProjects(sortProjects(data.projects), normalised)
    .slice(0, 5)
    .map<PaletteItem>((project) => ({
      id: `project-${project.id}`,
      kind: 'project',
      label: project.name,
      detail: project.description || 'Project',
      icon: 'projects',
      projectId: project.id,
    }))

  if (matchingProjects.length > 0) {
    groups.push({ id: 'projects', label: 'Projects', items: matchingProjects })
  }

  return groups
}
