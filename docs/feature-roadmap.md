# EasyFlow feature roadmap

This roadmap separates interface exploration from production commitments. Later phases depend on prototype feedback, technical choices, and user research.

## Stage 0 — Product prototype

**Goal:** validate the core layout and the capture-to-review flow before implementing accounts or a backend.

- Dashboard with today's focus and a compact overview.
- Task capture, completion, due dates, priority, and filters.
- Notes with a simple editor and search.
- Lightweight projects and an urgency/importance view.
- Focus timer and attachment/sketch interaction concepts.
- Browser-local sample data with resettable demo state.

**Exit checks:** a first-time tester can create and complete a task, save a note, locate a due item, and identify the next action without coaching. Record confusing labels and steps before planning production work.

## Stage 1 — Personal-use MVP

**Goal:** deliver dependable task and note management for one user across sessions.

- Create, edit, complete, delete, and search tasks and notes.
- Projects, labels, due dates, priorities, and a small set of reminder options.
- Responsive web application with accessible keyboard and screen-reader patterns.
- Secure account and storage design, data export, and deletion.
- Clear empty, loading, offline, error, and permission states.

**Exit checks:** data survives refresh and account re-login; users can export and delete their data; reminder behavior and time-zone handling are tested; automated tests cover core creation and editing flows.

## Stage 2 — Daily workflow depth

**Goal:** improve follow-through without making the app feel like a project-management suite.

- Recurring tasks and reusable templates.
- Calendar view or calendar integration, chosen after user research.
- Better attachment handling for images and documents, with limits and privacy details.
- Simple drawing canvas for diagrams linked to a note or project.
- Optional widgets and notification controls.

**Exit checks:** each added workflow has a clear opt-in path, measurable user value, and documented storage and permission behavior.

## Stage 3 — Optional collaboration

**Goal:** support shared work only if research confirms a need beyond personal planning.

- Shared projects with explicit roles and access controls.
- Activity history, ownership, and conflict handling.
- Optional comments or handoff notes.

**Exit checks:** collaboration is isolated from personal content by default, permission boundaries are tested, and users can leave or export shared work safely.

## Prioritization rules

1. Fix capture, retrieval, and reliability issues before adding more modules.
2. Prefer one small, complete workflow over several decorative screens.
3. Treat notifications, media storage, synchronization, and sharing as separate product and engineering decisions.
4. Promote a roadmap item only when usability feedback or a documented requirement supports it.
