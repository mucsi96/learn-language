# Proposal

## Why

Backlog item **F74 `card-audio` (extend)** - Hear cards while studying. Cards already have audio, but the learner cannot
hear it where it matters. Hearing the German word and its sentence at the moment the answer is revealed trains the ear and
the pronunciation together with the meaning, without any extra click.

## What Changes

- While studying, the side of the card that is shown is read aloud by itself: the word and then the chosen example's
  sentence for vocabulary cards, the sentence for sentence cards, and the whole German sentence for revealed grammar cards.
- Turning the card over silences the side that was being read and reads the other one. Moving on to the next card, or away
  from the study page, silences the card.
- With front audio off, only the German side is heard.
- Missing audio, or audio that cannot be fetched or played, never holds up studying.
- Pausing, resuming or resetting the Pomodoro does not interrupt what is being read.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: hearing a card's audio on the study page.

## Impact

- Learners hear every vocabulary, sentence and grammar card that has audio. Simple cards stay silent.
- The switch "Front audio" now also decides whether the Hungarian side is heard while studying.
- Playing uses only audio the cards already have, so studying costs no AI calls.
- Showing, revealing, grading and skipping cards do not change, and never wait for audio.
- Not part of this change: choosing which voice reads a card (F75), and a button to hear a card again.
