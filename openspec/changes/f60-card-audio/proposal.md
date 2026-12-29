# Proposal

## Why

Backlog item **F60 `card-audio` (extend)** - Voices and card types in audio generation. Approved sentence
and grammar cards still cannot be studied, because audio is only made for vocabulary cards and a card
becomes ready only with its audio. And a learner who enabled several voices for a language always hears the
first one, although hearing different voices trains the ear better.

## What Changes

- Sentence and grammar cards are counted and get audio like vocabulary cards, and become ready with it. A
  sentence card needs its German sentence and its Hungarian translation, a grammar card only its German
  sentence. The brackets that mark the gaps of a grammar card are not part of what is read.
- The voices of a language that are enabled and have a gender take turns from card to card. Within a card,
  all texts made for one language are read by the same voice.
- Every voice model can make audio for cards, also ElevenLabs and Gemini voices side by side.
- A card whose turn falls on a voice that cannot read fails; the cards of the other voices are still made.
- The progress dialog names sentence and grammar cards by their German sentence.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: which kinds of cards need audio and for which texts, which voice reads which card, the
  voice models that make audio for cards, and how the progress dialog names a card.

## Impact

- Approved sentence and grammar cards can be studied for the first time. Those already ready but without
  audio are counted too, so the number on the button can grow with this change.
- Making audio costs up to two audio calls per sentence card and one per grammar card.
- Grammar cards alone need no Hungarian voice.
- Audio that cards already have is kept, whichever voice made it.
- Not part of this change: newly ready cards joining today's session (F61); turning off front-side audio
  (F72); choosing a voice by the speaker's gender, so a noted speaker gender has no effect yet (F73);
  hearing cards while studying (F74); choosing a card's voice (F75).
