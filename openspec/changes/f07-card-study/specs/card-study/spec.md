## MODIFIED Requirements

### Requirement: Study page

Every source SHALL have a study page, reachable directly by an address naming the source's
identifier and surviving a reload. Its browser tab title SHALL be "Study | Learn language". When
the source has no study session of the learner's current day, the page SHALL show, before studying,
the heading "Ready to study?", the text "Click start to begin your study session." and a button
named "Start study session".

#### Scenario: Study page shows the start button initially

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens the study page of goethe-a1 by its address
- **THEN** the heading "Ready to study?" is shown
- **AND** the text "Click start to begin your study session." is shown
- **AND** a button named "Start study session" is shown

#### Scenario: Page title shows Study

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens the study page of goethe-a1 and reloads the page
- **THEN** the browser tab title is "Study | Learn language"
- **AND** the button "Start study session" is shown

### Requirement: Starting a study session

Pressing "Start study session" SHALL start the source's study session of the learner's day. It
takes in the source's cards ready to study that are due before the end of the learner's day in their
time zone, including later today; drafts, cards waiting in review and cards due tomorrow or later
are left out. It shows one card at a time, answer hidden, in the session's order, or the empty state
(see "All caught up") when no card is due.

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

### Requirement: Cards come back the same day

After a grading, a card that is next due before the end of the learner's current day SHALL stay in
the session and be shown again later in it, when its turn comes in the session's order (see "Order
of the session"), even if its due moment has not been reached yet by then; a card next due later
than that SHALL leave the session.

#### Scenario: A learning card returns until it is learned

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-last with the front "What is the last step?", in the new state, due now, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of ckad-prep, reveals the card and presses "Correct"
- **THEN** the flashcard shows "What is the last step?" again, with its answer hidden
- **AND** the product remembers ckad-last in the learning state
- **WHEN** the learner reveals the card and presses "Correct" again
- **THEN** the product remembers ckad-last in the review state
- **AND** the page shows the empty state "All caught up!"

### Requirement: Who may study and grade

Starting or continuing a study session, finding out whether one exists today, seeing its cards and
skipping a card SHALL require a signed-in learner allowed to read their decks. Grading a card SHALL
require a signed-in learner allowed to create decks; anyone else is refused as forbidden and the
card's schedule and gradings stay unchanged.

#### Scenario: Studying requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod, due now
- **WHEN** the learner's request asks to start a study session of ckad-prep
- **THEN** the request is refused as forbidden

#### Scenario: Skipping requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod, due now, in a study session of today
- **WHEN** the learner's request asks to skip ckad-pod in the study session of ckad-prep
- **THEN** the request is refused as forbidden
- **AND** ckad-pod keeps its place in the session

#### Scenario: Grading requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod in the new state with 0 repetitions, due now
- **WHEN** the learner's request asks to grade ckad-pod Correct
- **THEN** the request is refused as forbidden
- **AND** ckad-pod is still in the new state with 0 repetitions and no grading is remembered for it

## ADDED Requirements

### Requirement: Welcome back

When the source already has a study session of the learner's current day, the study page SHALL show,
in place of "Ready to study?", the heading "Welcome back!", the text "You have an ongoing study
session from today." and a button named "Continue study session", and no "Start study session"
button. Pressing "Continue study session" resumes that session. The page's address SHALL NOT change
when a session is started or continued.

#### Scenario: Study session shows continue button when returning same day

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni with the front "maradni" and the back "bleiben", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "maradni"
- **AND** the page's address is still the study page address of goethe-a1, unchanged
- **WHEN** the learner reloads the page
- **THEN** the heading "Welcome back!" is shown
- **AND** the text "You have an ongoing study session from today." is shown
- **AND** a button named "Continue study session" is shown
- **AND** no button named "Start study session" is shown
- **WHEN** the learner presses "Continue study session"
- **THEN** the flashcard shows "maradni"

### Requirement: One session per source per day

A study session SHALL belong to one source and to one day of the learner, counted in the learner's
time zone from midnight to midnight. A source SHALL have at most one study session per day, and
sessions of different sources are independent of each other. Continuing on the same day SHALL resume
that same session, with the cards it took in when it started and in the order it has reached,
instead of building a new one.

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

### Requirement: A new session each day

A session of an earlier day SHALL no longer be offered: from the learner's next midnight on, the
study page shows "Ready to study?" again, and starting builds a new session from the cards due on the
new day. Sessions of earlier days are not kept.

#### Scenario: A session of an earlier day is not continued

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni with the front "maradni", in the new state, due two days ago
- **AND** the learner started a study session of goethe-a1 yesterday in their time zone and did not grade the card
- **WHEN** the learner opens the study page of goethe-a1 today
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown
- **AND** no heading "Welcome back!" and no button "Continue study session" is shown
- **WHEN** the learner presses "Start study session"
- **THEN** the flashcard shows "maradni"

### Requirement: Order of the session

When a session starts, its cards SHALL be ordered by due moment, the card due earliest first. Every
card that is graded (Correct or Incorrect) or skipped SHALL move behind all the other cards of the
session, so the most recently graded or skipped card is the last in the order. A card graded
Incorrect therefore comes back only after every other card that was ahead of it has been shown.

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

### Requirement: The card shown next

The card shown SHALL always be the first card in the session's order that is still ready to study
and still due before the end of the learner's current day; cards of the session that no longer meet
this are passed over.

#### Scenario: A card that stopped being ready is passed over

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **AND** the learner has started a study session of ckad-prep today and sees "What is a Pod?"
- **WHEN** ckad-service is turned back into a draft, and the learner reveals "What is a Pod?" and presses "Correct"
- **THEN** the flashcard shows "What is a Pod?" again
- **AND** "What is a Service?" is not shown

### Requirement: Skipping a card

While a card's answer is revealed, a "Card actions" menu next to the grading buttons SHALL offer
"Skip Card". Skipping SHALL move the card behind all the other cards of the session (see "Order of
the session") and show the session's next card with its answer hidden. Skipping is not a grading:
the card's learning state, schedule, repetitions and lapses stay unchanged and no grading is
remembered for it. When the skipped card is the only card left in the session, it is shown again.

#### Scenario: Skip button moves card to back without grading

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state with 0 repetitions and 0 lapses: uberspringen-atugrani with the front "átugrani", due two hours ago, and warten-varni2 with the front "várni", due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "átugrani"
- **WHEN** the learner reveals it, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "várni"
- **AND** "átugrani" is not shown
- **AND** no grading is remembered for uberspringen-atugrani
- **AND** the product remembers uberspringen-atugrani still in the new state with 0 repetitions and 0 lapses
- **WHEN** the learner reveals "várni" and presses "Correct"
- **THEN** the flashcard shows "átugrani"

#### Scenario: Skip is offered only after reveal

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "átugrani" shown and its answer hidden
- **THEN** no "Card actions" menu is shown
- **WHEN** the learner reveals the card
- **THEN** the "Card actions" menu is shown and offers "Skip Card"

#### Scenario: Skipping the only card shows it again

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding only the ready simple card uberspringen-atugrani with the front "átugrani", in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals the card, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "átugrani" with its answer hidden
- **AND** no grading is remembered for uberspringen-atugrani
