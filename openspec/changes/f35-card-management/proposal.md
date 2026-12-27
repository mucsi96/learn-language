# Proposal

## Why

Backlog item **F35 `card-management` (extend)** - Review history in the cards table. The Cards page
says which state a card is in and how often it was graded, but not how well the learner knows it. To
find the cards that keep being forgotten, or those that are solid by now, the learner needs to see
how each card has been going: how strong the memory is, how often it slipped, how the latest answers
went and how long ago that was.

## What Changes

- The "Cards" table gets five more columns: "Stability", "Lapses", "Streak", "Last review" and
  "Score", placed around "Reps".
- "Stability" and "Lapses" come from the card's schedule. "Last review" says in words how long ago
  the card was last graded.
- "Streak" counts the latest correct gradings in a row. "Score" is a percentage in which the latest
  grading weighs as much as all earlier ones together.
- The headers "Stability", "Reps" and "Lapses" explain themselves when pointed at.
- Cards that were never graded leave "Streak", "Last review" and "Score" empty.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-management`: the cards table also shows each card's review history.

## Impact

- Learners can judge a card from the table without studying it. Nothing they do elsewhere changes,
  and no new information has to be remembered: everything comes from the schedule and the gradings
  already kept.
- The table gets wider, so on a phone more of it is reached by scrolling the table sideways.
- Filtering by last review and score (F36) and sorting (F37) are not part of this change; the rows
  keep their order by due date.
