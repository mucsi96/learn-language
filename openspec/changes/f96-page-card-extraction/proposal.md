# Proposal

## Why

Backlog item **F96 `page-card-extraction` (extend)** - Flowing text and known words on a page. A text from a textbook
holds many words the learner already knows. So far the learner can't leave them out one by one, and on a page image
not even see which words were found, only how many. The learner should see the found words at a glance and sort out
those not worth a card before creating any.

## What Changes

- On the pages of a source for flowing text, the new words found are listed as chips in "Extracted items", on PDF pages
  and page images alike. The list covers all pages of the source, whichever is shown.
- Clicking a chip offers "Add to known words", which remembers the word as known for good, and "Ignore once", which
  leaves it out until the app is reloaded. Either way it gets no card.
- Sentences found on such a source are listed too, with "Ignore once".

Deliberate decisions:

- The chips are exactly the words that "Create N Cards" counts. Words that have a card, are known or could not be
  translated have no chip.
- "Ignore once" does the same as "Remove" on a possible duplicate, and lasts as long.
- Sentences don't offer "Add to known words": known words are single words and expressions, and sentences are never
  left out because of them.
- A chip stands for a word with one meaning. Sorting out one meaning leaves a chip for another meaning in place.
- Word lists show no chips. Their words are highlighted where they are printed.
- Many chips scroll inside their own part, so that they never hide the page or the buttons for confirming and creating.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: new words found in flowing text are listed as chips, from which the learner can add a word to
  the known words or ignore it; such words no longer count as new.

## Impact

- Learners create fewer needless cards, and their list of known words grows while they read.
- Words added this way appear on the "Known Words" page and are left out of later selections in every source.
- No AI model is asked for any of this. Fewer cards mean fewer requests and pictures.
- Existing cards and sources for word lists do not change.
