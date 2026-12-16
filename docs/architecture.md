# EasyFlow architecture notes

## Prototype boundary

The prototype is a client-side React application built with Vite. It uses browser `localStorage` to persist task, note, and project demo records in one browser profile. There is no backend, sign-in, cross-device synchronization, or cloud media storage. Prototype backups are versioned JSON files and imports require confirmation.

The prototype is intentionally disposable. Validate product behavior and information architecture before choosing production services.

## User-facing data concepts

- **Task:** title, optional details, due date, priority, completion state, and optional project reference.
- **Note:** title, body, type, and updated timestamp; editing updates its local recency order.
- **Project:** name, optional description, color, and related task references.
- **Attachment:** a future metadata record linked to a task, note, or project. The current file picker is temporary and does not persist content.
- **Sketch:** a future drawing record linked to a note or project. The current canvas is a disposable interaction sample.

These concepts are discussion aids, not a finalized database schema.

## Production decisions to make later

Decide the account and recovery model, authorization rules, storage region, data export/deletion, and backup policy. Define reminder delivery and time-zone behavior. Set attachment limits, malware scanning, retention, and cost expectations. Choose search indexing, offline behavior, synchronization, and conflict resolution based on validated needs.

## Engineering expectations

Keep business rules separate from presentation components. Test local date handling, task completion, priority ordering, search, and import/export boundaries. Use semantic controls, keyboard navigation, focus management, and readable contrast. Avoid collecting analytics or requesting browser permissions without a clear user benefit and visible choice.
The prototype keeps finishing styles in `prototype/src/polish.css` so visual adjustments can be reviewed separately from the main layout rules.
A visible focus treatment is a baseline, not a substitute for testing with keyboards and assistive technology.
Reduced-motion support should be preserved when the prototype evolves into production interactions.
