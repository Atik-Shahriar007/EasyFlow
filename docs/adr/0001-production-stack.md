# ADR 0001 — Production stack and delivery workflow

- **Status:** Accepted
- **Date:** 2026-12-23
- **Scope:** `app/` (production application). The frozen `prototype/` is unaffected.

## Context

EasyFlow's interaction prototype validated the capture → plan → focus → review loop with
browser-local data only. The production app needs real accounts, durable per-user storage,
maintainable code, automated tests, and a deployable setup — without rewriting the product
concept or adopting unnecessary architectural complexity.

## Decisions

### Client

- **React 19 + TypeScript (strict) + Vite.** Keep the existing production scaffold.
- **React Router** for real URLs, deep links, and browser history.
- **TanStack Query** for server state (caching, retries, optimistic updates, invalidation).
  Local UI state stays in components; no global state library.
- **Zod** schemas in the domain layer, shared by forms, repositories, and validation tests.
- **CSS design tokens + plain CSS / CSS Modules.** Semantic tokens drive light and dark
  themes; components never hardcode colours. No CSS framework dependency.
- **Accessible primitives built in-house** (Dialog with focus trap/focus return, Toast,
  Menu, etc.), following the proven focus-management pattern from the prototype.
- **Self-hosted/system font stack.** No third-party font CDN at runtime.

### Data and backend

- **Supabase** (managed PostgreSQL, Auth, Row-Level Security, Edge Functions).
  - Relational fit for users → projects → tasks and users → notes; SQL migrations;
    server-enforced per-user ownership; straightforward export and deletion.
  - **Region:** Singapore (`ap-southeast-1`) — best latency from Bangladesh combined with
    the most mature regional availability; pricing is identical across regions. Mumbai
    (`ap-south-1`) is the fallback if data residency in India is ever required.
- **Authentication:** email magic link for v1. Google OAuth may be added later.
- **Authorization:** PostgreSQL RLS on every user table; `user_id = auth.uid()`. Cross-account
  access denial is tested. Service-role keys never leave server-side contexts.
- **Account deletion:** Supabase Edge Function using the admin API (edge secrets only).
- **Migrations:** versioned SQL files in `supabase/migrations/`, applied via the Supabase CLI.

### Hosting and environment

- **Vercel** static hosting for the Vite build, with preview deployments and production.
- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` reach the browser bundle (both are
  public by design and protected by RLS). Everything else stays in host/edge secrets.
- `.env.example` documents required variables; `.env*` files are never committed.

### Offline and sync

- **Online-first with cached reads** (TanStack Query persistence) and clear offline/error
  states. No offline writes or conflict resolution in v1.
- The query cache is **cleared on sign-out and account switch** to prevent cross-user data
  leakage on shared browsers.
- Single-user multi-device conflicts resolve last-write-wins; acceptable for v1.

### Quality gates

- **Vitest + React Testing Library** for unit/component tests; **Playwright** for critical
  end-to-end flows (local mode + an authenticated smoke suite against staging).
- **GitHub Actions CI** on push and pull requests: typecheck, lint, unit tests, production
  build, plus the prototype's dependency-free tests.
- **Accessibility** is verified per phase (keyboard, focus, contrast, axe checks), not only
  at release.

## Trade-offs

- **Supabase vs custom API:** Supabase removes auth/session/backup/RLS infrastructure work,
  at the cost of vendor dependence. SQL portability limits lock-in; accepted.
- **Supabase vs Firebase:** relational data and SQL migrations fit tasks/notes/projects far
  better than document collections; Firebase rejected.
- **TanStack Query + repositories:** a small amount of adapter code buys swappable local
  and remote persistence plus robust caching; accepted.
- **No styling framework:** a token-based stylesheet keeps the bundle lean and preserves
  EasyFlow's visual identity; accepted as long as components stay disciplined.
- **Supabase free tier** pauses inactive projects; acceptable for early use and documented
  as a known limitation. Magic-link built-in email has low rate limits; custom SMTP can be
  added when a domain exists.

## Consequences

- Phases 0–2 are achievable with no external accounts (local-mode adapter).
- Architecture is fixed before data flows, so later phases are additive, not rewrites.
