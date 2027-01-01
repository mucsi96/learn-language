# Proposal

## Why

Backlog item **F88 `page-card-extraction` (extend)** - Remember extracted regions per page and document. Working through
a textbook takes weeks. A learner who comes back to a page should see at a glance which parts already became cards, and
go on where they stopped instead of paying to have the same words found again.

## What Changes

- When creating cards from a page has ended with at least one completed card, the product remembers the confirmed areas
  of the source, each with its page and PDF.
- Remembered areas are outlined on every later visit, also after reloading the app or on another device. Only the
  outline comes back: the words in them are not highlighted, and no AI model is asked.
- Reloading and "Cancel selection" no longer take away the outline of areas that became cards. Everything else they
  clear is still cleared.
- Replacing a PDF by another file of the same name forgets the areas on it, and deleting a source forgets its areas.

Deliberate decisions:

- All areas whose words had been found when the learner clicked "Create N Cards" are remembered, also those whose words
  already had cards: the learner has dealt with them as well.
- When no card was completed, nothing is remembered, so that the page does not look done.
- An area is outlined once, however often cards were created from it.
- A PDF is shared by all sources that have one of its name. Replacing it therefore forgets the areas on it in all of
  them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: areas that cards were created from are remembered per page and PDF and outlined on later
  visits; what reloading and cancelling clear is refined accordingly.

## Impact

- Learners see their progress through a textbook on its pages and avoid paying twice for the same words.
- Finding words, creating cards and the cards themselves do not change.
- There is no way to remove a single remembered area.
- Possible duplicates (F89) and other card types (F90, F91, F93) follow later.
