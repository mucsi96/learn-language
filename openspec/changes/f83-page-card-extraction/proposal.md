# Proposal

## Why

Backlog item **F83 `page-card-extraction` (new)** - Select words on a page. A learner who works through a textbook
wants cards for the words of the part just studied, not for the whole book, and typing them in by hand is slow and
error-prone. Dragging over that part of the page and letting AI find the words in it is the first step from a printed
page to flashcards.

## What Changes

- On a page of a PDF source for vocabulary, the learner drags one or more numbered areas with the mouse, removes single
  ones or cancels them all, and confirms.
- The enabled Extraction models read the confirmed areas together and find the words in them: each in its dictionary
  form, with its grammatical forms (comparative and superlative for adjectives) and its example sentences, following the
  source's format type and language level.
- The words found are highlighted on the page. Known words are left out.
- The confirmed areas stay outlined, and the learner can select more.
- When no model can answer, the learner is told why and can select again.

## Capabilities

### New Capabilities

- `page-card-extraction`: selecting areas of a page, having AI find the words in them, and showing the words found on the
  page.

### Modified Capabilities

None.

## Impact

- Learners see which words of a page the product recognizes. Creating cards from them comes with F86; until then
  nothing found is kept beyond the page shown, except the AI calls in the usage log.
- Each confirmed selection costs one call per enabled Extraction model. Extraction starts with no enabled model, so the
  learner first has to choose a primary model on the Data Models page.
- Every highlighted word says "Card does not exist". Recognizing words that already have a card comes with F85.
- Areas and words belong to the page shown. Keeping them while turning pages comes with F84, and remembering them for
  later visits with F88.
- Only sources whose single card type is Vocabulary offer selecting. Other sources stay read-only until F90, F91
  and F93.
- Selecting needs a mouse or a similar pointer. On a touch screen, dragging scrolls the page.
