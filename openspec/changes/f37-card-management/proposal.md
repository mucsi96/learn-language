# Proposal

## Why

Backlog item **F37 `card-management` (extend)** - Sort cards by repetitions, state, last review and
review score. The Cards page always lists cards by when they are next due. A learner who wants to
know which cards go wrong most, which were not studied for a long time or which were repeated most
often has to compare the rows by eye, which does not work in a source with hundreds of cards.

## What Changes

- Clicking a column header sorts the table by that column, first ascending, then descending; a third
  click brings back the order by due date.
- Every column that describes a card can be sorted except "Readiness", which has its own filter.
- Sorting by "ID" orders the cards by when they are next due, so its second click lists the cards due
  latest first.
- The sorted header shows the direction. Sorting covers every card that matches the filters, and
  filters and selection stay as they are.
- Cards that were never graded, which have no streak, last review or score, have a fixed place when
  sorting by those columns, and cards with equal values keep their order by due date.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-management`: the learner can sort the "Cards" table by its columns; the order by due date
  becomes the order of a table that is not sorted.

## Impact

- Learners find their weakest, longest unseen or most repeated cards at a glance, and can combine
  this with the filters and the selection.
- Nothing new has to be remembered: the sorting ends when the page is left or reloaded.
- Further actions on selected cards (F38) and quick filters (F40) are not part of this change.
