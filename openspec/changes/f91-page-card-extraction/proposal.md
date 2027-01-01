# Proposal

## Why

Backlog item **F91 `page-card-extraction` (extend)** - Sentence cards from a page. Textbooks are full of sentences worth
practising as a whole, such as dialogues and questions. Until now the learner can only make word cards from a page;
sentence cards have to be written outside the app and imported. The learner should be able to select a part of a page
and get a card for every complete sentence in it.

## What Changes

- Pages of a PDF source with the card type Speech offer selecting. When the source has several card types, "Speech" can
  be chosen as "Card type" besides "Vocabulary".
- With Speech, AI finds the complete German sentences in the selected areas instead of words.
- Found sentences are highlighted like words. One that already has a card in the source or its group links to it.
- "Create N Cards" makes a sentence card of each new sentence, with its Hungarian and English translation, its speaker
  and pictures. The cards wait in review.

Deliberate decisions:

- Selecting, turning pages, progress, failures, remembered areas and the other rules for words apply to sentences as
  they are, and are not repeated. The specs name only what differs.
- A sentence is translated only when its card is created, not when it is found. Whether it has a card depends on the
  German sentence alone, so sentences the learner never turns into cards cost no translation.
- Sentences are neither marked as possible duplicates nor looked through by AI for duplicates. Two sentences that
  resemble each other are both worth practising.
- Known words do not leave out sentences, as a sentence is more than its words.
- The daily image limit never keeps the learner from creating sentence cards. Unlike the examples of words, new sentences
  are not counted before creating; their cards get the pictures the limit still allows.
- The identifier of a sentence's card is laid down exactly, because the Cards page shows it and it decides which
  sentences already have a card.
- When the chosen card type is taken away from a source, what was found with it is cleared, so that no card of a type the
  source no longer has is offered.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: besides words, sentences can be found on a page and made into sentence cards; "Speech" becomes
  available as card type.

## Impact

- Learners can build listening and speaking practice directly from their textbook.
- Word cards, existing sentence cards and imported ones do not change.
- Each confirmed selection costs one request per enabled Extraction model. Each card costs two translations and one
  question about the speaker per enabled model of these tasks, and its pictures.
- Grammar cards (F93) build on the same steps. Page images as sources follow with F95, and switching between sources in
  the page viewer with F94.
