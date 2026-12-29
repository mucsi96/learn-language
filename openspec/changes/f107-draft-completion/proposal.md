# Proposal

## Why

Backlog item **F107 `draft-completion` (extend)** - Pictures for completed drafts. Completing a draft
fills in its texts, but a card is worth studying only with a picture of what its sentence says, and
today the learner has to open every completed card and ask for pictures one example at a time. Now
completing a vocabulary or sentence draft also illustrates it, so the card arrives in review with
pictures to choose from.

## What Changes

- Completing a vocabulary draft makes pictures for each of its examples, completing a sentence draft
  makes them for its sentence: with every enabled image model, as many as its image count says.
- The new pictures replace those the draft had. None is a favourite; the learner picks favourites
  afterwards.
- The primary Image Description model describes a different scene for each picture of an example.
- Pictures come last, so a card whose word type, gender or translations fail costs no picture.
- A picture that cannot be made is left out, and the card is still completed.
- The progress dialog shows the step "Generating images..." and how many image calls are running and
  waiting.
- Grammar and simple drafts get no pictures.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `draft-completion`: pictures for vocabulary and sentence drafts, their scenes, what happens when they
  cannot be made, the new step and the image calls in the progress dialog, and the logged calls.

## Impact

- Completing costs more: per example one chat call and one image call for each picture. Nothing is
  made while every image model has the count 0, or without a primary model for Image Description.
- Completing takes longer, because a card is finished only when its pictures are.
- A draft that already has pictures, such as a card moved back to draft, loses them when it is
  completed, also when no new ones are made.
- Reviewing new cards (F57) and creating cards from pages (F86, F87) build on this.
- Not part of this change: limits on image calls (F71). Until then no image call has to wait, so the
  progress dialog shows none waiting. Billing alerts (F62) are not part of it either.
- The prices of the chat and image models are already stated in `ai-usage-tracking`.
