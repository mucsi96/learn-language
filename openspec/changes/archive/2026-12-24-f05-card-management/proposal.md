## Why

Backlog item **F05 `card-management` (extend)** - Make simple drafts ready.

Imported cards arrive as drafts (F03) and the Cards page can list them in its draft view (F04), but
nothing can turn a draft into a card that is ready to study, so an imported deck can never be
studied. This item lets the learner select cards in the Cards table and complete the selected
drafts. A simple question/answer card needs nothing added, so completing it makes it ready to study
with its text unchanged. It is the step that lets the next item (F06) study a first deck.

## What Changes

- The "Cards" table gets a selection column in front of "ID": a checkbox on every row and, in its
  header, a "Select all N cards" checkbox that selects or clears every card matching the current
  view and filter, including cards not scrolled to yet.
- A "State" filter above the table ("All", "NEW", "LEARNING", "REVIEW", "RELEARNING") narrows the
  table and what "Select all" selects. Changing the filter or the view clears the selection. The
  other filters (readiness, last review, review score, id) come in F36.
- When the selection holds draft cards, a "Complete N cards" button appears. Completing simple
  drafts makes them ready to study with their front, back, topic and category unchanged and their
  learning state untouched, then reports "N card(s) completed", clears the selection and refreshes
  the table.
- Completing cards requires permission to create decks.
- Completing vocabulary, sentence and grammar drafts with AI, and the progress dialog that goes
  with it, come in F56. Other bulk actions on a selection (delete, mark known, move to draft) come
  in F38.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-management`: the Cards table gets row selection, a select-all header checkbox and a state
  filter, and selected drafts can be completed; simple drafts become ready to study.

## Impact

- An imported deck of simple cards can be made ready to study in one action, so the learner can
  study it once study comes (F06).
- Ready cards appear in the Cards page's default view and in the JSON page's card count.
- What a card says and how far it has come in learning do not change when it is completed; only its
  readiness does.
