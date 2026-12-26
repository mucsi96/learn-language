# Proposal

## Why

Backlog item **F27 `card-study` (extend)** - Celebration and session statistics. Finishing the day's
cards is the moment a learner has worked for, yet the page only says that nothing is left. A
celebration rewards the effort, and a short summary tells the learner how long it took and how well
it went, for each person when two people study together.

## What Changes

- When a session has no card left, colourful confetti falls over the "All caught up!" page.
- Below the congratulation, the page shows the session's statistics: total time, average time per
  card, how many cards went well, how many the learner struggled with, and the accuracy.
- After a session studied with a partner, the statistics are shown for each person separately,
  under their name.
- The statistics cover the learner's current day and are shown again when the learner returns to a
  finished session later that day.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: the "All caught up!" page celebrates with confetti and shows the statistics of the
  day's session, per person when it was studied with a partner.

## Impact

- Learners get a rewarding end to each session and see at a glance how it went; two people studying
  together can compare their results.
- The statistics come from the gradings the product already remembers, so it remembers nothing new.
  Which cards a session holds, their order, grading and scheduling stay as they are.
