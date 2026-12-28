# Proposal

## Why

Backlog item **F45 `known-words` (new)** - Known words. A learner rarely starts from zero: they
already know many German words from a course or another vocabulary app. The product should know them
too, so that it can later leave them out when it proposes new cards. For that the learner needs one
place to bring those words in and to keep the list correct.

## What Changes

- The Settings area gets a page "Known Words" with an import and the list of known words.
- The learner pastes words, one per line, each optionally followed by a comma and its Hungarian
  translation. Words are kept in lowercase, words already in the list are skipped, and the page
  says how many new words were imported.
- The list shows each German word with its Hungarian translation, or a dash without one, and the
  number of known words.
- The learner deletes a single word at once, or the whole list after confirming it.
- "Known Words" comes first in the settings navigation for now, so the Settings area opens on it.

## Capabilities

### New Capabilities

- `known-words`: the German words the learner already knows: the settings page that imports, lists
  and deletes them, the rules for reading pasted words, and who may see and change them.

### Modified Capabilities

- `app-shell`: opening the Settings area shows "Known Words", now the first page of its navigation,
  instead of "Learning Partners".

## Impact

- The learner can bring the vocabulary they already have into the product.
- Nothing leaves out known words yet. Extracting words from a page (F83), triaging word lists (F98)
  and listening to stories (F103) will, and other applications can ask for them (F46, F48). The
  page's hint already tells what the list is for.
- A word's translation cannot be edited; the learner deletes the word and imports it again.
- Existing cards, sources and source groups are not affected.
