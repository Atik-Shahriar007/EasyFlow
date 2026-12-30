# EasyFlow release readiness checklist

Date: 2026-12-30
Production URL: https://easy-flow-xi.vercel.app/
Supabase project: `jgwqlwxjmqbkporibjdw` (EU / Ireland, `eu-west-1`)

## Verification matrix

| Area | Check | Result |
|---|---|---|
| Unit/component | Vitest + React Testing Library (domain, data/migrations, providers, theme, UI, routes) | **119 passed** (21 files) |
| Type safety | `tsc -b` strict | Pass |
| Lint | `oxlint` | Pass (no warnings) |
| Build | `vite build` production bundle | Pass; per-route chunks + vendor chunks, largest ~213 kB minified (~55 kB gzip), no size warning |
| E2E local | Playwright Chromium full suite (tasks, notes, projects, priority, focus, palette, settings/backup, theme, accessibility, shell, cross-browser) | Pass |
| E2E cross-browser | Firefox cross-browser smoke journey | Pass |
| Accessibility | Axe WCAG 2.2 AA tags in light + dark on Today/Tasks/Notes/Projects/Project detail/Priority/Focus/Settings/Privacy + task dialog + palette (both themes) + sign-in | **0 violations** |
| Reflow/motion | 320px routes in dark mode, 640px 200%-zoom equivalent, reduced-motion transitions | Pass |
| Database | `npx supabase db push --remote` | All migrations applied (initial schema + focus-session replace_workspace) |
| Security (live Supabase) | `npm run verify:rls` — isolation, ownership trigger, RPC idempotency, workspace replacement v3, delete-account cascade with two temporary users | **10/10 passed** |
| Cloud browser flow (production) | `EASYFLOW_APP_URL=https://easy-flow-xi.vercel.app/ npm run verify:cloud` | **10/10 passed** |
| Backup/restore drill (production) | Export v3 backup containing task/note/project/focus session → erase account workspace → import backup → verify UI and Supabase rows restored | **Passed** |
| Magic-link sign-in (production) | Owner completed email magic-link flow on production | Confirmed working |
| SPA routing (production) | Direct requests/reloads for `/tasks`, `/notes`, `/settings`, `/focus`, `/privacy` return app shell; `/assets/*` untouched | Passed (Vercel rewrite) |
| Security headers (production) | `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` served | Verified via `curl -I` |
| Privacy/support | `/privacy` page live; links from Settings and Sign-in; support via GitHub Issues | Complete |
| Documentation | ADRs 0001–0007, known-limitations, accessibility notes, Supabase setup, roadmap, READMEs | Complete |

## Bugs found and fixed during release validation

- Vercel SPA deep links returned 404 → added non-asset fallback rewrite (`vercel.json`).
- Axe findings (task filter accessible-name mismatch, Priority Auto accessible name,
  command palette muted contrast) fixed and covered by CI.
- Command palette contrast scan flaked during open animation → tests wait for CSS
  animations to finish before axe.
- Deep-linked create dialogs (`?new=1`) could reopen after saving when data updated before
  URL params cleared → suppression persists until params clear; covered by cross-browser
  journey.
- Verified-phase script race (clicking a page action before the lazy route rendered) → wait
  for page heading; script remains deterministic.
- Local store/backup versioning exercised by v1→v2 local schema migration and backup v2→v3
  migration tests.

## Release recommendation

**Ready for first public release**, subject to the owner accepting the documented
limitations. No blocking defects are known in the tested workflows. Recommended post-release
follow-ups:

1. Configure a custom domain and custom SMTP for magic-link email before wide user growth.
2. Periodically run exported backups (and consider a paid Supabase plan for backup/PITR and
   inactivity-pause protection).
3. Perform manual screen-reader (NVDA/VoiceOver) and Safari/WebKit checks with real
   devices/users.
4. Consider a minimal uptime check (and privacy-respecting error monitoring only if
   needed) once there is real traffic.
5. Evaluate region move to Singapore if latency from South Asia becomes a complaint.
