# Proposal

## Why

Backlog item **F58 `card-approval` (extend)** - Review sentence and simple cards, with a remaining counter.
The learner can approve vocabulary cards, but completed sentence and grammar cards also wait in review and
cannot be approved anywhere, so they never get any further. With many cards on one page, the learner also
cannot tell how much is left to do.

## What Changes

- "Cards In Review" lists every card waiting in review: vocabulary, sentence, grammar and simple cards
  together, the earliest due first, each with the same form as its Edit Card page.
- Each kind of card has its own rule for approval: a sentence card needs a favourite picture, a grammar
  card at least one gap, and a simple card a front and a back.
- Scrolling past a card approves it as soon as its rule is met. A grammar or simple card often meets it from
  the start, so it is approved once the learner has seen it and scrolls on.
- The Edit Card page offers "Mark as reviewed" for every kind of card waiting in review.
- A counter that stays in view shows how many cards are left to review. It disappears when none is left.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-approval`: all kinds of cards are listed and can be approved, each by its own rule, and the page
  counts the cards left to review.

## Impact

- "Review cards" after completing sentence or grammar cards now leads to those cards.
- Approved sentence and grammar cards are not studied yet: they become ready once their audio is made (F60).
- Simple cards become ready as soon as they are completed, so they rarely wait in review. One that does and
  is approved is reviewed, and like any reviewed card not offered for study.
- Not part of this change: making audio (F59, F60, F61); removing pictures that are no favourites (F80).
