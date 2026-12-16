# EasyFlow prototype

This folder contains a front-end concept prototype for EasyFlow. It is meant for interaction and layout feedback, not for storing real personal data.

## Run locally

```bash
npm install
npm run dev
```

For a static build check:

```bash
npm run build
npm run preview
```

## Prototype screens

- **Home:** today's focus, overdue work, progress, and quick capture.
- **Tasks:** create, complete, filter, and prioritize tasks.
- **Notes:** create and edit quick notes and ideas.
- **Projects:** group a few tasks and ideas into lightweight project cards.
- **Priority:** review tasks using an urgency/importance matrix.
- **Focus:** run a simple focus timer.

The note editor includes a temporary media file picker and a small freehand sketch pad. Selected files and drawn marks stay in the open editor only; they are not uploaded or saved. The sketch pad is an interaction concept, not a full diagram editor.

## Demo data and privacy

The prototype stores its sample tasks and notes in the browser's `localStorage`. Data remains on the current browser profile and is not synced to an account or server. Do not enter confidential or sensitive material. Use the reset-demo-data control to restore the sample state.

## Limitations

- Reminders are represented in the interface; they are not guaranteed push or background notifications.
- The focus timer runs only while the prototype page is open.
- File selections are temporary and do not upload or persist.
- There is no authentication, multi-device sync, backend, analytics, or team sharing.
- Accessibility and responsive behavior should be validated with users and assistive technology before a production release.
