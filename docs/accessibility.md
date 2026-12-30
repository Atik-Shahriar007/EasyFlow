# EasyFlow accessibility notes

EasyFlow targets **WCAG 2.2 AA** for the production web app. This document records what
is verified automatically, what is covered by keyboard journeys, and what still requires
manual testing.

## Automated verification

- **Tool:** `@axe-core/playwright` with rule tags `wcag2a`, `wcag2aa`, `wcag21a`,
  `wcag21aa`, `wcag22aa`.
- **Pages scanned with seeded data in both light and dark themes:**
  Today, Tasks, Notes, Projects, Project detail, Priority, Focus, Settings.
- **Additional states scanned:** task edit dialog, command palette (light and dark),
  sign-in page.
- **Result:** zero axe violations in `e2e/accessibility.spec.ts`.

### Contrast

Colours are driven by semantic tokens in `src/styles/tokens.css`.

| Pair (light) | Ratio | Pair (dark) | Ratio |
|---|---|---|---|
| text on surface | 15.7:1 | text on surface | 15.1:1 |
| muted text on surface | 6.7:1 | muted text on surface | 8.4:1 |
| subtle text on surface | 5.1:1 | subtle text on surface | 6.0:1 |
| accent text on surface | 6.8:1 | accent text on surface | 8.1:1 |
| white on accent button | 5.2:1 | dark ink on accent button | 7.6:1 |
| danger text on surface | 5.7:1 | danger text on surface | 7.1:1 |
| success text on surface | 6.4:1 | success text on surface | 9.5:1 |
| warning text on surface | 6.4:1 | warning text on surface | 8.9:1 |

Rendered contrast is also checked by axe's `color-contrast` rule in both themes; the
status indicator, badges, banners, chips, dialogs, menus, and toasts are included.

## Keyboard and focus coverage

Playwright journeys exercise:

- Skip link to `#main-content`; landmarks (`header`, `nav`, `main`).
- Navigation links with `aria-current="page"` for the active section.
- Dialogs: initial focus on the first field (or Cancel on destructive confirmations),
  Tab/Shift+Tab focus trapping, Escape dismissal at document level, and focus return to
  the opener (including when opened immediately via deep link).
- Menu: `ArrowDown`/`ArrowUp`/`Home`/`End`, `Enter`/`Space`, Escape, outside click, focus
  return to trigger.
- Command palette: combobox + listbox with `aria-activedescendant`, `↑/↓/Home/End`,
  Enter to open the deep link, Escape to close, focus restore.
- Global shortcuts: `N` quick capture, `/` and `Ctrl/⌘+K` palette, `?` shortcut guide,
  ignored while typing or when a modal is open.
- Task, note, project forms: labelled inputs, validation errors linked with
  `aria-describedby`/`aria-invalid`, `aria-pressed` filters, checkbox labels.

## Reflow, zoom and motion

- The full route set is checked for horizontal overflow at **320px** width in dark mode.
- Tasks is checked at **640px** width, equivalent to 200% browser zoom from a 1280px
  desktop viewport.
- Mobile form/search inputs use 16px text to prevent automatic zoom on focus.
- `prefers-reduced-motion: reduce` sets all animations/transitions to near-zero duration;
  an e2e test emulates reduced motion and asserts computed transition durations.
- Very narrow screens collapse the top-bar status label to an accessible dot with an
  `aria-label` rather than overflowing.

## Themes

- Modes: System / Light / Dark, persisted in `localStorage` (`easyflow:theme`).
- A pre-paint script applies the resolved theme before React mounts to avoid flashing.
- System mode follows live `prefers-color-scheme` changes.
- No component styles hardcode colours; all use semantic tokens.

## Cross-browser instrumentation

- Chromium runs the complete Playwright suite.
- Firefox runs `e2e/cross-browser.spec.ts` (quick capture, reload persistence, palette
  deep link, dark theme).
- Manual checks are still recommended in Safari/WebKit and real mobile browsers before a
  wider public launch.

## Remaining manual / future checks

- Screen reader walkthroughs (NVDA on Windows, VoiceOver on macOS/iOS) for the main task,
  note, project, focus, and search flows.
- Windows high-contrast / forced-colors mode check.
- User testing with assistive-technology users on real devices.
- WebKit/Safari automated coverage (not currently in CI).
- PWA install/offline app-shell behaviour is deferred (see ADR 0006).
