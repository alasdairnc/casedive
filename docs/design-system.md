# CaseDive Design System

## Typography

Self-hosted variable fonts (latin subset, woff2) in `src/fonts/`, declared via
`@font-face` in `src/index.css` and exposed as CSS custom properties. Vite puts
a hash in the filenames, so browsers can cache them for a year:

- Display/headlines/wordmark: Space Grotesk (`--font-display`)
- Body/UI: Inter (`--font-body`)
- Code/§ markers: JetBrains Mono (`--font-mono`)
- Labels: Inter, 12–13px, weight 600, sentence case, normal letter-spacing

All three have system fallbacks (`system-ui`, `ui-monospace`) so the UI still renders
if a font fails to load. Reference fonts only via `var(--font-*)` — no inline font stacks.

Copy is sentence case ("Sign in", "Try again", "Reset filters"). No
`textTransform: "uppercase"` or wide letter-spacing on buttons, nav, labels or
headings. Minimum text size is 12px; body copy is 14px.

## Colors

Direction: **bold professional dark**. There is a single (dark) theme — no light mode,
no theme toggle.

- `#0B1220` bg, `#0F1A30` surfaces, `#E8EDF5` text, `#2DD4BF` accent, `#F59E0B` amber
- **Teal is the only primary button colour** (`buttonBg`, hover `buttonBgHover`,
  text `buttonText`). `accentSoft` is a solid teal tint for pressed/selected states
  and count badges.
- Amber (`accentOlive`) is for warnings and highlights only, never buttons.
- `accentRed`/`accentGreen` stay semantic (error/destructive, verified/success).

`themes.js` exports only `themes.dark`; `ThemeContext` always provides it (`useTheme()`
returns the dark theme; there is no `useThemeActions`/`isDark`/`toggleTheme`).
Contrast is gated by `themes.test.js`: text ≥7:1, secondary/tertiary ≥4.5:1 on
bg/bgAlt/cardBg. `textFaint` (3.5:1) is for decoration, not readable text.

## Buttons

Use `src/components/ui/Button.jsx` for every button and button-styled link. Don't
hand-roll button styles or mutate styles in `onMouseEnter`/`onMouseLeave`.

- `primary` — teal fill; the one main action in a view (Research, Sign up, form submit)
- `secondary` (default) — outlined; Export PDF, example chips, Re-run
- `ghost` — no border; header nav items, Report, Sign out, icon buttons
- `danger` — outlined red; destructive actions such as Clear all
- `link` — inline teal text link (footer links, "View on CanLII")
- `toggle` — on/off chip; pass `pressed` (sets `aria-pressed`)
- Sizes: `sm` (32px), `md` (40px, default), `lg` (46px), `icon` (36px square — always
  give it an `aria-label`). `pill` rounds it; `href` renders an `<a>`.

It forwards `ref`, `data-testid` and `aria-*` to the native element, defaults
`type="button"`, and passes the event to `onClick`.

## Layout and tokens

Non-colour tokens live in `src/lib/ui.js` (a plain module, safe for node-env tests):

- `RADIUS` — `md` (8) buttons/inputs/selects, `lg` (12) cards/panels/modals/callouts,
  `pill` chips/toggles/badges
- `CONTENT_MAX_WIDTH` (760) for the page column, `HEADER_MAX_WIDTH` (1200, equal to
  `WIDE_MAX_WIDTH`) for the header and footer, `PAGE_GUTTER` (24)
- `WIDE_LAYOUT_QUERY` — at 1080px and up, once a result has loaded, the results page
  widens to `WIDE_MAX_WIDTH`: cards in a main column, and a sticky
  `RESULTS_SIDEBAR_WIDTH` (320) sidebar with jump links, Export PDF and Suggested
  Links. Legal Analysis opens the main column, under the summary. Below 1080px, and
  on the landing page, everything stays in the 760 column. At every width, once a
  result has loaded, the search form collapses into `SearchSummaryBar` until "Edit
  search" (phones too, since December 2026: the open form filled their first screen).
  Results render each piece once per layout (conditional render, never a hidden
  duplicate), so e2e locators stay unique.
  Phones read in this order: summary, Legal Analysis, the "arrested or charged" box,
  cards, links. On desktop that box follows the cards.
- Statutes outside the Criminal Code are labelled "Other Statutes", not "Civil Law",
  because they include the CDSA and YCJA. The data key is still `civil_law`.
- Card wording for offence types, penalties and citations lives in
  `src/lib/statuteDetails.js`. Statute data is per section, so never let a card imply a
  subsection or drug schedule that the data doesn't separate.
- About, Privacy and Terms are static files styled by `public/pages.css`. Production's
  CSP blocks inline `<style>` blocks, so don't add any there.
- `MOBILE_NAV_QUERY` — at or below 719px the header collapses into a Menu toggle;
  read it with `useMediaQuery` (`src/hooks/useMediaQuery.js`). Render one DOM copy of
  each nav item, never a hidden duplicate. Signed out, the bar shows Sign in
  (`secondary`, `ghost` on phones) and Sign up (`primary`), each opening the account
  dialog on its own tab. Both stay in the bar on phones; below 360px Sign in moves
  into the Menu and the logo drops to 24px below 400px so they fit.

## Focus and accessibility

- `src/index.css` has a global teal `:focus-visible` ring. Never set inline
  `outline: "none"` on a focusable element, or the ring disappears.
- Dialogs put `role="dialog"`, `aria-modal` and an accessible name on the panel, close
  on Escape, and move focus inside on open.

## Implementation

- All component styling is inline via `ThemeContext` — no CSS framework
- Do not add Tailwind, CSS modules, or styled-components
- Never do string or number maths on theme tokens (hex→rgba etc.): several unit tests
  mock `useTheme` with a shape where every token is `undefined`. Add a literal token
  to `themes.dark` instead.
- No `document`/`window` access at module scope in components (`ResultCard.jsx` is
  imported by a node-env CI test)
- Colour tokens defined in `src/lib/themes.js`; font tokens in `src/index.css` `:root`
- `ThemeContext.jsx` provides theme to all components

## Looking at the UI

- `npm run shots` takes pictures of the main screens. It needs no keys. Use it for any
  visible change.
- `npm run shots -- --panel` takes every screen the persona reviewers look at (lawyer,
  student, accused, layperson, newcomer, designer). The answer in them is a hand-written
  sample, so it can't show problems with what the AI writes.
- `npm run real-answers` saves real answers to three fixed scenarios (`car-search`,
  `assault`, `robbery`) in `tmp/real-answers/`. It runs the site's own code on the
  owner's Claude plan, not the API key, and reuses an answer until that code changes.
  Never in CI.
- `npm run shots -- --panel --answer assault` shows a saved real answer instead of the
  sample. `00-answer.txt` beside the pictures says which one they show.

The panel is for a big visible change to a main screen or a change to
`src/lib/prompts.js`, not for every PR.
