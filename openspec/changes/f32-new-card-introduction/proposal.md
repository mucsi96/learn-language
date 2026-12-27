# Proposal

## Why

Backlog item **F32 `new-card-introduction` (new)** - Preview new cards. A new card is hard to answer
the first time it comes up, because the learner has never seen it. Being asked for something unknown
feels like failing, and the first grading says little about memory. Learners who prefer to read the
day's new cards first, both sides at once, should be able to do so and then start studying, without
the reading counting as an answer.

## What Changes

- Each source gets the study setting "New card introduction": "Start studying immediately" (the
  default) or "Preview new cards in a table". It is the first study setting when adding and when
  editing a source.
- When a source previews its new cards, starting or continuing its study session first shows
  "Today's new cards" in a table with the front and back of each: exactly the new cards left in the
  day's session, for every card type.
- The preview only shows cards. Nothing can be graded, revealed or skipped from it, and no card's
  schedule changes.
- "Continue to study" starts studying. The Pomodoro starts at that moment, not while reading.
- A session without new cards goes straight to studying.

## Capabilities

### New Capabilities

- `new-card-introduction`: the preview of the day's new cards before studying: when it is shown,
  which cards it lists, what it shows of each card type, and how studying goes on from it.

### Modified Capabilities

- `source-management`: the source dialogs offer the "New card introduction" setting, and the source
  remembers it.
- `card-study`: a session opens with the preview when the source asks for it; the rule about the
  brackets of a grammar sentence is limited to the flashcard, because the preview shows them.
- `study-pomodoro`: with a preview, the Pomodoro starts when the learner goes on to study.

## Impact

- Learners can meet new words, sentences and questions before being asked for them. Whoever does not
  want this notices no change: existing and new sources start studying immediately.
- Which cards a session holds, their order, whose card each one is, the limits, grading and
  scheduling stay the same.
- JSON is the only source type so far. The setting does not depend on the source type, so later
  source types offer it too.
