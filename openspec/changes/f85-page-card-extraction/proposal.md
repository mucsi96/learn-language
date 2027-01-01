# Proposal

## Why

Backlog item **F85 `page-card-extraction` (extend)** - Words that already have cards are marked and link to the card. On
a page the learner has worked with before, or in a second book of the same series, many of the words found are already
being learned. When every found word looks new, the learner has to look each one up among the cards. Marking them shows
at a glance what is left to learn, and the link leads straight to the card.

## What Changes

- A found word that has a card in this source, or in a source of the same group, is highlighted as a link described as
  "Card exists". It opens the card's Edit Card page. The page's text keeps its look and size.
- Whether a word has a card depends on the word and its meaning: the product has every found word translated into
  Hungarian and looks for the card with the identifier that the word and its translation give, the rule that looked-up
  words of e-books already follow.
- Creating cards is not offered when every found word has a card.
- The marks follow the cards: after a card was deleted or added, they are right when the learner comes back to the page,
  without asking an AI model again. This is a deliberate decision, so that no link leads to a card that is gone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: found words are compared with the cards of the source and its group; those with a card are
  marked and link to it, and finding words now includes translating them into Hungarian.

## Impact

- Learners see which words of a page are new and reach the cards of the others with one click.
- Each found word costs one call per enabled Translation model on top of the calls for Extraction, and the words are
  highlighted only when their translations are there.
- Without a working Translation model words are still found, but all are shown as words without a card. Marking such a
  word as failed comes with F87.
- The button that creates cards comes with F86, which has to keep it hidden when every found word has a card. A word that
  only resembles an existing card, such as the same word with another meaning, is shown as a word without a card until
  F89 adds its warning.
