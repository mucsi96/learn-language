# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `GET /api/cards?sourceId=&readiness=` (`server/src/cards/mod.rs`) lists `id`, `readiness`, `state` and `reps` of every
  card of a view, in due order. `client/src/cards/CardsPage.tsx` shows them in `CardTable` and `CardRow`.
- `cards` already holds `stability`, `lapses` and `last_review`. `review_logs` holds every grading with its rating, and
  has an index on `(card_id, review DESC)`. `study::store::grade()` writes both in one transaction.
- `server/src/study/` owns the gradings: `schedule::Rating`, the stored numbers of ratings (`parse_rating`) and the UTC
  day arithmetic (`schedule::calendar_days`). `statistics.rs` already treats Again and Hard as below Good.
- `useGradeCard` invalidates `["cards", sourceId]`, so a list cached earlier is shown until the fresh one arrives.
- There is no tooltip component. `DESIGN.md` reserves the inverse colors for tooltips and toasts.

## Goals / Non-Goals

**Goals:** five more columns from what is already remembered, and explanations of three headers.

**Non-Goals:** filtering (F36), sorting (F37), storing streaks or scores, any change to scheduling.

## Decisions

### Data model

- **No migration.** The change reads `cards` and `review_logs` as the `db` skill's `schema.sql` defines them. Reason:
  streak and score follow from the gradings, and a stored copy could disagree with them.

### API

`GET /api/cards` keeps its address, role (`ReadDecks`), order and errors. Each card also has:

| Field | Value |
| --- | --- |
| `stability` | the stored stability in days, not rounded |
| `lapses` | whole number |
| `lastReviewDaysAgo` | UTC calendar days since the last grading, or `null` when never graded |
| `streak` | whole number, or `null` without a remembered grading |
| `score` | whole percentage, or `null` without a remembered grading |

- **One request for the whole table.** Reason: the page lists every card anyway, and a second request could show a
  history that does not match its row.
- **The server counts the days, the client words them.** Reason: the UTC day rule exists on the server, and the
  learner's clock and time zone then play no part. Wording and rounding for display belong to the page.

### Server

- **`study/history.rs`** has `History { streak, score }` and the pure `History::of(ratings)`, latest first, `None`
  without ratings. The score is worked out in whole numbers, rounded half up, as `Figures::accuracy` is. With `n`
  earlier gradings, `c` of them correct, and `latest` 1 or 0, it is `(100 * (latest * n + c) + n) / (2 * n)`, and
  `100 * latest` when `n` is 0. Reason: no floating point, so 12.5 always rounds the same way.
- **`Rating::is_correct()`** in `study/schedule.rs` is true for Good and Easy. `statistics.rs` uses it in place of its own
  match. Reason: one place for the rule.
- **`study::store::histories(conn, card_ids)`** loads card and rating of the given cards' gradings in one query, ordered
  by card, `review` descending and `id` descending, and gives a map from card to `History`. An unknown stored rating is an
  error, as in the statistics. Reason: one query on the existing index, without window functions in SQL.
- **`study` exposes only `histories`, `History` and `calendar_days`** to `cards`. Reason: gradings stay the business of
  `study`; `cards` does not need to know how ratings are stored.
- **`cards::list`** reads the cards, then their histories, and builds `CardSummary` from both. `CardListing` gains
  `stability`, `lapses` and `last_review`. Reason: extends the handler and query that exist.

### Client

- **`CardSummary`** in `cards/api.ts` gains the five fields.
- **`CardTable` and `CardRow`** show the columns in the spec's order. Stability is `Math.round(stability)` followed by
  "d" (halves go up). A `null` leaves its cell empty.
- **`lastReviewText(days)`** in `client/src/cards/last-review.ts` gives the words. Reason: a pure function apart from the
  markup; `Intl.RelativeTimeFormat` does not choose units and would write "yesterday" in lower case.
- **`useGradeCard` resets `["cards", sourceId]`** instead of invalidating it. Reason: the Cards page then shows its
  loading indicator and the new history, never the outdated one first. No list is on screen while studying.
- **`components/ui/tooltip.tsx`** is shadcn's Tooltip (`npx shadcn add tooltip`, on the installed `@base-ui/react`),
  colored `bg-inverse text-inverse-foreground` and at most as wide as the screen. Reason: the text must be readable on the
  page; a native `title` is slow, cannot be styled and does not open with the keyboard.
- **`ExplainedHead`** in `CardsPage.tsx` is a `TableHead` whose content is the tooltip's trigger, a button with the header's
  text that fills the whole header cell. It carries the explanation as `aria-description`. Reason: pointing anywhere at the
  header opens it, the keyboard reaches it, the column's name stays "Stability", and Base UI's tooltip itself says
  nothing to assistive technology.
- **Phone:** nothing new. The table already scrolls sideways inside itself.

### External services and tests

- No external service is involved, and no new mock.
- All tests are `ui` tests in `test/tests/cards.ui.test.ts`. Reason: everything is visible on the page.
- **`gradeOn(cardId, rating, review, learningPartnerId?)`**, a small function in that file, records a grading with
  `createReviewLog` and fixed schedule values that the page does not show. The card's `lastReview` and `reps` are arranged
  with `createReadyCard`, which passes on `stability` and `lapses` too.
- **Existing tests that compare whole rows** (in `cards.ui.test.ts`, and one in `card-editing.ui.test.ts`) gain the new
  columns with their exact values. The phone test finds "Reps" at its new place.
- **The time zone test** runs in its own `describe` with `timezoneId: "Europe/Budapest"`.
- **No unit tests.** The scenarios already pin every boundary of the wording and the rounding in a few page loads.

## Scenario coverage

All are Playwright `ui` tests in `test/tests/cards.ui.test.ts`. "Existing" tests are extended where the scenario changed.

| Scenario | Test title |
| --- | --- |
| Stability and lapses of cards in the table | "shows each card's stability and lapses" |
| Hard counts as incorrect and Easy as correct | "counts Hard as incorrect and Easy as correct" |
| A learning partner's gradings count too | "counts a learning partner's gradings too" |
| Displays review information in table | "shows the repetitions and streak of a reviewed card" |
| Displays streak of 0 when last review is incorrect | "shows a streak of 0 after an incorrect grading" |
| Displays correct streak count for multiple consecutive correct reviews | "counts the latest correct gradings in a row" |
| Displays review score in table | "shows a score of 100% when every grading was correct" |
| Displays review score for mixed reviews | "weighs the latest grading as much as all earlier ones" |
| Score of a card graded once | "scores a card graded once by that grading alone" |
| Scores are rounded to a whole percentage | "rounds scores to a whole percentage" |
| Recent reviews are told in days | "tells recent reviews in days" |
| Older reviews are told in months and years | "tells older reviews in months and years" |
| The day changes at midnight UTC | "counts the days since the last review in UTC" |
| A new card has no streak, last review or score | "leaves the history of a card never graded empty" |
| A grading shows in the table right away | "shows a grading in the table right away" |
| Pointing at a header explains the column | "explains a column when its header is pointed at" |
| Displays cards in table | "lists each card's id, readiness, state and repetitions" (existing) |
| Only the source's own cards are listed | "lists only the source's own cards" (existing) |
| A source without cards shows an empty table | "a source without cards shows an empty table" (existing) |
| Cards page of an unknown source | "the Cards page of an unknown source shows an empty table" (existing) |

"A grading shows in the table right away" moves between the Cards page and studying by links in the app, without
reloading, so a list cached before the grading would fail it.

## Risks / Trade-offs

- [Every grading of the listed cards is read for each list] → one indexed query of two short columns. Optimize only when a
  measurement asks for it.
- [A grading saved between the two reads shows a new streak beside the old repetitions] → the next fetch corrects it;
  not worth a stricter transaction.
- [A page left open past midnight UTC keeps "Today"] → the list is fetched again when the page is opened or its tab is
  shown again.

## Open questions

What the specs leave open, and the simplest choice made:

- **A card with a last grading but no remembered gradings** shows its "Last review" and leaves "Streak" and "Score" empty.
  Each column shows what is remembered for it.
- **A last grading in the future**, by a clock that was wrong, counts as "Today", as `calendar_days` already does.
- **Gradings at the same moment** are ordered by when they were recorded.
- **Touch screens** have no pointing, so tapping a header does not open its explanation. The specs ask only for pointing.
- **The other headers** have no explanation, since the specs give none.
- **The explanation of "Reps"** says "successful reviews", while the column counts every grading. Both are built as
  specified; the wording is for the owner to correct.
