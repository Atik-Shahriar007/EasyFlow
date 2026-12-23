# EasyFlow production app

This directory is the production application in development. It is separate from
`../prototype`, which is frozen as an interaction reference.

Delivery follows the [production roadmap](../docs/production-roadmap.md) and the
[architecture decision records](../docs/adr/).

## Run locally

```bash
npm install
npm run dev
```

Requires Node.js 24.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Typecheck and build the production bundle |
| `npm run preview` | Serve the production bundle locally |
| `npm run typecheck` | TypeScript project check (strict mode) |
| `npm run lint` | Lint with oxlint |
| `npm test` | Run unit and component tests (Vitest + Testing Library) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage reporting |
| `npm run test:e2e` | Run Playwright end-to-end journeys against the dev server |

Install the Playwright browser once before running e2e locally:
`npx playwright install chromium`.

## Environment

Copy `.env.example` to `.env.local` when local environment values are needed (Phase 3).
Never commit `.env` files or secrets. Only `VITE_`-prefixed values are exposed to the
browser bundle; every other credential belongs in server-side or host secrets.

## Current status - Phase 2 (complete local workflows)

The app is a complete local-mode workspace: everything persists in this browser profile
and works across reloads without an account.

- **Tasks:** create, edit, complete/uncomplete, delete with undo, details, due date,
  planned day, importance, automatic/overridable urgency, optional estimate,
  weekly/monthly recurrence with skip, filters with consistent counts, search, and
  "plan for today". Filters and search sync to the URL.
- **Today:** a merged plan of tasks planned for today, due today, and overdue; a real
  progress indicator; and a "Next 7 days" agenda grouped by day.
- **Notes:** create, edit, delete with undo, pin/unpin, type filter, search, title/recent
  sorting, and real timestamps.
- **Projects:** create, edit, archive/restore, delete with confirmation (tasks are kept
  but unlinked), explicit colours, progress, next-up preview, and a project detail page.
- **Priority board:** derived 2x2 quadrants from importance x computed urgency (overdue,
  due today, or due tomorrow), with one-click importance and urgency overrides and Auto
  reset.
- **Settings:** versioned JSON backup export and import (with confirmation), version 1
  prototype-backup migration, erase local workspace, and storage status.
- **Reliability:** versioned local envelope validated with Zod, corruption recovery with a
  preserved recovery copy and dismissible warning, and visible save-failure reporting.
- **Design system:** token-based light theme with dark-theme tokens ready, accessible
  primitives (Button, Field controls, Dialog with focus trap, Menu, Toast, Badge,
  EmptyState, PageHeader), responsive shell (desktop sidebar, tablet rail, mobile bottom
  navigation), keyboard-accessible menus and dialogs.
- **Tests:** Vitest unit/component tests for domain logic, persistence, provider actions,
  UI primitives, and routes; Playwright journeys for shell, tasks, notes, projects,
  priority, and backups/settings.

Architecture and decisions are documented in `docs/adr/`; see
[ADR 0003](../docs/adr/0003-local-persistence-and-data-provider.md) for the local store
contract and corruption policy.

### Known local-mode limits (resolved in Phase 3)

- Data stays in one browser profile on one device; there is no cross-tab or cross-device
  sync and no account recovery beyond a downloaded backup.
- Reminders are in-app due/overdue visibility only; attachments and the sketch pad are
  excluded from v1.
- Do not store sensitive personal data in this local preview. Phase 3 connects accounts,
  Supabase persistence, and deployment.
