# EasyFlow production app

This directory is the production app in development. It is separate from `../prototype`, which remains the interaction prototype.

## Run locally

```bash
npm install
npm run dev
```

Check the TypeScript build and production bundle with `npm run build`. Run the configured linter with `npm run lint`.

## Current task slice

The app currently supports adding, completing, filtering, and deleting tasks in the open page session. Tasks live only in React memory and disappear on reload. Authentication, backend persistence, reminders, and account data export are not connected. Do not enter confidential or personal data.

The backend provider and account model remain open decisions in [the production transition plan](../docs/production-transition-plan.md).
