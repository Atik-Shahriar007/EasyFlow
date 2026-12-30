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

Install the Playwright browsers once before running e2e locally:
`npx playwright install chromium firefox`.

## Environment

Copy `.env.example` to `.env.local` when local environment values are needed (Phase 3).
Never commit `.env` files or secrets. Only `VITE_`-prefixed values are exposed to the
browser bundle; every other credential belongs in server-side or host secrets.

## Current status - Phase 7 complete, release ready

EasyFlow is release-ready at https://easy-flow-xi.vercel.app/. Phase 7 adds release
hardening without new product scope:

- **Privacy & support:** `/privacy` page explains local mode, account data (Supabase,
  Vercel, magic-link email), cookies/tracking, data controls, and GitHub Issues support;
  linked from Settings and Sign-in.
- **Production headers:** `vercel.json` adds nosniff, referrer policy, frame denial, and
  permissions policy alongside the SPA fallback rewrite.
- **Backup/restore drill:** production verification exports a v3 backup (tasks, notes,
  projects, focus session), erases the account workspace, imports the backup, and verifies
  restoration in UI and Supabase.
- **Monitoring decision:** no third-party analytics or Sentry in v1; operational
  visibility via Vercel/Supabase dashboards/logs (ADR 0007).
- **Honest limitations:** `docs/known-limitations.md` and `docs/release-checklist.md`
  record what is verified and what remains manual/future.
- **Product:** tasks, notes, projects, priority matrix, Today/Next 7 days planning, focus
  timer/session logging, estimates/actuals, weekly stats, backups, local + Supabase cloud
  sync, magic-link accounts, account deletion, command palette/shortcuts, accessible
  light/dark themes.
- **Tests:** 119 Vitest unit/component tests; 30 Playwright runs (Chromium full suite +
  Firefox cross-browser smoke); live Supabase checks (`verify:rls` 10/10, `verify:cloud`
  10/10 including backup drill against production).

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md),
[ADR 0005](../docs/adr/0005-focus-sessions-and-backup-v3.md),
[ADR 0006](../docs/adr/0006-theme-accessibility-and-performance.md),
[ADR 0007](../docs/adr/0007-release-readiness-monitoring-privacy.md),
[release checklist](../docs/release-checklist.md), and
[known limitations](../docs/known-limitations.md).

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md),
[ADR 0005](../docs/adr/0005-focus-sessions-and-backup-v3.md),
[ADR 0006](../docs/adr/0006-theme-accessibility-and-performance.md), and the
[setup guide](../docs/supabase-setup.md) for architecture and setup details.

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md),
[ADR 0005](../docs/adr/0005-focus-sessions-and-backup-v3.md), and the
[setup guide](../docs/supabase-setup.md) for architecture and one-time setup details.
