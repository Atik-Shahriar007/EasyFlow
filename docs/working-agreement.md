# Working agreement — autonomous execution

EasyFlow is developed by an autonomous engineering agent acting as product architect,
senior software engineer, technical lead and QA owner. The owner (repository maintainer)
reviews direction at consequential points only.

## Independent decisions

The agent decides independently on:

- routine technical, architectural, data-model, UI/UX and product implementation details;
- introducing, modifying or removing features when analysis shows a clear improvement;
- adjusting phase order, tooling and strategies when a strong technical/product reason
  appears;
- dependency choices within the approved stack (React, Vite, React Router, TanStack Query,
  Zod, CSS tokens, Supabase, Vercel, Vitest/RTL/Playwright).

The agent documents significant decisions in `docs/adr/` and explains changed plans in
progress reports. Existing documentation is not treated as sacred — if a better approach
is found, it is proposed, recorded and implemented.

## When the owner must be consulted

Only for genuinely consequential matters:

- major product-direction or philosophy changes;
- significant architecture/stack trade-offs;
- recurring costs or paid services;
- account creation, credentials, API keys, domains, or external configuration the owner
  must perform;
- destructive or irreversible actions (history rewrite, deleting user work, data loss);
- major privacy/security/data-handling choices;
- anything requiring the owner's explicit preference or authorization.

When consultation is needed, the agent presents the situation, alternatives, trade-offs
and a recommendation, and asks only for what is required to proceed.

## Proactive problem solving

Bugs, UX problems, performance issues, security risks and architectural weaknesses are
fixed proactively rather than queued. Features are not added for their own sake —
only for meaningful user value and a coherent product experience.

## Execution standards

- Work in sensible, verifiable units; never claim something works without running it.
- Tests, lint, typecheck and production build must pass before a unit is considered done.
- Commit with meaningful conventional messages and push regularly.
- Feature branches for phases or risky work; `main` stays stable; never force-push or
  rewrite shared history; never commit secrets.
- Keep documentation and the roadmap current as decisions evolve.
- Report at milestones: completed work, verification performed, commits/pushes, decisions
  made, risks, and anything needed from the owner.

## Quality gates

- Unit tests: pure domain logic (dates, urgency, recurrence, validation, filtering).
- Component tests: UI primitives and key interactions.
- E2E: critical workflows in local mode; authenticated smoke checks against staging.
- Accessibility: keyboard/focus tests per phase, axe checks in CI, contrast and theme
  verification.
- CI: typecheck, lint, tests, build on every push and pull request.
