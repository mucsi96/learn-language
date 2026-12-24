## Why

Backlog item **F02 `source-management` (new)** - Sources page and JSON sources.

Every flashcard in Learn Language belongs to a learning source: a textbook, a word list or a set of
cards the learner prepared. Before the learner can import, complete or study any card, they need a
place to see their sources and a way to create one. This item adds the Sources page and the first
kind of source, a JSON source, whose cards the learner later imports from a JSON file. It is the
first page of the app beyond the home page and the first data the learner reads and changes.

## What Changes

- A "Sources" entry in the profile menu leads to the Sources page, titled
  "Sources | Learn language".
- The Sources page lists every source with its name and language level, in a fixed order, and shows
  "No sources yet" with a hint when there are none.
- An "Add Source" dialog asks for a name, the card types (only Simple for now), the language level
  (A1 to C2), the source type (only JSON for now) and, for JSON sources, whether to practice typing
  the answer. Create is offered only when everything required is filled in; Cancel creates nothing.
- Every new source gets a readable identifier made from its name, used later to address the
  source; adding a source under an identifier that is already taken replaces that source's name,
  type, card types, level and settings while keeping its cards.
- A new source starts with sensible study defaults that later items let the learner change.
- Editing and deleting sources, other source types and other card types come in later items.

## Capabilities

### New Capabilities

- `source-management`: the learner's learning sources - listing them on the Sources page and adding
  a JSON source with its name, card types, language level and typing-practice choice.

### Modified Capabilities

None.

## Impact

- Learners can create their first source, the starting point for importing cards (F03) and
  studying them.
- The Sources page is the first page other than the home page, listing sources is the first read
  and adding a source the first change. The `app-shell` checks that were waiting for such a page,
  read and change (returning home through the header link, page titles of other pages, sign-in
  and same-site protection, error notification and quiet retry of rate-limited requests) are
  verified with them.
- Only learners allowed to read their decks can see sources, and only learners allowed to create
  decks can add one.
