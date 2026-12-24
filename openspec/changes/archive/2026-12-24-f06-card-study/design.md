# Design

## Context

The `card-study` spec (see proposal.md - Why) adds a study page per source: "Ready to study?"
and "Start study session"; showing the source's ready cards due before the end of the learner's day,
earliest due first; simple card faces (category, topic, front, then the back below a line once
revealed) as GitHub-flavoured Markdown with highlighted code blocks; click to reveal and hide;
"Incorrect" / "Correct" only while revealed, disabled while saving; FSRS-6 scheduling with the
fixed configuration; a permanent record of every grading with the time to reveal; cards due again
today coming back; the "All caught up!" empty state; a loading placeholder; and `readDecks` to study,
`createDeck` to grade.

What exists on `rewrite`:

- Server: `cards/` (`GET /api/cards`, `POST /api/cards`, `POST /api/cards/complete`) with
  `store.rs` (`DRAFT`, `READY`, `NEW`, `not_a_draft()`, `SimpleCardData` serialized into `data` as
  `{frontText, backText, topic?, category?}`). Auth extractors `ReadDecks` and `CreateDeck`,
  `extract::{Query, Json}`, `AppError` (`BadRequest`, `NotFound`, `Forbidden`, ...). `chrono` with
  only `now`. Migrations create `sources` and `cards`; `schema.rs` has both.
- Data: the `cards` columns of the `db` skill's `schema.sql` (`due`, `stability`, `difficulty`,
  `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses`, `state`, `last_review`, all
  UTC without time zone). `review_logs` is in `schema.sql` but not yet created.
- Client: path routing in `App.tsx` (`sourceIdIn(pathname, page)`), `fetchApi`, one `QueryClient`
  whose `MutationCache`/`QueryCache` toast "An error occurred." with the server's reason, shadcn
  `button`, `empty`, `separator`, `spinner`, `pageTitle()`.
- Tests: `test/db.ts` (`createSource`, `createCard` with state/reps/due/lastReview, `getCard`),
  `auth.ts` (`getReaderAccessToken`, `getAccessTokenWithoutRoles`), request interception with
  `page.route` for failures and slow answers (`data-requests.ui.test.ts`, `json-card-import.ui.test.ts`).
- The `fsrs` skill fixes the scheduling rules, the crate and the reference replay; the `db` skill
  fixes `review_logs`.

## Goals / Non-Goals

**Goals:** every scenario of the `card-study` spec.

**Non-Goals:** a stored, day-long session, "Welcome back!", queue order after grading and "Skip"
(F07); due counts on the home page (F08); keyboard and remote control (F09); other card types
(F12-F14); card menu (F18); card limits (F20); typing the answer (F68); study partners (the
`learning_partner_id` stays null).

## Decisions

### Data model

- New migration `server/migrations/<timestamp>_create_review_logs/up.sql`: `CREATE TABLE IF NOT
  EXISTS review_logs` exactly as `schema.sql`, with `review_log_card_id_fkey` inline (`cards`
  exists) and `CREATE INDEX IF NOT EXISTS review_logs_card_review_idx`. The
  `review_log_learning_partner_fkey` is added by the migration that creates `learning_partners`.
  Regenerate `schema.rs`. Reason: the `db` skill creates a table in the first change that uses it.
- No `schema.sql` change, and no `study_sessions` table yet: F06's session is not remembered, so the
  stored session waits for F07, which needs it. Reason: YAGNI.
- A grading updates the card's schedule columns and inserts one `review_logs` row as the `fsrs`
  skill's "Review log" says: `rating` (1 Again, 3 Good), `review` = now, `review_duration` = time to
  reveal in ms, `learning_partner_id` null, the card's new `state`, `due`, `stability`,
  `difficulty`, `elapsed_days`, `scheduled_days`, `learning_steps`, and `last_elapsed_days` null.
  Both writes run in one transaction with the card read `FOR UPDATE`, so two presses cannot both
  schedule from the same old state.

### Server

- New feature module `server/src/study/` (`mod.rs` routes and handlers, `store.rs` queries,
  `schedule.rs` pure FSRS). Reason: studying is its own feature; `cards/` keeps card management.
- `schedule.rs`: the pure function the `fsrs` skill prescribes,
  `review(&Schedule, Rating, now: DateTime<Utc>) -> Schedule`, where `Schedule` holds `state`
  (`enum CardState { New, Learning, Review, Relearning }`), `due`, `stability`, `difficulty`,
  `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses`, `last_review`, and
  `Rating { Again, Hard, Good, Easy }`. The `FSRS::new(&FSRS6_DEFAULT_PARAMETERS)` model is built
  once (`LazyLock`). All four ratings are implemented because the reference replay uses them.
  Unit test: replays every chain of `.agents/skills/fsrs/reference-reviews.json` (read with
  `include_str!` from the skill's path) from a new card created at `2026-01-01T08:00:00Z`, exact on
  state, steps, days, reps, lapses and due, within 0.001 on stability and difficulty. Reason: it is
  the scheduling rule set, the textbook complex utility.
- Dependencies: `fsrs = "7"` (the `fsrs` skill's crate); `chrono` gains the `serde` feature to read
  RFC 3339 moments from the query.
- `GET /api/study/next-card?sourceId=ckad-prep&dueBefore=2026-12-25T00:00:00.000Z` (`ReadDecks`,
  `DbConn`, `extract::Query<NextCardQuery>` with `source_id: String`, `due_before:
  DateTime<Utc>`). Answers 200 with the source's earliest due ready card due before `dueBefore`,
  or `null` when there is none (including an unknown source):
  `{"id":"ckad-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit.","topic":"Pods","category":"Workloads"}`
  (`topic`, `category` omitted when absent). An unparsable `dueBefore` is 400. Query:
  `source_id = ? AND readiness <> 'DRAFT' AND due < ?` ordered by `due`, then `id`, limit 1, with
  `data` deserialized into the simple card's texts. Reason: without a stored session the session is
  "the ready cards due before the end of today", so asking for the next one each time is the
  simplest correct form, and it brings same-day cards back by itself. The source id travels in the
  query as in `GET /api/cards`, so an empty identifier works.
- `POST /api/study/grades` with `{"cardId":"ckad-pod","grade":"CORRECT","revealDurationMs":4000}`
  (`CreateDeck`, `DbConn`, `extract::Json<GradeRequest>`; `deny_unknown_fields`; `grade` is
  `enum Grade { Incorrect, Correct }` serialized `INCORRECT` / `CORRECT`, mapped to `Again` / `Good`;
  `revealDurationMs` an optional non-negative integer, stored as null when absent, else 400; the
  SPA always sends it once task 2.3 lands). Answers 204. A card that does not exist or is a
  draft is 404. Without `createDeck` it is 403 before any connection is taken, so nothing changes.
  Reason: a grading is a new record, so it is a POST of that record; the next card is asked for
  separately.
- Moments are stored as UTC `NaiveDateTime` as `cards/` already does; `now` is taken once in the
  handler and passed to the pure function.

### Client

- Route `/sources/<id>/study` in `App.tsx` via `sourceIdIn(pathname, "study")`, rendering
  `<StudyPage key={id} sourceId={id} />`. No link to it is added yet (the home page's links come in
  F08); it is reached by its address.
- New folder `client/src/study/`:
  - `api.ts`: `type StudyCard`, `useNextCard(sourceId, enabled)` (TanStack Query key
    `["study", sourceId, "next-card"]`, `dueBefore` = the start of the browser's next local day,
    computed at fetch time, `staleTime: 0`), and `useGradeCard(sourceId)` (mutation POSTing the
    grade; on success it refetches the next card and invalidates `["cards", sourceId]`, so the Cards
    page shows the new state and reps). Failures go through the existing toast ("An error
    occurred." + reason).
  - `StudyPage.tsx`: `<title>` "Study | Learn language" always. Before starting: `h1` "Ready to
    study?", the text "Click start to begin your study session." and the button "Start study
    session". After starting, a visually hidden `h1` "Study" and one of: the loading placeholder
    while the next card is fetched (first fetch or after a grading), the `Empty` state ("All caught
    up!", "No cards are due for review right now.", "Great job keeping up with your studies! 🎉")
    when the answer is `null`, or `<StudyTurn key={turn}>` for the card. `turn` increments on every
    successful grading, so a card shown again (same id) starts hidden with a fresh timer.
  - `StudyTurn` (in `StudyPage.tsx`): holds `revealed` and the moments shown/last revealed
    (`Date.now()` at mount and at each reveal); renders the `Flashcard` and, only while revealed,
    "Incorrect" and "Correct" buttons, both disabled while the grading is pending. On failure the
    turn keeps its state, so the same card stays revealed.
  - `Flashcard.tsx`: a `section` with `aria-label="Flashcard"` that toggles on click (cursor
    pointer). Content: a `dl` with `dt` "Category"/`dd` and `dt` "Topic"/`dd` for the ones the card
    has, the front as Markdown, and when revealed a shadcn `Separator` and the back as Markdown. No
    answer field. Reason: a region can hold the headings, lists and tables Markdown produces, which a
    `button` may not; keyboard flipping arrives with F09.
  - `Markdown.tsx`: `react-markdown` with `remark-gfm` (tables, lists, links, fenced code),
    `remark-breaks` (a single line break stays a break) and `rehype-highlight` (highlight.js; adds
    `language-<lang>` and `hljs-keyword` classes; unknown languages stay plain code). Element and
    token styles live in `index.css` under a `.markdown` class using the theme's variables, no
    hard-coded colours. Reason: maintained, safe by default (no raw HTML), and the standard React
    pairing.
  - Loading placeholder: a `div` with `role="status"` and `aria-label="Loading card"` holding a
    card-shaped pulse block (Tailwind `animate-pulse bg-muted`).
- Layout: one centred column, `max-w-2xl`, card full width; the grading buttons sit in a row below
  the card, each half width on phones. Mobile first, no sideways scrolling (code blocks scroll
  inside themselves).

### Tests

- UI tests in `test/tests/card-study.ui.test.ts`; API tests in `test/tests/card-study.api.test.ts`
  for the two permission scenarios (no UI can send a request without the role); server unit test in
  `server/src/study/schedule.rs`.
- `test/db.ts`: `CardRow` gains optional `topic`, `category`, `stability`, `difficulty`, `lapses`,
  `learningSteps`, `elapsedDays`, `scheduledDays`; `StoredCard` gains `stability`, `difficulty`,
  `elapsedDays`, `scheduledDays`, `learningSteps`; new `getReviewLogs(cardId)` returning
  `{rating, review, reviewDuration, state, due, stability, difficulty, elapsedDays, scheduledDays,
  learningSteps, learningPartnerId}` in review order. Grades are asserted as ratings 1 (Incorrect)
  and 3 (Correct).
- Locators: `region` "Flashcard", `button` "Start study session" / "Incorrect" / "Correct",
  `heading` "Ready to study?", `status` "Loading card", `term`/`definition` for category and topic,
  `strong` (`flashcard.getByRole("strong")` with text "Pod"), `list`/`listitem`, `code` with
  `toHaveClass(/language-typescript/)` and `getByText("const")` with `toHaveClass(/hljs-keyword/)`.
- Moments: the server's clock is real, so tests compare due with the remembered last grading
  (`due - lastReview`) and check `lastReview` lies between just before and just after the press.
  The time to reveal uses Playwright's clock (`page.clock.install()`, `pauseAt`, `fastForward(4000)`
  after the card is shown, then reveal), so it is exactly 4000.
- Failures and slowness are arranged with `page.route`: grading answered with
  503 `{"error":"Service unavailable"}`; the next-card request held until the test releases it.

## Scenario coverage

All UI tests are in `test/tests/card-study.ui.test.ts`, API tests in
`test/tests/card-study.api.test.ts`.

| Scenario | Test (type) |
| --- | --- |
| Study page shows the start button initially | "shows the start button before a session" (ui) |
| Page title shows Study | "the study page keeps its title after a reload" (ui) |
| A placeholder is shown while the next card is fetched | "shows a placeholder while the next card is fetched" (ui) |
| The earliest due card is shown first | "shows the earliest due card first" (ui) |
| Draft cards are not studied | "does not study drafts" (ui) |
| Starting with nothing due shows the empty state | "starting with nothing due shows that all is caught up" (ui) |
| A card without category and topic shows only its front | "a card without category and topic shows only its front" (ui) |
| Study mode renders a simple card front and back as Markdown | "renders front and back as Markdown" (ui) |
| Study mode syntax-highlights code blocks in simple cards | "highlights code blocks" (ui) |
| Grading buttons appear only after reveal | "grading buttons appear only after reveal" (ui) |
| Clicking a revealed card hides the answer again | "clicking a revealed card hides the answer" (ui) |
| Incorrect button grades the card and shows the next one | "Incorrect grades the card and shows the next one" (ui) |
| Correct button grades the card and shows the next one | "Correct grades the card and shows the next one" (ui) |
| Grading updates the card | "grading updates the card's schedule" (ui) |
| A failed grading keeps the card | "a failed grading keeps the card revealed" (ui) |
| A review card keeps its progress when graded | "a review card keeps its progress" (ui) |
| A new card graded Correct is learning for 10 minutes | "new card graded Correct is learning for 10 minutes" (ui, one test per row of a table of state transitions) |
| A new card graded Incorrect is learning for 1 minute | "new card graded Incorrect is learning for 1 minute" (ui, same table) |
| A learning card graded Correct after its last step goes to review | "learning card graded Correct after its last step goes to review" (ui, same table) |
| A learning card graded Incorrect stays learning | "learning card graded Incorrect stays learning" (ui, same table) |
| A review card graded Correct stays in review | "review card graded Correct stays in review" (ui, same table) |
| A review card graded Incorrect is relearning for 10 minutes | "review card graded Incorrect is relearning for 10 minutes" (ui, same table) |
| A relearning card graded Correct returns to review | "relearning card graded Correct returns to review" (ui, same table) |
| A relearning card graded Incorrect stays relearning | "relearning card graded Incorrect stays relearning" (ui, same table) |
| Learning and relearning steps set the next due moment | "learning and relearning steps set the next due moment" (ui) |
| A graded review card is due at least a day later | "a graded review card is due whole days later" (ui) |
| Elapsed days come from the last grading and a forgotten review card counts a lapse | "elapsed days come from the last grading and a lapse is counted" (ui) |
| Grading a card creates a record of the grading | "grading creates a record of the grading" (ui) |
| The grading remembers how long the learner took to reveal the answer | "remembers how long the learner took to reveal" (ui) |
| A learning card returns until it is learned | "a learning card returns until it is learned" (ui) |
| Grading with no next card shows the empty state | "grading the last card shows that all is caught up" (ui) |
| Studying requires permission to read decks | "refuses to start a study session without permission to read decks" (api) |
| Grading requires permission to create decks | "refuses to grade without permission to create decks" (api) |

The FSRS rules themselves (every state and rating, exact days and intervals) are also pinned by the
reference replay unit test in `server/src/study/schedule.rs` ("replays the reference reviews").

## Risks / Trade-offs

- [The same-day scenarios depend on the learner's midnight being at least 10 minutes away] → the
  test sets the browser context's `timezoneId` to `UTC`, or to `Etc/GMT+12` when UTC is past 23:00,
  so local midnight is always hours away.
- [The `fsrs` crate pulls a sizeable dependency tree] → it is the crate the `fsrs` skill prescribes;
  turn off default features if it builds without them.
- [Asking for the next card each time means a card due later today but after the remaining ones can
  reappear before them] → order within the day is F07's requirement, which replaces this with a
  stored session.

## Migration Plan

Forward-only migration creating `review_logs`; it runs at startup before the server binds. Nothing
to roll back: no existing data changes.

## Open Questions

- The spec's grading times "09:00" and "09:01" cannot be set on the pod's server clock; the test
  checks the same rule relative to each card's remembered moment of grading (due = graded + 1 minute
  and graded + 10 minutes).
- "The end of the learner's day" is the start of the next day in the browser's time zone, sent by the
  client as `dueBefore`; the server does not know time zones.
- No navigation link to the study page is added; the spec only requires its address, and the home
  page (F08) links to it.
- The flashcard flips by click only; keyboard flipping is F09's requirement.
- Grading an unknown card or a draft answers 404; the spec does not say, and the UI never does it.
