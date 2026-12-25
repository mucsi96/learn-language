## Why

Backlog item **F12 `card-study` (extend)** - Studying vocabulary cards: the front shows the
Hungarian meaning and example, the back the German word with gender, forms and example.

So far the learner can study only simple question-and-answer cards. The heart of the product is
learning German words: the learner sees the Hungarian meaning, recalls the German word, and checks
it together with its gender and its forms. A word is remembered better in context, so the card also
shows one example sentence and its picture. Without these card faces, vocabulary cards cannot be
studied at all.

## What Changes

- A vocabulary card in a study session is shown as a flashcard with its own faces.
- Front: the Hungarian meaning as the card's heading, the word type as a Hungarian label (for
  example "Ige" for a verb), the Hungarian sentence of the card's chosen example, and the favourite
  pictures of that example.
- Back, once revealed: the German word in place of the Hungarian meaning, coloured by its gender
  (masculine blue, feminine red, neuter green) and with the gender named for assistive technology
  ("Gender: Neuter"), the word's forms, and the German sentence of the chosen example in place of
  the Hungarian one. The word type label and the pictures stay.
- Only the chosen example is shown; other examples of the card and their pictures are not.
- Revealing, grading, skipping, the keyboard and the session order work for vocabulary cards as
  they do for simple cards.

The study queue dots that show each card's learning state next to the grading buttons come with
F26, not with this item.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: the faces of vocabulary cards while studying: Hungarian front, German back with
  gender, forms and example, word type label and example pictures.

## Impact

- Learners can study vocabulary cards: recall the German word from its Hungarian meaning and an
  example, then check the word, its gender, its forms and the German example.
- The gender colour gives learners a constant visual cue for der, die and das.
- Pictures that a learner already has on a card's examples appear while studying; making pictures
  comes with a later item.
