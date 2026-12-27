# Tasks

Tests have the titles from design.md "Scenario coverage" and are in `test/tests/cards.ui.test.ts`. Each checkbox is done
when its tests and the existing suites pass. Filters are added at their final place in the group, so the order is right
after every checkbox.

## 1. Readiness

- [x] 1.1 Show each card's exact readiness and filter by it. Server: five `Readiness` variants, and `GET /api/cards` lists every card of the source without the `readiness` parameter (also in `cards.api.test.ts`). Client: `useCards(sourceId)`, `card-filters.ts` with readiness and state, and `CardFilterBar.tsx` with the group "Card filters", the multiple-choice "Readiness" filter started by the view, and the "State" filter moved into it; the completion button in its own row. Scenarios: Each card shows its own readiness; Filters cards by readiness; Narrowing down to one readiness; No readiness chosen shows every card; Drafts shown among other cards can be completed; Cards in review and reviewed cards are shown by default; The draft view starts with the draft filter; Filters cards by state; Coming back from a card resets the filters; and, by their existing tests: Displays cards in table; Only the source's own cards are listed; A source without cards shows an empty table; Cards page of an unknown source; Draft cards are hidden by default; Draft view shows only draft cards; Imported cards appear in the draft view; The draft view survives a reload; Filtering by a learning state; Select all respects current filter; Changing filter resets selection; Changing filter in the draft view hides the completion button.

## 2. Finding cards by ID

- [x] 2.1 Filter by any part of the identifier. Client: `id` in `CardFilters` and `matchesFilters`, and the "ID" text field at the end of the group. Scenarios: Filters cards by ID; Any part of the identifier matches in any case; Special characters are taken literally; Only spaces filter nothing; Filtered cards keep their order; A filter covers every card of a large source; Select all covers only the cards matching every filter; and, by their existing tests: Selects all filtered cards with header checkbox; Deselects all cards with header checkbox; Partly selected header clears the selection; Select all includes cards not scrolled to yet.

## 3. Review history

- [x] 3.1 Filter by last review time. Server: `lastReview` in `CardSummary`. Client: `FilterSelect`, taken out of the "State" filter now that a second filter needs it, and the "Last review" filter after "State", counting the learner's days from the learner's midnight. Scenarios: Filters cards by last review time; Each period includes its earliest day; Today starts at the learner's midnight.
- [x] 3.2 Filter by review score, which completes the five filters. Client: the "Review score" filter between "Last review" and "ID". Scenarios: Filters cards by review score; Each band holds the scores within its ends; Filters narrow the table down together; A reload resets the filters; Filters on a phone-sized screen; Every filter clears the selection.
