# Proposal

## Why

Backlog item **F99 `word-triage` (extend)** - Decide word by word. After uploading a word list the learner sees which word
is next, but cannot do anything about it. A novel leaves hundreds of words to decide on, so each decision has to take a
second: a glance at the word in a sentence, then "I know this" or "Learn it". The first spares the learner the word from
then on, the second makes a card of it.

## What Changes

- The word that is next is on a flashcard. Its front shows the word and an example sentence; turned, it also shows the
  article, the gender's colour, the word type and how often the word occurs.
- "I know this" adds the word to the known words. "Learn it" creates a draft card with a Hungarian translation of the word
  and of up to three of its sentences. Swiping left or right and keyboard shortcuts do the same.
- The next word appears at once while the decision is saved in the background. Counts and a progress bar show how far the
  learner has come, and the page says whether everything is saved.
- A decision that cannot be saved does not stop the learner. Its word keeps waiting and comes back.
- After the last word the page sums up the decisions and leads to the draft cards or to the next list.

Deliberate decisions:

- Undoing a decision is not part of this change, nor are the "N to triage" hint on the Sources page and counts that
  survive leaving the page. They follow in F100. Until then the counts start at 0 whenever the page is opened; the
  decisions themselves are kept.
- A word the learner knows is added without its article, the way word lists give words and are compared with known words.
- The draft card does not take over the list's word type and article. They are determined when the draft is completed, like
  for every vocabulary draft.
- Only the primary Translation model is asked, once per word to learn. Comparing several models is not worth the wait and
  the cost for a draft.
- When the translated word turns out to have a card in another source, that card stays as it is and the word counts as
  decided.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `word-triage`: deciding on waiting words by button, swipe or key, the flashcard and its back, what becomes of known words
  and words to learn, progress, saving and failed decisions, and the end of a triage. The waiting word is now shown on a
  flashcard, and the area for a word list gives way to the summary after the last decision.

## Impact

- Learners turn the vocabulary of a text into known words and draft cards within minutes.
- Every word to learn costs one request to the primary Translation model, shown in the model usage. Known words cost
  nothing.
- Known words and draft cards made here behave like all others. Existing cards and known words are never changed.
