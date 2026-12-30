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

## Current status - Phase 5 complete, Phase 6 next

Cloud sync is live and verified at https://easy-flow-xi.vercel.app/, the keyboard-first
workflow layer is complete, and the focus/estimates/statistics slice is implemented.

- **Focus room:** task-bound timer (or general focus) with 25/5/15 presets, pause/resume,
  save-and-end, timestamp-based countdown, today's sessions list, and honest page-local
  timing. Sessions persist locally and to Supabase `focus_sessions`.
- **Estimates and stats:** tasks track optional estimates; task rows show actual-vs-estimate
  focus time; Today shows real completed-this-week, focus-this-week, and focus-today stats.
- **Recurrence controls:** task menu supports skip-to-next-occurrence, stop repeating, and
  plan/remove for today/tomorrow; server completion still uses the idempotent
  `complete_task` RPC.
- **Data portability:** local envelope version 2 migrates existing v1 workspaces; backup
  format version 3 includes focus sessions and migrates v1/v2 backups; `replace_workspace`
  in Supabase handles focus sessions transactionally (migration applied live).
- **Search and commands:** command palette (`Ctrl/Cmd+K`, `/`, top-bar button) searches
  tasks, notes, and projects with deep links; `N`, `?`, and `Esc` shortcuts; shortcut
  reference in Settings.
- **Auth and cloud workspace:** magic-link accounts, local mode preserved, optimistic
  TanStack Query sync with offline read cache cleared on sign-out, explicit local-to-cloud
  migration choices, export/import, and account deletion via Edge Function.
- **Backend security:** RLS on every table, ownership triggers, idempotent `complete_task`,
  transactional `replace_workspace`, and live verification (`npm run verify:rls` 10/10;
  `npm run verify:cloud` 6/6 against production).
- **Tests:** 114 Vitest unit/component tests (including stats and migration coverage) and
  24 local Playwright journeys (focus timer with controlled clock, palette, tasks, notes,
  projects, priority, backups). Vitest uses an isolated `envDir`.

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md),
[ADR 0005](../docs/adr/0005-focus-sessions-and-backup-v3.md), and the
[setup guide](../docs/supabase-setup.md) for architecture and one-time setup details.
