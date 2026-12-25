# Proposal

## Why

Backlog item **F20 `card-study` (extend)** - Card limits per session. A source with hundreds of
due cards makes a day's study session endless, and a burst of new cards can bury the reviews the
learner must not miss. Each source therefore limits how many cards, and how many new cards, a
day's session holds, and the learner sees and changes both limits in the source dialog.

## What Changes

- The "Add Source" and "Edit Source" dialogs offer "Card Limit" and "New Card Limit" under
  "Study Settings", both preset to 50 for a new source and showing the source's own limits when
  editing. Neither may be below 1 when the source is created or updated.
- Saving a source remembers both limits.
- Starting a day's study session takes the source's earliest due cards up to its card limit, and
  of those at most its new-card limit of new cards, earliest due first.
- A session of a source with a new-card limit shows the cards already in learning, review or
  relearning before its new cards; a source without one keeps plain due order.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: starting a study session applies the source's card limit and new-card limit, and
  a session's order puts the cards that are not new before the new cards when the source has a
  new-card limit.
- `source-management`: the source dialog shows and saves the card limit and the new-card limit.

## Impact

- Learners get sessions of a predictable size per source and can tune them per source.
- The home page counts, which already cover at most what a day's session holds, now follow
  limits the learner can change.
- Sources keep their existing limits; a source added through the "Add Source" dialog whose
  limits were never changed keeps 50 and 50.
