# Proposal

## Why

Backlog item **F68 `typing-practice` (new)** - Typing the answer to simple cards. Thinking "I knew that" is easy once
the answer is visible. Writing the answer down first makes the learner commit to it, and then shows what they wrote
right beside the expected answer, so they grade themselves honestly. For commands and code, typing is also the skill
being learned. Sources already remember whether the learner wants to practise typing; this change makes the choice
take effect.

## What Changes

- In a source with typing practice turned on, every simple card shows a "Your answer" field below its front while the
  answer is hidden.
- The field has the focus as soon as a card is shown, so the learner types without clicking, and Enter reveals the
  answer.
- After the reveal, the typed answer is shown between the front and the back, in the typography of code.
- The learner still grades the card themselves; typing never grades it.
- When no model is chosen for checking answers, a notice says that the typed answer could not be checked.

## Capabilities

### New Capabilities

- `typing-practice`: typing the answer to a simple card before revealing it: when the field is offered, its focus and
  keys, how the typed answer is shown after the reveal, how long it is kept, and the notice when it cannot be checked.

### Modified Capabilities

- `card-study`: a simple card offers an answer field when its source has typing practice turned on, and Enter in that
  field reveals the answer.

## Impact

- Learners who turned on "Practice typing the answer" for a source get the field in their next study session. Nothing
  changes for sources without it.
- Typed answers are neither remembered nor sent to an AI model, so this change costs nothing to use.
- A learner without a primary model for Answer Check on the Data Models page sees the notice after every typed answer.
  With one, the typed answer is shown without a verdict.
- Not part of this change: the AI's verdict on the typed answer and its explanation (F69).
