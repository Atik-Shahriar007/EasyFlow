# EasyFlow

EasyFlow is a lightweight workspace for daily tasks, notes, reminders, and project ideas. It is designed for students, professionals, and people who want practical organization without the setup overhead of a large productivity suite.

The repository keeps the interaction prototype separate from the production app in development. Neither app currently has a production backend, authentication, or cross-device sync.

## Run the prototype

```bash
cd prototype
npm install
npm run dev
```

Run `npm test` for the prototype checks. Build and preview a static bundle with `npm run build` and `npm run preview`.

## Run the production app in development

```bash
cd app
npm install
npm run dev
```

The first production-code slice supports adding, completing, filtering, and deleting tasks. It keeps task state in memory only, so tasks clear on reload. Do not use it for personal data. Build and lint with `npm run build` and `npm run lint`.

## What the prototype covers

The prototype demonstrates a daily dashboard, task creation and completion, notes and project ideas, project cards, an urgency/importance view, and a focus timer. The note editor includes a temporary media picker and a small sketch pad. These media controls are interaction samples only and do not save uploads.

## Product documents

- [Product brief](docs/product-brief.md) — intended users, problems, and experience principles.
- [Feature roadmap](docs/feature-roadmap.md) — staged scope and acceptance checks.
- [Production transition plan](docs/production-transition-plan.md) — proposed production scope, architecture choices, and delivery gates.
- [Prototype feature backlog](docs/feature-backlog.md) — next improvements selected for the concept.
- [Architecture notes](docs/architecture.md) — prototype boundaries and production decisions.
- [Prototype guide](prototype/README.md) — screen behavior, local data, and limitations.
- [Prototype polish log](docs/prototype-polish-log.md) — incremental accessibility and visual details.
- [Production app guide](app/README.md) — local run steps and current development limits.

## Project status

The prototype remains available for workflow review. Production frontend development has started in `app/`; backend storage, accounts, reminders, and deployment are not connected. The current task slice is not ready for real user data.
