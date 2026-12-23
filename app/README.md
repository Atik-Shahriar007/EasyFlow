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
| `npm run test:e2e` | Run Playwright end-to-end tests (test files arrive in Phase 2) |

## Environment

Copy `.env.example` to `.env.local` when local environment values are needed (Phase 3).
Never commit `.env` files or secrets. Only `VITE_`-prefixed values are exposed to the
browser bundle; every other credential belongs in server-side or host secrets.

## Current status — Phase 0 (foundations)

- TypeScript strict mode, Vitest + React Testing Library + Playwright configuration.
- Design tokens in `src/styles/tokens.css` with a light theme and a dark-theme token
  override (`[data-theme='dark']`). Base element styles live in `src/styles/base.css`.
- GitHub Actions CI runs typecheck, lint, tests, and the production build, plus the
  prototype's dependency-free logic tests.
- The task panel is still the initial in-memory slice from the previous phase: tasks live
  only in React memory and clear on reload. Do not enter personal data yet.

Architecture, scope, and the phased plan are documented in `docs/adr/` and
`docs/production-roadmap.md`. Accounts, backend persistence, and reminders arrive in
Phase 3.
