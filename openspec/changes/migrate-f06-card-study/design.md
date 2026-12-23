# Design

## Context

See proposal.md (Why) and `specs/card-study/spec.md` for the behavior. After F04 and F05 the target
has the study page (`client/src/study/StudyPage.tsx`: start state, session start through `POST
…/study-session`, the current card query `["study", sourceId, "current-card"]`, reveal, grading,
"All caught up!"), the session endpoints in `server/src/study/` (`create`, `current_card`, and the
shared `session_of_day` and `move_card_to_back` that the card update uses after grading), the
`CallerDay` extractor, the `ReadDecks`/`CreateDeck` extractors, and the test helpers `createCard`,
`createStudySession`, `getStudySessionCardsBySource`, `getCardFromDb` and `getReviewLogsByCardId`
in `test/db.ts`.

The queue order rules of this item are already in place: F04 builds the session from the `READY`
cards due before the caller's next midnight ordered by due time, reads the current card from the
session's still `READY` and due entries by position, and moves a graded card to the back. This item
adds the "Welcome back!" continue state, skip, and the legacy tests that prove the order.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| On entering the page (and on every source change: `clearSession()` then a new check; on leaving: `ngOnDestroy` → `clearSession()`), `isCheckingSession` is `true` and the card skeleton is shown until `checkExistingSession(sourceId)` returns; that call does `GET /api/source/{id}/study-session` (`fetchJson`, `null` on 204), sets `hasExistingSession` to `session !== null`, and on any error sets it to `false` (the global error interceptor has already shown "An error occurred. …") | `client/src/app/study/learn-card/learn-card.component.ts` (`constructor` effect, `checkForExistingSession`, `ngOnDestroy`), `client/src/app/study-session.service.ts` (`checkExistingSession`, `clearSession`) |
| Start state template: `school` icon; with `hasExistingSession()` → `<h2>Welcome back!</h2>`, `<p>You have an ongoing study session from today.</p>`, `<button mat-flat-button aria-label="Continue study session">` with `play_arrow` and "Continue" (click → `startSession()`, the same handler as Start), then the "Export struggled cards" button when today's stats have `badCount > 0` (F88); otherwise the F04 "Ready to study?" state | `client/src/app/study/learn-card/learn-card.component.html` |
| `startSession()` → `createSession` (`POST …/study-session`, which returns today's session unchanged) → `beginStudy()` → `hasSession` → current card; no query parameter is put in the URL | `learn-card.component.ts`, `study-session.service.ts` |
| `GET /api/source/{sourceId}/study-session` (`readDecks`, required `X-Timezone`, `parseTimezone` → 400): `findBySource_IdAndCreatedAtGreaterThanEqual(sourceId, startOfDayUtc)` → `200` `StudySessionResponse {sessionId, introductionCards (F98), pomodoroEndsAt (F89)}` or `204`; read-only, no source lookup (unknown source → 204), no deletion of older sessions | `server/.../controller/StudySessionController.java` (`getExistingSession`), `server/.../service/StudySessionService.java` (`getExistingSession`, `toSessionResponse`) |
| Grading row: `<app-card-actions>` inside `div.grading-row-actions`, which has `class.hidden` (`visibility: hidden`) under the same condition as the grading buttons (`!isRevealed() || currentCardData.isLoading()`); the row is a grid `minmax(0,1fr) auto` (dots on row 2), from 768px `calc(55% + 0.5rem) minmax(0,1fr) auto` with the dots in column 1 | `learn-card.component.{html,css}` |
| Card actions: `button mat-icon-button aria-label="Card actions"` (`more_vert` icon, 32px, translucent background, `click` → `stopPropagation()` so the card does not toggle) opening a `mat-menu` (items have role `menuitem`): "Skip Card" (`skip_next`, only when `sourceId()` is set, which it always is on the study page), "Voice Selection" (F64), "Flag Card"/"Remove Flag" (F14), "Ask AI" (F86), "Edit Card" link (F19) | `client/src/app/shared/card-actions/card-actions.component.{html,ts,css}` |
| `skipCard()`: `POST /api/source/{sourceId}/study-session/skip-card/{cardId}` (no body), then `cardProcessed` → `onCardProcessed()` (reveal cleared, `cardShownAt` and `reviewDuration` reset, audio released, `refreshSession()`: current card reload, due counts and sources refetch); on error `console.error` and the card stays (the interceptor shows the notification) | `card-actions.component.ts`, `study-session.service.ts` (`skipCard`, `refreshSession`), `learn-card.component.ts` (`onCardProcessed`) |
| `POST /api/source/{sourceId}/study-session/skip-card/{cardId}` (`readDecks`, required `X-Timezone`) → `moveCardToBack(cardId, sourceId, startOfDayUtc, null)`: today's session of the source, its first entry for the card, `position = max + 1` (`orElse(0)`), `@Version` + 1 on flush; the partner swap needs a rating ≥ 3, so skip never swaps; no session or entry → nothing; always `204` with no body; no source lookup | `StudySessionController.skipCard`, `StudySessionService.moveCardToBack` |
| Queue order: `resolveSessionDueCards` (`READY`, `due < startOfNextDay`, `Sort.by("due")`), `findNextCard` (entries still `READY` and `due < startOfNextDay`, by position) | `StudySessionService` |

Tables (unchanged, created in F04): `study_sessions` (`id`, `source_id`, `created_at timestamp(6)`
UTC wall clock, `study_mode`), `study_session_cards` (`id`, `session_id`, `card_id`, `position
integer NOT NULL`, `learning_partner_id`, `version integer DEFAULT 0`, `swap_applies`). Skip writes
only `position` and `version` of one `study_session_cards` row.

## Goals / Non-Goals

**Goals:** the session check endpoint and the "Welcome back!" continue state; the card actions menu
with "Skip Card" and the skip endpoint; the six legacy tests ported.

**Non-Goals:** the other card actions (F14 flag, F19 edit, F64 voice selection, F86 Ask AI), the
"Export struggled cards" button (F88), `introductionCards` and the introduction step (F98),
`pomodoroEndsAt` and the Pomodoro timer (F89), keyboard shortcuts (F07), card limits (F13), the dots'
layout and transitions (F08, F38), partner swaps (F37-F39), refetching the sources after a skip or
grading (no screen reads them on the study page until the source selector, F07).

## Target design

### Server (`server/src/study/mod.rs`)

- Route `GET /source/{source_id}/study-session` → `existing(_: ReadDecks, day: CallerDay,
  Path(source_id), DbConn)`: `session_of_day(conn, &source_id, day)` → `Json(SessionResponse {
  session_id })` or `StatusCode::NO_CONTENT`. No transaction, no source lock, no deletion. Same
  `SessionResponse` as `create`, so both answer `{"sessionId"}` (see Decisions).
- Route `POST /source/{source_id}/study-session/skip-card/{card_id}` → `skip(_: ReadDecks, day:
  CallerDay, Path((source_id, card_id)), DbConn)`: `move_card_to_back(conn, &card_id, &source_id,
  day)` (the F04 function, unchanged: optimistic `version` check, 500 on a concurrent update, no-op
  without a session or entry), then `StatusCode::NO_CONTENT`.
- The `ReadDecks` and `CallerDay` extractors give the 401/403/400 answers; no new module, store
  function or migration.

### Client

- `client/src/study/StudyPage.tsx`:
  - `useQuery({ queryKey: ["study", sourceId, "session"], queryFn: fetchApi(GET sessionPath) → 
    boolean (data present), gcTime: 0, retry: false })` (`retry: false` so a failure falls back at
    once, as legacy's single request). `gcTime: 0` drops the answer when the page unmounts, so every
    visit checks again and shows the placeholder first, as legacy's `clearSession()` on destroy;
    `key={sourceId}` in `App.tsx` already resets the page on a source change.
  - Before `started`: while the check is pending (or `start.isPending`) render the card placeholder
    (`StudyContainer` + `CardSurface` + `CardSkeleton`); then `StartState` with `existing =
    check.data === true` (a failed check counts as no session). `StartState` renders the school
    icon and either "Welcome back!" / "You have an ongoing study session from today." / `Button
    aria-label="Continue study session"` (play icon, "Continue") or the F04 texts and "Start study
    session"; both buttons call `start.mutate()`.
  - Skip: `useMutation` `POST ${sessionPath(sourceId)}/skip-card/${encodeURIComponent(card.id)}`;
    `onSuccess` runs the same reset as grading (extracted into one `onCardProcessed()` function:
    reveal cleared, `shownAt`/`reviewDuration` reset, `current.refetch()`, due counts invalidated).
    `toggleReveal()` also does nothing while a skip is pending.
- `client/src/study/CardActions.tsx`: shadcn `DropdownMenu` with a trigger `Button variant="ghost"
  size="icon-sm" aria-label="Card actions"` (more-vertical icon, muted translucent background,
  `onClick` stops propagation) and `DropdownMenuContent` with one `DropdownMenuItem` "Skip Card"
  (skip icon) calling `onSkip`. Later items add their entries here (F14, F19, F64, F86).
- Grading row: `CardActions` in the last grid column next to `GradingButtons`, wrapped in the same
  `invisible` condition (`!isRevealed || isLoading`), so it is hidden and unreachable until revealed.
  The grid keeps `grid-cols-[minmax(0,1fr)_auto]` and from `md` `[calc(55%+0.5rem)_minmax(0,1fr)_auto]`.

### Tests

- `test/tests/study.api.test.ts`: `getExistingSession` and `skipCard` helpers next to
  `createSession`; arrange with `createDefaultSources()`, `createCard`, `createStudySession` and SQL
  on `study_sessions.created_at` for the day boundary scenarios.
- `test/tests/study-page.ui.test.ts`: the ported tests and the target-only UI tests below. The
  failure test pauses the database (`whilePaused("db", …)` from the F99 tests) so the check answers
  `503`.

## Test port plan

| Legacy test (`test/tests/study-page.spec.ts`) | Target file | Notes |
| --- | --- | --- |
| "cards due later today are included but cards due tomorrow are not" | `test/tests/study-page.ui.test.ts` | inside a `describe` with `test.use({ timezoneId: "UTC" })`: legacy's "today" is the test code's local day (UTC, `playwright.config.ts`), which the browser shares on the legacy suite's UTC runners; the target's default browser zone is Europe/Berlin, where 23:59 UTC is already tomorrow. Same approach as F05's "cards due later today are counted regardless of time of day". Data and assertions as is |
| "most recently reviewed card moves to back of queue" | same | as is (`createCard` with `state`, `stability`, `difficulty`, `learningSteps`, `lastReview`) |
| "card graded with Incorrect reappears after other due cards" | same | as is |
| "cards with in review readiness not shown on study page" | same | as is (`randomUUID()` from `node:crypto` for legacy's `uuidv4()`) |
| "study session shows continue button when returning same day" | same | as is (`page.reload()`, `page.url()`) |
| "skip button moves card to back without grading" | same | as is, including `expect(skippedCard.lapses).toBeUndefined()` (the ported `getCardFromDb` selects no `lapses`, as legacy's); plus one added check: a `getCardSchedulingFromDb` helper in `test/db.ts` reads `state`, `due`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses` and `last_review` before the skip, and the row read after it must `toEqual` it (stricter than legacy, no legacy assertion changed) |

Target-only tests:

- `test/tests/study.api.test.ts`: "Session of today", "No session of today", "Check of an unknown
  source", "Skip moves the entry to the back" (compares the full `getCardSchedulingFromDb` row
  before and after the call), "Skip without a session", "Skip of a card outside
  the session", "Session check and skip without a token", "Session check and skip without the
  readDecks role", "Session check and skip without a time zone", "Session check on the local day
  boundary", "Session check before the local day".
- `test/tests/study-page.ui.test.ts`: "continue shows the welcome back texts", "a session of
  another source does not count", "returning without reloading", "check failure falls back to the
  start state", "card actions hidden until reveal", and an "@phone" variant of "skip button moves
  card to back without grading" with `expectNoSidewaysScrolling`.

## Decisions

- **Session check answers `{"sessionId"}` only**: the same shape as the target's `POST` (F04 left
  out `introductionCards` and `pomodoroEndsAt`); the client only tests for a body. The two fields come
  with F98 and F89 for both endpoints. Alternative: answer the full legacy shape now with an empty
  list and a computed time - rejected: values without their feature (YAGNI), and no other system
  calls this endpoint.
- **Reuse `move_card_to_back` for skip**: legacy uses the same `moveCardToBack` for grading and
  skipping (rating `null`), so one function keeps the position and version rules identical.
- **Ordering tests in their own step**: the rules were built with F04; porting the four tests first
  proves them on the target before the new UI changes the page. If one fails, that step fixes the
  rule it shows.
- **Check fetched fresh on each visit (`gcTime: 0`)**: a cached "no session" answer would flash
  "Ready to study?" when returning after starting; legacy shows the placeholder until it knows.

## Risks / Trade-offs

- [The later-today test runs near midnight UTC and "23:59 today" passes while it runs] → same as
  legacy; accepted.
- [`gcTime: 0` refetches the check on every mount] → one small request per visit, as legacy makes.
- [The skip trigger inside an `invisible` wrapper must not be focusable while hidden] → `visibility:
  hidden` removes it from the accessibility tree and focus order, as legacy's `.hidden`.

## Observations

- Untested legacy behavior kept: the session check neither looks up the source (unknown source →
  204) nor deletes older sessions (only creating a session does); skip answers 204 also without a
  session, for an unknown source or for a card that is not in the session; skip bumps the entry's
  `version` like grading; a skipped card that is no longer due today is not shown again (it drops
  out of the queue, as after grading); "Continue" sends the same `POST` as "Start", so it also
  deletes older sessions of every source; skip and grading also move a card whose entry's position
  is already the highest (to highest + 1).
- Suspected legacy bugs kept: a failed session check shows "Ready to study?" although a session may
  exist ("Start" then continues it, so nothing is lost); a concurrent skip and grade of the same card
  can fail the second request with 500 (optimistic version check), as legacy's
  `ObjectOptimisticLockingFailureException`; `readDecks` users can skip (it changes the session) but
  not grade.
- Legacy's `getExistingSession` uses `startOfDay.plusDays(1)` as the next day for
  `introductionCards` (off by an hour on DST change days, unlike `startOfNextDayUtc`); it matters only
  with F98, which records it.
- Legacy also refetches the sources after a skip or a grade; nothing on the target's study page reads
  them until the header source selector (F07), which adds that invalidation.
- The legacy menu shows "Skip Card" only when a source id is given; on the study page it always is,
  so the target menu has no such condition.
- Left to later items: F07 (keyboard, source selector), F08/F38 (dots), F09 (celebration), F13
  (limits), F14, F19, F64, F86 (other card actions), F88 (export on the welcome back state), F89
  (Pomodoro), F98 (introduction).
