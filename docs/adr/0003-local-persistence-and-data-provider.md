# ADR 0003 — Local persistence, validation and corruption recovery

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

Phases 0–2 run without external accounts. The production app needs durable local
storage, strict validation, safe backups, and a data boundary that can be replaced by
Supabase in Phase 3 without rewriting screens.

## Decisions

### Local envelope

- All local data lives under one `localStorage` key (`easyflow:data`) as a versioned
  envelope: `{ version: 1, tasks, notes, projects }`.
- Tasks, notes, and projects are validated with the same Zod schemas used by backup
  import (`domain/backup.ts`), plus semantic checks: unique ids, no dangling project
  references, no orphaned recurrence links.
- `localStore.ts` owns loading, validation, schema-version migration hooks, saving, and
  corruption recovery. Future local schema versions register a migration function keyed
  by the version they upgrade from; a stored envelope written by a newer version is never
  overwritten.
- **Corruption policy:** if stored data cannot be parsed or validated, the raw value is
  copied to a recovery key (`easyflow:corrupt:<timestamp>`), the app starts with an empty
  workspace, and a dismissible warning tells the user a recovery copy was kept. The app
  never white-screens on bad local data and never silently discards the original value.

### Save failures

- Saving happens after each state change through an effect. If `setItem` fails (quota,
  blocked storage, private mode), the in-memory workspace keeps working, the top bar
  shows **Not saving**, and Settings explains the error. Failures are surfaced, never
  hidden.

### Reactive data provider

- `DataProvider` exposes workspace collections plus semantic actions (`createTask`,
  `updateTask`, `toggleTaskComplete`, `deleteTask`/`restoreTask`, note/project actions,
  `replaceAll`). Components do not touch `localStorage` directly.
- In Phase 3, the same context contract can be backed by a remote adapter and TanStack
  Query; the local store can remain as an offline read cache. This keeps UI components
  independent of the persistence backend.
- Recurring task completion spawns the next occurrence at most once per source task using
  the `repeatsFrom` link (the same idempotency column planned for the server RPC).
- Undo for deletions is implemented by restoring the removed record from the toast
  action; project deletion unlinks tasks (kept) and is confirmed with a dialog.
- `replacesAll` (backup import / erase workspace) replaces the complete validated data set
  and triggers a normal save.

### Backups

- Backup format version 2 adds the production task model (`plannedFor`, `isImportant`,
  `urgencyOverride`, `repeatRule`, `repeatsFrom`, `estimateMinutes`, timestamps).
- Version 1 prototype backups are migrated on import, including project-name → id mapping,
  priority/quadrant → importance/urgency override, recurrence mapping, and timestamps.
- Import requires explicit confirmation after validation; invalid files show an error
  toast and leave existing data untouched. Export triggers a downloaded versioned JSON
  file.

## Known local-mode limits (resolved or superseded in Phase 3)

- Data is per browser profile/device; no sync between tabs, browsers, or devices.
- No accounts or recovery beyond exporting a backup file.
- Attachments/sketch are excluded; reminders are in-app due/overdue visibility only.

## Consequences

- Phases 0–2 deliver a complete, tested local application with honest status indicators.
- Phase 3 replaces the storage boundary rather than the screens.
