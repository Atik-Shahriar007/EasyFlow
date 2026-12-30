# ADR 0007 — Release readiness: monitoring, privacy copy, headers and support

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Phase 7 prepares EasyFlow for its first public release without adding new product scope.
The release needs honest privacy/support copy, a proven backup/restore path, production
security headers, an explicit monitoring decision, and a published list of known
limitations.

## Decisions

### Monitoring and error visibility

- **No third-party client analytics, tracking, or Sentry SDK in v1.** EasyFlow already
  avoids third-party scripts; adding telemetry would change the privacy posture and
  introduce another external account/cost. Client errors are handled by the React
  ErrorBoundary/route error UI and logged to the browser console.
- Operational monitoring uses existing provider surfaces:
  - **Vercel:** deployment status, build logs, runtime/edge logs, and traffic overview.
  - **Supabase:** Auth logs (magic-link delivery/rate limits), API/PostgREST logs, and
    database/RPC errors in the project dashboard.
- No automated alerting/uptime robot is configured in v1. If usage grows or users report
  silent failures, add a minimal external uptime check and/or a privacy-respecting error
  monitor behind explicit consent. Revisit after first feedback.

### Privacy and support copy

- A public in-app page at `/privacy` ("Privacy & support") explains:
  - local-only mode and what stays in the browser;
  - signed-in account data (email, workspace content, profile timezone), where it is
    stored (Supabase; Vercel hosts the app), and that there is no end-to-end encryption;
  - controls: export backup, erase workspace, delete account, sign out;
  - cookies/tracking (none beyond essential storage);
  - support via GitHub Issues and a request not to post private content there.
- Links are available from Settings and the sign-in page. The copy is plain-language
  product documentation, not legal advice.
- Known limitations are published in `docs/known-limitations.md` and linked from the
  README.

### Production hardening

- `app/vercel.json` adds baseline security headers on all routes:
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: DENY`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- Existing SPA fallback rewrite remains (non-asset paths → `/index.html`).
- A strict Content-Security-Policy is deferred: the app relies on an inline pre-paint
  theme script and Supabase origins; adding CSP correctly requires nonce/hash work and
  careful testing against magic-link redirects, so it is tracked as a post-release
  hardening item rather than rushed.

### Backup and restore drill

- Local drill: existing Playwright journey exports a v3 backup, erases the workspace,
  imports the backup with confirmation, and verifies task/project/note restoration.
- Production drill: `scripts/verify-cloud-e2e.mjs` now additionally:
  1. logs a task-bound 5-minute focus session (controlled clock);
  2. creates a note and project;
  3. exports a backup download and asserts format v3 contains all four collections;
  4. erases the account workspace through Settings and verifies Supabase rows are gone;
  5. imports the backup and verifies tasks, notes, projects, and the focus session are
     restored in both UI and Supabase (exercising `replace_workspace`).
- All checks pass against `https://easy-flow-xi.vercel.app/`.

### Release documentation

- `docs/known-limitations.md` records product, infrastructure, privacy and accessibility
  limitations honestly.
- `docs/release-checklist.md` records the final verification matrix and release
  recommendation.

## Consequences

- Privacy/support expectations are visible in-app and in the repository.
- Errors rely on provider dashboards and user reports until an error monitor is
  deliberately added; this is acceptable for an early independent release.
- Known limitations (Supabase free-tier behaviour, current EU region, no E2EE, manual
  screen-reader/WebKit checks) are documented instead of hidden.
