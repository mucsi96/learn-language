## Why

Backlog item **F06 `card-study` (new)** - Study simple cards.

The learner can create a JSON source, import simple question/answer cards and make them ready to
study (F02 to F05), but there is still no way to study them, which is the whole point of the
product. This item closes the first loop: on a source's study page the learner starts a study
session, sees each due card's question, flips the card to check the answer and says whether they
knew it. The product then schedules the card with the FSRS-6 spaced-repetition algorithm, so a card
the learner knew comes back later and a card they missed comes back soon, and it remembers every
grading so the learner's progress is kept.

## What Changes

- Every source gets a study page ("Study | Learn language") with "Ready to study?" and a "Start
  study session" button.
- Starting a session shows the source's ready cards that are due by the end of the learner's day,
  one at a time, earliest due first, and "All caught up!" when none is left.
- A simple card shows its category, topic and front as formatted text (Markdown, with highlighted
  code blocks). Clicking the card reveals the back, and clicking it again hides it.
- "Incorrect" and "Correct" appear only once the answer is revealed. Grading schedules the card with
  FSRS-6 (default weights, 90% desired retention, 1 and 10 minute learning steps, a 10 minute
  relearning step, no fuzz, at most 36,500 days), updates its learning state and repetitions, and
  shows the next card.
- Every grading is remembered: the grade, when it happened, how long the learner took to reveal the
  answer, and the card's resulting schedule.
- Studying requires permission to read decks; grading requires permission to create decks.
- The day-long session (returning to it, "Welcome back!"), the queue order after grading and
  "Skip" come in F07. The home page with due counts comes in F08, keyboard and remote control in
  F09, other card types in F12 to F14, the card menu in F18, card limits in F20, and typing the
  answer in F68.

## Capabilities

### New Capabilities

- `card-study`: the study page of a source, starting a study session, showing and revealing simple
  cards, grading them Correct or Incorrect, FSRS-6 scheduling, the record of every grading, the
  empty state, and who may study and grade.

### Modified Capabilities

(none)

## Impact

- Learners can study the cards of a source for the first time, and their gradings drive when each
  card comes back.
- The product starts keeping a history of gradings, which later items use for statistics, session
  summaries and card health.
- The learning state and repetitions shown on the Cards page (F04) now change as the learner
  studies.
