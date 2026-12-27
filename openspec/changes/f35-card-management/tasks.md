# Tasks

Tests have the titles from design.md "Scenario coverage" and are in `test/tests/cards.ui.test.ts`. Each checkbox adds its
columns at their final place, with their exact values in the existing tests that compare whole rows or headers (also the
one in `card-editing.ui.test.ts`), and is done when its tests and the existing suites pass.

## 1. Review history in the cards table

- [ ] 1.1 Show "Stability" and "Lapses". Server: `stability` and `lapses` in `CardListing` and `CardSummary`. Client: both columns, stability in whole days. Tests: the scenario's test; the phone test finds "Reps" at its new place. Scenario: Stability and lapses of cards in the table.
- [ ] 1.2 Show "Last review" in words. Server: `lastReviewDaysAgo`, counted with `study`'s `calendar_days`. Client: `lastReviewText` and the column, empty when never graded. Scenarios: Recent reviews are told in days; Older reviews are told in months and years; The day changes at midnight UTC.
- [ ] 1.3 Show "Streak" and "Score". Server: `Rating::is_correct` (also used by `statistics.rs`), `study/history.rs`, `store::histories`, and `streak` and `score` in the list. Client: both columns, empty without gradings; `useGradeCard` resets the cards lists. Scenarios: Hard counts as incorrect and Easy as correct; A learning partner's gradings count too; Displays review information in table; Displays streak of 0 when last review is incorrect; Displays correct streak count for multiple consecutive correct reviews; Displays review score in table; Displays review score for mixed reviews; Score of a card graded once; Scores are rounded to a whole percentage; A new card has no streak, last review or score; A grading shows in the table right away; Displays cards in table; Only the source's own cards are listed; A source without cards shows an empty table; Cards page of an unknown source.

## 2. Explanations of the headers

- [ ] 2.1 Explain "Stability", "Reps" and "Lapses" when pointed at or focused. Client: shadcn's `tooltip.tsx` in the inverse colors, and `ExplainedHead` in `CardsPage.tsx`. Scenario: Pointing at a header explains the column.
