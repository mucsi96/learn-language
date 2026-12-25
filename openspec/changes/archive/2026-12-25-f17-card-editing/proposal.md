## Why

Backlog item **F17 `card-editing` (extend)** - Edit grammar gaps and hints.

The Edit Card page lets learners correct vocabulary, sentence and simple cards, but a grammar card
(a German sentence with gaps to fill in, its Hungarian translation and an optional hint) only shows
its heading. A gap in the wrong place, a missing gap, a wrong translation or a missing hint can only
be fixed by re-importing the card. Learners need to correct grammar cards in place, and to place
gaps by simply selecting words instead of typing brackets by hand.

## What Changes

- For a grammar card the Edit Card page shows the German sentence (with its gaps written in square
  brackets), the Hungarian translation and the German hint, all changeable.
- "Add Gap from Selection" turns the words selected in the German sentence into a gap.
- A "Gaps" list shows every gap's words, each with "Remove gap", which turns the gap back into
  ordinary words.
- A "Preview (with gaps)" shows the sentence as the learner will practise it, each gap replaced by
  underscores, following the changes as they are made.
- "Update" saves the sentence, the translation and the hint (a hint can be added to a card that had
  none, and an emptied hint is removed), keeps the card's grammar topic, recorded audio and learning
  progress, and makes the sentence the one the card shows while studying. As for the other kinds of
  card, a grammar card cannot lose its German sentence by saving with an empty field.
- The speaker gender noted for reading a grammar sentence aloud is kept as for sentence cards: kept
  while the German sentence is unchanged, dropped when it changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-editing`: editing a grammar card's German sentence, gaps, Hungarian translation and hint,
  with a live preview of the gaps; "Update" saves grammar cards too.

## Impact

- Learners can fix and refine grammar cards (where the gaps are, the translation, the hint) without
  re-importing, and practise the corrected card from then on with their learning progress kept.
- Learners see exactly which words the flashcard will hide before saving.
