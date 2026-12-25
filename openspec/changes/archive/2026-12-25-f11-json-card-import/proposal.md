## Why

Backlog item **F11 `json-card-import` (extend)** - Re-importing updates cards: importing an id
that exists updates that card's content and keeps its learning history.

The learner keeps their prepared card lists outside the app and improves them over time: a better
answer, a corrected translation, a new topic. Today the import only adds new cards, so the
learner cannot bring such corrections in without losing what they have already learned. Re-pasting
the improved list must update the cards that are already there, keep their study progress, and add
the ones that are new. At the same time, an import must never overwrite a card that belongs to
another source or is of another kind, and must never put into a source a kind of card the source
does not hold.

## What Changes

- Importing an entry whose id is already a card of the same source and the same card type replaces
  that card's content with the entry's content. The card keeps its readiness, its learning state,
  its schedule and every grading it has had.
- Entries whose ids are not yet in use are added as new draft cards, as before this change.
- An entry whose id is already used by a card of another source is not saved; that card is left
  untouched and the entry counts as failed in the import result.
- An entry whose id is already used by a card of another card type in the same source is not
  saved; that card is left untouched and the entry counts as failed.
- Adding a card of a card type the source does not hold is refused, and nothing is saved.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `json-card-import`: importing an id that already exists updates that card instead of adding a
  new one; ids of other sources and of other card types are refused; cards of a type the source
  does not hold are refused.

## Impact

- The learner can correct and extend their card lists outside the app and import them again
  without losing study progress or creating duplicates.
- Cards of other sources and cards of other kinds are protected from being overwritten by an
  import.
- The import result notification counts refused entries as failed, so the learner sees that some
  entries were not saved.
