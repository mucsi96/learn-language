# Design

## Context

See proposal.md (Why) and `specs/card-study/spec.md` for the behavior. After F04-F06 the target has
the study page `client/src/study/StudyPage.tsx` (session check, start/continue, current card query
`["study", sourceId, "current-card"]`, `toggleReveal()`, the `grade` and `skip` mutations, a shared
`onCardProcessed()`), mounted by `client/src/App.tsx` with `key={sourceId}` for
`/sources/{id}/study`; the header in `App.tsx` (home link, `ProfileMenu`); `useSources()`
(`["sources"]`, `GET /api/sources`, ordered by id) in `client/src/sources/useSources.ts`;
`useDueCounts()` (`["due-cards-count"]`) in `client/src/home/useDueCounts.ts`; `StateChip` (legacy
`app-state` with a count: `title` = state name, text = count); in-app navigation through `AppLink`
/ `navigate()` in `client/src/lib/location.ts`. The client turns off retries and focus refetches
(`main.tsx`). This item is client-only: no endpoint, table or column changes.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| `@HostListener('document:keydown')` `handleKeydown(event)`: return when `!card()`, `currentCardData.isLoading()`, `isGrading()`, `event.defaultPrevented`, `event.repeat`, `event.isComposing`, `ctrlKey`, `altKey` or `metaKey`; return when the target `isContentEditable` or is inside `input, select, textarea, [role="textbox"]`. `key` = `event.key.toLowerCase()` when one character long, else `event.key`. `h`, `l`, or `Enter` when the target is not inside `button, a, input, select, textarea` → `preventDefault()` and `toggleReveal()`. Else when `isRevealed() && !isGrading()` and `GRADE_BY_KEY[key]` (`Red`→`Again`, `Green`→`Good`, `j`→`Again`, `k`→`Good`) → `preventDefault()` and `gradingButtons.gradeCard(grade)` | `client/src/app/study/learn-card/learn-card.component.ts` |
| `toggleReveal()`: nothing while loading or grading; on reveal stores `reviewDuration = now - cardShownAt`; flips `isRevealed` | same |
| `gradeCard(grade)`: nothing without a card or while grading; `FsrsGradingService.gradeCard` (`PUT /api/card/{id}`), then `cardProcessed` → `onCardProcessed()` | `client/src/app/shared/card-grading-buttons/card-grading-buttons.component.ts` |
| Route `sources/:sourceId/study` (title "Study") has two children: the named outlet `source-selector` with `SourceSelectorComponent` and `data: { mode: 'study' }`, and the `LearnCardComponent` | `client/src/app/app.routes.ts` |
| Header: `<mat-toolbar class="header"><nav>` with the "Learn language" link and `div.header-right` holding `<router-outlet name="source-selector">` then `<app-header>` (profile menu). `nav` is a wrapping flex row (`gap: 8px`, `space-between`, min height 64px, max width 90rem, padding 1rem); `.header-right` is `flex: 1; justify-content: flex-end; gap: 1rem`; below 600px `.header-right` and the selector's host and container are `display: contents`, so the selector button and the profile button become items of the wrapping row | `client/src/app/app.component.{html,css}`, `client/src/app/shared/source-selector/source-selector.component.css` |
| Selector: `selectedSourceId` from the route parameter; `loading = !selectedSourceId || sources.isLoading() || dueCounts.isLoading()` (Angular `resource.isLoading()` is also true while reloading) → `div.loading-placeholder` (36x150px, translucent, rounded); else (study mode, partner session → "Current turn" chip, F37) `button mat-stroked-button [matMenuTriggerFor]` with `selectedSourceName()` = the source's `name`, or "Select source" when not found; `mat-menu` with, for each source of `GET /api/sources`, `a mat-menu-item [routerLink]="['/sources', id, 'study']"` containing `span.source-link` (flex, gap 1rem): the name, then in study mode `<app-state [state] [count]>` for each entry of `dueCounts().filter(c => c.sourceId === id)` | `client/src/app/shared/source-selector/source-selector.component.{ts,html,css}` |
| `app-state` with a count: `span.state-chip` with `title` = "New"/"Learning"/"Review"/"Relearning" (else "Unknown"), text = count, white on the state colour | `client/src/app/shared/state/state.component.{ts,html,css}` |
| `refreshSession()` (after the session starts, after grading and after skipping): `currentCard.reload()`, `dueCardsService.refetchDueCounts()`, `sourcesService.refetchSources()` | `client/src/app/study-session.service.ts` |
| On a source change `LearnCardComponent` stays mounted: `clearSession()`, `isCheckingSession = true`, new session check | `learn-card.component.ts` (`constructor` effect) |
| `GET /api/sources` (F03) and `GET /api/sources/due-cards-count` (F05, `[{sourceId, state, count}]`) | `SourceController`, unchanged |

Tables: none written by this item. The selector reads `sources` (through `GET /api/sources`) and the
due counts (`cards`, `study_sessions`, `study_session_cards` through the F05 endpoint); grading keys
write exactly what the "Correct"/"Incorrect" buttons write (F04).

## Goals / Non-Goals

**Goals:** the keyboard and remote shortcuts, the study-mode source selector in the header, the
sources refetch after start, grading and skip, the seven legacy tests ported.

**Non-Goals:** the selector in admin mode on the page viewer (F16) and the JSON page, in cards mode
(F23), and its admin links for other source types (F11+); the "Current turn" chip (F37); the study
dots' reaction to a source change (F08); audio shortcuts or audio playback (F64).

## Target design

### Client

- `client/src/study/shortcuts.ts`: a pure function `studyShortcut(event: Pick<KeyboardEvent, "key"
  | "target" | "defaultPrevented" | "repeat" | "isComposing" | "ctrlKey" | "altKey" | "metaKey">,
  isRevealed: boolean): "toggle" | Grade | null` with legacy's rules in legacy's order (event
  guards, text-entry targets, `h`/`l`/`Enter`-outside-interactive → `"toggle"`, then
  `GRADE_BY_KEY` only when revealed). The target may be the `document` itself (remote key events are
  dispatched there): read `closest` and `isContentEditable` only when present. Unit tested in
  `client/src/study/shortcuts.test.ts` (Vitest in Node, no new dependency: targets are plain objects with a `closest` stub and
  `isContentEditable`, the document case an object without `closest`): each
  guard, case-insensitive letters, `Enter` on a button/link/input vs. on the body, `j`/`k`/`Red`/
  `Green` revealed and unrevealed, `Yellow`/`Blue` → `null`.
- `client/src/study/StudyPage.tsx`: one `useEffect` adds a `keydown` listener on `document` (removed
  on unmount) that, when a card is shown and none of `isLoading`, `grade.isPending` and
  `skip.isPending` is true, calls `studyShortcut(event, isRevealed)`; on `"toggle"` → `event.preventDefault()` and
  `toggleReveal()`; on a grade → `event.preventDefault()` and the same `grade.mutate({ card, grade })`
  the buttons call (ignored while `grade.isPending`, as `gradeCard` is, and while
  `skip.isPending`, as `toggleReveal()` already is since F06). The listener reads the
  latest state through a ref (or is re-subscribed on state change) so it never acts on a stale card.
  `startSession()` and `onCardProcessed()` also invalidate `["sources"]` (legacy `refreshSession()`).
- `client/src/sources/SourceSelector.tsx` (`{ sourceId }`): `useSources()` and `useDueCounts()`;
  while either `isFetching` (legacy `isLoading()` includes reloads) → a `Skeleton` of 36x150px
  (`aria-hidden`); else a shadcn `DropdownMenu` with a `Button variant="outline"` trigger whose text
  is the source name or "Select source", and `DropdownMenuContent align="end"` with one
  `DropdownMenuItem render={<AppLink href={`/sources/${encodeURIComponent(id)}/study`} />}` per
  source (role `menuitem`), containing the name and the source's `StateChip`s (filter of the due
  counts in server order) in a flex row with `gap-4`. A failed list shows "Select source" and an
  empty menu; failed due counts show no chips (the notifications are shown by the API layer).
- `client/src/App.tsx`: the route match also tells the header whether to show the selector, so the
  study route renders `<SourceSelector sourceId={…} />` before `<ProfileMenu />` inside a right-hand
  group `flex min-w-0 flex-1 items-center justify-end gap-4 max-[599px]:contents`; the header row
  becomes `flex-wrap gap-2`. Other routes render the header as today.
- Source switch: the menu link navigates in-app; `App` remounts `StudyPage` through its
  `key={sourceId}` (the target equivalent of legacy's `clearSession()` + new check), so the new
  source starts at its session check.

### Tests

- `test/db.ts`: add `getReviewLogs()` with legacy's SQL (`SELECT id, card_id as "cardId",
  learning_partner_id as "learningPartnerId", rating FROM learn_language.review_logs ORDER BY id`).
- `test/tests/study-page.ui.test.ts`: a `pressRemoteKey(page, key)` helper copied from legacy
  (`document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))`), and the tests
  below.

## Test port plan

| Legacy test (`test/tests/study-page.spec.ts`) | Target file | Notes |
| --- | --- | --- |
| "Enter key reveals and unreveals card" | `test/tests/study-page.ui.test.ts` | as is |
| "h and l toggle the card and j and k grade answers" | same | as is, with `getReviewLogs()` |
| "Green color key grades card as Correct when revealed" | same | as is, with `pressRemoteKey` |
| "all color keys map to correct grades" | same | as is, with `pressRemoteKey` and `getReviewLogs()` |
| "color keys do not grade when card is not revealed" | same | as is |
| "source selector routing works" | same | as is (`createCard` on goethe-a1 and goethe-a2) |
| "source selector dropdown shows stats" | same | as is (`createCardsWithStates`) |

Target-only tests (spec scenarios without a legacy test):

- `test/tests/study-page.ui.test.ts`: "shortcuts before the session starts", "shortcut with a
  modifier", "selector on a phone" (390x844, `expectNoSidewaysScrolling`), "source missing from the
  list", "placeholder while the due counts load" (holds `GET /api/sources/due-cards-count` with
  `page.route` until the first assertion, then lets it through), "counts follow grading", "switching to a source with a session of today"
  (`createStudySession`).
- `client/src/study/shortcuts.test.ts`: the key rule's unit tests (complex utility, many guards).

## Decisions

- **Key rule as a pure function**: the guards are many and order-sensitive; a pure function keeps
  `StudyPage` small and is unit-testable without a browser (architecture: functional core). The e2e
  tests still prove the wiring. Alternative: inline in the effect - rejected, untestable guards.
- **One document listener in `StudyPage`**: legacy listens on the document from the study component;
  the target does the same in the page that owns `isRevealed` and the mutations, so the keys reuse
  `toggleReveal()` and `grade.mutate` and can never diverge from the click and button paths.
- **Placeholder on refetch (`isFetching`)**: legacy's Angular `resource.isLoading()` is true during
  reloads, so the button briefly becomes the placeholder after start, grading and skip. Kept for
  parity (see Observations). Alternative: `isPending` (first load only) - rejected as a visible
  deviation.
- **Shortcuts ignored while a skip is pending**: F06 already made `toggleReveal()` do nothing
  while a skip is pending; the listener applies the same guard to the grading keys, so a key pressed
  after "Skip Card" can't write a review for the skipped card or race the session position update
  (see Observations). Alternative: legacy's unguarded listener - rejected, it races two writes on
  the same card and the target already guards the reveal path.
- **Selector placement through `App.tsx`'s route match**: the target has no router outlets; the one
  place that matches the path also decides the header's selector, so F16 and F23 add their modes
  there. A `mode` prop is not added until a second mode exists (YAGNI).
- **Breakpoint `max-[599px]`**: copies legacy's `max-width: 599px` instead of Tailwind's `sm`
  (640px), so the header wraps at the same width.

## Risks / Trade-offs

- [The placeholder flicker can make a click on the selector button land while it is replaced] →
  Playwright retries actions on detached elements; the legacy tests have the same flicker.
- ["Counts follow grading" passes midnight while it runs, so the Learning card is no longer due
  today] → the same window as the other "due today" tests; accepted.
- [A stale closure in the key listener could grade the previous card] → read state through a ref or
  re-subscribe on every relevant change; the "h and l …" test grades two cards in a row and would
  catch it.

## Observations

- Untested legacy behavior kept: `Shift+H`/`Shift+L`/`Shift+J`/`Shift+K` work (letters are
  lower-cased and Shift is not a guard); `Enter` on a focused button or link is left to the browser
  (activating it) instead of toggling, but `h`/`l`/`j`/`k` act even with focus on a button; grading
  keys also work while the card actions menu is open, unless the menu already handled the key;
  `Yellow` and `Blue` remote keys do nothing; a handled shortcut calls `preventDefault()`; keys do
  nothing on the start, welcome back and "All caught up!" states and while a card loads.
- Deviation from legacy: legacy's listener checks only loading and grading, so a shortcut pressed
  while a skip request is in flight could grade the card being skipped (a review log for a skipped
  card, racing the session position update). The target ignores shortcuts while a skip is pending,
  matching F06's `toggleReveal()` guard. No legacy test covers the window; nothing a user relies on
  changes.
- The legacy test "all color keys map to correct grades" only presses `Red` and `Green`; its title
  is kept as is.
- Suspected legacy quirks kept: the selector shows the placeholder instead of the button every time
  the sources or due counts are refetched (after start, grading and skip); with an unknown source id
  the selector shows "Select source"; choosing the current source again navigates to the same URL
  and changes nothing; a failed source list leaves an empty menu.
- The menu item's accessible name includes the chip counts (for example "Goethe A1 2 3"); the legacy
  tests match it by substring, as the ported ones do.
- Left to later items: F08 (dots update after changing source, which also uses the selector), F16
  (selector in page mode with admin links), F23 (cards mode), F37 (the "Current turn" chip next to
  the selector), F64 (audio).
