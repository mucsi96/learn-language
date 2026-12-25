## Why

Backlog item **F16 `card-editing` (extend)** - Edit sentence and simple cards.

The Edit Card page lets learners correct vocabulary cards, but sentence cards (a German sentence to
understand by listening and reading) and simple cards (free question and answer cards written in
Markdown, for example imported from JSON) only show their heading. A wrong translation in a sentence
or a typo in a simple card's answer can only be fixed by re-importing. Learners need to correct these
cards in place too.

## What Changes

- For a sentence card the Edit Card page shows the German sentence with its Hungarian and English
  translations, all changeable, and the sentence's pictures. Saving keeps the pictures and makes the
  sentence the one the card shows while studying; a Swiss German translation of the sentence is
  not shown and is removed on saving.
- For a simple card the Edit Card page shows its category, topic, front and back, all changeable,
  and a live preview of the front and back formatted as they appear while studying. Saving an empty
  category or topic removes it from the card.
- As for vocabulary cards, nothing is saved until "Update"; a sentence card cannot lose its German
  sentence, and a simple card cannot lose its front or back, by saving with an empty field.
- Clicking "Update" again after a save, with nothing changed since, saves nothing and shows no
  message.

Editing grammar cards comes with F17, and adding and generating pictures with F53.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-editing`: editing a sentence card's sentence and translations and a simple card's category,
  topic, front and back with a live preview; "Update" saves the content of every one of these kinds
  of card.

## Impact

- Learners can fix mistakes in sentence and simple cards without re-importing, and study the
  corrected content from then on, with their learning progress kept.
- Learners writing simple cards see how their Markdown will look on the flashcard before saving.
