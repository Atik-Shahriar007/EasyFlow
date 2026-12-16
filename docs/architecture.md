# EasyFlow architecture notes

## Prototype boundary

The prototype is a client-side React application built with Vite. It uses local browser state to demonstrate flows and styling. It has no backend, login, shared database, or external integrations.

The prototype is intentionally disposable. Product behavior and information architecture should be validated before selecting production services or promising synchronization.

## Data concepts

The user-facing concepts are:

- **Task:** title, optional details, due date, priority, completion state, and optional project reference.
- **Note:** title, body, type, and updated timestamp.
- **Project:** name, optional description, color, and related task references.
- **Attachment:** a future metadata record linked to a task, note, or project. The prototype does not persist uploaded media.

These fields are discussion aids, not a finalized database schema.

## Production seams to decide later

- Account model, sign-in method, and account recovery.
- Encrypted transport, authorization, storage region, export, and deletion.
- Reminder delivery, time zones, recurring dates, and offline behavior.
- Attachment size/type limits, malware scanning, retention, and costs.
- Search indexing and whether search is local or server-backed.
- Backup, synchronization, conflict resolution, and data portability.

## Engineering expectations for a production build

- Keep business rules separate from presentation components.
- Validate and test dates, time zones, priority ordering, and completion changes.
- Use semantic controls, keyboard navigation, focus management, and readable contrast.
- Avoid collecting analytics or requesting browser permissions without a clear user benefit and visible choice.
- Add automated tests for the core capture, edit, search, and reminder flows before expanding the feature set.
