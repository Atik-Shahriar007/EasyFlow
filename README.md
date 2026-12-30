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
- [Production roadmap](docs/production-roadmap.md) — active phase-by-phase production plan, scope decisions, and risks.
- [Working agreement](docs/working-agreement.md) — autonomous development process and quality gates.
- Architecture decision records: [production stack](docs/adr/0001-production-stack.md), [task classification and planning model](docs/adr/0002-task-model-importance-urgency-planning.md), [local persistence and data provider](docs/adr/0003-local-persistence-and-data-provider.md), [cloud sync and authentication](docs/adr/0004-cloud-sync-and-authentication.md).
- [Supabase and Vercel setup](docs/supabase-setup.md) - one-time owner steps to activate cloud sync.
- [Accessibility notes](docs/accessibility.md) - contrast, keyboard, axe, reflow, reduced-motion, and theme verification.
- [Known limitations](docs/known-limitations.md) - product, infrastructure, accessibility, and legal caveats for release.
- [Release readiness checklist](docs/release-checklist.md) - final verification matrix and release recommendation.
- [Prototype feature backlog](docs/feature-backlog.md) — next improvements selected for the concept.
- [Architecture notes](docs/architecture.md) — prototype boundaries and production decisions.
- [Prototype guide](prototype/README.md) — screen behavior, local data, and limitations.
- [Prototype polish log](docs/prototype-polish-log.md) — incremental accessibility and visual details.
- [Production app guide](app/README.md) — local run steps and current development limits.

## Project status

The prototype remains available for workflow review and is frozen while the production application is developed in `app/`.

Production development follows the [production roadmap](docs/production-roadmap.md). Phases 0-7 are complete and EasyFlow is ready for its first public release at https://easy-flow-xi.vercel.app/. Highlights: local + Supabase cloud workspaces, verified RLS/RPC/account deletion, production backup/restore drill, command palette/shortcuts, focus room and stats, light/dark accessible UI with axe WCAG 2.2 AA checks, and documented known limitations. See [docs/release-checklist.md](docs/release-checklist.md), [docs/known-limitations.md](docs/known-limitations.md), and [docs/accessibility.md](docs/accessibility.md).
