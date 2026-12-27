# Proposal

## Why

Backlog item **F36 `card-management` (extend)** - Filter cards by state, readiness, last review,
review score and id. A source can hold hundreds of cards, and the Cards page can only narrow them
down by learning state. To find one card, the cards that keep going wrong, or the ones studied this
week, the learner has to read through the whole table. Cards still waiting in review, reviewed cards
and known cards also cannot be told apart from cards that are ready to study.

## What Changes

- Above the table the learner finds five filters: "Readiness", "State", "Last review", "Review
  score" and "ID". They narrow the table down together.
- "Readiness" takes several choices at once. The Cards page starts with ready, in review and
  reviewed cards, so drafts and known cards are left out until the learner asks for them. The draft
  view starts with drafts only.
- "Last review" keeps the cards graded today or in the last 3, 7, 30 or 90 days. "Review score"
  keeps the cards whose score is in a band. "ID" finds cards by any part of their identifier.
- The "Readiness" column tells all five kinds of readiness apart.
- "Select all" covers exactly the cards that match every filter, and changing any filter clears the
  selection, as the state filter already does.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-management`: the Cards page filters by readiness, last review, review score and identifier
  besides learning state, and shows each card's exact readiness.

## Impact

- Learners find the cards they want to look at or act on without reading the whole table.
- The plain Cards page no longer lists known cards; choosing "KNOWN" brings them back.
- Nothing new has to be remembered: filters apply to what the product already knows about each card,
  and start afresh whenever the page is opened.
- Sorting (F37), further actions on selected cards (F38) and quick filters (F40) are not part of
  this change.
