## ADDED Requirements

### Requirement: Card limit of a session

A source added through the "Add Source" dialog SHALL have a card limit, a number of at least 1
(50 unless the learner changed it, see the `source-management` capability). When a day's session of the source starts, it SHALL
take the cards that qualify (see "Starting a study session") earliest due first, up to the card
limit; the later due cards are left out of that day's session.

#### Scenario: Study session respects source card limit

- **GIVEN** a signed-in learner with the JSON source "Limited Source" (identifier limited-source, card type Vocabulary, card limit 3, new-card limit 50) holding five ready vocabulary cards in the new state: wort1 translated as "szó1", due yesterday; wort2 translated as "szó2", due 2 days ago; wort3 translated as "szó3", due 3 days ago; wort4 translated as "szó4", due 4 days ago; and wort5 translated as "szó5", due 5 days ago
- **WHEN** the learner opens the study page of limited-source and presses "Start study session"
- **THEN** a flashcard showing "szó5" is shown
- **AND** today's session of limited-source holds exactly three cards: wort5, wort4 and wort3
- **AND** the "Limited Source" tile on the home page shows a count of 3 labelled "New"

### Requirement: New-card limit of a session

A source added through the "Add Source" dialog SHALL have a new-card limit, a number of at least
1 (50 unless the learner changed it). Of the cards a starting session takes within the card limit, it SHALL keep every card
that is not new and at most the new-card limit of cards in the new state, the earliest due ones.
New cards left out are not replaced by other cards, so a session can hold fewer cards than the card
limit while more cards are due.

#### Scenario: Study session respects source new card limit

- **GIVEN** a signed-in learner with the JSON source "New Limited Source" (identifier new-limited-source, card type Vocabulary, card limit 50, new-card limit 2) holding five ready vocabulary cards: in the new state, neuwort1 translated as "újszó1", due yesterday, neuwort2 translated as "újszó2", due 2 days ago, and neuwort3 translated as "újszó3", due 3 days ago; and in the review state with 3 repetitions, altwort1 translated as "régiszó1", due yesterday, and altwort2 translated as "régiszó2", due 2 days ago
- **WHEN** the learner opens the study page of new-limited-source and presses "Start study session"
- **THEN** a flashcard showing "régiszó2" is shown
- **AND** today's session of new-limited-source holds exactly four cards: altwort1, altwort2, neuwort3 and neuwort2
- **AND** neuwort1 is not in the session
- **AND** the "New Limited Source" tile on the home page shows a count of 2 labelled "New" and a count of 2 labelled "Review"

#### Scenario: The card limit is applied before the new-card limit

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 3, new-card limit 1) holding four ready simple cards: erst-elso with the front "első" and zweit-masodik with the front "második", both in the new state and due 3 and 2 days ago; and dritt-harmadik with the front "harmadik" and viert-negyedik with the front "negyedik", both in the review state with 3 repetitions and due yesterday at 08:00 and yesterday at 09:00, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "harmadik"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "első"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "első" again
- **AND** "második" and "negyedik" have not been shown at any time during the session

### Requirement: Limits apply when a session starts

The card limit and the new-card limit SHALL be applied when a day's session starts. Changing them
later SHALL NOT change a session already started that day; a session of a later day follows the
limits as they are then.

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

## MODIFIED Requirements

### Requirement: Starting a study session

Pressing "Start study session" SHALL start the source's study session of the learner's day. Within
the source's limits (see "Card limit of a session"), it takes in the source's cards ready to study
that are due before the end of the learner's day in their time zone, including later today; drafts,
cards waiting in review and cards due tomorrow or later are left out. It shows one card at a time,
answer hidden, in the session's order, or "All caught up" when no card is due.

#### Scenario: The earliest due card is shown first

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two days ago, and ckad-service with the front "What is a Service?", due yesterday
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** a flashcard showing "What is a Pod?" is shown
- **AND** "What is a Service?" is not shown

#### Scenario: Draft cards are not studied

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the draft simple card ckad-draft with the front "What is a Deployment?", due yesterday
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** "What is a Deployment?" is not shown

#### Scenario: Cards with in review readiness not shown on study page

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two simple cards due yesterday: verstehen with the front "érteni", in the new state and still waiting in review (not ready to study), and lernen with the front "tanulni", ready to study and in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanulni"
- **AND** "érteni" is not shown
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "érteni" has not been shown at any time during the session

#### Scenario: Cards due later today are included but cards due tomorrow are not

- **GIVEN** a signed-in learner at 10:00 in their time zone, with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding three ready simple cards in the new state: jetzt-most with the front "most", due yesterday; spater-kesobb with the front "később", due today at 23:59 in the learner's time zone; and morgen-holnap with the front "holnap", due tomorrow at 10:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "most"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "később"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "most"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "később"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "holnap" has not been shown at any time during the session

#### Scenario: Starting with nothing due shows the empty state

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod in the review state, due in 5 days
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** no flashcard is shown

### Requirement: Order of the session

When a session of a source with a new-card limit starts, its cards that are not new SHALL come
first and its new cards after them, each group ordered by due moment, the card due earliest first.
When a session of a source without a new-card limit starts, all its cards SHALL be ordered by due
moment, the card due earliest first, new cards mixed with the others. Every card that is graded or skipped
SHALL move behind all the other cards of the session, so the most recently graded or skipped card is
the last in the order. A card graded Incorrect therefore comes back only after every other card that
was ahead of it has been shown.

#### Scenario: Most recently reviewed card moves to back of queue

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding three ready simple cards in the learning state at their second learning step, each with a stability of 0.4 and a difficulty of 5: erste-elso2 with the front "első", due and last graded three days ago; zweite-masodik3 with the front "második", due and last graded two days ago; and dritte-harmadik2 with the front "harmadik", due and last graded yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "első"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "második"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "harmadik"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "első"

#### Scenario: Card graded with Incorrect reappears after other due cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: wiederkommen-visszajonni with the front "visszajönni", due yesterday at 08:00, and warten-varni with the front "várni", due yesterday at 09:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "visszajönni"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "várni"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "visszajönni"

#### Scenario: Cards that are not new come before new cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding three ready simple cards: neu-uj with the front "új", in the new state, due three days ago; alt-regi with the front "régi", in the review state with 3 repetitions, due yesterday; and lern-tanul with the front "tanul", in the learning state, due two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanul"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "régi"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "új"
