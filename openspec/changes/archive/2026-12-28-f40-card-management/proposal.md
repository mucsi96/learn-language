# Proposal

## Why

Backlog item **F40 `card-management` (extend)** - Quick filters and suggested known words. A learner
flags cards to come back to them, but has no way to list the flagged ones. And words the learner has
mastered long ago keep coming up in study, because marking them as known means looking for them one
by one among hundreds of cards.

## What Changes

- The Cards page of a source gets two more views, each with its own address that survives a reload,
  next to the default, draft and unhealthy views:
  - a flagged view that lists only the source's flagged cards, whatever their readiness;
  - a suggested known view that lists only the cards the learner seems to know by heart.
- A card is suggested as known when it is ready to study, in the review state, has a stability of 30
  days or more, 5 or more repetitions and at most 1 lapse.
- When a study session is finished, the "All caught up!" page offers "Mark N words as known", which
  marks every suggested card of the source as known at once.
- That button is easy to tap on every screen size, also next to "Export struggled cards" after a
  session with a learning partner.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-management`: the flagged and the suggested known view of the Cards page, which cards are
  suggested as known, and marking them all as known after a study session. The default view, the
  starting choice of the filters and the clearing of the selection take the new views into account.

## Impact

- Learners find their flagged cards again, and stop studying words they already know with one tap.
- Nothing is marked as known without the learner asking for it. Cards marked this way keep their
  learning progress.
- Nothing new has to be remembered: whether a card is suggested follows from its learning progress.
- The views are reached by their addresses. The Sources page links to them, with the number of cards
  in each, in F42.
