## MODIFIED Requirements

### Requirement: One session per source per day

A study session SHALL belong to one source and one day of the learner, from midnight to midnight in
their time zone. A source SHALL have at most one session per day at a time, independent of other
sources. Until it is discarded (see "Discarding all study sessions"), continuing that day SHALL resume
it in the order it has reached, with the cards it started with and those that joined since. Cards
join only when audio is made for cards (see "Newly ready cards join today's session" in `card-audio`).

#### Scenario: Continuing resumes the session where it was left

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: wiederkommen-visszajonni with the front "visszajönni", due yesterday at 08:00, and warten-varni with the front "várni", due yesterday at 09:00
- **AND** the learner has started a study session of goethe-a1 today, revealed "visszajönni" and pressed "Incorrect"
- **WHEN** the learner reloads the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "várni" with its answer hidden
- **AND** "visszajönni" is not shown

#### Scenario: Sessions of different sources are independent

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "CKAD Prep" (identifier ckad-prep), each holding one ready simple card due now
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner opens the study page of ckad-prep
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown

#### Scenario: A card made ready after the session started does not join it

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now, and the draft simple card ckad-draft with the front "What is a Deployment?", due yesterday
- **AND** the learner has started a study session of ckad-prep today
- **WHEN** ckad-draft is made ready to study, and the learner then reveals "What is a Pod?" and presses "Correct" twice, once each time it is shown
- **THEN** the text "All caught up!" is shown
- **AND** "What is a Deployment?" has not been shown at any time during the session

### Requirement: Limits apply when a session starts

The card limit and the new-card limit SHALL be applied when a day's session starts. Changing them
later SHALL NOT add cards to a session already started that day or take any out; they then only count
for cards that join it afterwards (see "Limits for cards joining today's session" in `card-audio`). A
session of a later day follows the limits as they are then.

#### Scenario: Changing the limits does not change a session already started

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding three ready simple cards in the new state: eins-egy with the front "egy", due yesterday at 08:00; zwei-ketto with the front "kettő", due yesterday at 09:00; and drei-harom with the front "három", due yesterday at 10:00
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner opens "Edit" for "Goethe A1" on the Sources page, enters 1 as "Card Limit" and clicks "Update"
- **AND** opens the home page
- **THEN** the "Goethe A1" tile shows a count of 3 labelled "New"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "egy"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "kettő"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "három"
