# Proposal

## Why

Backlog item **F89 `page-card-extraction` (extend)** - Catch duplicate cards. The same word comes up again and again in
a textbook, often translated a little differently. Each time it looks new, and the learner ends up paying for and
studying two cards for one concept. They should be warned on the page and get a last chance to skip such cards.

## What Changes

- A found word without a card that begins like an existing card of the source or its group is marked "Possible duplicate"
  instead of "Card does not exist". It can be removed, and then gets no card.
- "Create N Cards" first has the models enabled for Duplicate Detection compare the new words with existing cards. When
  they find possible duplicates, the dialog "Potential Duplicates" lists them with the matching cards and the reasons.
  The learner ticks the new cards to skip and continues, or cancels without creating anything.
- Without an enabled primary model for Duplicate Detection, or when the check fails, cards are created without it.

Deliberate decisions:

- The mark on the page compares identifiers and costs nothing. The AI check also finds other words for the same concept,
  but only among cards whose identifiers begin with the same two characters, which keeps the requests small.
- A possible duplicate still counts as new: the learner decides, not the product.
- A removed or skipped word stays removed for its source until the app is reloaded. Other sources are not affected.
- Words found while duplicates are looked for wait for the next creation, so that none escapes the check. Leaving the
  source's pages during the check creates nothing, as the learner could not review the result.
- A failed check does not stop the learner and shows no error, except for the billing alert of the provider.

Scenarios of this capability that do not mention duplicates assume that the models find none.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: found words that resemble an existing card are marked and can be removed, and possible
  duplicates are looked for and reviewed before cards are created. What is highlighted, counted as new and created is
  refined accordingly.

## Impact

- Learners get fewer double cards and do not pay for translating and illustrating them.
- Learners who enable Duplicate Detection pay for one more request per enabled model when they create cards that begin
  like existing ones.
- Existing cards are never changed or merged, and possible duplicates among the new words themselves are not looked for.
- Choosing the card type (F90) and sentence and grammar cards (F91, F93) follow later.
