# Design

## Context

See proposal.md (Why) and the delta spec for the behavior. After F04-F09 the target's shell
(`client/src/App.tsx`) is a `min-h-svh` flex column: a header (`px-4 py-4 sm:px-6`, no safe-area
insets) and a `main` (`mx-auto max-w-7xl flex-1 p-6`) that grows with its content, so the
document scrolls when the study page is taller than the viewport. `client/src/study/StudyPage.tsx`
renders `StudyContainer` (flex column, `min-h-0 flex-1`, no padding), `CardSurface` (`flex-1
min-h-0 overflow-y-auto rounded-2xl`), `CardSkeleton` and the grading grid;
`client/src/study/VocabularyCard.tsx` already copies legacy's image/content sections and the
`md` row layout. `client/index.html` already has `viewport-fit=cover`, so `env(safe-area-inset-*)`
is non-zero on notched devices and under the Chrome DevTools safe-area override the tests use. No
server or database work.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`; `html, body { height: 100% }`, `body { margin: 0 }` | `client/src/index.html`, `client/src/styles.scss` |
| Shell: `mat-toolbar.header` (`display: block; height: auto; padding: env(safe-area-inset-top) 0 0; border-bottom`), its `nav` `padding: 0 max(1rem, env(safe-area-inset-right)) 0 max(1rem, env(safe-area-inset-left)); max-width: 90rem; min-height: 64px; flex-wrap: wrap`; then `<app-provider-billing-alert>` (F58), then `<main>` (`padding: 1px max(1rem, inset-right) env(safe-area-inset-bottom) max(1rem, inset-left); max-width: 90rem; margin: 50px auto 0`) | `client/src/app/app.component.{html,css}` |
| Study route (`:host:has(app-learn-card)`, i.e. every state of the study page, start state included): host `display: flex; flex-direction: column; height: 100dvh; overflow: hidden`; header `flex-shrink: 0`; `main` `flex: 1; min-height: 0; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); overflow: auto; overscroll-behavior: contain` | `client/src/app/app.component.css` |
| `app-learn-card` `display: block; height: 100%`; `.learn-card-container` `padding: 1rem; margin: 0 auto; max-width: 1200px; height: 100%; min-height: 0; display: flex; flex-direction: column; gap: 1rem`; `.learn-card` `flex: 1; min-height: 0; overflow-y: auto; border-radius: 16px`; `.grading-buttons-container` `flex-shrink: 0` (grid as F04/F08) | `client/src/app/study/learn-card/learn-card.component.css` |
| Vocabulary card host `display: flex; flex-direction: column; height: 100%`; `.image-section` `flex: 1; min-height: min(10rem, 25dvh); overflow: hidden`, gallery `position: absolute; inset: 0`, image `width/height: 100%; object-fit: cover`; `.content-section` `flex-shrink: 0; padding: 1rem`. From 768 px: host `flex-direction: row`; image `flex: none; min-height: 0; width: 55%`; content `flex: 1; min-width: 0; overflow-y: auto; overflow-x: hidden` | `client/src/app/study/image-card.css`, `learn-vocabulary-card.component.css` |
| Below 768 px a long card overflows the host (content does not shrink), so `.learn-card` is the scroll container: the image (≥ `min(10rem, 25dvh)` = 160 px at 844 px high) scrolls away with the texts while the header and grading row stay | same |

## Target design

### Shell (`client/src/App.tsx`)

- Root: `flex flex-col`; on the study route (`studySourceId` non-null, i.e. legacy's
  `:has(app-learn-card)`) `h-dvh overflow-hidden`, else `min-h-svh` as today.
- Header (every page, as legacy's single toolbar): `shrink-0`, top padding
  `pt-[calc(1rem+env(safe-area-inset-top))]` (today's `py-4` plus the inset, legacy's
  "grow by the inset"), sides `pl-[max(1rem,env(safe-area-inset-left))]`
  `pr-[max(1rem,env(safe-area-inset-right))]` with the existing `sm:` 1.5rem kept as the minimum
  (`sm:pl-[max(1.5rem,env(safe-area-inset-left))]`, same for the right).
- `main` on the study route: `min-h-0 w-full flex-1 overflow-auto overscroll-contain` with padding
  `pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]`
  and no other padding (legacy's study `main`); other pages keep `p-6` and get
  `pb-[max(1.5rem,env(safe-area-inset-bottom))]` and the same `max()` sides, as legacy's non-study
  `main` keeps clear of the insets. The class choice lives in one small helper next to `page()`.

### Study page (`client/src/study/StudyPage.tsx`)

- `StudyContainer`: add `h-full p-4` (legacy `.learn-card-container`: padding 1rem, height 100 %),
  keeping `mx-auto max-w-[1200px] min-h-0 flex-col gap-4`.
- `CardSurface` already matches `.learn-card` (`flex-1 min-h-0 overflow-y-auto`); grading grid
  keeps `shrink-0`.
- The start state, "All caught up!" and the skeleton are unchanged; they now scroll inside `main`
  instead of the document (legacy behavior).

### Vocabulary card (`client/src/study/VocabularyCard.tsx`)

- `article`: `flex flex-1 flex-col md:min-h-0 md:flex-row`. Below `md` the article keeps
  `min-height: auto`, so a long card grows past the surface and `CardSurface` scrolls (legacy's host
  overflowing `.learn-card`); from `md` it is held to the surface height so the text column scrolls.
- Image section: keep `relative w-full flex-1 overflow-hidden min-h-[min(10rem,25dvh)]` and
  `md:w-[55%] md:flex-none md:min-h-0` (already there); content keeps `shrink-0` and
  `md:overflow-y-auto md:overflow-x-hidden md:min-w-0 md:flex-1`.
- `CardSkeleton` gets the same `md:min-h-0` so loading does not jump.

No new component, no new dependency, no CSS file: Tailwind arbitrary values with `env()` and
`dvh`, as the `responsive-design` skill allows.

## Test port plan

New file `test/tests/study-layout.ui.test.ts` (Chromium project only; the tests set their own
viewport, so they are not tagged `@phone`). Both tests use `createCard` from `test/db.ts`
(already ported with legacy SQL), `page.route` for `**/api/image/<id>` exactly as legacy (an image
response stub is part of the legacy arrangement; the image endpoint itself is covered by F04), and a
CDP session for `Emulation.setSafeAreaInsetsOverride`.

| Legacy test | Target test | Notes |
| --- | --- | --- |
| `study-layout.spec.ts` › "long mobile vocabulary cards retain their image while scrolling" | `study-layout.ui.test.ts`, same title | Verbatim: data, SVG, every assertion, both `testInfo.outputPath` screenshots. No locator change expected. |
| `study-layout.spec.ts` › "vocabulary study fits the safe viewport at ${width}x${height}" | ported with F31 (see FEATURES.md) | Its last assertion is the profile menu's "Settings" item, which app-shell shows only once the settings page exists. |
| (target-only stand-in) | `study-layout.ui.test.ts` › "vocabulary study keeps the safe viewport at ${width}x${height}" | The legacy test's body verbatim (three viewports, data, insets, every `assertFits` check, "Correct" bounds, wheel, profile position, screenshots), ending with `profile.click()` and the menu item "Sources" visible instead of "Settings". F31 deletes it when it ports the legacy test. |
| (target-only) | "Phone card", "Tablet card" | The two scenarios of "Vocabulary card layout", comparing bounding boxes of the image, the heading and the article. |
| (target-only) | "Long tablet card scrolls its text column" | Reuses the legacy long-card data at 1024x768: the content section (parent of the heading "die Entscheidung") overflows, a wheel over it scrolls it, the image's bounding box stays and the window does not scroll. |
| (target-only) | "Study page states without a card fit the safe viewport" | 390x844 with the legacy insets: the start state, the loading placeholder (the card response held with `page.route` until checked, then released) and "All caught up!" (reached by starting with no card, so no grading and no dependence on the time of day) each keep the document at the viewport size. |

## Observations

- **Settings menu item**: the legacy safe-viewport test ends on the profile menu's "Settings" item.
  The `app-shell` spec adds menu links only with their pages, so adding it now would be half-wired.
  Choice: move that legacy test to F31 and keep its layout assertions in a target-only stand-in
  (recorded in FEATURES.md for F10 and F31).
- **Header insets on every page**: legacy's header pads by the top inset on every route (one
  toolbar), and its non-study `main` keeps clear of the side and bottom insets. Kept for all pages;
  untested in the legacy suite.
- **Start state, skeleton and "All caught up!"** are inside legacy's full-viewport layout too
  (`:has(app-learn-card)` matches the whole study route), so their overflow scrolls inside `main`,
  not the document. Kept; untested in the legacy suite, so the target-only test "Study page states
  without a card fit the safe viewport" covers them. Existing UI tests only use visibility, which
  `main` scrolling does not change.
- **Tablet text column scrolling**: legacy's `.content-section` scrolls on its own from 768 px, but
  the legacy suite only checks long cards on a phone. The target-only "Long tablet card scrolls its
  text column" covers it.
- **`overscroll-behavior: contain`** on the study `main` stops scroll chaining to the document;
  the wheel test checks `window.scrollY` stays 0.
- **Legacy `main` max-width 90rem** versus the target's existing `max-w-7xl`: unchanged here (F01
  choice); the study container is capped at 1200 px in both.
- Suspected legacy quirk kept: below 768 px the vocabulary card host is `height: 100%` but its
  content does not shrink, so long cards overflow the host and the card surface scrolls rather than
  the host. Reproduced through the article's default `min-height` instead.
- Left to later items: the other card types' layouts (F83), the Pomodoro progress bar and status
  in the header (F89), the provider billing alert between header and `main` (F58), the "Settings"
  item and the legacy safe-viewport test (F31).
