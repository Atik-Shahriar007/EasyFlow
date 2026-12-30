import { z } from 'zod'
import {
  assertValidLists,
  focusSessionSchema,
  noteSchema,
  projectSchema,
  taskSchema,
} from '../domain/backup'
import type { BackupLists } from '../domain/types'

export const DATA_KEY = 'easyflow:data'
export const CORRUPT_KEY_PREFIX = 'easyflow:corrupt:'
export const LOCAL_SCHEMA_VERSION = 2

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function emptyData(): BackupLists {
  return { tasks: [], notes: [], projects: [], focusSessions: [] }
}

const localEnvelopeSchema = z.object({
  version: z.literal(LOCAL_SCHEMA_VERSION),
  tasks: z.array(taskSchema),
  notes: z.array(noteSchema),
  projects: z.array(projectSchema),
  focusSessions: z.array(focusSessionSchema),
})

export type LoadStatus = 'ok' | 'empty' | 'migrated' | 'recovered' | 'unavailable'

export interface LoadResult {
  data: BackupLists
  status: LoadStatus
  warning: string | null
}

export interface SaveResult {
  ok: boolean
  error: string | null
}

/**
 * Future local-schema migrations are registered here, keyed by the version they
 * upgrade from. Version 1 is the first production local schema.
 */
const migrations: Record<number, (value: Record<string, unknown>) => Record<string, unknown>> = {
  // Version 1 stored tasks, notes, and projects; version 2 adds focus sessions.
  1: (value) => ({ ...value, version: 2, focusSessions: [] }),
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage
  } catch {
    return null
  }
  return null
}

function unavailable(): LoadResult {
  return {
    data: emptyData(),
    status: 'unavailable',
    warning:
      'Local storage is unavailable in this browser, so changes will only last until this tab closes.',
  }
}

function keepCorruptCopy(storage: StorageLike, raw: string): void {
  try {
    storage.setItem(`${CORRUPT_KEY_PREFIX}${Date.now()}`, raw)
  } catch {
    // Keep the recovery copy only when storage allows it.
  }
}

function parseStoredData(raw: string): { data: BackupLists; migrated: boolean } {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new Error('Stored data is not valid JSON.')
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Stored data is not a valid envelope.')
  }
  const record = value as Record<string, unknown>
  const originalVersion = record.version
  if (typeof originalVersion !== 'number' || !Number.isInteger(originalVersion) || originalVersion < 1) {
    throw new Error('Stored data has no valid schema version.')
  }
  if (originalVersion > LOCAL_SCHEMA_VERSION) {
    throw new Error('Stored data was written by a newer version of EasyFlow.')
  }

  let current = record
  let version = originalVersion
  while (version < LOCAL_SCHEMA_VERSION) {
    const migrate = migrations[version]
    if (!migrate) throw new Error('No migration path for stored data.')
    current = migrate(current)
    const nextVersion = current.version
    if (typeof nextVersion !== 'number' || nextVersion <= version) {
      throw new Error('Stored data migration did not advance the version.')
    }
    version = nextVersion
  }

  const parsed = localEnvelopeSchema.safeParse(current)
  if (!parsed.success) {
    throw new Error('Stored data failed validation.')
  }
  const data: BackupLists = {
    tasks: parsed.data.tasks,
    notes: parsed.data.notes,
    projects: parsed.data.projects,
    focusSessions: parsed.data.focusSessions,
  }
  assertValidLists(data)
  return { data, migrated: originalVersion !== LOCAL_SCHEMA_VERSION }
}

export function loadLocalData(storage: StorageLike | null = getBrowserStorage()): LoadResult {
  if (!storage) return unavailable()

  let raw: string | null
  try {
    raw = storage.getItem(DATA_KEY)
  } catch {
    return unavailable()
  }
  if (raw === null) {
    return { data: emptyData(), status: 'empty', warning: null }
  }

  try {
    const parsed = parseStoredData(raw)
    return {
      data: parsed.data,
      status: parsed.migrated ? 'migrated' : 'ok',
      warning: null,
    }
  } catch {
    keepCorruptCopy(storage, raw)
    return {
      data: emptyData(),
      status: 'recovered',
      warning:
        'Saved data could not be read, so EasyFlow started with an empty workspace. A recovery copy of the unreadable data was kept in this browser.',
    }
  }
}

export function saveLocalData(
  data: BackupLists,
  storage: StorageLike | null = getBrowserStorage(),
): SaveResult {
  if (!storage) {
    return { ok: false, error: 'Local storage is unavailable in this browser.' }
  }
  try {
    const envelope = {
      version: LOCAL_SCHEMA_VERSION,
      tasks: data.tasks,
      notes: data.notes,
      projects: data.projects,
      focusSessions: data.focusSessions,
    }
    storage.setItem(DATA_KEY, JSON.stringify(envelope))
    return { ok: true, error: null }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error && error.message
          ? error.message
          : 'Could not save changes to local storage.',
    }
  }
}
