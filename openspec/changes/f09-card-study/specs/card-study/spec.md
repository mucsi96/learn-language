## ADDED Requirements

### Requirement: Turning a card over with the keyboard

While a card is shown on the study page, pressing Enter, h or l SHALL turn it over exactly as
clicking the flashcard does: a hidden answer is revealed (and the grading buttons and the "Card
actions" menu appear), a revealed answer is hidden again. The letter keys work in lower and upper
case. Revealing with a key counts as revealing for the time to reveal (see "Time to reveal").

#### Scenario: Enter key reveals and unreveals card

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding only the ready simple card keyboard-reveal-test with the front "billentyűzet" and the back "Tastatur", in the learning state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "billentyűzet"
- **AND** the button "Correct" is not shown
- **WHEN** the learner presses Enter
- **THEN** the flashcard shows "Tastatur"
- **AND** the button "Correct" is shown
- **WHEN** the learner presses Enter again
- **THEN** the flashcard shows "billentyűzet"
- **AND** "Tastatur" is not shown
- **AND** the button "Correct" is not shown

#### Scenario: h and l both turn the card over

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner presses h
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses h
- **THEN** the button "Correct" is not shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is not shown

#### Scenario: Upper-case letters turn the card over too

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner presses Shift and h together
- **THEN** the answer is revealed and the button "Correct" is shown

#### Scenario: A key reveal counts for the time to reveal

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep, the card is shown, the learner presses Enter 4 seconds later and then presses "Correct"
- **THEN** the product remembers one grading of ckad-pod taking 4000 milliseconds to reveal the answer

### Requirement: Enter on a focused button or link

The turning keys SHALL work wherever the focus is on the study page, except that Enter pressed while
a button or link has the focus keeps doing what that button or link does and does not turn the card
over.

#### Scenario: Enter on a focused button does not turn the card over

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" revealed, and the "Card actions" menu button focused
- **WHEN** the learner presses Enter
- **THEN** the "Card actions" menu opens and offers "Skip Card"
- **AND** the card's answer stays revealed

### Requirement: Grading with the keyboard

While the shown card's answer is revealed, pressing j SHALL grade it Incorrect and pressing k SHALL
grade it Correct, exactly as pressing the "Incorrect" or "Correct" button does (see "Grading a
card"), wherever the focus is on the page, also while a button has the focus. The letter keys work
in lower and upper case. While the answer is hidden, j and k SHALL do nothing: no grading is
remembered and the card stays shown with its answer hidden.

#### Scenario: h and l toggle the card and j and k grade answers

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the learning state: letter-keys-wrong with the front "piros", due four hours ago, and letter-keys-correct with the front "zöld", due two hours ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "piros"
- **WHEN** the learner presses j, then k, then Ctrl and h together
- **THEN** the button "Correct" is not shown
- **AND** no grading is remembered
- **WHEN** the learner presses h
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses h
- **THEN** the button "Correct" is not shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is not shown
- **WHEN** the learner presses h, so the button "Correct" is shown, moves the focus to the button "Correct" and presses j
- **THEN** the flashcard shows "zöld"
- **WHEN** the learner presses l, so the button "Correct" is shown, and presses k
- **THEN** the product remembers a grading of letter-keys-wrong with the grade Incorrect
- **AND** a grading of letter-keys-correct with the grade Correct

### Requirement: Grading with the remote control

While the shown card's answer is revealed, the coloured keys of a remote control SHALL grade it:
Red grades it Incorrect and Green grades it Correct, exactly as the grading buttons do. The Yellow
and Blue keys do nothing. While the answer is hidden, the coloured keys SHALL do nothing: no grading
is remembered and the card stays shown with its answer hidden. The remote's Enter (OK) key turns
the card over like Enter on a keyboard.

#### Scenario: Green color key grades card as Correct when revealed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: green-key-test-1 with the front "távirányító", due two hours ago, and green-key-test-2 with the front "televízió", due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "távirányító"
- **WHEN** the learner presses Enter
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses the Green key of the remote control
- **THEN** the flashcard shows "televízió"
- **AND** the button "Correct" is not shown
- **AND** the product remembers a grading of green-key-test-1 with the grade Correct

#### Scenario: All color keys map to correct grades

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the learning state at their second learning step, each with a stability of 0.4, a difficulty of 5 and 1 repetition, last graded two days ago: color-keys-card-1 with the front "piros", due four hours ago, and color-keys-card-3 with the front "zöld", due two hours ago
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", sees "piros", clicks the flashcard so the button "Incorrect" is shown, and presses the Red key of the remote control
- **THEN** the button "Incorrect" is not shown
- **AND** the flashcard shows "zöld"
- **WHEN** the learner clicks the flashcard so the button "Incorrect" is shown, and presses the Green key of the remote control
- **THEN** the product remembers exactly two gradings: one of color-keys-card-1 with the grade Incorrect and one of color-keys-card-3 with the grade Correct

#### Scenario: Color keys do not grade when card is not revealed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding only the ready simple card no-grade-unrevealed with the front "védelem", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **AND** the flashcard shows "védelem" with its answer hidden
- **AND** the learner presses the Green key and then the Red key of the remote control
- **THEN** the flashcard still shows "védelem"
- **AND** the button "Correct" is not shown
- **AND** no grading is remembered for no-grade-unrevealed

#### Scenario: Yellow and Blue keys do nothing

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "védelem" revealed
- **WHEN** the learner presses the Yellow key and then the Blue key of the remote control
- **THEN** the flashcard still shows "védelem" with its answer revealed
- **AND** no grading is remembered

### Requirement: Study keys leave typing and shortcuts alone

The study keys (Enter, h, l, j, k and the Red and Green remote keys) SHALL do nothing while the
focus is in a text field or the learner is composing text, so typing never turns or grades a card,
and when pressed together with Ctrl, Alt or the Command/Windows key, so the browser's and the
system's shortcuts keep working.

#### Scenario: Keys with Ctrl, Alt or Command do nothing

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner presses Ctrl and h together, Alt and l together, and Command and Enter together
- **THEN** the answer is still hidden and the button "Correct" is not shown
- **WHEN** the learner reveals the card and presses Ctrl and k together
- **THEN** the flashcard still shows "piros" with its answer revealed
- **AND** no grading is remembered

#### Scenario: Typing in a text field does not turn or grade the card

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" revealed, and the focus in a text field on the study page
- **WHEN** the learner types "hjkl" and presses Enter
- **THEN** the flashcard still shows "piros" with its answer revealed
- **AND** no grading is remembered

### Requirement: Study keys act once

A study key that repeats because it is held down SHALL act only once, on the first press. The study
keys SHALL do nothing while no card is shown (before the session starts, while the next card is
loading and on the "All caught up!" page) and while a grading is being saved, so a card is graded
at most once.

#### Scenario: Holding a grading key grades only one card

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: letter-keys-wrong with the front "piros", due four hours ago, and letter-keys-correct with the front "zöld", due two hours ago, and "piros" shown with its answer revealed
- **WHEN** the learner holds k down so that it repeats
- **THEN** the flashcard shows "zöld" with its answer hidden
- **AND** the product remembers exactly one grading, of letter-keys-wrong with the grade Correct

#### Scenario: Holding Enter turns the card over only once

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner holds Enter down so that it repeats
- **THEN** the answer is revealed and the button "Correct" is shown

#### Scenario: A second grading key while saving grades only once

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: letter-keys-wrong with the front "piros", due four hours ago, and letter-keys-correct with the front "zöld", due two hours ago, "piros" shown with its answer revealed, and the product answering slowly
- **WHEN** the learner presses k and, while the grading is being saved, presses j
- **THEN** the flashcard shows "zöld" with its answer hidden
- **AND** the product remembers exactly one grading, of letter-keys-wrong with the grade Correct
- **AND** no grading is remembered for letter-keys-correct

#### Scenario: Keys on the All caught up page do nothing

- **GIVEN** a signed-in learner on the study page of the JSON source "Goethe A1" (identifier goethe-a1) showing "All caught up!"
- **WHEN** the learner presses Enter, h, k and the Green key of the remote control
- **THEN** "All caught up!" is still shown
- **AND** no flashcard and no grading button is shown
