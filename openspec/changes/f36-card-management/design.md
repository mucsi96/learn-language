# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `GET /api/cards?sourceId=&readiness=` (`server/src/cards/mod.rs`) lists every card of one view, in due order, without
  paging. It tells only drafts from all other cards: `Readiness` has `Draft` and `Ready`.
- `client/src/cards/CardsPage.tsx` holds the page, the "State" filter (applied in the browser), the selection and the
  table. `CardList` is keyed by the view, so its state starts afresh when the view changes.
- Each listed card already has `state`, `score` (a whole percentage or `null`) and `lastReviewDaysAgo` (UTC days).
- The draft view's address is `/sources/<id>/cards?readiness=draft`.
- `Select`, `Input` and `Label` exist in `components/ui`. The installed Base UI select supports `multiple`.

## Goals / Non-Goals

**Goals:** five filters that work together on the loaded list, and the exact readiness of each card.

**Non-Goals:** filters in the address or remembered (F40), sorting (F37), actions on known or reviewed cards (F38),
counts per readiness (F41), any change to which cards are studied or counted on the JSON page.

## Decisions

### Filtering happens in the browser

- **The page loads all cards of the source once and filters them itself.** Reason: the table already shows every card
  without paging, so "Select all", its count and the order follow from one list, and each choice takes effect at once.
  Alternative: filter parameters on the server. That adds a request per choice and per typed pause, loading states
  between them, and the learner's time zone in the request, for lists of some hundred cards.

### Data model

- **No migration.** The change reads `cards.readiness` and `cards.last_review` as the `db` skill's `schema.sql` defines
  them. The stored readiness values are `DRAFT`, `READY`, `IN_REVIEW`, `REVIEWED` and `KNOWN`.

### API

`GET /api/cards?sourceId=` keeps its address, role (`ReadDecks`), order and errors, and changes as follows:

| Part | Change |
| --- | --- |
| query `readiness` | removed; the answer holds every card of the source |
| `readiness` | `DRAFT`, `READY`, `IN_REVIEW`, `REVIEWED` or `KNOWN`, as stored |
| `lastReview` | new: the moment of the last grading in UTC (ISO 8601), or `null` when never graded |

- **`lastReview` comes in addition to `lastReviewDaysAgo`.** Reason: the filter counts the learner's days and the column
  UTC days, and the browser knows the learner's time zone.

### Server

- **`Readiness`** gets all five variants, with `as_str` and `parse` as `study::schedule::CardState` has them, and no longer
  needs `Deserialize`. An unknown stored value is an internal error, as an unknown rating is. Reason: showing it as some
  other readiness would be wrong without anyone noticing.
- **`store::list`** loses its readiness parameter and filter. `not_a_draft` stays for `count_ready`.

### Client

- **`useCards(sourceId)`** uses the key `["cards", sourceId]`. Reason: both views share one list, and every existing
  invalidation and reset already uses that key. `CardView` stays, for the address and the starting readiness.
- **`cards/card-filters.ts`** holds the pure part: the `CardFilters` type, the options of each filter with their labels,
  `startingFilters(view)` and `matchesFilters(card, filters)`. Reason: the rules in one place, apart from the markup.
  - Readiness: a list of chosen values; an empty list matches every card.
  - Last review: the chosen period and `gradedSince`, the learner's midnight N days ago
    (`new Date(year, month, date - N)`, right across clock changes; N is 0 for "Today"). A card matches when its
    `lastReview` is at or after it.
  - Review score: a band with its lowest and highest score. A card with a `null` score matches only "All".
  - ID: a plain substring test on both texts in lower case. Text of only spaces matches every card; otherwise spaces count
    like any other character.
- **`gradedSince` is worked out when the period is chosen**, in the event handler. Reason: rendering stays pure, without
  reading the clock.
- **`cards/CardFilterBar.tsx`** renders the filters in a `role="group"` named "Card filters", given the current
  `CardFilters` and one `onChange`. Inside it, `FilterSelect` is the labelled single choice that "State", "Last review" and
  "Review score" share, and replaces `StateFilterSelect`. Reason: three real uses of the same markup.
  - "Readiness" is the same `Select` with `multiple`: a combobox whose open list keeps the learner choosing until it is
    closed. Its closed field shows the chosen readinesses, cut off when too long, or "All" with none chosen.
    Alternatives: a menu of checkbox items does not look or read like the other filters; five checkboxes take a lot of room
    on a phone.
  - "ID" is an `Input` of type text, without autocomplete, spelling check or automatic capitals.
  - Each control has its visible label ("Readiness") and the accessible name the specs give ("Filter by readiness").
- **`CardList` keeps one `CardFilters` state**, started with `startingFilters(view)`. Its one change handler also clears the
  selection. Reason: no filter can forget to clear it. Nothing is stored, so opening, reloading or returning starts afresh.
- **The table filters on every keystroke**, without a delay. Reason: the simplest behavior that the specs allow.
- **Layout:** the group is a grid of one column, two from `sm` and five from `lg`, each label above its control, and
  controls as wide as their column. The "Complete N cards" button gets its own row below, whose height is kept free while
  there is no button. Reason: selecting a card must not move the table under the pointer.
- **Readiness labels:** the column and the filter share one label per readiness ("IN REVIEW" for `IN_REVIEW`).

### External services and tests

- No external service is involved, and no new mock.
- New tests are `ui` tests in `test/tests/cards.ui.test.ts`. Reason: everything is visible on the page.
- The one existing `api` test of listing cards drops the `readiness` parameter.
- **Helpers in that file:** `chooseReadiness(page, ...options)` opens the filter, clicks the options and closes it with
  Escape, because the rest of the page is hidden from role queries while the list is open. `chosenReadiness(page)` reads
  the selected options the same way. `filterByState` becomes a helper for all three single-choice filters.
- **Tests that depend on the learner's day** run with the time zone where it is noon (`timeZoneWhereItIs(12)`). Reason: "one
  minute ago" is then always today, and whole days ago are never shifted by a clock change.
- **The Budapest test** fixes the browser's clock at 2026-03-05 12:00 in Europe/Budapest, with fruh graded at 00:00 and
  spat at 23:59 the evening before. Reason: the filter uses only the browser's clock, so exact moments can be arranged.
- **No unit tests.** The scenarios already pin every boundary of the periods, the bands and the text search in few page
  loads.

## Scenario coverage

All are Playwright `ui` tests in `test/tests/cards.ui.test.ts`. "Existing" tests already prove the scenario; they stay as
they are apart from shared helpers.

| Scenario | Test title |
| --- | --- |
| Filters narrow the table down together | "narrows the table down with several filters together" |
| Filtered cards keep their order | "filtered cards keep their order" |
| A filter covers every card of a large source | "filters every card of a large source without scrolling" |
| A reload resets the filters | "a reload resets the filters" |
| Coming back from a card resets the filters | "coming back from a card resets the filters" |
| Filters on a phone-sized screen | "the filters fit a phone screen" |
| Each card shows its own readiness | "shows each card's own readiness" |
| Filters cards by readiness | "filters the cards by readiness" |
| Narrowing down to one readiness | "narrows the cards down to one readiness" |
| No readiness chosen shows every card | "shows every card with no or every readiness chosen" |
| Drafts shown among other cards can be completed | "completes a draft shown among other cards" |
| Filters cards by last review time | "filters the cards by last review time" |
| Each period includes its earliest day | "each last review period includes its earliest day" |
| Today starts at the learner's midnight | "today starts at the learner's midnight in the last review filter" |
| Filters cards by review score | "filters the cards by review score" |
| Each band holds the scores within its ends | "each review score band includes both its ends" |
| Filters cards by ID | "filters the cards by ID" |
| Any part of the identifier matches in any case | "finds any part of an ID in any case" |
| Special characters are taken literally | "takes special characters in the ID filter literally" |
| Only spaces filter nothing | "only spaces in the ID filter show every card" |
| Displays cards in table | "lists each card's id, readiness, state and repetitions" (existing) |
| Only the source's own cards are listed | "lists only the source's own cards" (existing) |
| A source without cards shows an empty table | "a source without cards shows an empty table" (existing) |
| Cards page of an unknown source | "the Cards page of an unknown source shows an empty table" (existing) |
| Draft cards are hidden by default | "hides draft cards by default" (existing) |
| Cards in review and reviewed cards are shown by default | "shows ready, in review and reviewed cards by default" |
| Draft view shows only draft cards | "the draft view shows only draft cards" (existing) |
| Imported cards appear in the draft view | "imported cards appear in the draft view" (existing) |
| The draft view survives a reload | "the draft view survives a reload" (existing) |
| The draft view starts with the draft filter | "the draft view starts with only drafts chosen" |
| Selects all filtered cards with header checkbox | "the header checkbox selects every card" (existing) |
| Deselects all cards with header checkbox | "the header checkbox deselects every card" (existing) |
| Partly selected header clears the selection | "a partly checked header checkbox clears the selection" (existing) |
| Select all includes cards not scrolled to yet | "select all includes cards not scrolled to yet" (existing) |
| Select all covers only the cards matching every filter | "select all covers only the cards matching every filter" |
| Filtering by a learning state | "filters the cards by learning state" (existing) |
| Select all respects current filter | "select all selects only the filtered cards" (existing) |
| Filters cards by state | "filters the cards by each learning state" |
| Changing filter resets selection | "changing the state filter clears the selection" (existing) |
| Changing filter in the draft view hides the completion button | "changing the state filter in the draft view hides the completion button" (existing) |
| Every filter clears the selection | "changing any filter clears the selection" |

## Risks / Trade-offs

- [Drafts and known cards are loaded even when they are not shown] → one more part of a list that is already loaded
  whole. Filter on the server only when a measurement asks for it.
- [Typing re-renders the rows still shown on every keystroke] → a list of some hundred rows; `useDeferredValue` is a small
  addition if it ever feels slow.
- [A page left open past midnight keeps the period chosen the day before] → choosing it again or opening the page
  starts from the new day.
- [A stored readiness the product does not know makes the list fail] → the error is logged with the value, and no code
  writes any other value.

## Open questions

What the specs leave open, and the simplest choice made:

- **A completed draft while "DRAFT" is chosen without "READY"** leaves the table, as it does in the draft view today.
- **A last grading in the future**, by a clock that was wrong, counts as today in every period, as in the column.
- **A card with a last grading but no remembered gradings** has no score, so every score band leaves it out.
- **Spaces around other typed text** are taken literally, like every other character.
- **The filters while the cards are loading** are not shown; the loading indicator stands alone, as today.
- **The draft view's address** stays the same when the learner changes "Readiness" there, so a reload starts with "DRAFT".
