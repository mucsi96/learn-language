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
- Sentences found on such a source are listed too, with the same two actions.

Deliberate decisions:

- The chips are exactly the words that "Create N Cards" counts. Words that have a card, are known or could not be
  translated have no chip.
- "Ignore once" does the same as "Remove" on a possible duplicate, and lasts as long.
- A sentence added to the known words gets no card now, but is found again after the app is reloaded: known words never
  leave out sentences.
- A word or sentence with a comma is added whole. On the "Known Words" page, the text after the first comma of a line is
  the translation; here it belongs to the word, so that the word is recognised as known the next time it is found.
- A chip stands for a word with one meaning. Sorting out one meaning leaves a chip for another meaning in place.
- Word lists show no chips. Their words are highlighted where they are printed.
- Many chips scroll inside their own part, so that they never hide the page or the buttons for confirming and creating.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: new words found in flowing text are listed as chips, from which the learner can add a word to
  the known words or ignore it; such words no longer count as new. The same goes for sentences.

## Impact

- Learners create fewer needless cards, and their list of known words grows while they read.
- Words added this way appear on the "Known Words" page and are left out of later selections in every source.
- No AI model is asked for any of this. Fewer cards mean fewer requests and pictures.
- Existing cards and sources for word lists do not change.
