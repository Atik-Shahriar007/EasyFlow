# EasyFlow

EasyFlow is a lightweight workspace concept for daily tasks, notes, reminders, and project ideas. It is designed for students, professionals, and people who want practical organization without the setup overhead of a large productivity suite.

The repository contains a front-end prototype for interaction feedback. It stores demo data in the current browser profile and has no production backend, account, or device sync.

## Run the prototype

```bash
cd prototype
npm install
npm run dev
```

Run `npm test` for the prototype checks. Build and preview a static bundle with `npm run build` and `npm run preview`.

## What the prototype covers

The current screens demonstrate a daily dashboard, task creation and completion, notes and project ideas, project cards, an urgency/importance view, and a focus timer. The note editor includes a temporary media picker and a small sketch pad. These media controls are interaction samples only and do not save uploads.

## Product documents

- [Product brief](docs/product-brief.md) — intended users, problems, and experience principles.
- [Feature roadmap](docs/feature-roadmap.md) — staged scope and acceptance checks.
- [Production transition plan](docs/production-transition-plan.md) — proposed production scope, architecture choices, and delivery gates.
- [Prototype feature backlog](docs/feature-backlog.md) — next improvements selected for the concept.
- [Architecture notes](docs/architecture.md) — prototype boundaries and production decisions.
- [Prototype guide](prototype/README.md) — screen behavior, local data, and limitations.
- [Prototype polish log](docs/prototype-polish-log.md) — incremental accessibility and visual details.

## Project status

EasyFlow is at the concept-validation stage. The prototype is for reviewing workflows before choosing production services or storing real personal data.
