# ADR 0006 — Theming, accessibility baseline and frontend performance

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

Phase 6 turns the design tokens and accessible primitives from Phases 0–4 into a
verified, consistent experience across light and dark themes, establishes automated and
documented accessibility checks, and removes the single large-bundle warning from the
Vercel build.

## Decisions

### Theme system

- Theme modes are **System, Light, and Dark**, with the preference stored locally under
  `easyflow:theme`. `ThemeProvider` exposes `mode`, `resolvedTheme`, and `setMode`; it
  listens to `prefers-color-scheme` changes while in System mode and applies the resolved
  value to `document.documentElement.dataset.theme`.
- Dark mode remains a pure **token override** in `src/styles/tokens.css` — no component
  hardcodes colours or branches on theme. All page component CSS uses semantic tokens.
- A tiny inline script in `index.html` applies the stored/system theme before first
  paint to avoid a light/dark flash. It falls back to light if storage is blocked.
- Settings adds an Appearance section with accessible pressed-state buttons
  (`System`, `Light`, `Dark`); `theme-color` meta tags cover both colour schemes.
- Form controls use 16px text on narrow mobile viewports to avoid browser auto-zoom on
  focus.

### Accessibility baseline

- Target: **WCAG 2.2 AA**.
- Automated coverage uses `@axe-core/playwright` with the `wcag2a`, `wcag2aa`, `wcag21a`,
  `wcag21aa`, and `wcag22aa` rule sets on seeded data across Today, Tasks, Notes,
  Projects, Project detail, Priority, Focus, and Settings in **both light and dark
  themes**, plus an edit dialog, the command palette in both themes, and the sign-in page.
  Current state: zero violations.
- Keyboard coverage is exercised by Playwright journeys: skip link, `aria-current`
  navigation, dialog focus trap and focus return, document-level Escape handling, Menu
  roving focus and typeahead-free arrow navigation, command palette
  combobox/listbox/active-descendant navigation (`↑/↓/Home/End/Enter/Esc`), global
  shortcuts (`N`, `/`, `Ctrl/Cmd+K`, `?`), and proper focus restoration after dialogs.
- Contrast is verified both through the token pair audit and through axe's rendered
  `color-contrast` rule in both themes. Text/accent token pairs meet 4.5:1 or better for
  normal text; focus rings use dedicated high-contrast tokens.
- Reflow: the full route set is checked at **320px** width (no horizontal overflow) in
  dark mode, and Tasks is checked at 640px (equivalent to 200% zoom of a 1280px desktop
  viewport). On very narrow screens, the top-bar status text collapses to an accessible
  dot with an `aria-label`.
- Reduced motion: the existing global `prefers-reduced-motion` rule suppresses animations
  and transitions; a Playwright test emulates reduced motion and asserts near-zero
  transition durations.
- Responsive touch targets: mobile nav items and icon controls are at least 44px; dialogs
  and menus use 44px option rows where practical.

### Frontend performance

- Routes are loaded with **React.lazy** per page (`src/app/lazyPages.ts`) and rendered
  inside a Suspense fallback; the shared shell and providers stay in the entry chunk.
- Rollup/Rolldown manual chunking splits third-party code into cacheable vendor groups
  (`vendor-react`, `vendor-router`, `vendor-supabase`, `vendor-query`, `vendor-zod`,
  `vendor`), so a content change in app code does not re-download framework libraries.
  The largest production chunk is now ~213 kB minified (~55 kB gzip) with no Vite
  chunk-size warning; page chunks are 2–8 kB each.
- Vitest remains isolated from local `.env` files (`envDir: 'src/test'`).

### Cross-browser and PWA decision

- Chromium runs the complete Playwright suite. **Firefox** runs a dedicated
  `cross-browser.spec.ts` smoke journey (quick capture via `N`, persistence across
  reload, command palette deep link, theme switching and computed dark background),
  keeping CI time reasonable while covering a second engine. WebKit/Safari manual checks
  remain documented as a follow-up.
- **PWA/offline app-shell service worker is deferred.** The workspace already supports
  offline reads through the persisted TanStack Query cache; adding a hand-rolled service
  worker for the app shell would introduce hashed-asset cache invalidation and update
  risks without a validated user need. This remains a post-release candidate.

### Issues found and fixed during verification

- Accessible names for filter buttons included parentheses that did not match visible
  text; buttons now expose their visible label + count naturally.
- Priority "Auto" urgency control's accessible name did not contain its visible text;
  renamed to `Auto: use automatic urgency for …`.
- Command palette muted meta text contrast was raised in both themes.
- Saving a create dialog opened from a deep link (`?new=1`) could reopen the dialog
  because the data update re-ran the URL sync before params cleared; deep-link
  suppression now persists until the URL params actually clear (covered by the
  cross-browser journey).

## Consequences

- Theme, accessibility, and bundle-size checks are part of the normal automated suite.
- Remaining manual checks (screen reader passes, forced-colors/high-contrast mode, WebKit)
  are tracked honestly in `docs/accessibility.md`.
