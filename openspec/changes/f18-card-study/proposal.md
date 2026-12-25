## Why

Backlog item **F18 `card-study` (extend)** - Flag and edit while studying: a card menu next to the
card lets the learner flag, unflag or edit the current card.

While studying, learners regularly notice a card that is wrong or needs a closer look: a wrong
translation, a misplaced gap, an unclear example. Today they can only skip it. They need to mark
such a card on the spot so they can come back to it later, without interrupting the session, and to
jump straight to the card's Edit Card page to fix it right away. Once a flagged card has been
looked at, the learner needs to clear the mark again, either while studying or on the Edit Card
page.

## What Changes

- The "Card actions" menu next to the grading buttons offers, besides "Skip Card", "Flag Card" (or
  "Remove Flag" for a card that is already flagged) and "Edit Card".
- "Flag Card" marks the current card as flagged and "Remove Flag" clears the mark. Flagging is not a
  grading: the card stays shown, stays in the session and keeps its readiness and learning progress.
- "Edit Card" opens the current card's Edit Card page.
- The Edit Card page of a flagged card shows a "Remove flag" button next to "Delete card" and
  "Update". It clears the mark (saving any changes already made on the page), confirms with "Flag
  removed successfully" and disappears.
- Flagging and removing a flag need the same permission as changing a card.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: the "Card actions" menu also offers flagging, removing the flag and editing the
  current card.
- `card-editing`: a flagged card's Edit Card page offers "Remove flag".

## Impact

- Learners can mark doubtful cards in one step while studying and keep going, so problems found
  during a session are no longer forgotten.
- Learners can fix a card the moment they notice a problem, straight from the study page.
- The product remembers, for every card, whether it is flagged; later items list and count flagged
  cards so they can be worked through.
