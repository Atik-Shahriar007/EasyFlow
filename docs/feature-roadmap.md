# EasyFlow feature roadmap

This roadmap separates the interaction prototype from production commitments. Later phases depend on user feedback and technical decisions.

## Stage 0 — Concept prototype

**Goal:** validate capture, retrieval, and daily review before adding accounts or a backend.

The prototype demonstrates a dashboard, task capture and completion, overdue review, lightweight projects, notes, a priority matrix, a focus timer, and temporary attachment/sketch controls. Next improvements should make editing, keyboard use, search, and local data portability clearer.

**Exit checks:** a first-time tester can create and complete a task, save and find a note, identify an important task, and explain where a project idea belongs without coaching. Record confusing labels and steps before selecting MVP scope.

## Stage 1 — Personal-use MVP

**Goal:** deliver dependable task and note management for one user across sessions.

The MVP should support create, edit, complete, delete, and search for tasks and notes. Projects, labels, due dates, priorities, and a small set of opt-in reminder choices should stay simple. A responsive interface should work with keyboard and assistive technology. The data design should include account recovery, export, deletion, and clear offline/error states.

**Exit checks:** data survives refresh and re-login; users can export and delete data; time zones and reminder behavior are tested; automated tests cover core creation and editing flows.

## Stage 2 — Daily workflow depth

**Goal:** improve follow-through without making EasyFlow feel like a project-management suite.

Recurring weekly and monthly tasks are now demonstrated locally. Other candidates include templates, a calendar view or integration, persistent image/document attachments, a simple saved diagram canvas, and notification controls. Each item should be tested for user value, storage needs, permission behavior, and cost before implementation.

## Stage 3 — Optional collaboration

**Goal:** support shared work only if research confirms a need beyond personal planning.

Potential work includes shared projects, explicit roles, activity history, conflict handling, and comments. Personal content should remain private by default, and leaving or exporting shared work should be supported.

## Prioritization rules

1. Fix capture, retrieval, and reliability before adding modules.
2. Prefer one complete workflow over several decorative screens.
3. Treat notifications, synchronization, media storage, and collaboration as separate product decisions.
4. Promote a roadmap item only when research or a documented requirement supports it.
