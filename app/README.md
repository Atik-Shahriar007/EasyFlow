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
| `npm run verify:rls` | Run live Supabase RLS/RPC/account-deletion checks with two temporary users (needs local env keys) |
| `npm run verify:cloud` | Run live browser cloud-sync checks against Supabase with a temporary user (starts its own dev server) |

Install the Playwright browser once before running e2e locally:
`npx playwright install chromium`.

## Environment

Copy `.env.example` to `.env.local` when local environment values are needed (Phase 3).
Never commit `.env` files or secrets. Only `VITE_`-prefixed values are exposed to the
browser bundle; every other credential belongs in server-side or host secrets.

## Current status - Phase 4 complete, Phase 5 next

Cloud sync is live and verified at https://easy-flow-xi.vercel.app/, and the keyboard-first
workflow layer is complete.

- **Search and commands (`Ctrl/Cmd+K`, `/`, or the top-bar search button):** searches tasks,
  notes, and projects plus quick actions; `↑`/`↓`/`Enter` navigation; results deep-link to
  the task/note edit dialog (`/tasks?task=...`, `/notes?note=...`), project pages, or create
  dialogs (`?new=1`); fully keyboard accessible.
- **Keyboard shortcuts:** `N` opens quick task capture anywhere (ignored while typing or
  when a modal is open), `?` opens the shortcut guide, `Esc` closes dialogs/search; a
  shortcut reference is also shown in Settings.
- **Planning polish:** task actions now include plan/remove for today and tomorrow, feeding
  the Today plan and Next 7 days agenda.
- **Auth and cloud workspace:** email magic-link sign-in via `/sign-in`, optional local mode,
  optimised TanStack Query sync with offline read cache cleared on sign-out, explicit
  migration choice when local and account data coexist, export/import, and account deletion
  via the deployed Edge Function.
- **Backend security:** RLS on every table, ownership triggers, idempotent `complete_task`,
  transactional `replace_workspace`, and live verification scripts (`npm run verify:rls`,
  `npm run verify:cloud`) — all passing against production.
- **Tests:** 104 Vitest unit/component tests, 20 local Playwright journeys including
  command palette/deep-link/shortcut coverage, plus live Supabase security and production
  browser checks. Vitest uses an isolated `envDir` so local env files never affect tests.

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md) and the
[setup guide](../docs/supabase-setup.md) for architecture and one-time setup details.
