# EasyFlow production transition plan

**Status:** Production frontend work has started. Provider, account, hosting, reminder, and privacy choices remain open; settle them before connecting real user data or preparing a release.

The production web app is being built alongside the disposable interaction prototype. Keep the first release focused on dependable personal task and note workflows. Do not start with a native mobile app, collaboration system, or media library.

> **Current execution:** day-to-day delivery follows the [production roadmap](production-roadmap.md) and the [ADRs](adr/). Product scope and architecture decisions resolved after this document are recorded there.

This plan builds on the [product brief](product-brief.md), [feature roadmap](feature-roadmap.md), and [architecture notes](architecture.md).

## Current starting point

The `prototype/` directory contains the React and Vite interaction concept. It stores demo tasks, notes, and projects in the current browser profile. Versioned JSON backup and restore are available. It has no server, accounts, cross-device sync, scheduled reminders, or durable media storage.

The separate `app/` directory is the production frontend foundation. Its first slice supports adding, completing, filtering, and deleting tasks in page memory only. It is not connected to account storage and must not be used for personal data. The prototype's temporary media picker and sketch canvas also do not save content.

## Recommended first-release boundary

Build a responsive web app for individual users. Keep the current React foundation unless a short technical spike identifies a blocking issue. A progressive web app can be considered later; native iOS or Android work is outside this plan.

The first release should make these workflows reliable:

- Create, edit, complete, delete, filter, and search tasks.
- Create, edit, delete, and search notes.
- Add due dates and simple priority choices.
- Group related tasks under lightweight personal projects.
- Sign in, recover access, and use the same private data across sessions.
- Export account data and request permanent account deletion.
- Use the core flows with keyboard and assistive technology on phone, tablet, and desktop layouts.

Treat reminder delivery as a scoped production feature only after its channel and reliability promise are chosen. A reminder should be opt-in, use a clearly selected time zone, and report its delivery state where practical. Do not promise delivery while a device is offline unless a tested server-side delivery path supports that promise.

Keep persistent image, video, and audio attachments out of the first release. Add them only after storage location, file limits, access checks, retention, deletion, and malware handling have been decided. The existing sketch interaction also remains a prototype-only feature until users validate a saved drawing workflow.

## Proposed technical direction

- **Client:** Keep React and Vite. The production app uses TypeScript. Move data and validation logic into typed modules before the production feature set grows. Avoid a large rewrite of the prototype UI before validating the first workflows.
- **Data service:** Select a managed backend that supports authenticated users, server-enforced per-user authorization, schema migrations, backups, and a supported deployment region. A relational database is the starting recommendation because tasks, projects, notes, and reminders have clear relationships.
- **Authorization:** Every server-side query and mutation must enforce ownership. Test cross-account access denial; hiding another user's data only in the client is not sufficient.
- **Storage:** Keep user content private by default. Store only data required for the chosen MVP. Add object storage in a later phase if persistent attachments are approved.
- **Operations:** Separate local, staging, and production configuration. Keep secrets out of the browser bundle. Use automated migrations, deployment rollback, redacted error monitoring, and a tested backup-restore process.
- **Offline behavior:** Start online-first. Show clear connection and save failures. Add offline writes and conflict resolution only if user research makes them a release requirement.

The backend provider, sign-in method, hosting service, and launch region remain open decisions. Compare options against data ownership, recovery, server-side access controls, export and deletion support, operational effort, and budget before committing to a provider.

## Delivery stages and exit checks

### 0. Validate product scope

Review the prototype's core capture, retrieval, and daily review flows with representative students and professionals. Record confusion and missing steps. Set usability targets from the observed baseline rather than inventing targets now.

**Exit check:** agree on the first-release workflows and remove features that do not support them.

### 1. Resolve production decisions

Write a short product requirements document and architecture decision records. Choose the launch region, account and recovery model, backend and hosting, reminder channel, privacy commitments, and online/offline expectations. Define data export and deletion behavior before real user content is stored.

**Exit check:** the product owner approves scope, data handling, service budget, and the provider choice.

### 2. Build the production foundation

The `app/` scaffold and in-memory task workflow are now in place. Keep the prototype review path intact. After the service and account decisions are approved, establish local and staging environments, account access, database migrations, per-user authorization, input validation, CI checks, and error handling. Add test accounts and seed data for development only.

**Exit check:** automated tests prove that users can access only their own records, migrations can be applied and rolled back safely, and staging can be restored from a backup.

### 3. Complete the personal-use MVP

Implement task and note creation, editing, completion, deletion, filters, search, due dates, priorities, and lightweight projects. Add account recovery, export, deletion, loading and error states, and accessible responsive behavior. Migrate only the data concepts needed by these workflows.

**Exit check:** end-to-end tests cover the main task and note journeys; data persists after sign-out and sign-in; export and deletion work; keyboard and screen-reader checks cover the same journeys.

### 4. Add approved reminder delivery

Implement only the reminder channel selected in Stage 1. Store the user's time zone and preference. Test daylight-saving transitions, retries, duplicate prevention, permission withdrawal, and failed delivery. Keep in-app due and overdue views usable when external delivery fails.

**Exit check:** reminder behavior matches the user-facing promise across supported time zones and delivery failures are visible and recoverable.

### 5. Prepare a limited production release

Review privacy and security controls, accessibility, responsive behavior, service limits, support and deletion procedures, monitoring, and backup restoration. Run a small release with clear feedback and rollback paths. Review real usage before adding attachments, collaboration, AI, or integrations.

**Exit check:** the team can deploy, monitor, restore, support, and safely remove user data in the selected launch environment.

## Decisions before connecting user data

1. **Launch and hosting:** Which country or region should hold user data, and what monthly service budget is acceptable?
2. **Account access:** Should the first release use email and password, passwordless email, or another sign-in method? What account recovery path is required?
3. **Reminders:** Which channel matters first: in-app, email, browser push, or a combination? What delivery limits should the interface explain?
4. **Offline use:** Is online-first acceptable for the first release, or must users create and edit records without a connection?
5. **Attachments:** Can persistent media wait until after the personal-use MVP?
6. **Prototype continuity:** Should the prototype remain available as a separate review path while production code is added?

## Explicitly deferred

Native mobile apps, team workspaces, sharing and collaboration, calendar-provider sync, AI-generated plans, complex automation, persistent media uploads, and a full diagram editor remain outside the first release. Revisit them only when user feedback supports the added data, permission, cost, and support burden.
