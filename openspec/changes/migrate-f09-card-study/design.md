# Design

## Context

See proposal.md (Why) and the delta specs for the behavior. After F04-F08 the target's
`client/src/study/StudyPage.tsx` renders `AllCaughtUp` (icon, heading, two texts) when a started
session has no current card, `App.tsx` remounts `StudyPage` with `key={sourceId}` on a source
switch, `client/src/components/notifications.tsx` has only `notifyError` (legacy's error snack bar)
and `client/src/sources/useSources.ts` reads `id`, `name` and `languageLevel` of `GET /api/sources`
under the query key `sourcesKey` (invalidated after starting a session, grading and skipping). On the
server, `server/src/study/` holds the session endpoints (`CallerDay` extractor for `X-Timezone`,
`ReadDecks` role extractor), `server/src/cards/` the card update, `server/src/sources/` the source
list (stored settings only). Grading already stores `review_logs.review` (UTC `now`) and
`review_duration` (ms from the client). The database has `cards`, `review_logs`, `study_sessions`
and `study_session_cards` but not yet the materialized view `card_view` (F04 left it to its first
reader; F09 is that reader).

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| `@if (!card())` branch of the started state: `<app-confetti />` first, then `div.empty-state` with icon `school`, `h2` "All caught up!", the two texts, the mark button, `<app-session-stats>` (and the F88 PDF button) | `client/src/app/study/learn-card/learn-card.component.html` |
| Confetti: `<canvas aria-hidden="true">` in a host `position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 1000`, canvas `display: block; width/height 100%`, sized to `window.innerWidth/innerHeight` once on init. 150 particles: `x = random * width`, `y = -10`, `vx = (random - 0.5) * 8`, `vy = random * 10 - 14`, rotation `random * 360`, rotation speed `(random - 0.5) * 10`, colour from `#FF6B6B #FFD93D #6BCB77 #4D96FF #FF6EC7 #845EC2 #FFC75F #00C9A7`, size `random * 24 + 12`, opacity 1. Each frame: `x += vx; y += vy; vy += 0.12; rotation += speed; opacity -= 0.001`, drop particles with `opacity <= 0` or `y >= height + 50`, draw `fillRect(-size/2, -size/4, size, size/2)` rotated, `globalAlpha = max(0, opacity)`; stop requesting frames when none is left; cancel on destroy | `client/src/app/study/confetti/confetti.component.{ts,css}` |
| `sessionComplete = !isLoading && currentCard === null && hasSession()`; `sessionStats` resource loads `GET /api/source/{id}/study-session/stats` whenever `sessionComplete` (re)becomes true and on `startSession()`; `204` → `null` → nothing shown | `learn-card.component.ts`, `client/src/app/study-session.service.ts` (`fetchSessionStats`) |
| Stats markup (SOLO branch): `div.stats-container role="region" aria-label="Session statistics"` (`max-width: 480px; margin: 1.5rem auto 0`) around `app-stats-grid`: `div.stats-grid` (2 columns, gap 12px) of four `mat-card role="group"`: "Total time" (icon `timer`, value, label "Total time"), "Average per card" (icon `speed`, label "Avg per card"), "Good reviews" (icon `check_circle`, tertiary colour, label "Good"), "Struggled reviews" (icon `replay`, error colour, label "Struggled"); value `span aria-label="value"` 1.5rem/600, label 0.75rem upper-case, letter-spacing 0.05em; then `div.accuracy-section role="group" aria-label="Accuracy"` with label "Accuracy", value `"{accuracy}%"` (`aria-label="value"`) and a determinate `mat-progress-bar` `aria-label="Accuracy"` | `client/src/app/study/session-stats/`, `client/src/app/study/stats-grid/` |
| `formatDuration(ms)`: `s = Math.round(ms / 1000)`, `m = floor(s / 60)`, `m > 0 ? "${m}m ${s % 60}s" : "${s}s"`; accuracy `total > 0 ? Math.round(good / total * 100) : 0` | `stats-grid.component.ts` |
| `GET /api/source/{sourceId}/study-session/stats` (`readDecks`, required `X-Timezone`): session `source_id = ? AND created_at >= startOfDayUtc`, else `204`. Review logs `card_id IN (session cards) AND review >= startOfDayUtc ORDER BY id`, grouped (insertion order) by `"<cardId>:<partnerId or self>"`; group struggled when any `rating < 3`; total = sum of each group's first log's `review_duration` (null → 0); average = total / groups (Java `long` division), 0 without groups; `studyMode` = `study_sessions.study_mode`; `personStats` `[]` unless `WITH_PARTNER` (F37). Response field order `totalDurationMs, averageDurationMs, goodCount, badCount, studyMode, personStats` | `StudySessionController.getSessionStats`, `StudySessionService.getSessionStats/buildSessionStats`, `model/SessionStatsResponse.java`, `ReviewLogRepository.findByCardIdInAndReviewGreaterThanEqualOrderByIdAsc` |
| `suggestedKnownCount = sources.isLoading() (also while reloading) or marked for this source ? undefined : source.suggestedKnownCardCount`; button `mat-flat-button bt-color="success"`, icon `check_circle`, text `Mark {n} {word|words} as known`, `[disabled]="isMarkingSuggestedKnown()"`, shown when the count is truthy | `learn-card.component.{html,ts}` |
| `markSuggestedCardsAsKnown()`: `GET /api/source/{id}/card-ids?suggestedKnown=true`; when non-empty `PUT /api/cards/mark-known` with the id array; then `markedSuggestedKnownSourceId = sourceId`, `refetchSources()`, `refetchDueCounts()`, and for `n > 0` `notifications.success("{n} {word|words} marked as known")`; `finally` re-enables. A failing request skips the rest (global error interceptor shows its notification) | `learn-card.component.ts`, `client/src/app/cards-table/cards-table.service.ts` |
| `NotificationsService.success`: `MatSnackBar.open(message, "Dismiss", {duration: 4000, horizontalPosition: "end", verticalPosition: "top", panelClass: "bt-snackbar-success"})`, container `--bt-success-soft`, text `--bt-success-on` | `@mucsi96/angular-material-theme` (`fesm2022`, `styles/_overrides.scss`) |
| `GET /api/sources` (`readDecks`): `cardService.getSourceStats()` first `REFRESH MATERIALIZED VIEW CONCURRENTLY learn_language.card_view`, then `SELECT c.source_id, c.readiness, c.state, c.flagged, COALESCE(cv.is_unhealthy,false), COUNT(*), SUM(CASE WHEN COALESCE(cv.is_suggested_known,false) THEN 1 ELSE 0 END) FROM cards c LEFT JOIN card_view cv ON c.id = cv.id GROUP BY …`; `suggestedKnownCardCount` = sum over the source's rows, 0 for a source without cards. `SourceResponse` field order puts it after `startPage` (and the later `pageCount` … `unhealthyCardCount`) | `SourceController.getSources`, `CardService.getSourceStats`, `CardRepository.getSourceCardStats`, `model/SourceResponse.java` |
| `GET /api/source/{sourceId}/card-ids` (`readDecks`, required `X-Timezone`, optional `readiness`, `state`, `minReps`, `maxReps`, `lastReviewDaysAgo`, `minReviewScore`, `maxReviewScore`, `cardFilter`, `flagged`, `unhealthy`, `suggestedKnown`): refresh `card_view`, then `SELECT id FROM card_view WHERE source_id = ? [AND is_suggested_known]` (filter only when `suggestedKnown` is `true`), no `ORDER BY`; JSON array of strings | `CardController.getFilteredCardIds`, `CardService.getFilteredCardIds/buildCardTableSpec`, `CardViewSpecifications.isSuggestedKnown` |
| `PUT /api/cards/mark-known` (`createDeck`, no `X-Timezone`): body `List<String>`; `UPDATE cards SET readiness = 'KNOWN' WHERE id IN (…)`; `200 {"detail": "%d card(s) marked as known"}` with the request list's size; no view refresh. Unreadable body → `ResponseEntityExceptionHandler` → `400` | `CardController.markCardsAsKnown`, `CardService.markCardsAsKnown`, `CardRepositoryCustomImpl.updateReadinessByIds`, `exception/GlobalExceptionHandler.java` |

### `card_view` (materialized view)

The final definition is changeset `fix-speech-card-health`
(`server/src/main/resources/db/changelog/speech-card-health.yaml`; included after the master
changesets that created and redefined it, `db.changelog-master.yaml` lines 759 and 1132), followed by
`CREATE UNIQUE INDEX card_view_id_idx ON card_view (id)`. Columns: `id`, `source_id`,
`source_page_number`, `data`, `readiness`, `due`, `reps`, `lapses`, `stability`, `state`,
`last_review`, `flagged`, `type` (copied from `cards`), `review_score` (`integer`, lateral over
`review_logs`), `correct_streak` (`integer`, lateral over `review_logs`), `is_unhealthy` (`boolean`,
the per-type health rule) and `is_suggested_known` =
`readiness = 'READY' AND state = 'REVIEW' AND stability >= 30 AND reps >= 5 AND lapses <= 1`.
Legacy refreshes it (`CONCURRENTLY`, needing the unique index) before every read: the source list,
`card-ids` and the cards table; writes never refresh it.

Tables read and written: `cards.readiness` (`varchar(255)`, enum name, `KNOWN` written here);
`review_logs.card_id`, `rating` (`int`), `review` (`timestamp`, UTC), `review_duration` (`bigint`
ms, nullable), `learning_partner_id` (nullable); `study_sessions.source_id`, `created_at`
(`timestamp`, UTC), `study_mode` (`varchar`, `SOLO`); `study_session_cards.session_id`, `card_id`.

## Goals / Non-Goals

**Goals:** the celebration (confetti, stats, mark suggested known) on "All caught up!" with legacy's
texts, names and layout; the stats, card ids (suggested-known filter) and mark-known endpoints with
legacy's JSON; `card_view` exactly as legacy defines it, refreshed where legacy refreshes it; the
source list's `suggestedKnownCardCount`.

**Non-Goals:** per-person stats (F37), the struggled-cards PDF and the stats fetch of the "Welcome
back!" state that only serves it (F88), the other `card-ids` filters and the cards table (F23-F28),
the source list's other counts (F29).

## Target design

### Server

- **Migration** `server/migrations/<timestamp>_create_card_view/up.sql` (`diesel migration generate
  --no-down`): `CREATE MATERIALIZED VIEW IF NOT EXISTS card_view AS <legacy SELECT, verbatim>` and
  `CREATE UNIQUE INDEX IF NOT EXISTS card_view_id_idx ON card_view (id)`. `IF NOT EXISTS` keeps the
  production view at cutover. Diesel's `print-schema` ignores views, so `schema.rs` does not change;
  the few `card_view` reads are `diesel::sql_query` with `.bind`, as `server-stack` allows where the
  DSL has no table.
- **`server/src/cards/view.rs`** (deep module for the view): `refresh(conn)` runs
  `REFRESH MATERIALIZED VIEW CONCURRENTLY learn_language.card_view`; `ids(conn, source_id,
  suggested_known: bool)` runs the refresh and then `SELECT id FROM learn_language.card_view WHERE
  source_id = $1 AND ($2 = false OR is_suggested_known)`; `suggested_known_counts(conn)` runs the
  refresh and then legacy's `LEFT JOIN` grouped by `c.source_id` with the same `SUM(CASE …)`,
  returning a map.
- **`server/src/cards/known.rs`**: `GET /source/{sourceId}/card-ids` (`ReadDecks`, `CallerDay`
  required though unused, `Query<{ suggestedKnown: Option<bool> }>`; other filter parameters are
  ignored until their items) → `Json<Vec<String>>`; `PUT /cards/mark-known` (`CreateDeck`,
  `Json<Vec<String>>`, rejection → `400`) → `UPDATE learn_language.cards SET readiness = 'KNOWN'
  WHERE id = ANY($1)` (DSL `eq_any`), answer `{"detail": format!("{} card(s) marked as known",
  ids.len())}`. Both merged into `cards::routes()`.
- **`server/src/sources/mod.rs`**: `list` calls `cards::view::suggested_known_counts` and adds
  `suggested_known_card_count: i32` (default 0) to `SourceResponse`, serialized after `start_page`.
- **`server/src/study/stats.rs`**: `GET /source/{sourceId}/study-session/stats` (`ReadDecks`,
  `CallerDay`): the existing `session_of_day` lookup (`204` when none); load the session's card ids
  and the review logs `card_id = ANY(ids) AND review >= start_of_day ORDER BY id` (DSL, selecting
  `card_id`, `learning_partner_id`, `rating`, `review_duration`); a pure `session_stats(logs) ->
  Totals` (functional core, `cargo test` unit tests: grouping by card and partner in first-seen
  order, struggled on any rating < 3, first log's duration, null as 0, integer average, empty) and
  the response struct `SessionStatsResponse` (`camelCase`, legacy field order, `person_stats`
  always an empty array until F37 adds the per-person entries).

### Client

- **`client/src/study/Confetti.tsx`**: a fixed, full-viewport, `pointer-events-none` `z-[1000]`
  wrapper with a `<canvas aria-hidden="true" data-testid="confetti">`; an effect sizes the canvas to
  the window, creates the 150 particles with legacy's constants, runs the `requestAnimationFrame`
  loop with legacy's update and draw, and cancels the frame on unmount. The particle maths
  (`createParticles`, `step` = update and filter) are pure functions in
  `client/src/study/confetti.ts`, with a Vitest unit test for "Animation ends" (stepping a fresh set
  of particles empties it within a bounded number of frames, and a particle is dropped once its
  opacity reaches 0 or it is 50 px below the canvas). Colours are legacy's
  literal confetti colours (decorative canvas paint, not theme tokens, as in legacy).
- **`client/src/study/SessionStats.tsx`**: `useQuery({ queryKey: ["study", sourceId, "stats"],
  queryFn, gcTime: 0, staleTime: 0 })` so every mount of the celebration fetches again (legacy
  reloads on each completion); renders nothing while pending, on error or for `204`; otherwise the
  region, the four groups (shadcn `Card`, added with `npx shadcn add card`; Hugeicons for timer,
  speed, check and replay, `success` and `destructive` tones for good and struggled) and the
  accuracy group with shadcn `Progress` (added with `npx shadcn add progress`,
  `aria-label="Accuracy"`, `role="progressbar"` with `aria-valuenow`). `formatDuration` and `accuracy` are small pure helpers there (no unit
  tests: the UI and the duration scenario cover them).
- **`StudyPage.tsx`**: `AllCaughtUp` gains `sourceId`; it renders `<Confetti />`, the texts, the
  mark button and `<SessionStats />`. The mark button reads `useSources()` (`isFetching` hides it,
  as legacy's `isLoading()` during a reload) and a `marked` state of the page; a `useMutation` runs
  `card-ids?suggestedKnown=true`, then `PUT /api/cards/mark-known` when non-empty, and `onSuccess`
  sets `marked`, invalidates `sourcesKey` and `dueCountsKey` and, only when the fresh id list was
  non-empty (legacy's `if (n > 0)`), calls `notifySuccess` with the number of ids returned. The button is
  the shadcn `Button` with the success tone used by "Correct" and a check icon, `disabled` while
  pending.
- **`client/src/components/notifications.tsx`**: `show` takes a tone; `notifySuccess(message)` opens
  the same snack bar in `bg-success-soft text-success-soft-foreground` (one open notification, 4 s,
  "Dismiss"), `notifyError` unchanged.
- **`client/src/sources/useSources.ts`**: `Source` gains `suggestedKnownCardCount: number`.

## Test port plan

| Legacy test (`test/tests/study-page.spec.ts`) | Target file | Data helpers |
| --- | --- | --- |
| "confetti celebration appears when all cards are caught up" | `test/tests/study-page.ui.test.ts` | `createCard` (exists) |
| "session stats appear on celebration page after completing all cards" | `test/tests/study-page.ui.test.ts` | `createCard` (exists) |
| "celebration marks all suggested words as known" | `test/tests/study-page.ui.test.ts` | `createCard`, `getCardFromDb` (exist) |

Locator change: legacy's `page.locator('app-confetti canvas')` targets the Angular element name;
the new markup has no such element and the canvas is decorative (`aria-hidden`, no role or name), so
the port uses `page.getByTestId('confetti')` on the canvas. Every other locator and assertion is
kept.

Target-only tests: `test/tests/study.api.test.ts` covers "Stats of today's session", "Logs of
earlier days and other cards are left out", "Session without reviews", "Average rounds down", "Stats
without a session of today", "Stats on the local day boundary", "Suggested known ids", "Without the
filter", "Freshly written cards are seen", "Cards marked as known", "Not an array", and the access
and time zone scenarios of the stats, card ids and mark-known endpoints. `test/tests/sources.api.test.ts`
adds "Suggested known count per source" and "Count follows marking as known" and updates its legacy
JSON scenario with `"suggestedKnownCardCount":0`. `test/tests/study-page.ui.test.ts` adds "No confetti
before the session ends", "Confetti does not block the page", "Durations of a minute and more",
"Stats loading fails", the UI "Session without reviews", "Success notification and one word",
"Nothing to suggest", "Count out of date" and "Marking fails". `test/db.ts` gets legacy's
`createReviewLog` with its SQL; the tests set `review_duration` with a separate `query` (legacy's
helper has no duration).

Every UI test runs against the real server in the pod; none answers an `/api` request itself
(`testing`: never mock our server). Their data and failures come from the pod:

- "Durations of a minute and more": real data. Two NEW goethe-a1 cards due yesterday, each with a
  `createReviewLog` of a minute ago (rating 3) and `review_duration` 83500 and 0; the user grades
  both "Correct", so the stats' first log per card are the arranged ones (total 83500, average
  41750: "1m 24s" and "42s").
- "Stats loading fails": the existing `whilePaused("db", …)` seam (as "check failure falls back to
  the start state"). A `page.route` on the stats request only holds it (then `route.fallback()` to
  the sign-in handler and the real server, as "placeholder while the source list loads" does) until
  the database is paused, so the start and grade requests succeed and the server itself answers the
  stats request `503` once its pool gives up.
- "Marking fails": once "All caught up!" shows the button, the database is paused and the button
  activated; the real server answers `card-ids` `503`, so no card is marked. After the database
  resumes the test checks the stored readiness is still `READY`.
- "Count out of date": after the button shows, the test sets the card's readiness to `KNOWN` in the
  database; the real `card-ids` (which refreshes `card_view`) then returns `[]`, and the test checks
  through `page.on("request")` that no `PUT /api/cards/mark-known` was sent and that no success
  notification is shown.

## Decisions

- **Create `card_view` now, verbatim**: F09 is its first reader (suggested-known count and ids).
  Copying the whole final view (also `review_score`, `correct_streak`, `is_unhealthy`) keeps one
  definition identical to production for the cutover and for F23-F29. Alternative: compute
  `is_suggested_known` inline on `cards` - rejected: legacy's answers depend on the refresh-on-read
  view, and the later items need the view anyway.
- **Refresh on read, as legacy**: `REFRESH … CONCURRENTLY` before the source list and card ids, never
  on writes. Alternative: a plain view - rejected: it would diverge from the production object.
- **Stats as a pure function over the logs**: grouping and counting in Rust (`cargo test`), the
  query only filters; the F37 per-person split builds on the same groups.
- **`card-ids` with only `suggestedKnown` now**: the other filters belong to the cards table items;
  unknown query parameters are ignored, as Spring ignores parameters it does not bind.
- **Success notification in the shared snack bar**: one store, one open notification, like legacy's
  single `MatSnackBar`.

## Risks / Trade-offs

- [`REFRESH … CONCURRENTLY` on every source list read costs a full view rebuild] → same as legacy;
  the data set is one user's cards.
- [Concurrent refreshes from parallel requests block each other] → PostgreSQL serializes them; same
  as legacy.
- [The confetti canvas animates for ~1000 frames] → it stops when particles are gone, as legacy;
  reduced motion is not honoured in legacy and is not added here.
- [`gcTime: 0` stats refetch on every render of "All caught up!"] → only on mount of the
  celebration, matching legacy's reload on each completion.

## Observations

- **Suspected legacy bug kept**: the mark button's count comes from the source list, while the ids
  come from a fresh `card-ids` call; if they differ, the success message reports the ids actually
  marked, and the button text the earlier count. When the fresh list is empty, nothing is sent, the
  button is hidden and no success notification is shown (spec "Count out of date").
- **Kept**: "All caught up!" right after starting a session with no due cards also shows the
  confetti and stats (all zeros, accuracy 0%), because legacy shows both whenever the started
  session has no current card.
- **Kept**: `averageDurationMs` divides the total of first-review durations by the number of
  (card, partner) groups; a card graded twice counts only its first duration.
- **Kept**: the stats count review logs of the session's cards written since the start of the day,
  also ones written before the session started or from another study path the same day.
- **Kept**: `PUT /api/cards/mark-known` reports the number of ids sent, not the number updated, and
  does not refresh `card_view`; the next read refreshes it.
- **Kept**: the hidden state of the mark button lasts while the page shows that source; the target
  remounts the study page per source, so returning to a source shows the button again when the
  refreshed count is above 0 (legacy, which keeps its component, keeps it hidden for that source
  until the page is left). No test covers it; the source list's refreshed count is 0 after a
  successful mark in every practical case.
- **Untested legacy behavior specified**: success notification text, error path, duration format,
  the `card-ids` filter combinations, the API status codes.
- **Open question resolved by choosing legacy behavior**: `card-ids` order is unspecified (legacy
  has no `ORDER BY`); the target also adds none and the tests sort.
- **Left to later items**: per-person stats (`personStats`, `WITH_PARTNER` layout) F37; struggled
  cards PDF and the "Welcome back!" stats fetch F88; other `card-ids` filters and the cards table's
  mark known F23-F28; other source counts F29.
