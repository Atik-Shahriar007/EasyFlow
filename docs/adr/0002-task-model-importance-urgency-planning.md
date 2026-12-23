# ADR 0002 — Task classification, planning and time model

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

The prototype mixed a `priority` label (Low/Medium/High) with a `quadrant` field that the
UI could not edit. Its "priority" and "importance" were conflated, and urgent tasks could
not be classified reliably. Planning also needs a distinction between a deadline and the
day a user intends to work on a task. Recurring tasks must not create duplicates on
double-submit or across devices, and focus-time tracking must stay simple.

## Decisions

### Importance and urgency are independent

- `is_important boolean not null default false` — set explicitly by the user.
- `due_date date null` — the deadline.
- `urgency_override boolean null` — `null` means automatic; `true`/`false` is a manual
  adjustment.
- **Effective urgency** is computed in a pure domain module:

  ```
  isUrgent(task, today):
    if urgency_override !== null → urgency_override
    if completed → false
    if no due_date → false
    return due_date <= today + 1   // overdue, due today, or due tomorrow
  ```

- The 2×2 matrix is derived, never stored:

  | | Urgent | Not urgent |
  |---|---|---|
  | **Important** | Do first | Schedule |
  | **Not important** | Quick wins | Later |

- The old `priority` enum is removed to avoid two competing importance fields. Prototype
  backups migrate: `High` → important; `Medium`/`Low` → not important; stored quadrant →
  urgency override where meaningful.
- Default task ordering (open tasks) follows quadrant rank: Do first → Quick wins →
  Schedule → Later, then due date. Completed tasks mirror the prototype's open sorting
  rule (due date) with completed items last. Exact ordering is tested in the domain module.

### Deadlines vs planned days

- `due_date date null` — when work is due (drives urgency).
- `planned_for date null` — the calendar day a user intends to work on the task
  (drives the Today plan, **never** urgency).
- Task details: optional `details text` field.
- **Today view** = open tasks with `planned_for = today` **or** `due_date <= today`.
- **Next 7 days** agenda groups upcoming tasks by `due_date`/`planned_for`.
- All date-only values are SQL `DATE` and local calendar dates in the client; timestamps
  (`created_at`, `updated_at`, `completed_at`) are `timestamptz`. "Today" is computed from
  the user's local timezone; `profiles.timezone` is stored for future reminders and stats.

### Recurring tasks

- `repeat_rule` ∈ `none | weekly | monthly` for v1.
- Completing a recurring task creates the next occurrence based on the current due date
  (month-end clamping, e.g. Jan 31 → Feb 28) and the successor carries the repeat rule.
  Inside the app, "stop repeating" clears the rule; "skip next" advances the next
  occurrence without marking the task complete.
- On the server, marking a task complete and spawning its next occurrence happen in one
  transactional RPC (`complete_task`). The RPC is idempotent (the spawned successor is
  linked via `repeats_from`, with a unique index), so retries, double-submits, and
  concurrent tabs cannot duplicate occurrences.
- Editing a single occurrence is the default; series-wide editing is not in v1.

### Focus and estimates

- `estimate_minutes integer null` on tasks (optional, user-entered).
- `focus_sessions(id, user_id, task_id nullable, started_at, ended_at, duration_seconds)`
  logged by the Focus room; today's focus time and actual-vs-estimate display come from
  these records. The timer is task-bound and page-local; it does not claim background
  delivery.

### Deliberately excluded from v1

Habit tracking, time blocking/time slots, full calendar grid, analytics dashboard,
customizable dashboards, task templates, attachments, sketch pad, collaboration, AI,
calendar-provider sync, offline writes, native apps.

## Consequences

- Every task a user creates appears in the correct matrix quadrant automatically and can
  be reclassified with one control.
- Daily/weekly planning requires no new entity; it is a view over task dates.
- Backup format bumps to `version: 2` with an explicit migration from version 1.
- Pure domain rules are unit-tested (month-end, urgency boundary, Today merge rules).
