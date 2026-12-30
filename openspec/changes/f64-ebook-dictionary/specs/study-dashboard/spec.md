# Spec Delta

## MODIFIED Requirements

### Requirement: Counts before the day's session starts

While a source has no study session of the learner's current day, its counts SHALL cover at most
the cards a day's session of that source holds: the source's counted cards taken earliest due first
up to the source's card limit, and of those at most the source's new-card limit of cards in the new
state, again earliest due first. A limit the source does not have SHALL leave no card out (see "Sessions of
a source without limits" in `ebook-dictionary`).

#### Scenario: Due cards limited to max 50

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding 60 ready simple cards in the new state, due yesterday, no study session of today
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 50 labelled "New"

#### Scenario: Due cards limited to max 50 mixed states

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50), no study session of today, holding 70 ready simple cards due yesterday, each due one second after the one before, in this order: 20 in the new state, 15 in the learning state, 10 in the review state and 25 in the relearning state
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 20 labelled "New"
- **AND** a count of 15 labelled "Learning"
- **AND** a count of 10 labelled "Review"
- **AND** a count of 5 labelled "Relearning"

#### Scenario: The new-card limit caps the new cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 10), no study session of today, holding 30 ready simple cards in the new state due two days ago and 5 ready simple cards in the review state due yesterday
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 10 labelled "New"
- **AND** a count of 5 labelled "Review"

#### Scenario: The card limit takes the earliest due cards first

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50), no study session of today, holding 45 ready simple cards in the review state due two days ago and 10 ready simple cards in the new state due yesterday
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 45 labelled "Review"
- **AND** a count of 5 labelled "New"

#### Scenario: Every due card of a source without limits is counted

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup, without limits, no study session of today, holding 60 ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the home page
- **THEN** the "Level Book" tile shows a count of 60 labelled "New"
