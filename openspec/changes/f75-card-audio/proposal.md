# Proposal

## Why

Backlog item **F75 `card-audio` (extend)** - Choose a card's voice. Voices are given to cards in turn, so a word is
sometimes read by a voice that pronounces it poorly or that the learner does not like. The learner notices this while
studying and should be able to compare the voices and pick a better one right there, for this card only.

## What Changes

- The "Card actions" menu of a revealed card offers "Voice Selection", which opens a dialog over the study page.
- The dialog lists the voices the learner may use, grouped by language, each with its model, and marks the ones that read
  the card now.
- Clicking a voice lets it read the card's texts, making the audio first when the card has none by this voice.
- The learner chooses one voice per language and saves. From then on the card is read by the chosen voices.
- The dialog explains when the voices cannot be loaded, and lists nothing when there is no voice to use.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: choosing the voices that read a card.
- `card-tutor`: the order of the card's menu, which now also holds "Voice Selection".

## Impact

- Learners can correct a card's voice without leaving their study session. The card's schedule and content stay as they are.
- Trying a voice that has not read the card yet costs AI calls, one per text, which appear in the usage log.
- Audio by the voice that was replaced is deleted when the choice is saved.
- Not part of this change: limits for making audio (F76) and deleting a card's audio (F77).
