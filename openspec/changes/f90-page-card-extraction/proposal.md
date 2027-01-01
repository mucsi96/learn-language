# Proposal

## Why

Backlog item **F90 `page-card-extraction` (extend)** - Choose the card type on a page. One textbook often serves for
words as well as for grammar or sentences, so learners give its source several card types. Until now the pages of such a
source could only be read. The learner should be able to make cards from them too, and say which kind of card they want
before paying for AI.

## What Changes

- Pages of a PDF source that has Vocabulary among several card types offer selecting, and above the page the choice
  "Card type" with the source's card types.
- Areas can be selected right away, but are confirmed only once a card type is chosen. Until then "Select a card type
  first" explains why.
- The choice is locked from confirming until the source has no confirmed area left. It is kept while turning pages,
  switching PDFs and visiting other parts of the app.
- Sources with a single card type need no choice and show none.

Deliberate decisions:

- Selecting does not wait for the choice, only confirming does, as nothing is sent to an AI model before that. An area
  selected too early is not lost.
- Speech, Grammar and Simple are listed but unavailable, so the learner sees that the source has them. Speech and
  Grammar become available with F91 and F93. Simple cards are questions and answers, which are not found on a page.
- A source without Vocabulary offers neither the choice nor selecting, as nothing could be chosen yet.
- The choice belongs to its source, like the areas. Reloading the app forgets both.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: selecting is also offered for sources with Vocabulary among several card types, which require
  choosing the card type before confirming.
- `source-pages`: the choice "Card type" comes first among the controls of the page viewer.

## Impact

- Learners can make vocabulary cards from textbooks they also use for other kinds of cards, without adding the same
  textbook twice.
- Nothing changes for sources with one card type, and no existing card changes.
- Which cards count as existing, how cards are created and what it costs stay the same.
- Sentence cards (F91) and grammar cards (F93) build on this choice.
