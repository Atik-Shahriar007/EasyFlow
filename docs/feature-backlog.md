# EasyFlow prototype feature backlog

This backlog captures practical improvements to test after the first prototype. It is ordered by the friction each change removes, not by implementation complexity.

## Next to build

| Priority | Improvement | User value | Prototype acceptance check |
|---|---|---|---|
| 1 | Edit existing tasks | Correct a title, due date, priority, or project without deleting and recreating a task. | An edited task is reflected in the task list and remains after refresh. |
| 2 | Project-scoped task creation | Keep the task connected to the project from which it was created. | Adding a task from a project card assigns that project automatically. |
| 3 | Keyboard shortcuts | Make quick capture and search faster for keyboard users. | Shortcuts work outside text fields and are documented in the UI. |
| 4 | Global search | Find tasks, notes, and projects from one entry point. | Results show the matching item type and open the corresponding section. |
| 5 | Local data export/import | Let prototype reviewers keep or restore their browser-local demo data. | Export creates a JSON file; import validates the file before replacing data. |
| 6 | Overdue visibility | Make missed due dates visible without requiring a separate reminder system. | Overdue tasks are labeled and can be filtered. |
| 7 | Recurring task concept | Explore weekly routines without promising background notifications. | Completing a weekly task offers or creates the next dated instance. |
| 8 | Notes organization | Narrow a notes list by type and sort by recent edits. | Filters and sorting work with the existing local notes. |

## Later research questions

- Do users need a calendar view, or is a well-designed due-date list enough?
- Which recurring schedules matter for students and professionals?
- Should attachments be stored locally, in a private account, or remain links?
- Is a freehand sketch pad sufficient, or do users need structured diagram shapes?
- Do people want notification delivery, and which channels can they trust?

## Keep out of prototype scope

Do not imply cloud synchronization, reliable offline reminders, account security, upload persistence, collaboration permissions, or AI planning until those systems are implemented and tested. Prototype interactions should clearly label temporary or local-only behavior.
