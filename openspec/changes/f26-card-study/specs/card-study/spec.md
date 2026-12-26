# Spec Delta

## ADDED Requirements

### Requirement: Study queue dots

While a session is studied, the grading area below the flashcard SHALL show one dot for each card
left in the session: every card of the session that is still ready to study and still due before
the end of the learner's current day, the card being shown included. The dots SHALL be shown
whether the answer is hidden or revealed, without any visible text or number. Assistive technology
SHALL find them as a list named "Study queue" within a group named "Due cards".

#### Scenario: One labelled dot per due card in each state

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding ten ready vocabulary cards due yesterday: three in the new state, two in the learning state, one in the review state and four in the relearning state
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the group "Due cards" shows exactly ten dots: three labelled "State: New", two labelled "State: Learning", one labelled "State: Review" and four labelled "State: Relearning"
- **AND** the group "Due cards" shows no text

#### Scenario: The dots are shown before and after the answer is revealed

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **WHEN** the learner starts a study session of ckad-prep and sees "What is a Pod?" with its answer hidden
- **THEN** two dots are shown and no grading button is shown
- **WHEN** the learner reveals the card
- **THEN** the same two dots are shown in the same place
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: Cards left out of the session or no longer ready have no dot

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple, card limit 3) holding four ready simple cards in the new state, with the fronts "What is a Pod?" due four hours ago, "What is a Service?" due three hours ago, "What is a Job?" due two hours ago and "What is a Node?" due one hour ago
- **WHEN** the learner starts a study session of ckad-prep
- **THEN** three dots are shown
- **WHEN** the card "What is a Service?" is turned back into a draft, and the learner reloads the page and presses "Continue study session"
- **THEN** two dots are shown

### Requirement: Colour and label of a dot

Each dot SHALL have the colour of its card's current learning state, the same colours as the due
counts of the home page: blue for New, green for Learning, amber for Review and red for Relearning.
Each dot SHALL be labelled "State: " followed by the state's name for assistive technology, and
pointing at it with the mouse SHALL show the state's name, followed by " — Current card" for the
card being shown.

#### Scenario: Each state has its own colour

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding four ready simple cards: one in the learning state due four days ago, one in the review state due three days ago, one in the relearning state due two days ago and one in the new state due yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the dots are, in order, green labelled "State: Learning", amber labelled "State: Review", red labelled "State: Relearning" and blue labelled "State: New"

#### Scenario: Pointing at a dot names its state

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1), whose session has two cards left: the one being shown in the learning state, then one in the new state
- **WHEN** the learner points at the first dot with the mouse
- **THEN** "Learning — Current card" is shown for it
- **WHEN** the learner points at the second dot
- **THEN** "New" is shown for it

### Requirement: Order of the dots

The dots SHALL be in the order of the session (see "Order of the session"), so the first dot is the
card being shown and the last one the card that comes last. A session studied together SHALL show
the cards of both people together, in the order of their turns.

#### Scenario: The dots are in the order of the session

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding three ready simple cards: neu-uj with the front "új", in the new state, due three days ago; alt-regi with the front "régi", in the review state with 3 repetitions, due yesterday; and lern-tanul with the front "tanul", in the learning state, due two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanul"
- **AND** the dots are labelled, in order, "State: Learning", "State: Review", "State: New"

### Requirement: Dot of the current card

The dot of the card being shown SHALL be larger than the others (one and a half times their size)
and outlined, and SHALL be marked for assistive technology as the current step of the list. No other
dot is. The flashcard itself SHALL NOT show the card's learning state.

#### Scenario: Only the current card's dot is larger and marked

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready vocabulary cards in the review state with 3 repetitions: one translated as "Szó 0", due two days ago, and one translated as "Szó 1", due yesterday
- **WHEN** the learner starts a study session of goethe-a1 and sees "Szó 0"
- **THEN** the first dot is one and a half times the size of the second, outlined and marked as the current step
- **AND** the second dot is neither outlined nor marked as the current step
- **AND** the flashcard shows no label starting with "State:"

### Requirement: Dots follow the session

After each grading or skip the dots SHALL show the session as it then is: the dot of a card that
stays in the session moves to the end, in the colour of the state the card now has; the dot of a
card that leaves the session disappears; and the next card's dot becomes the current one.
Continuing a session SHALL show the dots of the cards left in it, in the order it has reached.

#### Scenario: Dots follow a session studied alone through grading, skipping and continuing

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Dot queue" (identifier dot-queue, card type Vocabulary, card limit 3) without a learning partner, holding four ready vocabulary nouns in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 5 days ago: "Wort 0" translated as "Szó 0", due 4 days ago; "Wort 1" ("Szó 1"), due 3 days ago; "Wort 2" ("Szó 2"), due 2 days ago; and "Wort 3" ("Szó 3"), due yesterday
- **WHEN** the learner opens the study page of dot-queue and presses "Start study session"
- **THEN** the flashcard shows "Szó 0" and three dots are shown, all labelled "State: Review", the first marked as current
- **WHEN** the learner presses h and then "Incorrect"
- **THEN** the flashcard shows "Szó 1"
- **AND** the dots are, in order, "State: Review", "State: Review", "State: Relearning", the first marked as current and the last not
- **WHEN** the learner presses h and then "Correct"
- **THEN** the flashcard shows "Szó 2"
- **AND** two dots are left, in order "State: Review", "State: Relearning", the first marked as current
- **WHEN** the learner presses h, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "Szó 0"
- **AND** the dots are, in order, "State: Relearning", "State: Review", the first marked as current
- **WHEN** the learner reloads the page and presses "Continue study session"
- **THEN** the flashcard shows "Szó 0"
- **AND** the dots are, in order, "State: Relearning", "State: Review", the first marked as current

#### Scenario: Dots follow a session studied together through both people's turns

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Dot partner" and the JSON source "Dot queue" (identifier dot-queue, card type Vocabulary, card limit 3) with "Dot partner" as its learning partner, holding four ready vocabulary nouns in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 5 days ago with no grading remembered for either person: "Szó 0" due 4 days ago, "Szó 1" due 3 days ago, "Szó 2" due 2 days ago and "Szó 3" due yesterday
- **WHEN** the learner opens the study page of dot-queue and presses "Start study session"
- **THEN** three dots are shown, all labelled "State: Review", the first marked as current
- **AND** the session's order is "Szó 0", "Szó 2", "Szó 1" when "Test" starts, and "Szó 2", "Szó 0", "Szó 1" when "Dot partner" starts
- **WHEN** the learner presses h and then "Incorrect"
- **THEN** the flashcard shows the session's second card and the turn indicator shows the other person
- **AND** the dots are, in order, "State: Review", "State: Review", "State: Relearning", the first marked as current and the last not
- **WHEN** the learner presses h and then "Correct"
- **THEN** the flashcard shows the session's third card
- **AND** two dots are left, in order "State: Review", "State: Relearning", the first marked as current
- **WHEN** the learner presses h, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows the session's first card again
- **AND** the dots are, in order, "State: Relearning", "State: Review", the first marked as current
- **WHEN** the learner reloads the page and presses "Continue study session"
- **THEN** the dots are, in order, "State: Relearning", "State: Review", the first marked as current

#### Scenario: A failed grading leaves the dots unchanged

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep) with two simple cards in the new state left in the session, the first one, "What is a Pod?", shown and revealed
- **WHEN** the learner presses "Correct" and saving the grading fails
- **THEN** two dots labelled "State: New" are still shown, the first marked as current

### Requirement: When no dots are shown

No dot SHALL be shown before a session is started or continued, while it is being started, or when
the session has no card left ("All caught up!"). Switching to another source SHALL remove the dots
of the source left; once that other source's session is started or continued, its own dots are
shown.

#### Scenario: No dots before the session starts

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the button "Start study session" is shown
- **AND** no dot is shown

#### Scenario: The dots disappear when the last review card is completed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card dot-progress-review for the verb "lernen" translated as "tanulni" (Hungarian), "learn" (English) and "lerne" (Swiss German), in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** exactly one dot is shown, labelled "State: Review"
- **WHEN** the learner clicks the flashcard heading "tanulni" and presses "Correct"
- **THEN** the heading "All caught up!" is shown
- **AND** no dot is shown

#### Scenario: The dots change with the source

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary, all their cards ready and due yesterday
- **AND** goethe-a1 holds three cards in the new state and two in the learning state, and goethe-a2 one in the new state and four in the learning state
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** three dots labelled "State: New" and two labelled "State: Learning" are shown
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** the button "Start study session" is shown and no dot is shown
- **WHEN** the learner presses "Start study session"
- **THEN** one dot labelled "State: New" and four labelled "State: Learning" are shown

### Requirement: Dots stay while the next card is fetched

While a grading or skip is being saved and while the next card is being fetched, the dots SHALL stay
visible as they were, the same dot still marked as current, although the loading placeholder takes
the card's place. They change only when the next card is known.

#### Scenario: Dots stay in place while the next card is fetched

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Slow queue" (identifier slow-queue, card type Vocabulary) holding two ready vocabulary nouns in the new state: "first" translated as "first", due two hours ago, and "second" translated as "second", due one hour ago
- **AND** the learner has started a study session of slow-queue, sees "first" and two dots labelled "State: New", and the product takes long to fetch the next card
- **WHEN** the learner presses h and then "Incorrect"
- **THEN** while the next card is being fetched, two dots are still shown, the first marked as current
- **WHEN** the next card has been fetched
- **THEN** the flashcard shows "second"
- **AND** the dots are, in order, "State: New", "State: Learning", the first marked as current
- **AND** neither dot has disappeared at any time in between

### Requirement: Movement of the dots

When the dots change after a grading or skip, each dot SHALL glide from its old place to its new one,
change its colour and size gradually, and fade away when its card leaves the session, so the learner
can follow what became of each card. For people whose device asks for reduced motion, all these
changes SHALL happen at once, without movement.

#### Scenario: A graded card's dot glides to the end

- **GIVEN** a signed-in learner whose device does not ask for reduced motion, studying the JSON source "Dot queue" (identifier dot-queue) with three cards in the review state left in the session, the first one revealed
- **WHEN** the learner presses "Incorrect"
- **THEN** the first card's dot moves gradually to the last place while it turns from amber to red
- **AND** the other two dots move gradually one place forward

#### Scenario: Reduced motion changes the dots at once

- **GIVEN** a signed-in learner whose device asks for reduced motion, studying the JSON source "Dot queue" (identifier dot-queue) with three cards in the review state left in the session, the first one revealed
- **WHEN** the learner presses "Incorrect" and the next card is shown
- **THEN** the dots are at once in the order "State: Review", "State: Review", "State: Relearning", without any movement

### Requirement: Room for large queues

Every card left SHALL have its dot, however many there are. The dots wrap onto further rows as
needed within an area at most 60 pixels high; when they need more, the area SHALL scroll up and down
inside itself, never sideways, so the dots do not push the flashcard, the grading buttons or the
header out of place.

#### Scenario: Fifty dots stay within a bounded area

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary, card limit 50, new-card limit 50) holding 100 ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1 on a screen 768 pixels wide and 1024 pixels high and presses "Start study session"
- **THEN** exactly 50 dots labelled "State: New" are shown
- **AND** the area of the dots is more than 200 pixels wide, more than 8 and at most 60 pixels high, and does not scroll sideways
- **AND** the button "Goethe A1" in the header is inside the visible screen

#### Scenario: More dots than fit are reached by scrolling the area

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary, card limit 100, new-card limit 100) holding 100 ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1 on a screen 390 pixels wide and 844 pixels high and presses "Start study session"
- **THEN** the area of the dots holds 100 dots, is at most 60 pixels high and does not scroll sideways
- **WHEN** the learner scrolls inside the area to its end
- **THEN** the last dot is visible

### Requirement: Place of the dots

On screens at least 768 pixels wide the dots SHALL be on the left of the grading area, starting at
its left edge, in the same row as the "Incorrect" and "Correct" buttons and before them. On narrower
screens they SHALL take a row of their own over the full width of the grading area, below the
buttons.

#### Scenario: Dots are beside the buttons on a tablet or desktop

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner starts a study session of goethe-a1 on a screen 768 pixels wide and 1024 pixels high and reveals the card
- **THEN** the dots are in the same row as the button "Incorrect", entirely to the left of it
- **AND** the first dot is at the left edge of the grading area
- **AND** the same is true on a screen 1400 pixels wide and 900 pixels high

#### Scenario: Dots are below the buttons on a phone

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner starts a study session of goethe-a1 on a screen 390 pixels wide and 844 pixels high and reveals the card
- **THEN** the dots are entirely below the buttons "Incorrect" and "Correct"
- **AND** the area of the dots is as wide as the grading area
