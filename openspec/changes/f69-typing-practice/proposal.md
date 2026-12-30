# Proposal

## Why

Backlog item **F69 `typing-practice` (extend)** - AI checks the typed answer. A typed answer is rarely word for word the
one on the card, so learners have to judge for themselves whether theirs means the same, which is hardest exactly when
they are unsure. An AI verdict beside the typed answer settles it at once, accepts equally valid answers, and explains
what a wrong one would mean or do.

## What Changes

- When a simple card is revealed with a typed answer, the primary model of the task Answer Check judges the answer.
- A right answer gets a green tick. A wrong one gets a short explanation in red, in the source's AI interaction
  language, or a fixed message when the model gives no explanation.
- Answers are judged by meaning, and commands and code by what they do, so other valid solutions count as right.
- The notice "Could not check your answer." is now also shown when a check fails, along with the app's error notification.
- The learner still grades the card themselves and never has to wait for the verdict.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `typing-practice`: the typed answer is checked by AI after the reveal: the verdict and explanation shown, how answers
  are judged, which model is asked and when, what happens when a check fails, and who may have answers checked.

## Impact

- Learners who practise typing and have a primary model for Answer Check on the Data Models page get a verdict after
  every typed answer. Without one, they see the notice "Could not check your answer." and nothing is sent.
- Every check is a paid AI call. It appears on the Model Usage page as "Answer Check", and billing trouble raises the
  usual alert.
- The typed answer and the card's front and back are sent to the provider of the chosen model.
- Grading, scheduling and sources without typing practice do not change.
