# Proposal

## Why

Backlog item **F76 `card-audio` (extend)** - Audio generation limits. Every text read aloud costs money or uses up a voice
plan's quota, and voice providers turn away requests that come too fast or too many at once. Making audio for many cards
with one click needs a pace the learner's provider accepts, and a cap on what a day can cost.

## What Changes

- The Voices page gets three settings under "Rate Limit": how many texts may be read per minute (no limit unless changed),
  how many at the same time (3 unless changed, the fixed number until now), and how many per day (no limit unless changed).
  0 means no limit.
- When audio is made for cards, texts beyond the first two limits wait for their turn instead of failing.
- When the texts still missing audio don't fit into what is left of the daily limit, the button to generate audio is
  unavailable and says "Daily audio limit reached (x/y used, z needed)".
- The daily limit holds for every text read aloud, also for previews and in "Voice Selection", which then say that the
  limit is reached.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: the three limits on the Voices page, how they slow down or stop making audio, and what the learner sees
  then.

## Impact

- Learners control the pace and the daily cost of audio. Until they change a limit, nothing is slower or refused.
- Limits that were set before are kept.
- The daily limit counts the audio calls in the usage log since midnight UTC, spoken questions to the card tutor included,
  so clearing today's audio calls there also frees the limit. Asking by voice itself is never held back.
- Previews and "Voice Selection" read a few texts on one click and are answered at once, so the limits per minute and of
  concurrent requests don't apply to them.
- Unless a scenario names audio limits, it is meant with limits that were never set, here and in the requirements that
  exist already.
- Not part of this change: the limits on pictures, which stay as they are.
