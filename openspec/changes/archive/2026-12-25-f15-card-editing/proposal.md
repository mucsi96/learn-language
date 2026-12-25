## Why

Backlog item **F15 `card-editing` (new)** - Edit vocabulary cards: the learner opens a card from the
cards table and corrects its word, translations, word type, gender, forms and examples.

Vocabulary cards arrive with mistakes: a wrong translation, a missing form, the wrong gender, or an
example that does not fit the learner. Today the learner can only see a card in the Cards table and
study it; to fix anything they would have to re-import the whole card set. Learners need to open a
card and correct it in place, and to get rid of a card they never want to see again.

## What Changes

- Clicking a row of a card that is not a draft in a source's Cards table opens an "Edit Card" page
  for that card (clicking its ID cell does not, so the ID can be selected).
- The page's heading names the card's kind: for a vocabulary card the Hungarian name of its word
  type.
- For a vocabulary card the page shows and lets the learner change:
  - the German word and its Hungarian, Swiss German and English translations;
  - the word type, and the gender when the word is a noun;
  - the list of forms: add one at the end, insert an empty one below any form, remove any form;
  - every example's German sentence and its Hungarian, Swiss German and English translations, and
    which example the card shows while studying. The pictures an example already has are shown
    with it.
- Changes stay on the page until the learner clicks "Update", which saves them and reports
  "Card updated successfully". Leaving the page without "Update" discards them.
- "Delete card" asks "Are you sure you want to delete this card?"; "Yes" deletes the card, reports
  "Card deleted successfully" and returns the learner to the page they came from.

Editing sentence and simple cards comes with F16, grammar cards with F17, flagging and editing while
studying with F18, and adding and generating pictures with F53.

## Capabilities

### New Capabilities

- `card-editing`: the Edit Card page: opening a card, its heading, editing a vocabulary card's
  word, translations, word type, gender, forms and examples, saving with "Update", deleting a card
  after confirmation, and who may read, change and delete cards.

### Modified Capabilities

- `card-management`: clicking the row of a card that is not a draft in the Cards table opens the
  card's Edit Card page.

## Impact

- Learners can fix mistakes in their vocabulary cards without re-importing, and the corrected
  content is what they study from then on, with their learning progress kept.
- Learners can remove cards they do not want to study.
