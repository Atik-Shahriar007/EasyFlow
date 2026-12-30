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

## Current status - Phase 6 complete, Phase 7 next

The production app is a complete local and cloud workspace with a verified accessible
light/dark experience and optimised frontend loading.

- **Themes:** System / Light / Dark in Settings, persisted locally, pre-paint init script
  to prevent flash, live system-preference changes, token-only colours (no hardcoded
  palette values outside `src/styles/tokens.css`).
- **Accessibility:** axe WCAG 2.2 AA scans pass on seeded key routes in both themes plus
  dialog, command palette (both themes), and sign-in; keyboard journeys cover dialogs,
  menus, command palette, shortcuts, skip link and focus return; 320px reflow and 640px
  200%-zoom checks; reduced-motion verification; 16px mobile form inputs. See
  [docs/accessibility.md](../docs/accessibility.md).
- **Performance:** React.lazy per-route chunks with Suspense fallback and manual vendor
  chunking (`vendor-react`, `vendor-router`, `vendor-supabase`, `vendor-query`,
  `vendor-zod`); largest chunk ~213 kB minified (~55 kB gzip), no Vite size warning.
- **Cross-browser:** Chromium runs the full Playwright suite; Firefox runs a
  cross-browser smoke journey (capture, reload persistence, palette deep link, dark
  theme).
- **Core product:** tasks, notes, projects, priority matrix, Today/Next 7 days planning,
  focus timer with session logging, estimates/actuals, weekly stats, backups v3, local
  and Supabase cloud sync, magic-link accounts, account deletion, RLS/RPC live checks.
- **Tests:** 117 Vitest unit/component tests, 30 Playwright runs (Chromium full suite +
  Firefox smoke), live Supabase checks (`verify:rls` 10/10, `verify:cloud` 6/6 against
  production). Vitest uses an isolated `envDir`.

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md),
[ADR 0005](../docs/adr/0005-focus-sessions-and-backup-v3.md),
[ADR 0006](../docs/adr/0006-theme-accessibility-and-performance.md), and the
[setup guide](../docs/supabase-setup.md) for architecture and setup details.

See [ADR 0004](../docs/adr/0004-cloud-sync-and-authentication.md),
[ADR 0005](../docs/adr/0005-focus-sessions-and-backup-v3.md), and the
[setup guide](../docs/supabase-setup.md) for architecture and one-time setup details.
