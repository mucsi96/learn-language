## MODIFIED Requirements

### Requirement: Counts once the day's session has started

Once a source has a study session of the learner's current day, its counts SHALL cover that
session's own cards that are still ready to study and still due before the end of the learner's
current day, each under its current learning state. Cards that joined the session after it started
(see "Newly ready cards join today's session" in `card-audio`) are counted; other cards made ready
since are not. A session of one source SHALL NOT change the counts of another.

#### Scenario: Due card counts are independent per source when study session exists

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Simple
- **AND** goethe-a1 holds three ready simple cards in the new state, due yesterday, all three in a study session of goethe-a1 started today
- **AND** goethe-a2 holds two ready simple cards in the new state and one in the review state, all due yesterday, and has no study session of today
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 3 labelled "New"
- **AND** the "Goethe A2" tile shows a count of 2 labelled "New" and a count of 1 labelled "Review"

#### Scenario: A graded session card is counted under its new state

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state, due yesterday, with the fronts "maradni" and "várni", at a time of day at least 10 minutes before the learner's midnight
- **AND** the learner has started a study session of goethe-a1 today and graded "maradni" Correct once
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New" and a count of 1 labelled "Learning"

#### Scenario: A card made ready after the session started is not counted

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni in the new state, due yesterday, and the draft simple card warten-varni, due yesterday
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** warten-varni is made ready to study and the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"

#### Scenario: A session of an earlier day does not count

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state, due two days ago
- **AND** the learner started a study session of goethe-a1 yesterday in their time zone holding only one of them
- **WHEN** the learner opens the home page today
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New"

#### Scenario: A card that joined the session is counted

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 50) with the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards", clicks "Close" once the card is finished and follows the link "Learn language"
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New"
