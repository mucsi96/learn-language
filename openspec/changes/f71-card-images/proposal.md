# Proposal

## Why

Backlog item **F71 `card-images` (extend)** - Image generation limits. Every picture costs money, and image providers turn
away requests that come too fast. Now that pictures are made on several pages and for many cards at once, the learner
needs a way to slow image generation down to what their provider accepts, and to cap what a day can cost.

## What Changes

- The Image Models page gets three more settings: how many pictures may be started per minute (6 unless changed), how
  many may be made at the same time, and how many may be made per day. 0 means no limit.
- Pictures beyond the first two limits wait for their turn instead of failing. This holds for all pictures of the
  product together, also those made while completing drafts, whose progress dialog shows how many wait.
- Once the daily limit is reached, the buttons for making pictures are unavailable and say "Daily image limit reached
  (x/y)". Drafts can still be completed; they then get no further pictures.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-images`: the three limits on the Image Models page, how they slow down or stop making pictures, and what the
  learner sees then.
- `draft-completion`: pictures of completed drafts keep to the same limits; waiting pictures are counted in the progress
  dialog, and pictures beyond the daily limit are left out.

## Impact

- Learners control the pace and the daily cost of pictures. Out of the box, more than 6 pictures within a minute now take
  longer than before, because the rest waits.
- Limits that were set before are kept.
- The daily limit counts the image calls in the usage log since midnight UTC, so clearing today's image calls there also
  frees the limit.
- Unless a scenario names limits, it is meant with limits high enough not to matter, here and in the requirements that
  exist already.
- Not part of this change: limits on audio (F76), and creating cards from a page past the daily limit (F87).
