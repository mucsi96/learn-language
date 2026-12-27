# Tasks

Tests have the titles from design.md "Scenario coverage" and are in `test/tests/cards.ui.test.ts`. Each checkbox is done
when its tests and the existing suites pass. A header becomes a button only in the checkbox that makes its column sortable,
so every header that looks clickable works after each checkbox.

## 1. Sorting by a column

- [ ] 1.1 Sort by "State", "Stability", "Reps" and "Lapses". Client: `card-sorting.ts` with `nextSorting` and `sortCards`, the sorting state in `CardTable`, and `SortableHead` in place of `ExplainedHead`, with `aria-sort`, the arrow and the optional explanation. Tests: the helpers `sortBy` and `sortDirections`, and the keyboard test of the explanations starts from the header "State". Scenarios: Sorts cards by reviews count; The third click brings back the order by due date; Another header takes over the sorting; Sorting with the keyboard; Readiness cannot be sorted; Sorts cards by state; All four states sort alphabetically; Equal repetitions keep the order by due date; Sorting covers every card of a large source; Changing a filter keeps the sorting; Sorting keeps the selection; A reload ends the sorting; Coming back from a card ends the sorting; and, by their existing tests: Earliest due card first; Cards due at the same moment are ordered by identifier.

## 2. Sorting by the review history

- [ ] 2.1 Sort by "Streak", "Last review" and "Score", with cards never graded last ascending and first descending. Client: the three columns in `card-sorting.ts`, the place of missing values in its comparison, and their `SortableHead`s. Scenarios: Sorts cards by last review; Cards graded on the same day sort by the moment; Sorts cards by review score; Sorting by stability, lapses and streak; Never graded cards come last ascending and first descending; The header shows the direction.

## 3. Sorting by ID

- [ ] 3.1 Sort by "ID", which orders by due date. Server: `due` in `CardSummary`. Client: `due` in the `CardSummary` type, the column in `card-sorting.ts` and its `SortableHead`. Scenarios: Sorting by ID orders the cards by due date; Completing drafts keeps the sorting; and the test "cards due at the same moment keep their order when sorted by ID" for the requirement "Cards with equal values when sorting".
