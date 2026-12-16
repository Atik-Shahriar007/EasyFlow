# EasyFlow

EasyFlow is a calm, lightweight workspace for keeping daily tasks, notes, reminders, and project ideas in one place. It is designed for students, professionals, and anyone who wants practical organization without the setup overhead of a large productivity suite.

The repository currently contains a front-end prototype. It demonstrates the proposed experience and uses browser storage for local demo data; it is not a production-ready service and does not sync between devices.

## Prototype

The interactive prototype lives in [`prototype/`](prototype/). It is built with React and Vite.

```bash
cd prototype
npm install
npm run dev
```

To create a production bundle for local review:

```bash
npm run build
npm run preview
```

## Product direction

- [Product brief](docs/product-brief.md): users, problems, principles, and initial scope.
- [Feature roadmap](docs/feature-roadmap.md): staged delivery plan and acceptance checks.
- [Prototype guide](prototype/README.md): implemented screens, demo interactions, and limitations.
- [Architecture notes](docs/architecture.md): prototype boundaries and likely production seams.

## Current status

The project is in the concept and prototype stage. The current implementation is intended to validate navigation, task capture, notes, reminders, prioritization, and lightweight project planning before any production backend is selected.
