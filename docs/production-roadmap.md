# EasyFlow production roadmap

This roadmap supersedes the delivery staging in
[production-transition-plan.md](production-transition-plan.md) for day-to-day execution.
Product intent and research notes remain in the [product brief](product-brief.md) and
[feature roadmap](feature-roadmap.md). Architectural decisions are recorded as ADRs in
[`docs/adr/`](adr/).

## Product principles (unchanged)

Capture first · useful before setup · show the next step · progressive detail · truthful
status · private by default · accessible interaction · calm over gamified. EasyFlow should
feel small and finished, not large and half-built.

## Final scope decisions

**In v1**
- Accounts (email magic link), durable per-user storage, export, account deletion.
- Complete tasks: create, edit, complete, delete with undo, details, due date, planned day,
  importance, automatic/overridable urgency, optional estimate, weekly/monthly recurrence
  (stop/skip), consistent filters and search.
- Notes: create, edit, delete, pin, type filter, sort, real timestamps.
- Projects: create, edit, delete (tasks preserved), archive, explicit colours.
- Priority matrix derived from importance × computed urgency, adjustable per task.
- Daily planning: Today view + "plan for today"; lightweight weekly agenda ("Next 7 days").
- Global search / command palette that navigates to the item; keyboard shortcuts.
- Focus room: task-bound timer, session logging, today's focus total; estimate vs actual.
- Real computed stats on Home; responsive, accessible, dark mode before release.

**Explicitly excluded from v1**
Habit tracking, time blocking/time slots, full calendar grid, analytics dashboard,
customizable dashboards, task templates, persistent attachments, sketch pad, rich-text
editor, collaboration/sharing, calendar sync, AI features, native apps, offline writes,
external reminder delivery.

**Revisit after release (only with evidence)**
Habits as a layer over recurrence history, week board / calendar view, templates, daily
recurrence and custom intervals, series-wide editing, email reminders via custom SMTP,
PWA offline writes, optional Sentry monitoring.

## Phases

| Phase | Goal | Key work | Exit checks | Status |
|---|---|---|---|---|
| **0** | Foundations & hygiene | ADRs, strict TS, Vitest + RTL + Playwright config, design tokens incl. dark theme, base CSS, GitHub Actions CI, `.env.example`, doc alignment | CI green; typecheck/lint/test/build pass; tokens documented | **Complete** |
| **1** | Shell, design system & domain | React Router routes, responsive shell (sidebar/rail/mobile nav, top bar), UI primitives (Button, Field controls, Dialog focus trap, Toast, Badge, EmptyState, PageHeader), error boundary, pure domain modules (dates, recurrence, importance/urgency, filtering/sorting, backup v2 + prototype migration, Zod schemas) with tests | Unit tests cover business rules incl. month-end and urgency boundaries; dialog keyboard tests; all routes render | **Complete** |
| **2** | Complete local workflows | Versioned local adapter (validation, migration hooks, corrupt-data recovery, save-failure reporting), full task/note/project workflows, Today planning and Next 7 days agenda, Priority board, section search and filters, undo delete, export/import with prototype migration, Settings data controls, Playwright e2e journeys | Local app fully usable and persisted across reload without any account; unit/component/e2e suites green; recovery and migration verified | **Complete** |
| **3** | Backend, auth & sync | Supabase schema + RLS + `complete_task`/`replace_workspace` RPCs, magic-link auth UI, TanStack Query cloud provider with optimistic sync and offline cache cleared on logout, local-to-cloud migration prompt, export/import, account-deletion Edge Function, live RLS verification script, Vercel staging | Live RLS/RPC/Edge checks pass (10/10); production browser cloud checks pass (6/6); magic-link sign-in works on production; Vercel SPA fallback added | **Complete** |
| **4** | Search palette & workflow depth | Global command palette (`Ctrl/Cmd+K` or `/`) searching tasks, notes, projects, and quick actions with deep links into item dialogs/project pages; keyboard shortcut help (`?` and Settings); plan-for-tomorrow action; global `N` quick capture; topbar search button | Palette fully keyboard navigable and deep-link navigation covered by Playwright journeys | **Complete** |
| **5** | Focus, estimates & recurrence | Task-bound focus timer with presets, pause/resume, save-and-end and session logging; today/week focus totals and sessions; estimate-vs-actual on tasks; real weekly stats on Today; Stop repeating action; local schema v2 and backup v3 migrations; cloud focus session sync + updated replace_workspace | Focus journeys pass with controlled clock; unit/component tests cover stats, migrations, providers; live RLS/RPC checks pass | **Complete** |
| **6** | Polish, dark mode & accessibility | System/light/dark theme with pre-paint init script and persisted preference; axe WCAG 2.2 AA scans in both themes (key routes, dialog, palette, sign-in); 320px reflow and 640px 200%-zoom checks; reduced-motion verification; 16px mobile inputs; lazy routes + vendor chunk splitting; Chromium full suite + Firefox cross-browser smoke; accessibility notes and ADR 0006 | axe clean on key routes in both themes; unit/e2e/CI green; no bundle-size warning; theme/reduced-motion/reflow verified | **Complete** |
| **7** | Release readiness | Privacy & support page + Settings/sign-in links; production security headers; backup v3 export/erase/restore drill in production (tasks, notes, projects, focus session); known-limitations and release checklist docs; monitoring decision ADR; live RLS/RPC and browser cloud verification | Production drill, RLS checks (10/10), cloud checks (10/10), headers, accessibility and CI all verified; release recommendation recorded | **Complete** |

## Sequencing rationale

- Tokens and UI primitives land before screens so nothing needs restyling later.
- The task classification/planning schema is fixed in domain code before persistence and UI.
- Phases 0–2 are complete with zero external accounts; Phase 3 swaps in a remote adapter,
  so the product is never blocked on credentials.
- Recurrence moves into a server transaction exactly when data becomes multi-device.
- Dark mode is implemented late but its tokens exist from Phase 0.

## Risks and mitigations

- **Supabase free-tier inactivity pause** — documented limitation; project can be
  reactivated from the dashboard, or upgraded later.
- **Magic-link email rate limits** on Supabase's built-in sender — acceptable for a small
  early user base; custom SMTP when a domain exists.
- **Auth redirect URLs across Vercel previews/production** — allow-list documented and
  configured in Phase 3.
- **Recurrence duplication** — transactional idempotent RPC.
- **Cross-user cache leakage** — clear query cache on sign-out/account switch.
- **Local data corruption/migration** — versioned storage with validated reads and
  migration tests.
- **Timezone bugs** — DATE for calendar dates, explicit local "today", month-end tests.
- **Scope creep** — excluded list above is enforced during implementation.
