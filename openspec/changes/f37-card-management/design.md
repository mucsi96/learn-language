# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `GET /api/cards?sourceId=` (`server/src/cards/mod.rs`) lists every card of a source without paging, ordered by due moment
  and then identifier. It does not tell the due moment itself.
- `client/src/cards/CardsPage.tsx`: `CardList` holds the filters and the selection and is keyed by the view. It hands the
  cards that match the filters to `CardTable`, which renders all of them.
- Each listed card already has `state`, the exact `stability`, `reps`, `lapses`, `streak`, `score` and `lastReview` (a
  moment). `streak`, `score` and `lastReview` are `null` for a card that was never graded.
- `ExplainedHead` renders "Stability", "Reps" and "Lapses" as a button with a tooltip. The other headers are plain text.

## Goals / Non-Goals

**Goals:** one column sorts the filtered list, with the direction in the header.

**Non-Goals:** sorting by several columns, sorting in the address or remembered, sorting on the server, a general table
component or library.

## Decisions

### Sorting happens in the browser

- **The page sorts the list it has already loaded and filtered.** Reason: all cards are there, so each click takes effect
  at once and covers rows not scrolled to. Alternative: a sort parameter on the server. That adds a request and a loading
  state per click, and streak and score are not columns the database could order by.

### Data model

- **No migration.** The change reads `cards.due`, which the `db` skill's `schema.sql` defines and `store::list` already
  selects.

### API

`GET /api/cards?sourceId=` keeps its address, role (`ReadDecks`), order and errors, and gains one field:

| Part | Change |
| --- | --- |
| `due` | new: the moment the card is next due, in UTC (ISO 8601) |

- **"ID" sorts by `due` rather than by turning the received list around.** Reason: cards due at the same moment keep their
  order by identifier in descending order too, and the list alone does not tell which cards those are.

### Server

- **`CardSummary` gets `due: DateTime<Utc>`**, filled from `CardListing::due` with `and_utc()` like `last_review`. Nothing
  else changes.

### Client

- **`cards/card-sorting.ts`** holds the pure part. Reason: the rules in one place, apart from the markup, as
  `card-filters.ts` does for filters.
  - `SortColumn` is a union of the sortable columns, and `Sorting` is `{ column, direction }` with the direction
    `"ascending"` or `"descending"`. A table that is not sorted has the sorting `null`.
  - `nextSorting(sorting, column)` gives what a click on a header leads to: ascending, then descending, then `null`; another
    column starts with ascending.
  - `sortCards(cards, sorting)` returns a new list, or the list as it is for `null`.
  - One record maps each column to the value it sorts by: a number, a text or `null`. Moments become numbers with
    `Date.parse`. Reason: their texts have fractions of different lengths, so they do not compare as text. The state
    compares as plain text with `<`, which needs no language rules for four upper-case words.
- **Descending negates the comparison; it does not reverse the result.** Reason: `toSorted` is stable, so cards with equal
  values keep the order of the received list both ways. A `null` compares as greater than every value, so cards never
  graded come last ascending and first descending without a further rule.
- **`CardTable` keeps the sorting in its own state, starting with `null`.** Reason: nothing outside the table needs it.
  Filters, selection and a refreshed list leave the mounted table's state alone, and opening, reloading or returning to the
  page mounts a new one. Rows are keyed by card, so they keep their checkboxes when they move.
- **`SortableHead` replaces `ExplainedHead`.** It takes the name, the column, the current sorting, a click handler and an
  optional explanation. Reason: every explained column can be sorted, so one component covers both.
  - The `th` holds one native button that fills the cell, so a click anywhere in the header, Enter and Space all sort.
  - The `th` has `aria-sort` only while its column is sorted; no other header has the attribute.
  - An `ArrowUp01Icon` (ascending) or `ArrowDown01Icon` (descending) stands after the name, hidden from assistive
    technology. Its space is kept free while there is none, so sorting never changes the column widths.
  - With an explanation, the button is also the tooltip's trigger as today, with `closeOnClick={false}`. Reason: the
    explanation stays while the learner clicks through the directions. The cursor becomes a pointer.
- **"Readiness" and the selection column stay plain `TableHead`s.** Reason: a header that does nothing is no button.

### External services and tests

- No external service is involved, and no new mock.
- All tests are `ui` tests in `test/tests/cards.ui.test.ts`. Reason: everything is visible on the page.
- **Helpers in that file:** `sortBy(page, header)` clicks the header's button, and `sortDirections(page)` returns the
  `aria-sort` of every header that has one, keyed by its name, so `{}` means that no header shows a direction. Row order is
  read with the existing `rowIds` and `columns`.
- **The arrow is not asserted.** Reason: it has no role, and it comes from the same value as `aria-sort`. The screenshots
  in the step's pull request show it.
- **The existing test "explains a column when its header is focused with the keyboard"** starts from the header "State"
  instead of the header checkbox. Reason: sortable headers add stops for the Tab key before "Stability". Its assertions stay.
- **No unit tests.** The scenarios pin every column, both directions, missing and equal values in few page loads.

## Scenario coverage

All are Playwright `ui` tests in `test/tests/cards.ui.test.ts`. "Existing" tests already prove the scenario and stay as they
are.

| Scenario | Test title |
| --- | --- |
| Earliest due card first | "lists the earliest due card first" (existing) |
| Cards due at the same moment are ordered by identifier | "cards due at the same moment are ordered by identifier" (existing) |
| Sorts cards by reviews count | "sorts the cards by repetitions" |
| The third click brings back the order by due date | "a third click on a header brings back the order by due date" |
| Another header takes over the sorting | "another header takes over the sorting" |
| Sorting with the keyboard | "sorts the cards with the keyboard" |
| Readiness cannot be sorted | "the readiness header does not sort" |
| Sorts cards by state | "sorts the cards by state" |
| All four states sort alphabetically | "sorts all four states alphabetically" |
| Sorts cards by last review | "sorts the cards by last review" |
| Cards graded on the same day sort by the moment | "sorts cards graded on the same day by the moment" |
| Sorts cards by review score | "sorts the cards by review score" |
| Sorting by stability, lapses and streak | "sorts the cards by stability, lapses and streak" |
| Sorting by ID orders the cards by due date | "sorting by ID orders the cards by due date" |
| Never graded cards come last ascending and first descending | "never graded cards come last ascending and first descending" |
| Equal repetitions keep the order by due date | "cards with equal repetitions keep their order by due date" |
| The header shows the direction | "the sorted header shows the direction" |
| Sorting covers every card of a large source | "sorts every card of a large source without scrolling" |
| Changing a filter keeps the sorting | "changing a filter keeps the sorting" |
| Sorting keeps the selection | "sorting keeps the selection" |
| Completing drafts keeps the sorting | "completing drafts keeps the sorting" |
| A reload ends the sorting | "a reload ends the sorting" |
| Coming back from a card ends the sorting | "coming back from a card ends the sorting" |

One more test covers a rule without a scenario of its own, equal values under "ID": "cards due at the same moment keep their
order when sorted by ID", with card-a and card-b due at the same moment yesterday and card-c due today. Ascending gives
card-a, card-b, card-c; descending gives card-c, card-a, card-b.

## Risks / Trade-offs

- [The table sorts again on every render, such as each typed character] → a list of some hundred cards. Memoize only when a
  measurement asks for it.
- [The browser reads moments to the millisecond, the database keeps microseconds] → two cards within the same millisecond
  count as equal and keep their order by due date.
- [Room for the arrows makes the table wider] → a table wider than the screen already scrolls inside itself.

## Open questions

What the specs leave open, and the simplest choice made:

- **A card with a last grading but no remembered gradings** has an empty streak and score, so it sorts by those columns like
  a card never graded, and by "Last review" by its moment.
- **Switching between the default view and the draft view** ends the sorting, as it resets the filters.
- **Hints on headers that are not sorted:** none, besides the pointer cursor and the button itself.
- **The explanation after a click** stays while the pointer is on the header.
