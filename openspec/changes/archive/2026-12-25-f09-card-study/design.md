# Design

## Context

The `card-study` delta (see proposal.md - Why) lets the learner turn the shown card over with
Enter, h or l, grade it with j (Incorrect) and k (Correct), and grade it with a remote control's Red
(Incorrect) and Green (Correct) keys, while those keys leave text fields, modified shortcuts,
held-down keys, focused buttons and links, loading and saving alone.

What exists on `rewrite` (F06-F08):

- Client `client/src/study/StudyPage.tsx`: `StudySession` renders `StudyTurn` (keyed by card id)
  only while a card is shown; `LoadingCard` while the next card is fetched and `AllCaughtUp` when
  none is left. `StudyTurn` holds `revealed`, the time-to-reveal clock (`shownAt`, `revealedAt`),
  `toggle()`, `grade(grade)` and `busy` (a grading or a skip pending), and renders `Flashcard`, the
  "Incorrect" / "Correct" buttons and the "Card actions" menu ("Skip Card").
- Client `client/src/study/api.ts`: `useGradeCard` resets the next-card query on success, so the
  turn unmounts behind the placeholder before the next card is shown.
- Server: `POST /api/study/sessions/{id}/grades` stores the grading with `revealDurationMs`.
  Nothing on the server changes.
- Tests: `test/tests/card-study.ui.test.ts` with `startStudying`, `createGoetheCard`,
  `createCkadCard`, the `flashcard` / `correctButton` / `incorrectButton` locators, `getReviewLogs`,
  and the page-clock pattern of "remembers how long the learner took to reveal".

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-study` delta, keeping every existing study test
passing.

**Non-Goals:** shortcuts for "Skip Card" or the start / continue buttons, an on-screen list of the
shortcuts, configurable key bindings, keyboard control on any other page.

## Decisions

### Modules

- New `client/src/study/studyKeys.ts`: a pure `studyKeyAction(event: KeyboardEvent): "toggle" |
  Grade | null` and a hook `useStudyKeys({ enabled, revealed, onToggle, onGrade })`. Reason: one deep module
  owns which key does what and when keys are ignored; `StudyTurn` only wires it.
- `studyKeyAction` returns `null` (ignore) when any of these hold, else maps the key:
  - `event.repeat` (a held key acts once), `event.isComposing`, `event.ctrlKey`, `event.altKey` or
    `event.metaKey` (Shift is allowed, so upper-case letters work);
  - the target is a text field: `input`, `textarea`, `select` or an editable element
    (`isContentEditable`);
  - the key is Enter and the target is inside `button, a, [role="button"], [role="link"],
    [role="menuitem"]`, so a focused button, link or menu item keeps its own Enter.
  - Mapping: `Enter`, `h`, `l` → `"toggle"`; `j` → `"INCORRECT"`; `k` → `"CORRECT"` (letters
    compared lower-cased); `ColorF0Red` → `"INCORRECT"`, `ColorF1Green` → `"CORRECT"` (the UI Events
    key values of the remote's coloured keys), and for TV browsers that report those keys only as
    `keyCode` 403 (Red) and 404 (Green), the same. Every other key, `ColorF2Yellow` and
    `ColorF3Blue` included, → `null`. Reason: the spec's rules, checked in one place.
- `useStudyKeys` adds one `keydown` listener on `window` in a `useEffect`, with the handler made by
  React 19's `useEffectEvent` so it always sees the current `revealed` and `busy` without
  re-subscribing. The handler does nothing unless `enabled`; on `"toggle"` it calls `onToggle()`,
  on a grade it calls `onGrade(grade)` only when revealed; either way it calls
  `event.preventDefault()` so Enter does not also submit or scroll. Reason: the keys work wherever
  the focus is on the page, so they are listened to on the window.
- `StudyTurn` calls `useStudyKeys({ enabled: !busy, revealed, onToggle: toggle, onGrade: grade })`.
  Because the hook lives in `StudyTurn`, it is not mounted before the session starts, while the next
  card loads or on "All caught up!", so the keys do nothing there with no extra state; `enabled:
  !busy` covers the grading being saved (the turn then unmounts as the next card is fetched).
  Reason: reuses the turn's own `toggle` and `grade`, so a key reveal counts for the time to reveal
  and a key grading is exactly a button grading.

### API, data model, external services

None change. Keys call the existing grading mutation; no new mock is needed.

### Tests

- All new tests go into `test/tests/card-study.ui.test.ts` (one file per feature), using its
  existing helpers and locators.
- Keyboard keys use `page.keyboard.press` (`"Enter"`, `"h"`, `"Shift+H"`, `"Control+h"`,
  `"Alt+l"`, `"Meta+Enter"`, `"Control+k"`). A held key is `page.keyboard.down(key)` three times then
  `up(key)`; Playwright marks the repeated downs with `repeat: true`, as a held key does.
- Remote keys: a helper `pressRemoteKey(page, color: "Red" | "Green" | "Yellow" | "Blue")` in
  `test/app.ts` dispatches `keydown` and `keyup` with the key `ColorF0Red` / `ColorF1Green` /
  `ColorF2Yellow` / `ColorF3Blue` on the focused element (`document.activeElement`), bubbling.
  Reason: Playwright's keyboard has no coloured keys; a dispatched event is what the browser
  delivers for them.
- "The focus in a text field on the study page": the study page has no text field, so the test adds
  one `<input aria-label="Notes">` to the page's `main` with `page.evaluate`, focuses it with
  `getByRole("textbox", { name: "Notes" })` and types into it with `pressSequentially`.
- "The product answering slowly": `page.route("**/api/study/sessions/*/grades", …)` holds the first
  grading until the second key has been pressed, then continues it (`route.fallback()`); the
  request count is asserted to be one.
- "No grading is remembered" is `getReviewLogs()` (filtered by card id where the scenario names a
  card) equal to `[]`, read after the last UI assertion. A key that must do nothing is followed by
  an assertion on what is shown, then the log check.
- "A key reveal counts for the time to reveal" follows the existing page-clock pattern
  (`page.clock.setFixedTime(shown)` then `shown + 4000` before pressing Enter).

## Scenario coverage

UI tests in `test/tests/card-study.ui.test.ts`.

| Scenario | Test (type) |
| --- | --- |
| Enter key reveals and unreveals card | "Enter reveals and hides the answer" (ui) |
| h and l both turn the card over | "h and l turn the card over" (ui) |
| Upper-case letters turn the card over too | "upper-case letters turn the card over" (ui) |
| A key reveal counts for the time to reveal | "a key reveal counts for the time to reveal" (ui) |
| Enter on a focused button does not turn the card over | "Enter on a focused button does not turn the card over" (ui) |
| h and l toggle the card and j and k grade answers | "j and k grade a revealed card, also from a focused button" (ui) |
| Green color key grades card as Correct when revealed | "the Green key grades a revealed card Correct" (ui) |
| All color keys map to correct grades | "the Red key grades Incorrect and the Green key Correct" (ui) |
| Color keys do not grade when card is not revealed | "coloured keys do not grade a hidden card" (ui) |
| Yellow and Blue keys do nothing | "the Yellow and Blue keys do nothing" (ui) |
| Keys with Ctrl, Alt or Command do nothing | "study keys with Ctrl, Alt or Command do nothing" (ui) |
| Typing in a text field does not turn or grade the card | "typing in a text field does not turn or grade the card" (ui) |
| Holding a grading key grades only one card | "holding a grading key grades only one card" (ui) |
| Holding Enter turns the card over only once | "holding Enter turns the card over only once" (ui) |
| A second grading key while saving grades only once | "a second grading key while saving grades only once" (ui) |
| Keys on the All caught up page do nothing | "study keys do nothing on the All caught up page" (ui) |

## Risks / Trade-offs

- [A listener on `window` also sees keys pressed inside the open "Card actions" menu] → Enter there
  is ignored (menu item); a letter there still acts on the card, which matches "wherever the focus
  is on the page".
- [TV browsers differ in how they report coloured keys] → both the standard key values and the
  common key codes 403/404 are recognised; only the key values are tested, since the e2e browser is
  Chromium.

## Migration Plan

Client only; no data or API changes. Nothing to migrate.

## Open Questions

- Which elements count as "a text field": `input`, `textarea`, `select` and editable content; the
  check is by element, not by input type, so a focused checkbox also keeps its keys (simplest rule,
  and the study page has none).
- "Button or link" for Enter also includes elements with the roles `button`, `link` and `menuitem`,
  so Enter on "Skip Card" in the open menu skips instead of turning the card over.
- A study key that acts calls `preventDefault`, so Enter never also triggers a default action; keys
  that are ignored are left untouched.
- Shift is not a blocking modifier (the spec lists only Ctrl, Alt and Command/Windows), so Shift+j
  and Shift+k grade and Shift+Enter turns the card.
- The remote's OK key reaches the browser as Enter, so it needs no mapping of its own.
