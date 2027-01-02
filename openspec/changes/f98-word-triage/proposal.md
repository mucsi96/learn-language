# Proposal

## Why

Backlog item **F98 `word-triage` (new)** - Word list sources: the learner uploads a word frequency list and sees what
needs deciding. A learner who wants to read a novel or watch a series can have its words counted by a text analyzer.
Most of the frequent words are already known or already on a card, so working through such a list by hand is tedious. The
learner should be able to upload the list and be left with only the words that still need a decision.

## What Changes

- A new source type, "Word Triage", for vocabulary cards only. It has no pages; its actions menu offers "Import Words"
  instead of "Pages".
- The "Import Words" page takes a word list as a JSON file, dropped or picked. A file that is not a word list is rejected
  with the problems found, word by word.
- After an upload a summary says how many words the file has, how many are to triage, and how many were left out because
  they are already known, already have a card in this source or its group, or are duplicates.
- The words to triage wait at the source for 14 days, the most frequent first. The page shows the one that is next, with
  an example sentence, and how many remain.
- The source switcher on the page viewer and the JSON page opens the "Import Words" page of such a source.

Deliberate decisions:

- Deciding on the words is not part of this change; it follows in F99, undoing and resuming in F100. Until then the page
  only shows what waits.
- While words wait, the page offers no other upload.
- A word has a card when any card of the source or its group is for that German word, whatever its meaning: a word list
  has no translations to tell meanings apart. Words that differ only in case count as one, and the first one in the file
  is kept.
- Words are sorted out when they are uploaded. A word that becomes known later keeps waiting.
- Word lists of up to 10 MB are accepted, like the other files the learner can upload.

## Capabilities

### New Capabilities

- `word-triage`: word triage sources, the "Import Words" page, the word list file and how it is checked, which words are
  left out, the summary, and how the remaining words wait for a decision.

### Modified Capabilities

- `source-management`: "Word Triage" is offered as a source type, with Vocabulary as its only card type, and the actions
  menu of such a source offers "Import Words".
- `source-pages`: choosing a word triage source in the switcher opens its "Import Words" page.
- `json-card-import`: the same from the JSON page.

## Impact

- Learners can prepare for a text by its own vocabulary, without going through words they know.
- Uploading and sorting out a list asks no AI model and costs nothing.
- No cards and no known words are added or changed by an upload. Existing sources do not change.
