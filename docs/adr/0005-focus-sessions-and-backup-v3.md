# ADR 0005 — Focus sessions, estimates, weekly stats and backup format v3

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Phase 5 adds a task-bound focus timer, session logging, estimate-vs-actual time, real
weekly stats, and easier recurrence controls. Completed focus time is valuable personal
data, so it must persist locally and in the cloud, be protected per user, and be included
in backups and account export.

## Decisions

### Focus session model

- `FocusSession`: `id, taskId (nullable), startedAt, endedAt, durationSeconds, createdAt,
  updatedAt`. Only completed or explicitly saved sessions are logged; durations are
  whole seconds (1 second to 24 hours).
- The timer is page-local and honest about it: it runs while the Focus page stays open;
  navigating away discards an unfinished session. Pause time is excluded from the logged
  duration. The countdown uses timestamp deltas rather than accumulating interval ticks,
  so background throttling does not drift the remaining time.
- For UI simplicity, a completed timer logs the full preset duration; an early-ended
  session logs the rounded active elapsed time.
- Task deletion unlinks sessions (`taskId = null`) rather than deleting history: Postgres
  `ON DELETE SET NULL`, mirrored optimistically in local and cloud providers.
- Focus sessions are not individually edited or deleted in v1; erasing the workspace or
  deleting the account removes them.

### Statistics

- Pure functions in `domain/stats.ts` compute focus totals by local calendar day and by
  Monday–Sunday week (using the session's local end date), focus totals per task, weekly
  completed task counts, and compact duration formatting.
- The Today page shows real weekly stats (completed this week, focus this week, focus
  today) computed from stored records — no static/demo values.
- Task rows show actual-vs-estimate time when both exist (e.g. `25 min of 30 min
  focused`), falling back to estimate-only or actual-only chips.
- The Focus page lists today's sessions and supports optional task binding, presets
  (25 min focus, 5 min short break, 15 min long break), pause/resume, save-and-end, and
  task selection locked while a session is active.

### Persistence and portability

- **Local envelope version 2:** adds `focusSessions`. The local-store migration registry
  (introduced in ADR 0003) now has a real version 1 → 2 migration that adds an empty
  `focusSessions` list; existing local workspaces upgrade on load and are saved as v2.
- **Backup format version 3:** includes `focusSessions`. Parsing migrates v1 (prototype)
  and v2 backups by adding an empty focus session list; v3 validates sessions with the
  same strict Zod approach and semantic checks (unique ids, task references must exist).
- **Cloud:** `focus_sessions` was already created with RLS in the initial migration. New
  `focusSessions` are inserted with the user's normal RLS insert policy. A second
  migration recreates `replace_workspace` to insert backup focus sessions transactionally
  after tasks (and treat a missing `focusSessions` field as empty for old clients).
- Remote fetch loads all four collections; cloud provider logs sessions optimistically
  with rollback/error toast like other mutations. `replaceAll` (import/erase) includes
  sessions.

### Recurrence quick controls

- New `setTaskRepeatRule` data action (local + cloud) powers a "Stop repeating" item in
  the task menu alongside "Skip to next occurrence"; the weekly/monthly schedule remains
  editable in the task form.
- Cloud completion still goes through the idempotent `complete_task` RPC; the RPC reads
  the current row, so stopping or changing repetition before completing is immediately
  respected.
- Live RLS verification now also covers focus session isolation and v3 workspace
  replacement payloads with sessions.

## Trade-offs

- Logging a full preset on natural completion is simpler than measuring interval jitter
  and avoids off-by-one display weirdness; early save uses rounded active seconds.
- Attaching sessions to the local end date is simple and timezone-safe for personal use;
  sessions spanning midnight count on the finishing day.
- Backup v3 remains JSON and backwards-compatible; older app versions cannot read v3
  files, which is expected for an export format.
- Task deletion unlinks sessions instead of relabelling; history keeps total focus time
  even when tasks are deleted.

## Verification

- Unit tests: focus session mapping, backup v3 round-trip and v2/v1 migration, local-store
  v1→v2 migration, provider focus actions and rollback, task unlink on delete, weekly
  stats boundaries, duration formatting.
- Playwright journeys (with a controlled clock): completed task-bound session logging,
  pause excluding paused time, early save, preset selection, persistence across reload,
  estimate-vs-actual chip, weekly stats on Today, and Stop repeating from the menu.
- Live Supabase checks: migration applied; `verify:rls` 10/10 including focus sessions and
  v3 `replace_workspace`.
