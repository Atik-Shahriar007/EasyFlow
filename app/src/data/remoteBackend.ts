import type { SupabaseClient } from '@supabase/supabase-js'
import type { BackupLists, FocusSession, Note, Project, Task } from '../domain/types'
import {
  focusSessionFromRow,
  focusSessionToInsertRow,
  noteFromRow,
  noteToInsertRow,
  noteToUpdateRow,
  projectFromRow,
  projectToInsertRow,
  projectToUpdateRow,
  taskFromRow,
  taskToInsertRow,
  taskToUpdateRow,
  type FocusSessionRow,
  type NoteRow,
  type ProjectRow,
  type TaskRow,
} from './mappers'

export class BackendError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackendError'
  }
}

export interface WorkspaceBackend {
  fetchWorkspace(userId: string): Promise<BackupLists>
  insertTask(userId: string, task: Task): Promise<void>
  updateTask(task: Task): Promise<void>
  deleteTask(taskId: string): Promise<void>
  completeTask(taskId: string, successorId: string | null, today: string): Promise<void>
  insertNote(userId: string, note: Note): Promise<void>
  updateNote(note: Note): Promise<void>
  deleteNote(noteId: string): Promise<void>
  insertProject(userId: string, project: Project): Promise<void>
  updateProject(project: Project): Promise<void>
  deleteProject(projectId: string): Promise<void>
  insertFocusSession(userId: string, session: FocusSession): Promise<void>
  replaceWorkspace(lists: BackupLists): Promise<void>
}

function fail(action: string, error: { message?: string } | null): never {
  throw new BackendError(error?.message ? `${action}: ${error.message}` : action)
}

export function createSupabaseBackend(client: SupabaseClient): WorkspaceBackend {
  return {
    async fetchWorkspace(userId) {
      const [tasksResult, notesResult, projectsResult, sessionsResult] = await Promise.all([
        client.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
        client.from('notes').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
        client.from('projects').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
        client.from('focus_sessions').select('*').eq('user_id', userId).order('started_at', { ascending: true }),
      ])
      if (tasksResult.error) fail('Could not load tasks', tasksResult.error)
      if (notesResult.error) fail('Could not load notes', notesResult.error)
      if (projectsResult.error) fail('Could not load projects', projectsResult.error)
      if (sessionsResult.error) fail('Could not load focus sessions', sessionsResult.error)
      return {
        tasks: ((tasksResult.data ?? []) as TaskRow[]).map(taskFromRow),
        notes: ((notesResult.data ?? []) as NoteRow[]).map(noteFromRow),
        projects: ((projectsResult.data ?? []) as ProjectRow[]).map(projectFromRow),
        focusSessions: ((sessionsResult.data ?? []) as FocusSessionRow[]).map(focusSessionFromRow),
      }
    },

    async insertTask(userId, task) {
      const { error } = await client.from('tasks').insert(taskToInsertRow(task, userId))
      if (error) fail('Could not save task', error)
    },

    async updateTask(task) {
      const { error } = await client.from('tasks').update(taskToUpdateRow(task)).eq('id', task.id)
      if (error) fail('Could not update task', error)
    },

    async deleteTask(taskId) {
      const { error } = await client.from('tasks').delete().eq('id', taskId)
      if (error) fail('Could not delete task', error)
    },

    async completeTask(taskId, successorId, today) {
      const { error } = await client.rpc('complete_task', {
        p_task_id: taskId,
        p_successor_id: successorId,
        p_today: today,
      })
      if (error) fail('Could not complete task', error)
    },

    async insertNote(userId, note) {
      const { error } = await client.from('notes').insert(noteToInsertRow(note, userId))
      if (error) fail('Could not save note', error)
    },

    async updateNote(note) {
      const { error } = await client.from('notes').update(noteToUpdateRow(note)).eq('id', note.id)
      if (error) fail('Could not update note', error)
    },

    async deleteNote(noteId) {
      const { error } = await client.from('notes').delete().eq('id', noteId)
      if (error) fail('Could not delete note', error)
    },

    async insertProject(userId, project) {
      const { error } = await client
        .from('projects')
        .insert(projectToInsertRow(project, userId))
      if (error) fail('Could not save project', error)
    },

    async updateProject(project) {
      const { error } = await client
        .from('projects')
        .update(projectToUpdateRow(project))
        .eq('id', project.id)
      if (error) fail('Could not update project', error)
    },

    async deleteProject(projectId) {
      const { error } = await client.from('projects').delete().eq('id', projectId)
      if (error) fail('Could not delete project', error)
    },

    async insertFocusSession(userId, session) {
      const { error } = await client
        .from('focus_sessions')
        .insert(focusSessionToInsertRow(session, userId))
      if (error) fail('Could not save focus session', error)
    },

    async replaceWorkspace(lists) {
      const { error } = await client.rpc('replace_workspace', { p_payload: lists })
      if (error) fail('Could not replace workspace', error)
    },
  }
}
