# Proposal

## Why

Backlog item **F38 `card-management` (extend)** - Delete, mark known, move back to draft. On the
Cards page a learner can select many cards but only complete drafts with them. Cards that turned out
useless have to be deleted one by one, words the learner knows by heart keep coming up in study, and
a card that needs to be prepared again cannot be sent back.

## What Changes

- Selecting cards offers "Delete N", which deletes them for good after a confirmation.
- Selecting cards that are not drafts also offers "Mark N as known", which takes them out of study
  and keeps their learning progress, and "Move N to draft", which after a confirmation turns them
  back into drafts that were never studied.
- A selection holding a draft offers only completion and deletion.
- The buttons for the selected cards stay in view while the table is scrolled.
- Gradings are remembered until their card is deleted or moved back to draft.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-management`: the learner can delete selected cards, mark them as known and move them back to
  draft.
- `card-study`: the record of a grading lasts as long as its card is neither deleted nor moved back
  to draft.

## Impact

- Learners clean up a source with hundreds of cards in a few clicks and study only what they still
  need to learn.
- Deleting and moving to draft forget the cards' grading history, which cannot be brought back; both
  ask for confirmation first.
- Suggesting which words to mark as known (F40) and deleting the audio of selected cards (F77) are
  not part of this change.
