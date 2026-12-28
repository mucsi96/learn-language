## MODIFIED Requirements

### Requirement: Record of every grading

Every grading SHALL be remembered as its own record, for as long as its card is neither deleted nor
moved back to draft: which card, the grade, the moment, how long the learner took to reveal the
answer, and the resulting learning state, next due moment, memory stability, difficulty, elapsed
days, scheduled days and learning step. A grading by the learner on their own is recorded without a
study partner.

#### Scenario: Grading a card creates a record of the grading

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-log with the front "What does kubectl logs show?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers exactly one grading, of ckad-log
- **AND** that grading has the grade Correct and the resulting learning state learning
- **AND** a memory stability greater than 0 and a difficulty greater than 0
- **AND** no study partner
