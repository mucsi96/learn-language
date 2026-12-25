## ADDED Requirements

### Requirement: Sentence card front

Before a sentence card is revealed, the flashcard SHALL show the Hungarian translation of the card's
chosen sentence, as plain text exactly as written, below the chosen sentence's favourite pictures.
The front SHALL NOT show the German sentence, nor its English or Swiss German translations.

#### Scenario: The front shows the Hungarian sentence and its picture

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card a1b2c3d4 from page 5, in the new state and due now, whose chosen sentence is the German "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian and "Good morning, how are you?" in English, with a favourite yellow picture
- **WHEN** the learner opens the study page of speech-a1 and presses "Start study session"
- **THEN** the flashcard shows "Jó reggelt, hogy van?"
- **AND** "Guten Morgen, wie geht es Ihnen?" is not shown
- **AND** "Good morning, how are you?" is not shown
- **AND** a picture named "Jó reggelt, hogy van?" is shown on the flashcard, and it is the yellow picture
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Sentence card back

A revealed sentence card SHALL show the German sentence of its chosen sentence in place of the
Hungarian one, as plain text exactly as written. The pictures stay. It SHALL NOT show the Hungarian,
English or Swiss German translations. Hiding the answer shows the front again.

#### Scenario: The back shows the German sentence and its picture

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card e5f6g7h8 from page 6, in the learning state and due now, whose chosen sentence is the German "Ich fahre jeden Tag mit dem Bus zur Arbeit." translated as "Minden nap busszal járok dolgozni." in Hungarian and "I take the bus to work every day." in English, with a favourite green picture
- **WHEN** the learner opens the study page of speech-a1, presses "Start study session" and clicks "Minden nap busszal járok dolgozni." on the flashcard
- **THEN** the flashcard shows "Ich fahre jeden Tag mit dem Bus zur Arbeit."
- **AND** "Minden nap busszal járok dolgozni." is not shown
- **AND** "I take the bus to work every day." is not shown
- **AND** a picture named "Ich fahre jeden Tag mit dem Bus zur Arbeit." is shown on the flashcard, and it is the green picture
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: Hiding the answer shows the Hungarian sentence again

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with the revealed sentence card whose chosen sentence is the German "Ich fahre jeden Tag mit dem Bus zur Arbeit." translated as "Minden nap busszal járok dolgozni." in Hungarian, with a favourite green picture
- **WHEN** the learner clicks the flashcard
- **THEN** the flashcard shows "Minden nap busszal járok dolgozni."
- **AND** "Ich fahre jeden Tag mit dem Bus zur Arbeit." is not shown
- **AND** a picture named "Minden nap busszal járok dolgozni." is shown, and it is the green picture
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Pictures on sentence cards

A sentence card SHALL show every picture of its chosen sentence that the learner marked as a
favourite, on both faces, above the sentence; pictures not marked as favourite are not shown. Each
picture is named by the sentence the face shows: the Hungarian sentence on the front, the German
sentence on the back. While a picture is still loading, a placeholder is shown in its place. A card
without favourite pictures shows no picture.

#### Scenario: Only favourite pictures are shown

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card wetter-heute, due now, whose chosen sentence is the German "Das Wetter ist heute sehr schön." translated as "Ma nagyon szép az idő." in Hungarian, with two pictures: a green one marked as favourite and a yellow one not marked as favourite
- **WHEN** the learner starts a study session of speech-a1
- **THEN** exactly one picture is shown on the flashcard, named "Ma nagyon szép az idő.", and it is the green picture
- **WHEN** the learner reveals the card
- **THEN** exactly one picture is shown on the flashcard, named "Das Wetter ist heute sehr schön.", and it is the green picture

#### Scenario: A sentence card without pictures shows only its sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card guten-abend, due now, whose chosen sentence is the German "Guten Abend!" translated as "Jó estét!" in Hungarian, without pictures
- **WHEN** the learner starts a study session of speech-a1
- **THEN** the flashcard shows "Jó estét!" and no picture
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "Guten Abend!" and no picture
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Missing parts of a sentence card

Parts a sentence card does not have SHALL be left out of the flashcard: without a Hungarian
translation the front shows no sentence, only the pictures; a card whose sentence is not chosen (for
example a card imported from JSON, whose sentence is not chosen) shows no sentence and no picture on
either face. Such a card can still be revealed and graded.

#### Scenario: A sentence without a Hungarian translation shows no front sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card ich-gehe, due now, whose chosen sentence is the German "Ich gehe nach Hause." without a Hungarian translation and without pictures
- **WHEN** the learner starts a study session of speech-a1
- **THEN** a flashcard is shown
- **AND** "Ich gehe nach Hause." is not shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "Ich gehe nach Hause."
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: A card whose sentence is not chosen shows no sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card saetze-abend, due now, with the German sentence "Guten Abend!" translated as "Jó estét!" in Hungarian, that is not chosen
- **WHEN** the learner starts a study session of speech-a1
- **THEN** a flashcard is shown
- **AND** "Jó estét!" is not shown
- **WHEN** the learner reveals the card
- **THEN** "Guten Abend!" is not shown
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Studying sentence cards

Sentence cards SHALL be studied like simple cards: they take part in the study session and its
order, are revealed and hidden by clicking anywhere on the flashcard or with the study keys, and are
graded, scheduled, recorded and skipped in the same way.

#### Scenario: A sentence card is graded until it is learned

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card i9j0k1l2 from page 7, in the new state and due now, whose chosen sentence is the German "Das Wetter ist heute sehr schön." translated as "Ma nagyon szép az idő." in Hungarian and "The weather is very nice today." in English, with a favourite yellow picture
- **WHEN** the learner opens the study page of speech-a1 and presses "Start study session"
- **THEN** the flashcard shows "Ma nagyon szép az idő."
- **WHEN** the learner clicks "Ma nagyon szép az idő." and presses "Correct"
- **THEN** the flashcard shows "Ma nagyon szép az idő." again, with its answer hidden
- **AND** the product remembers i9j0k1l2 in the learning state with 1 repetition and one grading with the grade Correct
- **WHEN** the learner clicks "Ma nagyon szép az idő." and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the product remembers i9j0k1l2 in the review state with 2 repetitions

#### Scenario: A sentence card is revealed and graded with the keyboard

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding two ready sentence cards in the new state: guten-abend with the German "Guten Abend!" translated as "Jó estét!", due two hours ago, and danke-schoen with the German "Danke schön!" translated as "Köszönöm szépen!", due one hour ago
- **WHEN** the learner starts a study session of speech-a1, sees "Jó estét!" and presses Enter
- **THEN** the flashcard shows "Guten Abend!" and the button "Incorrect" is shown
- **WHEN** the learner presses j
- **THEN** the flashcard shows "Köszönöm szépen!" with its answer hidden
- **AND** the product remembers exactly one grading of guten-abend, with the grade Incorrect
