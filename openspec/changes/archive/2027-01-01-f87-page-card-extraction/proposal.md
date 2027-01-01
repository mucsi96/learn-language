# Proposal

## Why

Backlog item **F87 `page-card-extraction` (extend)** - Images and failures during card creation. Creating cards from a
page costs money and depends on several AI providers. A learner should see before clicking that today's image limit
leaves too little room for the pictures, and should see which words could not be translated instead of wondering why
they are not counted in "Create N Cards".

## What Changes

- A found word whose Hungarian translation failed is marked "Hungarian translation failed" and looks different from a
  new word. Until now it looked like any word without a card. Selecting it again tries again.
- "Create N Cards" is unavailable when the pictures of all new words would exceed the daily image limit, and says why:
  "Daily image limit reached (5/10 used, 6 needed)".
- Pictures of the created cards follow the image count of each model, with none for a count of zero, and are in the
  usage log.
- When a provider refuses for billing reasons while cards are created, the dialog "Creating Cards" gives that reason
  for the word, and the provider's alert is shown.

Deliberate decisions:

- When the new words need no pictures, because they have no examples or every image count is zero, the daily image limit
  never stops the learner from creating cards.
- A button that stands for several words says "Hungarian translation failed" as soon as one of them was not translated,
  so the failure is noticed without opening it.
- The limit is checked before clicking. If it is reached by other work after that, the cards are still completed, with
  the pictures that fit, as for any other draft.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: words that could not be translated are marked, creating cards respects the daily image limit,
  and the pictures and billing failures of cards created from a page are specified.

## Impact

- Learners are not surprised by cards without pictures, and can tell a failed word from a new one.
- Without a model for Translation every found word is now marked as failed. Scenarios about finding words that had no
  such model and expected "Card does not exist" therefore get one; what they describe stays the same.
- The rules for completing drafts, for the daily image limit elsewhere and for billing alerts do not change.
- Remembering the areas (F88), possible duplicates (F89) and other card types (F90, F91, F93) follow later.
