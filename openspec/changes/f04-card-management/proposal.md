## Why

Backlog item **F04 `card-management` (new)** - Cards page of a source.

After importing cards into a JSON source (F03), the learner can only see a count of the source's
non-draft cards; they cannot see which cards the source holds, which of them are still drafts, or
how far each card has come in learning. This item gives every source a "Cards" page: a table of the
source's cards with each card's id, readiness, learning state and number of repetitions. It is the
place where later items let the learner complete drafts (F05), edit cards (F15), and filter, sort
and maintain them (F35–F40).

## What Changes

- The actions menu of every source in the Sources table gets a "Cards" entry, before "Pages", that
  opens the source's Cards page.
- The Cards page (browser tab title "Cards | Learn language") shows a "Cards" table with the
  columns "ID", "Readiness", "State" and "Reps", one row per card, earliest due first.
- By default the table shows the source's cards that are ready to study and hides drafts. A draft
  view, with its own address so it can be linked, bookmarked and reloaded, shows only the drafts.
  A "Card view" choice above the table ("Ready cards" or "Draft cards") switches between the two
  views, so the learner reaches their drafts from within the app.
- Clicking a row does not open anything yet; clicking a draft row never will. Editing from a row
  comes in F15, filters and sorting in F35–F37.

## Capabilities

### New Capabilities

- `card-management`: seeing and maintaining the cards of a source on its Cards page, starting with
  the table of cards, its default and draft views, and who may see it.

### Modified Capabilities

- `source-management`: the source actions menu gets a "Cards" entry for every source.

## Impact

- Learners can check what an import produced and how each card is doing in learning, card by card.
- Drafts stay out of the way in the normal view, and the draft view gives the next item (F05) the
  place where drafts are selected and made ready.
- Nothing about stored cards changes; the page only shows what the product already remembers.
