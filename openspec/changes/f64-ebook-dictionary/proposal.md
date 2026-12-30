# Proposal

## Why

Backlog item **F64 `ebook-dictionary` (extend)** - Looked-up words become draft cards in a source per book. A
learner who looks up a word on the e-reader understands it at that moment and has forgotten it a few pages later.
Every looked-up word is one the learner did not know, met in a book they are reading: exactly what is worth a
flashcard. This change keeps those words, without any extra step on the e-reader, and lets the learner set the
level the examples of each book are written for.

## What Changes

- Every book gets its own source the first time a word of it is looked up. It appears on the Sources page like any
  other source and starts at the level A2.
- New examples are written for the level of the book's source, so the learner can raise or lower it per book. A
  source without a level refuses lookups and says why.
- Every looked-up word becomes a draft vocabulary card with its translation, its forms and the German example. A
  word already on a card with the same meaning gets no second one.
- The drafts are completed from the Cards page like imported ones.
- A book's source has no session limits until the learner sets them, so a session takes every card that is due and the
  home page counts them all.
- Some book titles the lookup accepted so far are refused: those without any letter a-z or digit, and those longer
  than a source's name can be.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ebook-dictionary`: lookups find or create the book's source, use its level and keep the word as a draft card;
  more reasons to refuse a request.
- `source-management`: sources of e-books in the actions menu and the Edit Source dialog; the defaults and the
  identifier rule for new sources now apply to sources the learner adds, because a book's source has its own.
- `study-dashboard`: before the day's session starts, the home page counts every due card of a source without limits.

## Impact

- Reading becomes a source of vocabulary: the learner finds the words of each book waiting as drafts.
- The plugin installed on e-readers does not change. What it sends and the text it gets for a successful lookup
  stay the same.
- A dictionary token now also lets its holder add sources and draft cards, but never read, change or delete any.
- Lookups cost as many AI calls as before. Completing the drafts costs what completing any draft costs, and only
  happens when the learner asks for it.
- Books are told apart by title alone. Two books with the same title share a source, and a book titled like an
  existing source uses that source.
- Not part of this change: adding a book's source by hand, and draft cards from stories (F104).
