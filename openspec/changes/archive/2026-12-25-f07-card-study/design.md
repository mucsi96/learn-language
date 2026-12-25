# Design

## Context

The `card-study` delta (see proposal.md - Why) turns the study session into a remembered one: one
per source per learner day, offered again as "Welcome back!" / "Continue study session" the same
day, holding the ready cards due before the end of that day when it started, in an order where
every graded or skipped card moves behind all the others, with "Skip Card" in a "Card actions"
menu. Cards waiting in review are never studied.

What exists on `rewrite` (from F06):

- Server `server/src/study/`: `GET /api/study/next-card?sourceId=&dueBefore=` (`ReadDecks`; the
  source's earliest due non-draft card before `dueBefore`, or `null`), `POST /api/study/grades`
  (`CreateDeck`; `{cardId, grade, revealDurationMs?}`, card read `FOR UPDATE`, scheduled by
  `schedule::review`, card updated and one `review_logs` row inserted in one transaction, 204, 404
  for an unknown card or a draft). `store.rs` holds `next_card` and `grade`; filtering uses
  `cards::store::not_a_draft()`.
- Migrations create `sources`, `cards`, `review_logs`; `schema.rs` has the three tables.
- Client `client/src/study/`: `api.ts` (`useNextCard` with `dueBefore` = next local midnight,
  `useGradeCard` which resets the next-card query on success), `StudyPage.tsx` (`started` local
  state, `StudySession`, `StudyTurn` keyed by card id, `LoadingCard`, `AllCaughtUp`),
  `Flashcard.tsx`, `Markdown.tsx`. shadcn `dropdown-menu` is installed.
- Tests: `test/tests/card-study.ui.test.ts` (browser time zone UTC, or `Etc/GMT+12` late in the UTC
  day), `card-study.api.test.ts` (calls `/api/study/next-card` and `/api/study/grades`), `test/db.ts`
  (`createCard`, `getCard`, `getReviewLogs`).
- The `db` skill's `schema.sql` defines `study_sessions` (`id`, `source_id`, `created_at`,
  `study_mode` default `'SOLO'`, unique index `study_sessions_source_date_idx` on
  `(source_id, created_at::date)`) and `study_session_cards` (`id` identity, `session_id`,
  `card_id`, `position`, `learning_partner_id`, `version` default 0, `swap_applies` default false),
  with foreign keys to `sources`, `study_sessions`, `cards` (all `ON DELETE CASCADE`) and
  `learning_partners`.

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-study` delta, keeping every F06 scenario passing.

**Non-Goals:** due counts on the home page (F08), card limits (F20), cards made ready joining
today's session (a later item), study partners (`learning_partner_id` and `study_mode` keep their
defaults), session summaries, keyboard control.

## Decisions

### Data model

- New migration `server/migrations/<timestamp>_create_study_sessions/up.sql`: `CREATE TABLE IF NOT
  EXISTS study_sessions` and `study_session_cards` exactly as `schema.sql`, with
  `study_session_source_fkey`, `study_session_cards_session_fkey` and `study_session_cards_card_fkey`
  inline (their tables exist), and `CREATE UNIQUE INDEX IF NOT EXISTS study_sessions_source_date_idx`.
  `study_session_cards_partner_fkey` is added by the migration that creates `learning_partners`.
  Regenerate `schema.rs` (adds both tables and their `joinable!`s). Reason: the `db` skill creates a
  table in the first change that uses it; no `schema.sql` change is needed.
- A session is one `study_sessions` row: `id` a random UUID v4 string, `created_at` the UTC moment
  it started (as every stored moment), `study_mode` its default `SOLO`. Its cards are
  `study_session_cards` rows; `position` is the order, smallest first. Reason: the schema's own shape.
- Starting writes positions 0, 1, 2... in the order due ascending, then card id. Grading or skipping
  sets the card's position to one more than the session's largest position, so it is last. Reason:
  "moves behind all the other cards" is exactly that, one update per press.
- "The learner's day" is given by the client as two UTC moments, the start of its local day
  (`dayStart`) and of the next one (`dayEnd`), both computed from the browser's time zone as F06's
  `dueBefore` already is. Today's session is the source's session with `created_at >= dayStart`.
  Reason: the server knows no time zones; F06 already trusts the browser's day.
- Sessions of earlier days are deleted when a new session is started for the source
  (`created_at < dayStart`, its cards go by cascade). Reason: "not kept", and it keeps the unique
  `(source_id, created_at::date)` index from ever colliding with an earlier learner day that shares
  the UTC date.
- Ready to study now means `readiness = 'READY'` in the study module (a new
  `cards::store::ready_to_study()` filter next to `not_a_draft()`). Cards waiting in review carry
  the readiness `IN_REVIEW` (nothing produces it yet; F56/F57 will). Reason: the spec now leaves
  out both drafts and cards in review; listing what is studied is simpler than listing every
  exclusion.

### Server (`server/src/study/`)

- Dependency `uuid = { version = "1", features = ["v4"] }` for session ids.
- Routes (replacing F06's two; the source id stays in the query or body because it may be empty;
  the session id is a UUID, so it can be a path segment):
  - `GET /api/study/sessions/today?sourceId=goethe-a1&dayStart=2026-12-25T00:00:00.000Z`
    (`ReadDecks`) → 200 `{"id":"3f2c…"}` or `null`. An unparsable moment is 400.
    Reason: the page must find out whether to show "Welcome back!".
  - `POST /api/study/sessions` `{"sourceId":"goethe-a1","dayStart":"…","dayEnd":"…"}`
    (`ReadDecks`, `deny_unknown_fields`) → 200 `{"id":"3f2c…"}`. In one transaction: lock the
    source row `FOR UPDATE` (404 for an unknown source), delete its sessions created before
    `dayStart`, return today's session if there is one, else insert the session and one card row
    per source card with `readiness = 'READY'` and `due < dayEnd`, ordered as above. Reason:
    idempotent start, so two tabs or a double press still give one session per day; the lock
    serializes concurrent starts.
  - `GET /api/study/sessions/{sessionId}/next-card?dueBefore=…` (`ReadDecks`) → 200 the
    `StudyCard` (F06's payload) or `null`: the session card with the smallest position whose card is
    `READY` and due before `dueBefore`. 404 for an unknown session. Reason: "the card shown next" is
    the first in order that still qualifies; cards that do not are passed over, and a graded card
    due tomorrow drops out by the same filter.
  - `POST /api/study/sessions/{sessionId}/grades` `{"cardId","grade","revealDurationMs"}`
    (`CreateDeck`) → 204. F06's transaction plus moving the card to the back of the session (session
    row locked `FOR UPDATE`). 404 when the session does not hold the card, or the card is not ready
    to study. Without `createDeck` it is 403 before anything is read. Reason: a grading is always
    within a session now, and its reordering must commit with it.
  - `POST /api/study/sessions/{sessionId}/skips` `{"cardId":"uberspringen-atugrani"}`
    (`ReadDecks`, `deny_unknown_fields`) → 204: moves the card to the back, nothing else changes.
    404 when the session does not hold the card. Reason: a skip is a record-free action on the
    session, a POST of a skip.
- `store.rs` gains `today_session`, `start_session`, `next_card(session_id, due_before)`,
  `move_to_back(conn, session_id, card_id) -> bool` (used by `grade` and `skip`), and `grade` takes
  the session id. The handlers stay thin. Reason: one deep store function per action, as in F06.

### Client (`client/src/study/`)

- `api.ts`:
  - `learnerDay(now)` → `{ dayStart, dayEnd }` (local midnight today and tomorrow), replacing
    `startOfNextDay`.
  - `useTodaySession(sourceId)`: query `["study", sourceId, "session"]`, `GET …/sessions/today`.
  - `useStartSession(sourceId)`: mutation `POST /api/study/sessions`; on success writes the session
    into the `["study", sourceId, "session"]` cache.
  - `useNextCard(sourceId, sessionId)`: query `["study", sourceId, "session", sessionId,
    "next-card"]`, `dueBefore` = `dayEnd` at fetch time, `staleTime: 0`, no refetch on focus.
  - `useGradeCard(sourceId, sessionId)` and `useSkipCard(sourceId, sessionId)`: mutations; on success
    reset the next-card query (so the next card, even the same one, comes behind the placeholder in
    a fresh hidden turn); grading also invalidates `["cards", sourceId]`.
- `StudyPage.tsx`: title as before. Local state `studying` (false on every page load, so the address
  never changes). While the today-session query is pending: `LoadingCard`. Not studying and no
  session: "Ready to study?" / "Click start to begin your study session." / "Start study session"
  (press → `useStartSession`, `LoadingCard` while pending, then `studying = true`). Not studying and
  a session: `h1` "Welcome back!", the text "You have an ongoing study session from today." and the
  button "Continue study session" (press → `studying = true`). Studying: `StudySession` with the
  session id, as in F06.
- `StudyTurn`: while revealed, the row below the card holds "Incorrect", "Correct" and a shadcn
  `DropdownMenu` whose trigger is an icon button (`aria-label="Card actions"`, lucide
  `EllipsisVertical`) with one `DropdownMenuItem` "Skip Card". All three are disabled while a grading
  or a skip is pending. A failed skip keeps the turn, as a failed grading does. Layout: on phones the
  grading buttons share the row and the menu button sits at its end at its own width.

### Tests

- `test/db.ts`: `createStudySession({ id, sourceId, createdAt, cardIds })` (positions in the given
  order), `getStudySessionCards(sessionId)` → card ids in position order, `setReadiness(cardId,
  readiness)`, and `resetState` already truncates the new tables.
- The browser's time zone: a helper `timeZoneWhereItIs(hour)` in `test/app.ts` returns the
  `Etc/GMT±N` zone whose local hour is `hour` now (Etc signs are inverted; the -12…+14 range covers
  every UTC hour). The scenario "at 10:00 in their time zone" uses `timeZoneWhereItIs(10)`; the
  other tests keep F06's zone choice.
- "Started a study session today" is arranged through the UI (start, grade); "started yesterday" by
  `createStudySession` with `createdAt` 24 hours ago. "Made ready" and "turned back into a draft"
  mid-session use `setReadiness` (the UI has no way to turn a card back into a draft, and the draft
  completion flow is tested in card-management).
- Locators: `button` "Continue study session", `heading` "Welcome back!", `button` "Card actions",
  `menuitem` "Skip Card". `page.url()` compared with the study address for the unchanged address.
- `card-study.api.test.ts` changes its helpers to the new routes (start, grade, skip).

## Scenario coverage

UI tests in `test/tests/card-study.ui.test.ts`, API tests in `test/tests/card-study.api.test.ts`.

| Scenario | Test (type) |
| --- | --- |
| Study page shows the start button initially | "shows the start button before a session" (ui, kept) |
| Page title shows Study | "the study page keeps its title after a reload" (ui, kept) |
| The earliest due card is shown first | "shows the earliest due card first" (ui, kept) |
| Draft cards are not studied | "does not study drafts" (ui, kept) |
| Cards with in review readiness not shown on study page | "does not study cards waiting in review" (ui) |
| Cards due later today are included but cards due tomorrow are not | "includes cards due later today but not tomorrow" (ui) |
| Starting with nothing due shows the empty state | "starting with nothing due shows that all is caught up" (ui, kept) |
| A learning card returns until it is learned | "a learning card returns until it is learned" (ui, kept) |
| Studying requires permission to read decks | "refuses to start a study session without permission to read decks" (api) |
| Skipping requires permission to read decks | "refuses to skip without permission to read decks" (api) |
| Grading requires permission to create decks | "refuses to grade without permission to create decks" (api) |
| Study session shows continue button when returning same day | "offers to continue today's session after a reload" (ui) |
| Continuing resumes the session where it was left | "continuing resumes the session where it was left" (ui) |
| Sessions of different sources are independent | "sessions of different sources are independent" (ui) |
| A card made ready after the session started does not join it | "a card made ready after the start does not join the session" (ui) |
| A session of an earlier day is not continued | "a session of an earlier day is not continued" (ui) |
| Most recently reviewed card moves to back of queue | "the most recently graded card moves to the back" (ui) |
| Card graded with Incorrect reappears after other due cards | "a card graded Incorrect comes back after the other due cards" (ui) |
| A card that stopped being ready is passed over | "a card that stopped being ready is passed over" (ui) |
| Skip button moves card to back without grading | "skipping moves the card to the back without grading it" (ui) |
| Skip is offered only after reveal | "card actions are offered only after reveal" (ui) |
| Skipping the only card shows it again | "skipping the only card shows it again" (ui) |

## Risks / Trade-offs

- [The browser's clock and the server's differ, so `created_at` may fall just outside the browser's
  day] → only near midnight, and then the page offers a fresh start, which the idempotent start
  resolves to one session per day.
- [The unique index groups by UTC date, not the learner's day] → earlier days' sessions are deleted
  before a new one is inserted, so two rows of one source never coexist.
- [A session created in one browser time zone and continued in another] → the session keeps its
  cards; only the `dueBefore` filter follows the current browser, which matches "before the end of
  the learner's current day".

## Migration Plan

Forward-only migration creating `study_sessions` and `study_session_cards`; it runs at startup.
No existing data changes. The old `/api/study/next-card` and `/api/study/grades` routes are removed
in the same change as the client that called them.

## Open Questions

- The readiness of a card waiting in review is not named by any spec yet; `IN_REVIEW` is used, and
  only `READY` cards are studied.
  `cards::Readiness::of` (card management) still reads every non-draft value as `READY`; nothing
  stores `IN_REVIEW` yet, so card management is aligned (an `InReview` variant) in the change that
  first produces it, and the readiness strings it uses (`DRAFT`, `READY`, `IN_REVIEW`) are noted in
  the `db` skill next to `cards.readiness` in that change too.
- "Due before the end of the learner's day" for a card shown again: the session filter uses the
  current browser day's end, so after midnight an open page keeps working on the old session until
  it is reloaded, when "Ready to study?" is offered. The spec does not cover an open page across
  midnight.
- Grading or skipping a card the session does not hold answers 404; the UI never does it.
- Starting when today's session already exists returns that session instead of failing; the spec
  only requires at most one per day.
