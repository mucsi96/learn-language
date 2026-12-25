## Why

Backlog item **F14 `card-study` (extend)** - Studying grammar cards: the front shows the sentence
with gaps, the back fills them in.

Learners already import grammar cards (the card type Grammar), but they cannot study them yet. A
grammar card trains one grammar pattern in context: the learner reads a German sentence in which
the words that carry the pattern are left out, helped by the Hungarian meaning, a hint and the
grammar topic, says the missing words, and checks them when the card is turned over. Without these
card faces, grammar cards cannot be studied at all.

## What Changes

- A grammar card in a study session is shown as a flashcard with its own faces.
- The German sentence marks the words to practise in square brackets, for example
  "Ich gehe [jeden] Tag in die Schule.". These marked words are the sentence's gaps.
- Front: the chosen sentence with each gap shown as a blank whose word cannot be read.
- Back, once revealed: the same sentence with the gaps filled in and highlighted.
- On both faces: the Hungarian translation above the sentence, the hint above it when the card has
  one, and the grammar topic at the top of the card when the card has one.
- Parts a card does not have (a hint, a grammar topic, a Hungarian translation, a chosen sentence)
  are left out.
- A grammar card's flashcard has the same size as a card with a picture.
- Revealing, grading, skipping, the keyboard and the session order work for grammar cards as they
  do for the other card types.

Reading the sentence aloud comes with a later item, and the study queue dots next to the grading
buttons with F26.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: the faces of grammar cards while studying: the sentence with hidden gaps on the
  front, the gaps filled in and highlighted on the back, and the Hungarian translation, hint and
  grammar topic on both faces; the flashcard's size does not depend on what the card shows.

## Impact

- Learners can study grammar cards: recall the missing words of a German sentence from its meaning,
  hint and topic, then check them.
- Moving between card types during study no longer changes the size of the card on the screen.
