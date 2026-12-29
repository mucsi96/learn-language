# Proposal

## Why

Backlog item **F57 `card-approval` (new)** - Review new cards. AI models fill in completed cards, so a
translation can be wrong and a picture can miss the point. Such cards already wait in review, but the
learner has no way to approve them. Now they check them one after another on a single page, correct what
is wrong, pick a favourite picture and approve each card.

## What Changes

- The profile menu offers "Review cards", which opens the new page "Cards In Review".
- The page lists every vocabulary card waiting in review, each with its full edit form, so the learner
  can correct a card without leaving the page.
- "Mark as reviewed" saves the learner's changes and approves the card. It is available only when the
  card's chosen example has a favourite picture.
- Scrolling on does the same without a click: a card that can be approved is approved, and changes to
  any other card are saved.
- Approved cards stay on the page, highlighted, until the learner leaves it. Cards can also be deleted.
- The Edit Card page offers "Mark as reviewed" for a vocabulary card waiting in review.
- When all cards of a completion are finished, the progress dialog offers "Review cards" next to "Close".

## Capabilities

### New Capabilities

- `card-approval`: the page of cards waiting in review, when a card can be approved, what approving
  saves and changes, saving and deleting there, and who may approve cards.

### Modified Capabilities

- `card-editing`: "Mark as reviewed" on the Edit Card page also saves the changes made there.
- `draft-completion`: the finished progress dialog offers "Review cards".

## Impact

- Approved cards are not studied yet: they become ready once their audio is made (F59).
- A favourite picture is always required. A learner who has set every image model to zero enables one
  again on the Image Models page to illustrate the example.
- Not part of this change: listing and approving sentence, grammar and simple cards, and the counter of
  remaining cards (F58); making audio (F59, F61); removing pictures that are no favourites (F80).
