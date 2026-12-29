# Proposal

## Why

Backlog item **F61 `card-audio` (extend)** - Newly ready cards join today's session. A learner who approves
cards and makes their audio wants to study them right away. When the source's session of the day has already
started, these cards are ready but have to wait until tomorrow. And after approving the last card in review,
the learner has to reload the page before the audio can be made.

## What Changes

- Once audio was made, the cards of that click that are ready join the session their source already has
  today, behind the cards that are in it, as far as the source's card limit and new-card limit leave room.
  Without a session today nothing happens; the cards can be part of the next session that starts.
- In a session studied together, the joining cards are shared between the learner and the partner.
- The counts on the home page include the cards that joined.
- The button to generate audio appears as soon as no card on the Cards In Review page is left to approve,
  without reloading the page.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: cards join today's session once their audio is made, the limits for this, what happens when
  they cannot join, when the cards missing audio are counted, and who may do this.
- `card-study`: a session of the day can take in cards after it started, and which limits count for them.
- `learning-partners`: who gets the cards that join a session studied together.
- `study-dashboard`: the counts of a started session include the cards that joined it.

## Impact

- Approving cards, making their audio and studying them works in one sitting, also after the day's session
  has started.
- A session can grow during the day, but never beyond the source's card limit. New cards already studied
  today make room for further new ones.
- Cards made ready in any other way still wait for the source's next session.
- Not part of this change: a daily limit for making audio (F76), and turning off front-side audio (F72).
