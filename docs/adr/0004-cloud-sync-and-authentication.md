# ADR 0004 — Cloud sync, authentication and account lifecycle

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

Phases 0–2 delivered a complete local-mode application. Phase 3 adds optional accounts,
Supabase persistence, cross-device sync, and account data controls while keeping the
local workflow intact and avoiding data loss on first sign-in.

## Decisions

### Account mode and local continuity

- The app works **without an account** exactly as before (local workspace). When
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are configured, a **Sign in** entry point
  becomes available. Authentication is intentionally optional rather than a hard gate —
  local-first continuity and the prototype-to-production migration path stay intact.
- Signing in switches the workspace source from the local adapter to the cloud adapter.
  Local browser data is **not** deleted or overwritten by signing in.
- On first sign-in, if local data exists and the account differs, a dialog offers an
  explicit choice:
  - account empty → "Upload local workspace" or "Keep local data only";
  - both have data → "Use account data" or "Replace account with local data".
  The choice is remembered per local snapshot signature, and the browser copy stays until
  the user erases it. This prevents silent data loss and avoids silent overwrites.

### Authentication

- Supabase Auth email **magic link** (`signInWithOtp`, PKCE flow). No password to
  remember; Supabase handles token refresh and session persistence.
- `/sign-in` is a standalone page; signed-in visitors are redirected to `/`. When cloud
  sync is not configured, the page explains which environment variables are missing and
  the app remains usable locally.
- A profile row is created for every new auth user by a database trigger; the client
  updates the profile timezone on sign-in (used later by reminders/stats).

### Sync architecture

- **TanStack Query** owns remote workspace state with a single cache key
  `['workspace', userId]`. `CloudDataProvider` implements the same `DataContextValue`
  contract as `LocalDataProvider`, so pages and feature dialogs are unchanged.
- Mutations are **optimistic**: local cache is updated immediately using the same pure
  domain helpers as local mode, then sent to Supabase; failures roll back the cache, show
  an error toast, and surface a persistent sync status/banner. Successful mutations
  invalidate the workspace query to reconcile server state.
- **Recurrence** completion uses a transactional idempotent RPC (`complete_task`) with a
  client-generated successor id so optimistic state matches the server result and
  repeated completions cannot duplicate occurrences.
- **Offline reads:** the query cache is persisted to localStorage (workspace queries only,
  24h max age) and refetched on window focus. Writes require connectivity in this phase.
- **Security-critical cache clearing:** the in-memory query cache and persisted cache are
  cleared on sign-out and on any account switch. The persister writes synchronously
  (throttling disabled) so a delayed write cannot restore a previous user's cached data
  after logout.
- Concurrency remains last-write-wins per record; realtime subscriptions and conflict
  resolution are deferred until needed.

### Database security

- Row-Level Security is enabled on every user table (`profiles`, `projects`, `tasks`,
  `notes`, `focus_sessions`); all policies require `auth.uid()` ownership for select,
  insert, update, and delete.
- Foreign keys do not enforce cross-row ownership by themselves; a trigger
  (`enforce_task_links`) rejects tasks linked to another user's project or recurrence
  source.
- `replace_workspace(jsonb)` performs backup import and workspace erase transactionally
  as the authenticated user, forcing `user_id = auth.uid()` and ignoring any client
  ownership values. Tasks are inserted in two passes so a successor may precede its
  source in the payload.
- `anon` has all privileges revoked on application tables and RPCs; `authenticated` has
  the required grants and RLS remains enforced.
- Service-role responsibilities are limited to the `delete-account` Edge Function, which
  verifies the caller's JWT before using the admin API to delete the auth user (cascade
  removes all owned rows).

### Account lifecycle

- Settings exposes sign-in status, sign-out, workspace erase (scoped to the active mode),
  backup export/import (replace account workspace when signed in), and permanent account
  deletion behind a confirmation dialog.
- Export always produces the same versioned backup format v2; importing into a signed-in
  account replaces the cloud workspace atomically. Version 1 prototype backups migrate as
  before.

## Trade-offs

- **Optional auth vs forced sign-in:** optional accounts preserve local workflows and
  offline use but mean data can live in two places; the migration dialog and clear
  mode/status indicators manage this explicitly.
- **Optimistic cache vs server truth:** snappy UI and offline reads at the cost of
  best-effort rollback when concurrent mutations fail; query invalidation reconciles.
- **localStorage query cache vs IndexedDB:** simpler, synchronous, small personal data;
  can be swapped later if workspace payloads grow.
- **Edge Function for deletion:** required by Supabase auth admin API; adds one deployed
  function with minimal code.

## Verification

- Unit/component tests cover mappers, backend query shapes, auth flows, cache clearing,
  optimistic cloud actions/rollbacks, migration prompts, and error recovery.
- A live `scripts/verify-rls.mjs` check creates two temporary users and asserts cross-user
  read/write denial, ownership trigger rejection, RPC idempotency, workspace replacement
  isolation, and delete-account Edge Function cascade against a real Supabase project.
- A live `scripts/verify-cloud-e2e.mjs` check drives the real browser against Supabase:
  authenticated workspace load, optimistic creation persisted server-side, reload
  persistence, sign-out cache clearing, local-workspace separation, and fresh sign-in
  restoration.
- The live checks and staging deployment require the owner's Supabase/Vercel setup
  (tracked in `docs/supabase-setup.md`).
