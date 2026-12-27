# Proposal

## Why

Backlog item **F34 `card-study` (extend)** - Clear today's sessions. A study session is fixed when it
starts: its cards, its limits and the learning partner stay the same for the rest of the day. That is
right for a normal day, but it leaves no way out when the learner raises a limit, chooses a partner
or makes more cards ready after starting, or simply wants to begin the day again. The learner should
be able to discard today's sessions and start over, without losing any learning progress.

## What Changes

- The Settings area gets the page "Daily Sessions" with the button "Cleanup daily sessions".
- After a confirmation, the study sessions of all sources are discarded together. Answering "No"
  keeps them.
- Every source then offers "Start study session" again, and starting builds a new session from the
  cards due at that moment, with the source's limits and learning partner of that moment.
- Cards, their schedules and every grading are kept. Only the sessions go.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: today's study sessions can be discarded from the settings; a source's session of the
  day lasts until midnight or until it is discarded.

## Impact

- Learners can apply changed study settings on the same day. Whoever does not use the page notices
  only one more entry in the settings navigation, at the place already set aside for it.
- Discarding cannot be undone and covers every source. Choosing single sources is not offered.
- Because the limits apply to each session, starting over can bring in more new cards on one day than
  the new-card limit of a single session.
- The due counts on the home page follow at once. The running Pomodoro is not affected.
