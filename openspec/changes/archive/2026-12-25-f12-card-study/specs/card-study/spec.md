## ADDED Requirements

### Requirement: Vocabulary card front

Before a vocabulary card is revealed, the flashcard SHALL show as its heading the card's Hungarian
translation, in the regular text colour, with the word type label, the chosen example's Hungarian
sentence and that example's favourite pictures. The front SHALL NOT show the German word, its
gender, its forms, the German example sentence, or the English and Swiss German translations.

#### Scenario: The front shows the Hungarian meaning and the chosen example

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni from page 9, in the new state and due now, for the German verb "abfahren" with the gender neuter, the forms "fährt ab", "fuhr ab" and "abgefahren", and the translations "elindulni, elhagyni" (Hungarian), "to leave" (English) and "abfahra, verlah" (Swiss German)
- **AND** the card has two examples: first "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.") with a favourite yellow picture, then the chosen example "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?") with a favourite green picture
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "elindulni, elhagyni"
- **AND** no heading "abfahren" is shown
- **AND** the flashcard's "Word type" label reads "Ige"
- **AND** "Gender: Neuter" is not shown
- **AND** "fährt ab", "fuhr ab" and "abgefahren" are not shown
- **AND** "Tizenkét órakor indulunk." is not shown
- **AND** "Mikor indul a vonat?" is shown
- **AND** no picture named "Wir fahren um zwölf Uhr ab." is shown
- **AND** a picture named "Mikor indul a vonat?" is shown, and it is the green picture

### Requirement: Vocabulary card back

A revealed vocabulary card SHALL show, in place of the front's heading and sentence, the German word
as its heading, coloured by its gender, its forms in order separated by ", ", and the chosen
example's German sentence. The word type label and the pictures stay. It SHALL NOT show the
Hungarian translation or sentence, nor the English and Swiss German translations. Hiding the answer
shows the front again.

#### Scenario: The back shows the German word with gender, forms and example

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni from page 9, in the learning state and due now, for the German verb "abfahren" with the gender neuter, the forms "fährt ab", "fuhr ab" and "abgefahren", and the translations "elindulni, elhagyni" (Hungarian), "to leave" (English) and "abfahra, verlah" (Swiss German)
- **AND** the card has two examples: first "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.") with a favourite yellow picture, then the chosen example "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?") with a favourite green picture
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session" and clicks "elindulni, elhagyni" on the flashcard
- **THEN** the flashcard shows "abfahren"
- **AND** "elindulni, elhagyni" is not shown
- **AND** "abfahra, verlah" is not shown
- **AND** the flashcard's "Word type" label reads "Ige"
- **AND** the flashcard shows "Gender: Neuter"
- **AND** "fährt ab", "fuhr ab" and "abgefahren" are shown
- **AND** "Wir fahren um zwölf Uhr ab." is not shown
- **AND** "Wann fährt der Zug ab?" is shown
- **AND** "Mikor indul a vonat?" is not shown
- **AND** a picture named "Wann fährt der Zug ab?" is shown, and it is the green picture
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: Forms are listed in their order

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni, due now, for the German verb "abfahren" translated as "elindulni" in Hungarian, with the forms "fährt ab", "fuhr ab" and "abgefahren"
- **WHEN** the learner starts a study session of goethe-a1 and reveals the card
- **THEN** the flashcard shows the text "fährt ab, fuhr ab, abgefahren"

#### Scenario: Hiding the answer shows the Hungarian front again

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the revealed vocabulary card for the German verb "abfahren" translated as "elindulni, elhagyni", whose chosen example is "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?")
- **WHEN** the learner clicks the flashcard
- **THEN** the flashcard shows the heading "elindulni, elhagyni" and "Mikor indul a vonat?"
- **AND** "abfahren" and "Wann fährt der Zug ab?" are not shown
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Word type label

When a vocabulary card has a word type, the flashcard SHALL show it on both faces as a label named
"Word type" holding the word type's Hungarian name (see "Hungarian word type names"), in a colour of
its own for each word type. A card without a word type shows no "Word type" label.

#### Scenario: A noun is labelled Főnév on both faces

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card zeitung-ujsag, due now, for the German noun "die Zeitung" translated as "újság" in Hungarian, with the gender feminine
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard's "Word type" label reads "Főnév"
- **WHEN** the learner reveals the card
- **THEN** the flashcard's "Word type" label still reads "Főnév"

### Requirement: Hungarian word type names

The word type label SHALL use these Hungarian names: verb "Ige", adjective "Melléknév", adverb
"Határozószó", pronoun "Névmás", preposition "Elöljárószó", conjunction "Kötőszó", interjection
"Indulatszó", article "Névelő", numeral "Számnév", determiner "Determináns", noun "Főnév",
expression "Kifejezés" and other "Egyéb".

#### Scenario: An adjective is labelled Melléknév

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card schnell-gyors, due now, for the German adjective "schnell" translated as "gyors" in Hungarian
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard's "Word type" label reads "Melléknév"

### Requirement: Gender of the German word

When a vocabulary card has a gender, the revealed card SHALL show the German word in the gender's
colour (masculine blue, feminine red, neuter green) and SHALL name the gender for assistive
technology as "Gender: Masculine", "Gender: Feminine" or "Gender: Neuter". The front shows neither
the colour nor the gender. A card without a gender shows the German word in the regular text colour
and no gender text.

#### Scenario: Each gender has its colour on the back

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state: tisch-asztal for the noun "der Tisch" (Hungarian "asztal", masculine), due three hours ago; zeitung-ujsag for the noun "die Zeitung" (Hungarian "újság", feminine), due two hours ago; and haus-haz for the noun "das Haus" (Hungarian "ház", neuter), due one hour ago
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the heading "asztal" is shown in the regular text colour and "Gender: Masculine" is not shown
- **WHEN** the learner reveals the card
- **THEN** "der Tisch" is shown in blue and the flashcard shows "Gender: Masculine"
- **WHEN** the learner presses "Correct" and reveals the next card
- **THEN** "die Zeitung" is shown in red and the flashcard shows "Gender: Feminine"
- **WHEN** the learner presses "Correct" and reveals the next card
- **THEN** "das Haus" is shown in green and the flashcard shows "Gender: Neuter"

### Requirement: Chosen example on vocabulary cards

A vocabulary card SHALL show only its chosen example: its Hungarian sentence on the front and its
German sentence on the back. The card's other examples, their sentences and their pictures are not
shown. A card without a chosen example (for example a card imported from JSON, whose example is not
chosen) shows no example sentence and no picture on either face.

#### Scenario: Another example's sentences are not shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni, due now, for the German verb "abfahren" translated as "elindulni", with the examples "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.") and the chosen "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?")
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** "Mikor indul a vonat?" is shown and "Tizenkét órakor indulunk." is not
- **WHEN** the learner reveals the card
- **THEN** "Wann fährt der Zug ab?" is shown and "Wir fahren um zwölf Uhr ab." is not

### Requirement: Missing parts of a vocabulary card

Parts a vocabulary card does not have SHALL be left out of the flashcard: no forms when it has
none, no example sentence or picture without a chosen example, and no front sentence when the
chosen example has no Hungarian sentence.

#### Scenario: A card without a chosen example shows only the word

- **GIVEN** a signed-in learner with the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding only the ready vocabulary card wortschatz-haus, in the new state and due now, for the German word "das Haus" translated as "ház" in Hungarian, without word type, gender or forms, and with one example "Das Haus ist groß." that is not chosen
- **WHEN** the learner starts a study session of wortschatz
- **THEN** the flashcard shows the heading "ház"
- **AND** no "Word type" label and no picture are shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows the heading "das Haus" in the regular text colour
- **AND** "Das Haus ist groß." is not shown
- **AND** no gender text, no "Word type" label and no picture are shown
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: A chosen example without a Hungarian sentence shows no front sentence

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card gehen-menni, due now, for the German verb "gehen" translated as "menni", whose chosen example "Ich gehe nach Hause." has no Hungarian sentence and no picture
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard shows the heading "menni" and the "Word type" label "Ige"
- **AND** "Ich gehe nach Hause." is not shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "gehen" and "Ich gehe nach Hause."

### Requirement: Example pictures on vocabulary cards

A vocabulary card SHALL show every picture of its chosen example that the learner marked as a
favourite, on both faces; pictures not marked as favourite are not shown. Each picture is named by
the example sentence the face shows: the Hungarian sentence on the front, the German sentence on the
back. While a picture is still loading, a placeholder is shown in its place.

#### Scenario: Only favourite pictures of the chosen example are shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card bahnhof-palyaudvar, due now, for the German noun "der Bahnhof" translated as "pályaudvar", whose chosen example "Der Bahnhof ist groß." (Hungarian "A pályaudvar nagy.") has two pictures: a green one marked as favourite and a yellow one not marked as favourite
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** exactly one picture is shown on the flashcard, named "A pályaudvar nagy.", and it is the green picture
- **WHEN** the learner reveals the card
- **THEN** exactly one picture is shown on the flashcard, named "Der Bahnhof ist groß.", and it is the green picture

#### Scenario: Several favourite pictures are all shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card bahnhof-palyaudvar, due now, for the German noun "der Bahnhof" translated as "pályaudvar", whose chosen example "Der Bahnhof ist groß." (Hungarian "A pályaudvar nagy.") has two favourite pictures, a green one and a yellow one
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** two pictures named "A pályaudvar nagy." are shown on the flashcard, the green one and the yellow one

### Requirement: Studying vocabulary cards

Vocabulary cards SHALL be studied like simple cards: they take part in the study session and its
order, are revealed and hidden by clicking anywhere on the flashcard or with the study keys, and are
graded, scheduled, recorded and skipped in the same way.

#### Scenario: A vocabulary card is graded and the next one shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready vocabulary cards in the new state: bleiben-maradni for the verb "bleiben" translated as "maradni", due two hours ago, and warten-varni for the verb "warten" translated as "várni", due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, sees the heading "maradni", presses Enter and then presses "Correct"
- **THEN** the flashcard shows the heading "várni" with its answer hidden
- **AND** the product remembers exactly one grading of bleiben-maradni, with the grade Correct
- **AND** bleiben-maradni is in the learning state with 1 repetition
