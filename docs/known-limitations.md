# EasyFlow known limitations

This page records what EasyFlow deliberately does not do yet, and operational or
accessibility caveats to be honest with users and operators. It reflects the first public
release build.

## Data, sync and storage

- **Local mode is per browser profile.** Local workspaces do not sync across tabs,
  browsers, or devices. There is no account recovery beyond exporting a backup file.
- **Cloud sync is online-first with cached reads.** Offline reads use a persisted query
  cache (up to 24 hours); writes require connectivity. Failed mutations roll back and show
  an error toast/banner.
- **No realtime push.** Signed-in workspaces refresh on window focus and after
  mutations. Concurrent edits on two devices are last-write-wins; there is no conflict
  merge UI.
- **Import replaces the whole workspace.** Importing a backup replaces the active local
  or account workspace after confirmation; there is no merge/selective import. Backup
  format v3 is not readable by older app versions; v1/v2 import is supported.
- **No attachments or sketch persistence.** The prototype's media picker/sketch pad is
  excluded from production.
- **Focus sessions** are not individually editable or deletable; erasing the workspace or
  deleting the account removes them. The timer only runs while the Focus page stays open;
  navigating away discards an unfinished session.
- **Initial sync/cache:** a new browser with no cached data needs a connection to load an
  account workspace.

## Product scope not included in v1

- Habit tracking, calendar/timeline grid, time blocking, templates, customizable
  dashboards, collaboration/sharing, calendar-provider sync, AI features, native mobile
  apps.
- Reminder delivery outside the app: due/overdue visibility is in-app only; no email,
  push, or background notifications.
- Task search/filters exist in Tasks/Notes and the command palette; there is no advanced
  query syntax or full-text ranking.
- No CSV/third-party import (e.g. Todoist, Calendars, ICS).

## Accounts and authentication

- Magic-link email only; no password, social OAuth, or passkeys. Email delivery uses
  Supabase's built-in sender unless a custom SMTP provider/domain is configured; built-in
  email has low rate limits suited to small early usage.
- **No end-to-end encryption.** Data is protected by HTTPS in transit, Supabase at-rest
  protection, and row-level security, but project/service-role operators could technically
  access data. Users should not store secrets or highly sensitive data.
- **Account deletion** deletes the auth user and cascade-owned cloud data; it does not
  erase an independent local browser workspace (erase that separately in local mode).
- **Auth redirects** depend on Supabase URL configuration; changing domains/previews
  requires updating the allow-list.

## Infrastructure and operations

- **Supabase project region:** the current project is hosted in **EU (Ireland,
  `eu-west-1`)**; latency from South Asia is higher than a Singapore deployment would be.
  Moving region requires creating a new project and re-running migrations.
- **Supabase Free plan** can pause inactive projects after inactivity and has limited
  backup/PITR options. Operators must confirm the backup policy on the chosen plan and keep
  periodic exported backups.
- **No automated alerting/uptime monitoring** in v1; operational visibility is via Vercel
  and Supabase dashboards/logs (see ADR 0007).
- **No client error monitoring** (Sentry or similar) by decision; browser errors are logged
  locally and surfaced by error boundaries.
- **No strict Content-Security-Policy yet**; baseline headers are set in `vercel.json`.
- **Custom domain / email sender:** the production app is on a `vercel.app` domain and
  Supabase default email; configure a custom domain and SMTP before larger public growth.

## Accessibility and browsers

- Automated axe (WCAG 2.2 AA tags) checks pass on key routes in light and dark themes and
  on dialog, palette, and sign-in states in Chromium.
- Firefox runs a cross-browser smoke journey; **WebKit/Safari is not automated** and
  should be checked manually on real devices before broad launch.
- **Manual screen reader testing** (NVDA/VoiceOver), Windows high-contrast/forced-colors
  mode, and user testing with assistive-technology users are still recommended and not
  yet recorded.
- Reduced motion, 320px reflow, 640px (200% zoom) checks, and 16px mobile input sizing are
  verified automatically.

## PWA / offline app shell

- Installable app manifest and service-worker offline app shell are deferred: offline
  reads already work through the query cache; hashed-asset cache invalidation and updates
  need dedicated design/testing. Tracked as a post-release candidate. (ADR 0006)

## Legal / governance

- `/privacy` is plain-language product documentation, not legal advice. Terms of service,
  GDPR/CCPA/DPDP compliance review, and formal data-processing agreements have not been
  drafted.
- EasyFlow is an independent project; support is best-effort via GitHub Issues.
