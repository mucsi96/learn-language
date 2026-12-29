# Proposal

## Why

Backlog item **F59 `card-audio` (extend)** - Generate audio for cards. The learner has chosen voices and
approved new cards, but an approved card is not offered for study until it is ready, and nothing makes it
ready yet. Now one click on the page where cards are approved has all missing audio made, and every card
that has its audio becomes ready to study.

## What Changes

- "Cards In Review" shows a button "Generate audio for N cards" while reviewed or ready vocabulary cards,
  of any source, miss audio. It stays in view while scrolling and is gone when nothing is missing.
- A card needs audio for its German word, its Hungarian translation and both sentences of its chosen
  example. Only what is missing is made; audio the card already has is kept.
- A card whose audio is complete becomes ready. Its learning progress is not touched.
- A dialog shows the progress of every card, and how many texts are being read and are waiting.
- A card fails as a whole and stays as it was; the others are still made. Messages say how many cards
  succeeded and how many failed, and the failed ones can be tried again. The message about failed cards
  only gives their number; the reason is in the hint of each card's mark.
- When a language of the cards has no voice that may be used, nothing is made and the learner is told
  which language it is. When the voices cannot be loaded, nothing is made either, and the learner is told
  so and can try again.
- Every text read appears in the usage log.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: making the missing audio of cards, the button, the progress dialog, results and failures,
  what is remembered about a card's audio, and who may have it made.

## Impact

- Approved vocabulary cards can be studied for the first time: they count as ready and due on the
  Sources, Cards and home pages as soon as their audio is made.
- Making audio costs money: up to four audio calls per card. The prices are already stated in
  `ai-usage-tracking`.
- Audio for a text that is no longer on the card is deleted when the card's missing audio is made.
- A reviewed card that already has all its audio, for example one moved back to draft and approved again,
  is not counted and stays reviewed.
- Not part of this change: sharing the work between several voices of a language, and sentence and grammar
  cards (F60); newly ready cards joining today's session, and the button appearing right after the last
  approval (F61); turning off front-side audio (F72); voices by speaker gender (F73); hearing cards while
  studying (F74); changing the limits on audio calls (F76). Until F76 at most three texts are read at once.
