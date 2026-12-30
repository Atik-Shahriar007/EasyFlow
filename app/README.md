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

## Current status - Phase 3 (cloud sync implemented, setup pending)

The local-mode application from Phase 2 is complete and unchanged for signed-out users.
Phase 3 adds optional accounts and Supabase sync:

- **Auth:** email magic-link sign-in via `/sign-in`, session tracking, sign-out, and
  permanent account deletion through a Supabase Edge Function (`supabase/functions/delete-account`).
- **Cloud workspace:** `CloudDataProvider` implements the same data actions as local mode
  with TanStack Query, optimistic updates, rollback and error toasts, sync status/banner,
  and invalidated refetch to reconcile server state.
- **Offline reads:** the workspace query cache is persisted to localStorage for 24h and
  cleared from memory and storage on sign-out or account switch.
- **Migration safety:** signing in with existing local data offers an explicit choice to
  upload it, keep it local, use account data, or replace account data; browser data is
  never silently deleted.
- **Backend:** schema with RLS on all tables, ownership triggers, idempotent
  `complete_task`, transactional `replace_workspace`, and a live RLS verification script
  (`npm run verify:rls`). See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md)
  and the [setup guide](../docs/supabase-setup.md).
- **Tests:** Vitest coverage for mappers, backend query shapes, auth state/cache clearing,
  cloud optimistic actions, rollbacks, migration prompts, and load-error recovery; local
  Playwright journeys remain green.

Cloud sync is inactive until `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are
configured. Follow [docs/supabase-setup.md](../docs/supabase-setup.md) for the one-time
Supabase + Vercel steps, then apply migrations, deploy the Edge Function, and run
`npm run verify:rls`.
