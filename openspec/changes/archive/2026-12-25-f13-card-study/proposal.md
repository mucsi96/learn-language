## Why

Backlog item **F13 `card-study` (extend)** - Studying sentence cards: the front shows the Hungarian
sentence, the back the German sentence.

Learners already import sentence cards (the card type Speech), but they cannot study them yet. A
sentence card trains whole phrases: the learner reads a Hungarian sentence, says it in German, and
checks it against the German sentence. A picture of the situation helps the learner remember it.
Without these card faces, sentence cards cannot be studied at all.

## What Changes

- A sentence card in a study session is shown as a flashcard with its own faces.
- Front: the Hungarian sentence of the card's chosen sentence, below its favourite pictures.
- Back, once revealed: the German sentence in place of the Hungarian one. The pictures stay.
- Each picture is named by the sentence the face shows.
- Parts a card does not have (a Hungarian sentence, pictures, a chosen sentence) are left out.
- Revealing, grading, skipping, the keyboard and the session order work for sentence cards as they
  do for simple and vocabulary cards.

The study queue dots next to the grading buttons come with F26, reading the sentences aloud with a
later item, and the size of the card relative to grammar cards with F14.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: the faces of sentence cards while studying: the Hungarian sentence on the front, the
  German sentence on the back, and the chosen sentence's favourite pictures on both.

## Impact

- Learners can study sentence cards: recall a German sentence from its Hungarian meaning and a
  picture, then check it.
- Pictures a learner already has on a sentence appear while studying; making pictures comes with a
  later item.
