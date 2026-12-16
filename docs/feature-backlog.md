# EasyFlow prototype feature backlog

This backlog captures practical improvements to test after the first prototype. It is ordered by the friction each change removes, not by implementation complexity.

## Next to build

| Priority | Improvement | User value | Prototype acceptance check |
|---|---|---|---|
| 1 | Edit existing tasks | Correct a title, due date, priority, or project without deleting and recreating a task. | An edited task is reflected in the task list and remains after refresh. |
| 2 | Project-scoped task creation | Keep the task connected to the project from which it was created. | Adding a task from a project card assigns that project automatically. |
| 3 | Keyboard shortcuts | Make quick capture and search faster for keyboard users. | Shortcuts work outside text fields and are documented in the UI. |
| 4 | Global search | **Done:** find tasks, notes, and projects from one entry point; results show item type and open the corresponding section. |
| 5 | Local data export/import | **Done:** export a versioned JSON backup; import validates its shape and asks before replacing browser-local data. |
| 6 | Overdue visibility | **Done:** open overdue tasks are highlighted and can be filtered without relying on notifications. |
| 7 | Recurring task concept | **Done:** weekly and monthly schedules create the next dated task on completion; no background reminder is implied. |
| 8 | Notes organization | **Done:** filter by note type, sort by title, and move edited notes to the top of the recent list. |
| 9 | Accessibility review | Validate keyboard reachability, focus order, reduced-motion behavior, contrast, and assistive-technology output with users. | Core flows can be completed without a pointer and feedback is captured across target devices. |

## Later research questions

- Do users need a calendar view, or is a well-designed due-date list enough?
- Which recurring schedules matter for students and professionals?
- Should attachments be stored locally, in a private account, or remain links?
- Is a freehand sketch pad sufficient, or do users need structured diagram shapes?
- Do people want notification delivery, and which channels can they trust?
- Do the mobile navigation and dense task rows remain usable across supported browsers and viewport widths?

## Keep out of prototype scope

Do not imply cloud synchronization, reliable offline reminders, account security, upload persistence, collaboration permissions, or AI planning until those systems are implemented and tested. Prototype interactions should clearly label temporary or local-only behavior.
