# Proposal

## Why

Backlog item **F86 `page-card-extraction` (extend)** - Create vocabulary cards from a page. A learner can already have
the words of a page found and see which of them are new, but still has to make a card for each of them elsewhere. One
click should turn all new words, with their forms and the book's own examples, into cards that only need a check before
they are studied.

## What Changes

- A button "Create N Cards" on the pages of a source counts the new words found on all its pages and PDFs, each word
  once, and makes a vocabulary card for each of them.
- Each word first becomes a draft with what is known from the page: the German word, its forms, its examples and the
  Hungarian translations. It is then completed like any other vocabulary draft: word type, gender, the missing
  translations, the speakers of the examples and the pictures. Completed cards wait in review, new and due at once.
- The dialog "Creating Cards" shows the progress word by word and leads on to "Review cards". The words on the page then
  link to their cards.
- When a card cannot be completed, its draft stays, so nothing found is lost and the learner can complete it later from
  the Cards page.

Deliberate decisions:

- A card remembers the page its word was found on, not the page that happens to be shown when the learner clicks.
- The Hungarian translation that decided whether a word has a card is used for the card and not asked for again, so a
  card always agrees with its identifier.
- An existing card is never overwritten. If a card with the same identifier is there by then, or belongs to a source
  outside the group, the word fails with that reason.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: the new words found on a source's pages can be made into vocabulary cards that wait in review.

## Impact

- Learners get from a printed page to cards in review in a few clicks, and the home, Sources, Cards and Cards In Review
  pages count and list the new cards.
- Every new word costs calls to the enabled Classification and Translation models and, where image counts are set, to
  Image Description and the image models. All are in the usage log. Completing follows `draft-completion` unchanged,
  including its pictures per image count and its daily image limit.
- A word whose Hungarian translation failed is not counted, as it has no identifier. Marking it as failed, and making
  "Create N Cards" unavailable when the pictures would exceed the daily image limit, come with F87.
- The areas used for cards are remembered with F88, possible duplicates are caught with F89, and other card types follow
  with F90, F91 and F93.
