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

## Current status - Phase 3 complete, Phase 4 in progress

Cloud sync is live and verified: Supabase schema/RLS/RPCs, delete-account Edge Function,
magic-link authentication, and the Vercel production deployment at
https://easy-flow-xi.vercel.app/ (including SPA fallback routing in `vercel.json`).

- **Auth:** email magic-link sign-in via `/sign-in`, session tracking, sign-out, and
  permanent account deletion through a Supabase Edge Function.
- **Cloud workspace:** `CloudDataProvider` shares the local provider's data contract with
  TanStack Query, optimistic updates, rollback and error toasts, and sync status/banner.
- **Offline reads:** workspace query cache persisted to localStorage (24h) and cleared
  from memory and storage on sign-out or account switch.
- **Migration safety:** signing in with existing local data offers an explicit choice
  (upload / keep local / use account data / replace account data); browser data is never
  silently deleted.
- **Live verification:** `npm run verify:rls` (10 checks including Edge Function cascade)
  and `npm run verify:cloud` (6 browser checks; set `EASYFLOW_APP_URL` to target a
  deployment). All pass against production.
- **Tests:** 99+ Vitest tests and 17 local Playwright journeys plus live Supabase checks.
  Vitest uses an isolated `envDir` so local `.env.local` values never affect tests.

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md) and the
[setup guide](../docs/supabase-setup.md) for the cloud architecture and one-time setup.
