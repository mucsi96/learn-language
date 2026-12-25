# Design

## Context

See proposal.md - Why. The home page needs, for every source, how many cards of each learning state
are due by the end of the learner's day, limited to what a day's session would hold before it
starts, and counted from that session's own cards once it has started.

What exists on `rewrite` (from F02-F07):

- Server `server/src/study/`: daily sessions. `GET /api/study/sessions/today?sourceId=&dayStart=`,
  `POST /api/study/sessions` (`{sourceId, dayStart, dayEnd}`), `…/{id}/next-card?dueBefore=`,
  `…/{id}/grades`, `…/{id}/skips`. The learner's day is two UTC moments the browser computes
  (`learnerDay(now)` in `client/src/study/api.ts`); today's session is the source's
  `study_sessions` row with `created_at >= dayStart`. `store.rs` filters studied cards with
  `cards::store::ready_to_study()` (`readiness = 'READY'`). `schedule::CardState` names the four
  states and their stored strings (`NEW`, `LEARNING`, `REVIEW`, `RELEARNING`).
- `sources` (the `db` skill's `schema.sql`) already has `card_limit` and `new_card_limit`
  (nullable `integer`); new sources store 50 and 50. No migration is needed for this change.
- Client: `App.tsx` routes `/` to an inline `HomePage` (`h1` "Learn Language" and a paragraph) and
  `/sources/<id>/study` to `StudyPage`. `AppLink` follows in-app links. `Spinner` is a
  `role="status"` loader with an overridable `aria-label`. Failed queries are reported by the
  query client's `QueryCache.onError` toast. Theme tokens: `primary` (blue), `success` (green),
  `warn` (amber), `destructive` (red).
- Tests: `test/db.ts` (`createSource` with limits fixed at 50/50, `createCard`, `setReadiness`,
  `createStudySession`), `test/app.ts` (`timeZoneWhereItIs`), `test/auth.ts`
  (`getAccessTokenWithoutRoles`). `app-shell.ui.test.ts` and `sources.ui.test.ts` find the home
  page by its `h1` "Learn Language".

## Goals / Non-Goals

**Goals:** every scenario of the change's `study-dashboard` spec, keeping every existing test
passing (the home-page heading checks move to the new heading).

**Non-Goals:** limiting the session itself to the card limits (F20; the session keeps holding every
due ready card), source groups (F44), the source switcher (F21), any page title change (the home
page keeps "Learn language").

## Decisions

### Data model

- No migration and no `schema.sql` change: the counts are derived from `sources` (`id`, `name`,
  `card_limit`, `new_card_limit`), `cards` (`source_id`, `readiness`, `state`, `due`, `id`),
  `study_sessions` and `study_session_cards`. A `null` limit counts as 50, the default of a new
  source. Reason: everything the counts need is already stored.

### Server (`server/src/study/`)

- Route `GET /api/study/due-counts?dayStart=2026-12-25T00:00:00.000Z&dayEnd=2026-12-26T00:00:00.000Z`
  (`ReadDecks`; 403 without it, before a connection is taken; an unparsable moment is 400) → 200

  ```json
  [{"id":"goethe-a1","name":"Goethe A1","due":{"new":2,"learning":0,"review":2,"relearning":0}}]
  ```

  every source in ascending order of `id`, `name` `""` when unset. Reason: one request for the
  whole page; the day comes from the browser as for every study route, since the server knows no
  time zones. It lives in `study/` because the counts are "what a day's session holds", which only
  the study module knows; F21's switcher reuses it.
- `study/due_counts.rs`, the pure core (unit-tested with `cargo test`, table-driven):
  - `DueCounts { new, learning, review, relearning }` (`Serialize`, `u32`), with
    `DueCounts::tally(states)` counting each `CardState`.
  - `DueCounts::before_session(states_in_due_order, card_limit, new_card_limit)`: takes the first
    `card_limit` cards, then of those keeps at most `new_card_limit` in the new state, earliest
    first, and tallies them. Reason: the selection rule is the one piece of logic with edges
    (limits of 0, more new cards than the new-card limit, fewer cards than the limit) worth pinning
    down outside the pod.
- `store::due_counts(conn, day_start, day_end) -> Vec<SourceDueCounts>` (`id`, `name`, `due`), the
  imperative shell, in four queries:
  1. sources (`id`, `name`, `card_limit`, `new_card_limit`) ordered by `id`;
  2. today's sessions: `(source_id, id)` with `created_at >= day_start`;
  3. states of those sessions' cards still counted: `study_session_cards` ⋈ `cards` ⋈
     `study_sessions`, `ready_to_study()`, `due < day_end`, selecting `(study_sessions.source_id,
     cards.state)`;
  4. states of every counted card: `ready_to_study()`, `due < day_end`, ordered by
     `(source_id, due, id)`, selecting `(source_id, state)`.
  A source with today's session gets `tally` of (3), any other `before_session` of (4). An unknown
  stored state is an internal error, as in grading. Reason: a fixed number of queries whatever the
  number of sources; a personal library's due cards fit in memory.
- "Today's session" uses the same `created_at >= day_start` rule as `today_session`, so a session of
  an earlier day never counts and one source's session never touches another's counts.

### Client

- `client/src/study/api.ts`: `useDueCounts()` — query key `["study", "due-counts"]`, `GET
  /api/study/due-counts` with `learnerDay(new Date())` at fetch time; `staleTime: 0` and
  `refetchOnMount: "always"`, so every visit to the home page asks again. `useGradeCard` also
  invalidates `["study", "due-counts"]`. Type `DueCounts = Record<LearningState, number>` with
  `LearningState = "new" | "learning" | "review" | "relearning"`. Reason: TanStack Query owns server
  state; refetching on mount is what "found out afresh every time" means.
- `client/src/sources/api.ts`: `studyPagePath(id)` next to `jsonPagePath`. Reason: one place builds
  source page addresses.
- `client/src/home/HomePage.tsx` replaces the inline `HomePage` in `App.tsx`:
  - pending: `<Spinner aria-label="Loading study overview">` alone, centred (DESIGN.md: one loader
    per area);
  - otherwise: `h1` "Welcome to Learn Language", `p` "Select a source to start learning:", then a
    `ul` (`aria-label="Sources"`) of tiles in a responsive grid (one column on phones, more from
    `sm`/`lg`), in the server's order;
  - on error: the welcome and no tile; the toast reports the failure as for every request.
- `SourceTile` (same file): an `h2` with the source's name and, next to it, `DueCountBadges`.
  - A source with a count: the tile is an `AppLink` to `studyPagePath(id)` with
    `aria-labelledby` its `h2` (so it is named after the source), a card-like border and hover /
    focus-visible ring.
  - A source with nothing counted: the same box as a `div role="link" aria-disabled="true"`
    labelled the same way, with `opacity-50`, no `href`, no `tabIndex` and no handler. Reason: it
    is found like the other tiles but is a disabled, non-focusable link that opens nothing.
- `DueCountBadges`: a `ul` (`aria-label="Due cards"`) of one `li` per state with a count above 0,
  in the order New, Learning, Review, Relearning; each `li` shows the number in a rounded badge with
  `aria-label` and `title` the state's name ("New") and the background token `bg-primary`,
  `bg-success`, `bg-warn` and `bg-destructive` with their `-foreground` text. Reason: theme tokens,
  no hard-coded colours; the name is the badge's accessible name, the number its text.

### Tests

- New `test/tests/study-dashboard.ui.test.ts`. The file runs in `timeZoneWhereItIs(10)`, so
  "yesterday" (now - 24 h), "tomorrow" (now + 24 h) and "10 minutes before midnight" hold whatever
  the UTC hour; "today at 23:59" and "tomorrow at 00:01" are built from its `utcOffsetHours`.
- Locators: `heading` level 1 "Welcome to Learn Language"; `getByText` "Select a source to start
  learning:"; `status` "Loading study overview"; tiles as `page.getByRole("link", { name, exact })`;
  tile headings as `getByRole("heading", { level: 2 })` (`toHaveText([...])` for order); a count as
  `tile.getByRole("listitem", { name: "New" })` with `toHaveText("2")`, the order as
  `tile.getByRole("listitem")` names; colours with `toHaveCSS("background-color", …)` against
  `themeColor(page, "--primary")` etc., a new helper in `test/app.ts` that resolves a theme
  variable in the page; dimmed with `toHaveCSS("opacity", "0.5")`; disabled with `toBeDisabled()`.
  The loading scenario holds `**/api/study/due-counts?*` with `page.route` until released, as
  card-study's placeholder test does.
- `test/db.ts`: `createSource` gains optional `cardLimit` and `newCardLimit` (default 50).
- Sessions of today and of yesterday are arranged with `createStudySession` (`createdAt` now or
  now - 24 h); grading a card is done through the study page.
- `test/tests/study-dashboard.api.test.ts`: the permission scenario, with
  `getAccessTokenWithoutRoles()`, expecting 403 `{"error":"Forbidden"}`.
- `app-shell.ui.test.ts` and `sources.ui.test.ts` find the home page by `h1` "Welcome to Learn
  Language".

## Scenario coverage

UI tests in `test/tests/study-dashboard.ui.test.ts`, the API test in
`test/tests/study-dashboard.api.test.ts`; `cargo test` covers the selection rule in
`server/src/study/due_counts.rs` in addition.

| Scenario | Test (type) |
| --- | --- |
| Displays welcome message | "welcomes the learner" (ui) |
| No sources shows only the welcome | "shows only the welcome without sources" (ui) |
| A loading indicator is shown while the overview loads | "shows a loading indicator while the overview loads" (ui) |
| Counts are current when returning home after studying | "counts are current when returning home after studying" (ui) |
| Displays source list | "lists every source as a tile" (ui) |
| Tiles follow the order of the source identifiers | "orders the tiles by source identifier" (ui) |
| Due cards count by state | "counts the due cards by learning state" (ui) |
| Counts appear in the order of the learning states | "shows the counts in the order of the learning states, coloured" (ui) |
| Cards due later today are counted regardless of time of day | "counts cards due later today but not tomorrow" (ui) |
| In review cards not on home page | "does not count cards waiting in review" (ui) |
| Drafts are not counted | "does not count drafts" (ui) |
| Due cards limited to max 50 | "counts at most the card limit" (ui) |
| Due cards limited to max 50 mixed states | "the card limit applies across learning states" (ui) |
| The new-card limit caps the new cards | "the new-card limit caps the new cards" (ui) |
| The card limit takes the earliest due cards first | "the card limit takes the earliest due cards first" (ui) |
| Due card counts are independent per source when study session exists | "counts today's session of one source without changing another's" (ui) |
| A graded session card is counted under its new state | "counts a graded session card under its new state" (ui) |
| A card made ready after the session started is not counted | "does not count a card made ready after the session started" (ui) |
| A session of an earlier day does not count | "ignores a session of an earlier day" (ui) |
| A source with due cards opens its study page | "a tile with due cards opens the study page" (ui) |
| A source with nothing due cannot be opened | "a tile with nothing due is dimmed and cannot be opened" (ui) |
| Due counts require permission to read decks | "refuses the due counts without permission to read decks" (api) |

## Risks / Trade-offs

- [Before a session starts the counts follow the card limits, but the session itself still holds
  every due ready card until F20] → with more due cards than the limits, the count grows once the
  session starts; F20 makes the session hold the same cards, and the counts need no change.
- [All counted cards of the sources without a session today are loaded to apply the limits] → a
  personal library's due cards are at most a few thousand short rows; a window query can replace it
  if it ever shows.
- [The browser's day and the server's clock differ near midnight] → as for study sessions, the
  browser's day rules; the counts are read afresh on every visit.

## Migration Plan

No migration. The new route ships with the page that calls it; rollback is reverting the change.

## Open Questions

- "At most the new-card limit of those": read literally, the first card-limit cards are taken and
  then new cards beyond the new-card limit are dropped from them, without filling their places with
  later non-new cards. Every scenario gives the same counts under either reading; F20 decides the
  session's own selection and this function follows it then.
- A source whose name is unset is shown with an empty heading, as the Sources page does.
- When the overview fails to load, the welcome is shown without tiles next to the failure report.
