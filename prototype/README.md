# EasyFlow prototype

This folder contains a React and Vite concept prototype. Use it to review navigation and daily planning workflows; do not use it as a secure place for personal data.

## Run locally

```bash
npm install
npm run dev
```

For a reverse-proxy preview only, set `EASYFLOW_PREVIEW_HOST` to that exact forwarded hostname; Vite will allow that host without opening the allowlist broadly.

Run `npm test` for the dependency-free date and task ordering checks. For a production bundle check, run `npm run build`. To serve that bundle locally, run `npm run preview`.

## Screens and interactions

- **Home:** today's focus, progress, quick task capture, recent notes, and projects.
- **Tasks:** create, edit, complete, remove, filter, prioritize, and repeat tasks weekly or monthly. Overdue tasks have a dedicated filter and date treatment. Select a task title in the task list to edit it.
- **Notes:** create, edit, search, and remove quick notes and project ideas. Filter by note type, sort by title, and see edited notes move to the top. Global search also matches notes, tasks, and projects; choosing a note carries the query into its filtered Notes view.
- **Projects:** group related tasks and ideas in lightweight cards. Adding a task from a project card assigns that project automatically.
- **Priority:** review open tasks in an urgency/importance matrix.
- **Focus:** run a simple timer and select a task to focus on.

The note editor offers a temporary image, video, or audio file picker and a small freehand sketch pad. Neither media nor drawings are saved. The sketch pad is not a full diagram editor.

## Keyboard shortcuts

Press `N` to open quick task capture and `/` to open search. Press `Escape` to close search. Shortcuts are ignored while typing in a field.
Shortcuts are optional; visible controls remain available for the same actions.
When a dialog opens, keyboard focus stays inside it and returns to the opener when closed.
The interface also respects the operating system reduced-motion preference.

## Demo data and privacy

Tasks, notes, and projects are stored in the browser's `localStorage` on this device and browser profile. Data does not sync to an account or server. Use Export data to download a versioned JSON backup, or Import data to validate and restore one after confirmation. Do not enter confidential or sensitive information. The reset control restores the example data after confirmation.

## Prototype boundaries

- Reminder controls are explanatory interface concepts. There are no scheduled, push, or background notifications.
- The focus timer runs only while the page is open.
- Attachments and drawings are temporary editor interactions and are not uploaded or persisted.
- There is no authentication, backend, multi-device sync, analytics, or collaboration.
- Accessibility and responsive behavior need validation with users and assistive technology before production.
- Keyboard focus styles and reduced-motion handling are included; contrast, screen-reader output, and touch usability still need validation before production.

See the [prototype polish log](../docs/prototype-polish-log.md) for incremental accessibility and visual refinements.

## Review checklist

Try adding and completing a task, writing and reopening a note, grouping work under a project, and finding a priority. Note any confusing labels or extra steps. The prototype is intended to support feedback on these flows before production implementation begins.
Dialog forms place initial keyboard focus in the first entry field.
