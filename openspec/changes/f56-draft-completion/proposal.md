# Proposal

## Why

Backlog item **F56 `draft-completion` (new)** - AI completion of drafts. An imported vocabulary,
sentence or grammar card often holds little more than its German text. Looking up the word type, the
gender and up to three translations by hand is slow, so such drafts never become cards worth
studying. Now the learner selects them, clicks "Complete N cards", and the AI models they chose fill
in what is missing.

## What Changes

- Completing a vocabulary draft determines its word type, a noun's gender, and its missing Hungarian,
  Swiss German and English translations, those of its examples included.
- Completing a sentence draft fills in its missing Hungarian and English translations, completing a
  grammar draft its missing Hungarian translation.
- Translations the learner already has are never replaced.
- A completed vocabulary, sentence or grammar card waits in review instead of being ready to study.
  Simple drafts still become ready at once.
- A progress dialog shows how far each card is, and why a card could not be completed.
- Every model enabled for a task answers each request, and the primary model's answer is used. When it
  fails, another model's answer takes its place.
- Every answered call appears on the Model Usage page.

## Capabilities

### New Capabilities

- `draft-completion`: what completing a draft fills in per card type, which model's answer is used,
  the progress dialog, failures, the logged calls, and who may have drafts completed.

### Modified Capabilities

- `card-management`: "Complete N cards" also completes vocabulary, sentence and grammar drafts, and
  shows the progress dialog for every completion.

## Impact

- Completing costs money: one chat call per request and enabled model. Nothing can be filled in until
  the learner chooses a primary model for Translation and, for vocabulary cards, for Classification.
- Approving the cards in review (F57), completing looked-up words (F64) and creating cards from pages
  (F86) build on this. Later items that ask chat models choose the answer by the same rule.
- Not part of this change: making pictures while completing (F107, added to the backlog), the page for
  approving cards and the dialog's link to it (F57), recognising billing problems (F62) and noting a
  sentence's speaker (F73).
- The prices of the chat models are already stated in `ai-usage-tracking`.
