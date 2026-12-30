# card-editing Specification

## Purpose

A card's Edit Card page: opening a card from its address, the heading naming the card's kind, editing a vocabulary card's German word, translations, word type and colours, gender, forms, examples and chosen example with the pictures each example already has, saving with "Update" while keeping the card's learning progress, a failed save, keeping the German word, the layout on a phone, deleting a card after confirmation, and who may read, change and delete cards.

## Requirements

### Requirement: Edit Card page

Every card SHALL have an Edit Card page, reachable directly by an address naming the card's source
and the card's identifier, and surviving a reload. Its browser tab title SHALL be
"Edit Card | Learn language". While the card is loading the page SHALL show a loading indicator named
"Loading card". When the card cannot be loaded (for example because no card has that identifier),
the failure is reported like any failed request and the page offers neither "Update" nor
"Delete card".

#### Scenario: Card page title

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card abfahren-elindulni from page 9, for the German noun "abfahren" with the gender feminine, the forms "fährt ab", "fuhr ab" and "abgefahren", the translations "elindulni, elhagyni" (Hungarian), "to leave" (English) and "abfahra, verlah" (Swiss German), and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", the second one chosen
- **WHEN** the learner opens the Edit Card page of abfahren-elindulni
- **THEN** the browser tab title is "Edit Card | Learn language"

#### Scenario: The Edit Card page survives a reload

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card abfahren-elindulni of the source "Goethe A1" (identifier goethe-a1), for the German word "abfahren"
- **WHEN** the learner reloads the page
- **THEN** the browser tab title is still "Edit Card | Learn language"
- **AND** the field "German translation" still shows "abfahren"

#### Scenario: Opening a card that does not exist

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) without a card with the identifier no-such-card
- **WHEN** the learner opens the Edit Card page of no-such-card in goethe-a1 by its address
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** neither an "Update" button nor a "Delete card" button is shown

### Requirement: Heading names the kind of card

Above the fields, the page SHALL show a heading naming the card's kind, followed on the same line by
the "Delete card" and "Update" buttons. For a vocabulary card the heading SHALL be the Hungarian
name of its saved word type ("Ige" for a verb, "Főnév" for a noun, as on the flashcard), or "-"
without one. A simple card's heading SHALL be "Simple", a sentence card's "Sentence" and a grammar
card's "Grammar".

#### Scenario: A verb's heading

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card abfahren-elindulni for the German verb "abfahren"
- **WHEN** the learner opens the Edit Card page of abfahren-elindulni
- **THEN** the heading reads "Ige"
- **AND** the buttons "Delete card" and "Update" are shown next to it

#### Scenario: A simple card's heading

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod with the front "What is a Pod?"
- **WHEN** the learner opens the Edit Card page of ckad-pod
- **THEN** the heading reads "Simple"
- **AND** the buttons "Delete card" and "Update" are shown

### Requirement: Word and translations of a vocabulary card

For a vocabulary card the page SHALL show four text fields holding the card's current content: the
German word in a field labelled "German" and named "German translation" for assistive technology,
and the translations in fields labelled "Hungarian", "Swiss German" and "English", named
"Hungarian translation", "Swiss German translation" and "English translation". A translation the
card does not have shows an empty field. The learner can change every field.

#### Scenario: Card editing page

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card abfahren-elindulni from page 9, for the German noun "abfahren" with the gender feminine, the forms "fährt ab", "fuhr ab" and "abgefahren", the translations "elindulni, elhagyni" (Hungarian), "to leave" (English) and "abfahra, verlah" (Swiss German), and two examples: "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.", English "We leave at twelve o'clock.", Swiss German "Mir fahred am zwöufi ab.") with a yellow picture, and "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?", English "When does the train leave?", Swiss German "Wänn fahrt dr") with a red picture, the second one chosen
- **WHEN** the learner opens the Edit Card page of abfahren-elindulni
- **THEN** the field "German translation" shows "abfahren"
- **AND** the field "Hungarian translation" shows "elindulni, elhagyni"
- **AND** the field "Swiss German translation" shows "abfahra, verlah"
- **AND** the field "English translation" shows "to leave"
- **AND** the "Word type" choice shows "Főnév" and the "Gender" choice shows "Feminine"
- **AND** the three "Form" fields show, in order, "fährt ab", "fuhr ab" and "abgefahren"
- **AND** the first example's fields show "Wir fahren um zwölf Uhr ab." (Example in German), "Tizenkét órakor indulunk." (Example in Hungarian), "Mir fahred am zwöufi ab." (Example in Swiss German) and "We leave at twelve o'clock." (Example in English)
- **AND** the picture described as "Wir fahren um zwölf Uhr ab." is yellow and the picture described as "Wann fährt der Zug ab?" is red

### Requirement: Word type and gender

For a vocabulary card the page SHALL offer a "Type" choice, named "Word type" for assistive
technology, showing the card's word type by its Hungarian name. Its options SHALL be, in this order:
"Ige", "Melléknév", "Határozószó", "Névmás", "Elöljárószó", "Kötőszó", "Indulatszó", "Névelő",
"Számnév", "Determináns", "Főnév", "Kifejezés" and "Egyéb", each in its word type's own colour
(see "Word type colours").

#### Scenario: The word type choice offers every word type

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card abfahren-elindulni, a verb
- **WHEN** the learner opens the "Word type" choice
- **THEN** the options are, in order, "Ige", "Melléknév", "Határozószó", "Névmás", "Elöljárószó", "Kötőszó", "Indulatszó", "Névelő", "Számnév", "Determináns", "Főnév", "Kifejezés" and "Egyéb"

### Requirement: Word type colours

Each word type option SHALL be shown in its word type's colour: "Ige" green, "Melléknév" blue,
"Határozószó" purple, "Névmás" orange, "Elöljárószó" brown, "Kötőszó" blue-grey, "Indulatszó" deep
orange, "Névelő" amber, "Számnév" light blue, "Determináns" deep purple, "Főnév" pink, "Kifejezés"
teal and "Egyéb" grey.

#### Scenario: Word type options are coloured by word type

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card abfahren-elindulni, a verb
- **WHEN** the learner opens the "Word type" choice
- **THEN** the option "Ige" is green, "Főnév" is pink and "Egyéb" is grey

### Requirement: Gender of a noun

While the chosen word type is noun ("Főnév"), the page SHALL offer a "Gender" choice (named
"Gender") with the options "Masculine" (blue), "Feminine" (red) and "Neuter" (green), showing the
card's gender, or nothing when it has none. For other word types it SHALL NOT be shown, and changing
the word type SHALL keep the card's gender as it was.

#### Scenario: Word type editing

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card abfahren-elindulni for the German verb "abfahren" with the gender neuter, the forms "fährt ab", "fuhr ab" and "abgefahren" and the Hungarian translation "elindulni, elhagyni"
- **WHEN** the learner opens the Edit Card page of abfahren-elindulni
- **THEN** the "Word type" choice shows "Ige"
- **AND** no "Gender" choice is shown
- **WHEN** the learner chooses "Főnév" as the word type, chooses "Masculine" as the gender and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** abfahren-elindulni is now a noun with the gender masculine
- **AND** it still has the German word "abfahren", the Hungarian translation "elindulni, elhagyni" and the form "fährt ab"

#### Scenario: Gender is offered only for nouns

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card zeitung-ujsag, a noun with the gender feminine
- **WHEN** the learner chooses "Ige" as the word type
- **THEN** no "Gender" choice is shown
- **WHEN** the learner chooses "Főnév" again
- **THEN** the "Gender" choice shows "Feminine"

### Requirement: Forms of a vocabulary card

For a vocabulary card the page SHALL show, under the heading "Forms", one text field named "Form"
per form of the card, in the card's order. Next to every form it SHALL offer "Remove form", which
removes that form, and "Insert form below", which inserts an empty form right after it. Below the
list an "Add form" button SHALL add an empty form at the end. When saved, the card's forms are the
fields' values in the order shown.

#### Scenario: Forms list editing - add, insert and remove

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card abfahren-elindulni for the German verb "abfahren" with the forms "fährt ab", "fuhr ab" and "abgefahren"
- **WHEN** the learner opens the Edit Card page of abfahren-elindulni
- **THEN** 3 "Form" fields are shown
- **WHEN** the learner clicks "Add form"
- **THEN** 4 "Form" fields are shown
- **WHEN** the learner types "partizip" into the fourth form
- **AND** clicks "Insert form below" next to the first form
- **THEN** 5 "Form" fields are shown, the first "fährt ab", the second empty and the third "fuhr ab"
- **WHEN** the learner types "inserted" into the second form, clicks "Remove form" next to the fourth form ("abgefahren") and clicks "Update"
- **THEN** 4 "Form" fields are shown
- **AND** the message "Card updated successfully" is shown
- **AND** the forms of abfahren-elindulni are, in order, "fährt ab", "inserted", "fuhr ab" and "partizip"

### Requirement: Examples of a vocabulary card

For a vocabulary card the page SHALL show, under the heading "Examples", every example of the card in
the card's order, each with four text fields the learner can change: the German sentence (labelled
"German", named "Example in German") and its translations (labelled "Hungarian", "Swiss German" and
"English", named "Example in Hungarian", "Example in Swiss German" and "Example in English"). The
pictures an example already has SHALL be shown with it (see "Pictures of an example").

#### Scenario: Choosing a different example and changing translations

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card abfahren-elindulni for the German verb "abfahren" with the forms "fährt ab", "fuhr ab" and "abgefahren", the translations "elindulni, elhagyni" (Hungarian), "to leave" (English) and "abfahra, verlah" (Swiss German), and two examples, "Wir fahren um zwölf Uhr ab." with a blue picture (chosen) and "Wann fährt der Zug ab?" with a yellow picture
- **WHEN** the learner opens the Edit Card page of abfahren-elindulni
- **THEN** 2 pictures are shown and the first example's radio button is selected
- **WHEN** the learner changes the Hungarian translation to "elindulni, elutazni" and the English translation to "to depart", selects the second example's radio button and clicks "Update"
- **THEN** the second example's radio button is selected
- **AND** the message "Card updated successfully" is shown
- **AND** abfahren-elindulni has the Hungarian translation "elindulni, elutazni" and the English translation "to depart"
- **AND** it shows the example "Wann fährt der Zug ab?" while studying, and the example "Wir fahren um zwölf Uhr ab." is no longer chosen
- **AND** it still has the German word "abfahren", the Swiss German translation "abfahra, verlah" and the form "fährt ab"
- **AND** the first example still has its one blue picture and the second its one yellow picture

#### Scenario: Changing an example sentence

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card abfahren-elindulni, whose only example is "Wir fahren um zwölf Uhr ab." with the Hungarian translation "Tizenkét órakor indulunk."
- **WHEN** the learner changes the example's German sentence to "Wir fahren um eins ab.", its Hungarian translation to "Egykor indulunk." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the example of abfahren-elindulni is "Wir fahren um eins ab." with the Hungarian translation "Egykor indulunk."

### Requirement: Pictures of an example

Each picture an example already has SHALL be shown with that example, described for assistive
technology by the example's German sentence; an example without pictures shows none.

#### Scenario: Each example shows its own pictures

- **GIVEN** a signed-in learner with the vocabulary card abfahren-elindulni whose example "Wir fahren um zwölf Uhr ab." has a yellow picture and whose example "Wann fährt der Zug ab?" has a red picture
- **WHEN** the learner opens its Edit Card page
- **THEN** exactly 2 pictures are shown: a yellow one described as "Wir fahren um zwölf Uhr ab." and a red one described as "Wann fährt der Zug ab?"

#### Scenario: An example without pictures

- **GIVEN** a signed-in learner with the vocabulary card abfahren-elindulni whose examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" have no pictures
- **WHEN** the learner opens its Edit Card page
- **THEN** no picture is shown

### Requirement: Chosen example

Each example SHALL have a radio button; together they choose the one example the card shows while
studying. The example the card currently shows is selected; when the card has none chosen, no radio
button is selected until the learner picks one.

#### Scenario: A card without a chosen example

- **GIVEN** a signed-in learner with the vocabulary card lernen-tanulni whose two examples, "Ich lerne Deutsch." and "Wir lernen zusammen.", are neither chosen
- **WHEN** the learner opens its Edit Card page
- **THEN** neither example's radio button is selected
- **WHEN** the learner selects the radio button of "Wir lernen zusammen." and clicks "Update"
- **THEN** lernen-tanulni shows the example "Wir lernen zusammen." while studying

### Requirement: Saving with Update

Changes SHALL NOT change the card until the learner clicks "Update" or "Mark as reviewed" (see
`card-approval`) or new pictures are saved (see `card-images`); leaving before discards them. "Update"
saves the content as shown (a vocabulary card's with chosen example and favourite marks; other kinds as
their requirements say) and shows "Card updated successfully". It SHALL keep the card's source,
pictures, readiness, learning state, repetitions, due date and learning history.

#### Scenario: Card edits stored locally until save

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card lernen-tanulni from page 5, for the German verb "lernen" with the forms "lernt", "lernte" and "gelernt", the translations "tanulni" (Hungarian), "to learn" (English) and "lärne" (Swiss German), and the chosen example "Ich lerne Deutsch." with a yellow picture
- **WHEN** the learner opens the Edit Card page of lernen-tanulni and changes the Hungarian translation to "megtanulni"
- **THEN** lernen-tanulni still has the Hungarian translation "tanulni"
- **WHEN** the learner clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** lernen-tanulni has the Hungarian translation "megtanulni"

#### Scenario: Leaving without Update discards the changes

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card lernen-tanulni with the Hungarian translation "tanulni"
- **WHEN** the learner changes the Hungarian translation to "megtanulni", goes back to the Cards page without clicking "Update" and opens lernen-tanulni again
- **THEN** the field "Hungarian translation" shows "tanulni"
- **AND** lernen-tanulni still has the Hungarian translation "tanulni"

#### Scenario: Saving keeps the learning progress

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card lernen-tanulni in the review state with 5 repetitions, due in 3 days
- **WHEN** the learner opens its Edit Card page, changes the English translation to "to study" and clicks "Update"
- **THEN** lernen-tanulni has the English translation "to study"
- **AND** it is still ready to study, in the review state with 5 repetitions and due in 3 days
- **AND** the Cards page of goethe-a1 still lists it with State "REVIEW" and Reps "5"

#### Scenario: Saving a simple card keeps the learning progress

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod with the back "The smallest deployable unit.", in the review state with 3 repetitions, due in 5 days
- **WHEN** the learner opens its Edit Card page, changes the field "Back text" to "The smallest unit you can deploy." and clicks "Update"
- **THEN** ckad-pod has the back "The smallest unit you can deploy."
- **AND** it is still ready to study, in the review state with 3 repetitions and due in 5 days

#### Scenario: The studied card shows the saved content

- **GIVEN** a signed-in learner who changed the Hungarian translation of the ready vocabulary card lernen-tanulni, due now, from "tanulni" to "megtanulni" and clicked "Update"
- **WHEN** the learner studies the source "Goethe A1"
- **THEN** the flashcard of lernen-tanulni shows "megtanulni"

#### Scenario: Leaving a grammar card without Update discards the changes

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-add-gap-card, whose chosen sentence is the German "Sie trinkt Kaffee."
- **WHEN** the learner selects "Kaffee" in the field "German sentence", clicks "Add Gap from Selection", leaves the page without clicking "Update" and opens grammar-add-gap-card again
- **THEN** the field "German sentence" shows "Sie trinkt Kaffee."
- **AND** grammar-add-gap-card still has the German sentence "Sie trinkt Kaffee."

### Requirement: A failed save

When saving fails, the failure SHALL be reported like any failed request, "Card updated
successfully" SHALL NOT be shown, and the changes SHALL stay on the page so the learner can click
"Update" again.

#### Scenario: Saving fails

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card lernen-tanulni, who changed the Hungarian translation from "tanulni" to "megtanulni"
- **WHEN** the learner clicks "Update" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Card updated successfully" is not shown
- **AND** the field "Hungarian translation" still shows "megtanulni"

### Requirement: A vocabulary card keeps its German word

While the German field is empty, "Update" SHALL save the card exactly as it was the last time the
German field was filled (as opened, when it has not been filled since): the saved card keeps its
German word, and changes made to any field while the German field is empty SHALL NOT be saved.
"Card updated successfully" is still shown.

#### Scenario: Emptying the German word keeps the last version that had one

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card lernen-tanulni for the German word "lernen" with the Hungarian translation "tanulni"
- **WHEN** the learner empties the field "German translation", changes the field "Hungarian translation" to "megtanulni" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** lernen-tanulni still has the German word "lernen" and the Hungarian translation "tanulni"

### Requirement: Edit Card page on a phone

On a phone-sized screen the Edit Card page SHALL fit the screen width without scrolling the page
sideways, with every field, button and picture reachable by scrolling down.

#### Scenario: Editing on a phone-sized screen

- **GIVEN** a signed-in learner with the vocabulary card abfahren-elindulni with the forms "fährt ab", "fuhr ab" and "abgefahren" and the example "Wir fahren um zwölf Uhr ab."
- **WHEN** the learner opens its Edit Card page on a screen 390 pixels wide
- **THEN** the page does not scroll sideways
- **AND** the fields "German translation", "Hungarian translation", the three "Form" fields, the field "Example in English" and the buttons "Update" and "Delete card" can all be reached by scrolling down

### Requirement: Deleting a card

"Delete card" SHALL ask in a dialog titled "Confirmation": "Are you sure you want to delete this
card?", with the buttons "No" and "Yes". "No" closes the dialog and keeps the card. "Yes" SHALL
delete the card for good, show "Card deleted successfully" and take the learner back to the page
they opened the card from. A deleted card is no longer listed, studied or counted as due.

#### Scenario: Card deletion

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card abfahren-elindulni from page 9, for the German verb "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?"
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the row abfahren-elindulni and, on its Edit Card page, clicks "Delete card"
- **THEN** the text "Are you sure you want to delete this card?" is shown
- **WHEN** the learner clicks "Yes"
- **THEN** the message "Card deleted successfully" is shown
- **AND** the learner is back on the Cards page of goethe-a1, which no longer lists abfahren-elindulni
- **AND** the source goethe-a1 no longer holds the card abfahren-elindulni

#### Scenario: Declining the confirmation keeps the card

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card abfahren-elindulni
- **WHEN** the learner clicks "Delete card" and then "No"
- **THEN** the dialog closes and the learner is still on the Edit Card page of abfahren-elindulni
- **AND** the card abfahren-elindulni still exists

### Requirement: Who may read, change and delete cards

Opening a card SHALL require a signed-in learner allowed to read their decks. Saving changes to a
card and deleting a card SHALL require a signed-in learner allowed to create decks. Anyone else is
refused as forbidden and the card stays unchanged.

#### Scenario: Changing a card requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni with the Hungarian translation "tanulni"
- **WHEN** a request from the app's own site asks to change the Hungarian translation of lernen-tanulni to "megtanulni"
- **THEN** the request is refused as forbidden
- **AND** lernen-tanulni still has the Hungarian translation "tanulni"

#### Scenario: Deleting a card requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni
- **WHEN** a request from the app's own site asks to delete lernen-tanulni
- **THEN** the request is refused as forbidden
- **AND** lernen-tanulni still exists

#### Scenario: Opening a card requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni
- **WHEN** the learner's request asks for the card lernen-tanulni
- **THEN** the request is refused as forbidden

### Requirement: Sentence and translations of a sentence card

For a sentence card the page SHALL show three multi-line text fields holding the card's sentence:
the German sentence, labelled "German Sentence" and named "German sentence" for assistive
technology, and its translations, labelled "Hungarian Translation" and "English Translation" and
named "Hungarian translation" and "English translation". A translation the sentence does not have
shows an empty field. The learner can change every field.

#### Scenario: Sentence card editing page shows the sentence and its translations

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding the sentence card a1b2c3d4 from page 10, whose chosen sentence is the German "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian and "Good morning, how are you?" in English, with a yellow picture marked as favourite
- **WHEN** the learner opens the Edit Card page of a1b2c3d4
- **THEN** the heading reads "Sentence"
- **AND** the field "German sentence" shows "Guten Morgen, wie geht es Ihnen?"
- **AND** the field "Hungarian translation" shows "Jó reggelt, hogy van?"
- **AND** the field "English translation" shows "Good morning, how are you?"
- **AND** the picture described as "Guten Morgen, wie geht es Ihnen?" is yellow

#### Scenario: A sentence without an English translation

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card ich-gehe whose chosen sentence is the German "Ich gehe nach Hause." translated as "Hazamegyek." in Hungarian, without an English translation and without pictures
- **WHEN** the learner opens the Edit Card page of ich-gehe
- **THEN** the field "German sentence" shows "Ich gehe nach Hause."
- **AND** the field "English translation" is empty
- **AND** no picture is shown

### Requirement: Pictures of a sentence card

For a sentence card the page SHALL show, below the fields, every picture the sentence already has,
whether or not it is marked as favourite, each described for assistive technology by the German
sentence as it currently reads in the "German sentence" field. A sentence without pictures shows
none.

#### Scenario: Every picture of the sentence is shown

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card wetter-heute whose chosen sentence is the German "Das Wetter ist heute sehr schön." with two pictures: a green one marked as favourite and a yellow one not marked as favourite
- **WHEN** the learner opens the Edit Card page of wetter-heute
- **THEN** exactly 2 pictures are shown, a green one and a yellow one, both described as "Das Wetter ist heute sehr schön."

### Requirement: Saving a sentence card

"Update" SHALL save, for a sentence card, the German sentence, its Hungarian and English translations
and the favourite marks of its pictures as shown, keeping its pictures and recorded audio. The saved
sentence SHALL be the one the card shows while studying, even when it was not chosen before. Saving
keeps only the sentence shown, as a sentence card holds one. The page does not show a Swiss German
translation of the sentence, and saving SHALL remove the one the sentence had.

#### Scenario: Saving changed translations of a sentence card

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding the sentence card e5f6g7h8 from page 11, whose chosen sentence is the German "Ich fahre mit dem Bus." translated as "Busszal megyek." in Hungarian and "I take the bus." in English, with a yellow picture marked as favourite
- **WHEN** the learner opens the Edit Card page of e5f6g7h8, changes the field "Hungarian translation" to "Busszal utazom." and the field "English translation" to "I ride the bus.", and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of e5f6g7h8 is the German "Ich fahre mit dem Bus." translated as "Busszal utazom." in Hungarian and "I ride the bus." in English
- **AND** the sentence still has its one yellow picture marked as favourite

#### Scenario: Saving makes the sentence the chosen one

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the ready sentence card saetze-abend, due now, with the German sentence "Guten Abend!" translated as "Jó estét!" in Hungarian, that is not chosen
- **WHEN** the learner opens the Edit Card page of saetze-abend and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **WHEN** the learner starts a study session of speech-a1
- **THEN** the flashcard shows "Jó estét!"

#### Scenario: Saving removes the Swiss German translation of the sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card saetze-abend whose chosen sentence is the German "Guten Abend!" translated as "Jó estét!" in Hungarian and "Guete Abig!" in Swiss German
- **WHEN** the learner opens the Edit Card page of saetze-abend
- **THEN** no field shows "Guete Abig!"
- **WHEN** the learner clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of saetze-abend is the German "Guten Abend!" translated as "Jó estét!" in Hungarian, with no Swiss German translation

#### Scenario: Saving a changed favourite mark of a sentence card

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card wetter-heute for the German "Das Wetter ist heute sehr schön." with two pictures: a green one marked as favourite and a yellow one not marked as favourite
- **WHEN** the learner opens the Edit Card page of wetter-heute, clicks "Toggle favorite" of the green picture and of the yellow picture, and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence still has both pictures, the yellow one marked as favourite and the green one not

### Requirement: Speaker of a sentence

The speaker gender noted for reading a sentence aloud SHALL be kept when a vocabulary, a
sentence or grammar card is saved with its German sentence unchanged, and dropped when the German
sentence was changed. This applies to each example of a vocabulary card by itself. For a grammar card,
adding or removing a gap changes the German sentence.

#### Scenario: Changing the German sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card e5f6g7h8, whose chosen sentence is the German "Ich fahre mit dem Bus." translated as "Busszal megyek." in Hungarian, noted to be read aloud by a female speaker
- **WHEN** the learner changes the field "German sentence" to "Ich fahre mit der Bahn." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of e5f6g7h8 is the German "Ich fahre mit der Bahn." translated as "Busszal megyek." in Hungarian
- **AND** no speaker gender is noted for it any more

#### Scenario: Unchanged German sentence keeps its speaker

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card e5f6g7h8, whose chosen sentence is the German "Ich fahre mit dem Bus." translated as "Busszal megyek." in Hungarian, noted to be read aloud by a female speaker
- **WHEN** the learner changes the field "Hungarian translation" to "Busszal utazom." and clicks "Update"
- **THEN** the sentence of e5f6g7h8 is still noted to be read aloud by a female speaker

#### Scenario: A grammar sentence keeps its speaker until its German sentence changes

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-hint-edit-card, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian, noted to be read aloud by a male speaker
- **WHEN** the learner changes the field "Hint in German" to "sein / der" and clicks "Update"
- **THEN** the sentence of grammar-hint-edit-card is still noted to be read aloud by a male speaker
- **WHEN** the learner selects "müde" in the field "German sentence", clicks "Add Gap from Selection" and clicks "Update"
- **THEN** the sentence of grammar-hint-edit-card is the German "Heute [bin] ich [müde]."
- **AND** no speaker gender is noted for it any more

#### Scenario: An example of a vocabulary card keeps its speaker until its German sentence changes

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card mutter-anya for "Mutter" (Hungarian "anya") with two examples: the chosen "Ich bin Mutter." (Hungarian "Anya vagyok."), noted to be read aloud by a female speaker, and "Ich bin Vater." (Hungarian "Apa vagyok."), noted to be read aloud by a male speaker
- **WHEN** the learner opens the Edit Card page of mutter-anya and clicks "Update" without a change
- **THEN** the message "Card updated successfully" is shown
- **AND** both examples still have their speakers
- **WHEN** the learner changes the Hungarian translation of the first example to "Én anya vagyok.", selects the radio button of the second example and clicks "Update"
- **THEN** both examples still have their speakers
- **WHEN** the learner changes the first "Example in German" to "Ich gehe einkaufen." and clicks "Update"
- **THEN** no speaker gender is noted for "Ich gehe einkaufen."
- **AND** "Ich bin Vater." is still noted to be read aloud by a male speaker

### Requirement: A sentence card keeps its German sentence

While the "German sentence" field is empty, "Update" SHALL save the sentence card exactly as it was
the last time that field was filled (as opened, when it has not been filled since): the saved card
keeps its German sentence, and changes made to any field while it is empty SHALL NOT be saved.
"Card updated successfully" is still shown (but see "Update again after a save").

#### Scenario: Emptying the German sentence keeps the last version that had one

- **GIVEN** a signed-in learner on the Edit Card page of the sentence card e5f6g7h8, whose sentence is the German "Ich fahre mit dem Bus." translated as "Busszal megyek." in Hungarian
- **WHEN** the learner empties the field "German sentence", changes the field "Hungarian translation" to "Busszal utazom." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of e5f6g7h8 is still the German "Ich fahre mit dem Bus." translated as "Busszal megyek." in Hungarian

### Requirement: Fields of a simple card

For a simple card the page SHALL show, in this order, four text fields holding the card's current
content: a single-line field labelled and named "Category", a single-line field labelled and named
"Topic", a multi-line field labelled "Front (Markdown)" and named "Front text", and a multi-line field
labelled "Back (Markdown)" and named "Back text". A category or topic the card does not have shows
an empty field. The learner can change every field.

#### Scenario: Editing a simple card

- **GIVEN** a signed-in learner with the JSON source "CKAD Edit" (identifier ckad-edit, card type Simple) holding the simple card ckad-pods-edit from page 1, with the front "What is a **Pod**?", the back "The smallest deployable unit.", the topic "Pods" and the category "Workloads"
- **WHEN** the learner opens the Edit Card page of ckad-pods-edit
- **THEN** the heading reads "Simple"
- **AND** the field "Front text" shows "What is a **Pod**?"
- **AND** the field "Back text" shows "The smallest deployable unit."
- **AND** the field "Topic" shows "Pods"
- **AND** the field "Category" shows "Workloads"
- **AND** the front preview shows "What is a Pod?"
- **WHEN** the learner changes the field "Back text" to "A Pod is the smallest deployable unit in Kubernetes.", the field "Topic" to "Core Concepts" and the field "Category" to "Kubernetes Basics", and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** ckad-pods-edit has the front "What is a **Pod**?", the back "A Pod is the smallest deployable unit in Kubernetes.", the topic "Core Concepts" and the category "Kubernetes Basics"
- **WHEN** the learner clears the fields "Topic" and "Category" and clicks "Update"
- **THEN** ckad-pods-edit has no topic and no category

#### Scenario: A simple card without category and topic

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) holding the simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", without topic or category
- **WHEN** the learner opens the Edit Card page of ckad-pod
- **THEN** the fields "Category" and "Topic" are empty
- **AND** the field "Front text" shows "What is a Pod?"

### Requirement: Live preview of a simple card

Below the fields of a simple card the page SHALL show a section headed "Preview" holding the front
(named "Front preview"), a dividing line, and the back (named "Back preview"), each formatted as the
flashcard formats it while studying (see card-study "Formatted card text"). It SHALL follow the
"Front text" and "Back text" fields as the learner types, before saving. An empty field shows an
empty preview.

#### Scenario: The preview follows the typed text

- **GIVEN** a signed-in learner on the Edit Card page of the simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit."
- **WHEN** the learner changes the field "Back text" to "A Pod:" followed by an empty line and the list items "holds containers" and "shares network"
- **THEN** the back preview shows "A Pod:" and a list with the items "holds containers" and "shares network"
- **AND** ckad-pod still has the back "The smallest deployable unit."

#### Scenario: Bold text in the front preview

- **GIVEN** a signed-in learner on the Edit Card page of the simple card ckad-pod with the front "What is a Pod?"
- **WHEN** the learner changes the field "Front text" to "What is a **Service**?"
- **THEN** the front preview shows "What is a Service?" with "Service" in bold

### Requirement: Saving a simple card

"Update" SHALL save, for a simple card, the front and back exactly as typed, and the category and
topic with spaces at their start and end removed. A category or topic that is empty, or holds only
spaces, SHALL be removed from the card, so the flashcard no longer shows it.

#### Scenario: Category and topic are saved without surrounding spaces

- **GIVEN** a signed-in learner on the Edit Card page of the simple card ckad-pod with the front "What is a Pod?", the back "The smallest deployable unit.", the topic "Pods" and the category "Workloads"
- **WHEN** the learner changes the field "Topic" to "  Core Concepts  " and the field "Category" to "   " and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** ckad-pod has the topic "Core Concepts" and no category

### Requirement: A simple card keeps its front and back

While the "Front text" or the "Back text" field is empty, "Update" SHALL save the simple card exactly
as it was the last time both fields were filled (as opened, when they have not both been filled
since): the saved card keeps its front and back, and changes made to any field while one of them is
empty SHALL NOT be saved. "Card updated successfully" is still shown (but see "Update again after
a save").

#### Scenario: Emptying the back keeps the last version that had both

- **GIVEN** a signed-in learner on the Edit Card page of the simple card ckad-pod with the front "What is a Pod?", the back "The smallest deployable unit." and the topic "Pods"
- **WHEN** the learner empties the field "Back text", changes the field "Topic" to "Workloads" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** ckad-pod still has the back "The smallest deployable unit." and the topic "Pods"

### Requirement: Update again after a save

The first "Update" after opening the page SHALL save the card as shown, even when nothing was
changed. After a successful save, clicking "Update" again SHALL save nothing and show no message
until a field or a favourite mark is changed, or a picture is added, while the card can be saved (its
required fields filled).

#### Scenario: Update again without a change saves nothing

- **GIVEN** a signed-in learner on the Edit Card page of the simple card ckad-pod with the back "The smallest deployable unit.", who changed the field "Back text" to "The smallest unit you can deploy." and clicked "Update", which showed "Card updated successfully"
- **WHEN** the learner clicks "Update" again without changing any field
- **THEN** no "Card updated successfully" message is shown for this click
- **WHEN** the learner changes the field "Back text" to "The smallest deployable unit." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** ckad-pod has the back "The smallest deployable unit."

#### Scenario: A changed favourite mark can be saved again

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card abfahren-elindulni, whose only picture is not marked as favourite, who has just clicked "Update", which showed "Card updated successfully"
- **WHEN** that message is gone and the learner clicks "Toggle favorite" and then "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the picture is a favourite

### Requirement: Fields of a grammar card

For a grammar card the page SHALL show, in order: the first German sentence, gaps in brackets
(multi-line, labelled "German Sentence", named "German sentence"), its Hungarian translation
(multi-line, labelled "Hungarian Translation", named "Hungarian translation"), the hint
(single-line, labelled "Hint (German)", named "Hint in German"), "Add Gap from Selection", the gaps
and the preview. A missing part shows an empty field. Every field can be changed.

#### Scenario: Grammar card editing shows the complete sentence and its gaps

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding the grammar card grammar-edit-card from page 1, whose chosen sentence is the German "Der Hund [läuft] schnell." translated as "A kutya gyorsan fut." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-edit-card
- **THEN** the heading reads "Grammar"
- **AND** the field "German sentence" shows "Der Hund [läuft] schnell."
- **AND** the field "Hungarian translation" shows "A kutya gyorsan fut."
- **AND** the preview shows "Der Hund _____ schnell."

#### Scenario: Grammar card editing displays the existing hint

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-hint-edit-card from page 7, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-hint-edit-card
- **THEN** the field "Hint in German" shows "sein"

#### Scenario: A grammar card without a hint shows an empty hint field

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-no-hint-edit-card from page 8, without a hint, whose chosen sentence is the German "Der Hund läuft durch den [Park]." translated as "A kutya átfut a parkon." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-no-hint-edit-card
- **THEN** the field "Hint in German" is empty
- **AND** the field "German sentence" shows "Der Hund läuft durch den [Park]."

### Requirement: Gaps of a grammar card

Under the heading "Gaps" the page SHALL list, in order, the gaps of the sentence as it currently
reads in the "German sentence" field, following it as the learner types. Each shows its words, is
named "Gap: " followed by them, and has "Remove gap", which removes that gap's brackets in the
field, keeping its words and the other gaps. Without gaps the page SHALL show instead: Select text
in the sentence above and click "Add Gap from Selection" to create gaps.

#### Scenario: Grammar card editing allows removing gaps

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-remove-gap-card from page 3, whose chosen sentence is the German "Wir [gehen] ins Kino." translated as "Moziba megyünk." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-remove-gap-card
- **THEN** the preview shows "Wir _____ ins Kino."
- **AND** the gaps list shows one gap, "gehen"
- **WHEN** the learner clicks "Remove gap"
- **THEN** the preview shows "Wir gehen ins Kino."
- **AND** the field "German sentence" shows "Wir gehen ins Kino."
- **AND** the text 'Select text in the sentence above and click "Add Gap from Selection" to create gaps.' is shown
- **AND** grammar-remove-gap-card still has the German sentence "Wir [gehen] ins Kino."

#### Scenario: Removing one of several gaps keeps the others

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card perfekt-zwei, whose chosen sentence is the German "Ich [habe] gestern Pizza [gegessen]."
- **THEN** the gaps list shows, in order, "habe" and "gegessen"
- **WHEN** the learner clicks "Remove gap" of the gap "gegessen"
- **THEN** the field "German sentence" shows "Ich [habe] gestern Pizza gegessen."
- **AND** the gaps list shows only "habe"

#### Scenario: The gaps follow the typed sentence

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card ohne-luecke, whose chosen sentence is the German "Ich wohne in Berlin."
- **THEN** the text 'Select text in the sentence above and click "Add Gap from Selection" to create gaps.' is shown
- **WHEN** the learner changes the field "German sentence" to "Ich [wohne] in [Berlin]."
- **THEN** the gaps list shows, in order, "wohne" and "Berlin"

### Requirement: Adding a gap from a selection

"Add Gap from Selection" SHALL enclose the words the learner has selected in the "German sentence"
field in square brackets, so they become a new gap, leaving the rest of the sentence as it was. It
SHALL do nothing when nothing is selected, when the selection holds only spaces, or when the
selection includes a square bracket. Adding a gap changes only the page until "Update" is clicked.

#### Scenario: Grammar card editing allows adding gaps from selection

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-add-gap-card from page 2, whose chosen sentence is the German "Sie trinkt Kaffee." translated as "Ő kávét iszik." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-add-gap-card, selects "trinkt" in the field "German sentence" and clicks "Add Gap from Selection"
- **THEN** the preview shows "Sie ______ Kaffee."
- **AND** the field "German sentence" shows "Sie [trinkt] Kaffee."
- **AND** the gaps list shows one gap, "trinkt"

#### Scenario: Adding a gap without a selection does nothing

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-add-gap-card, whose chosen sentence is the German "Sie trinkt Kaffee."
- **WHEN** the learner places the cursor after "Sie" in the field "German sentence" without selecting anything and clicks "Add Gap from Selection"
- **THEN** the field "German sentence" still shows "Sie trinkt Kaffee."
- **AND** the preview shows "Sie trinkt Kaffee."

#### Scenario: A selection of only spaces or with a bracket is not turned into a gap

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-remove-gap-card, whose chosen sentence is the German "Wir [gehen] ins Kino."
- **WHEN** the learner selects the space between "ins" and "Kino." and clicks "Add Gap from Selection"
- **THEN** the field "German sentence" still shows "Wir [gehen] ins Kino."
- **WHEN** the learner selects "[gehen] ins" and clicks "Add Gap from Selection"
- **THEN** the field "German sentence" still shows "Wir [gehen] ins Kino."
- **AND** the gaps list shows one gap, "gehen"

### Requirement: Preview of a grammar sentence

Under the heading "Preview (with gaps)" the page SHALL show the German sentence as it currently
reads in the "German sentence" field, with each gap replaced by one underscore per character of the
gap's words (so "läuft" becomes "_____") and the rest of the sentence as written. A pair of square
brackets with nothing between them is not a gap and is shown as written. The preview SHALL follow
the field as the learner types and as gaps are added or removed, before saving.

#### Scenario: The preview follows the typed sentence

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-edit-card, whose chosen sentence is the German "Der Hund [läuft] schnell."
- **WHEN** the learner changes the field "German sentence" to "Der [Hund] läuft [sehr schnell]."
- **THEN** the preview shows "Der ____ läuft ____________."
- **AND** grammar-edit-card still has the German sentence "Der Hund [läuft] schnell."

#### Scenario: Empty brackets are shown as written

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-edit-card
- **WHEN** the learner changes the field "German sentence" to "Der Hund [] schnell."
- **THEN** the preview shows "Der Hund [] schnell."
- **AND** the text 'Select text in the sentence above and click "Add Gap from Selection" to create gaps.' is shown

### Requirement: Saving a grammar card

"Update" SHALL save, for a grammar card, the German sentence with its gaps and the Hungarian
translation exactly as shown (an empty translation removes it), and the hint without spaces at its
start and end; an empty or blank hint SHALL be removed. Saving SHALL keep the grammar topic and the
recorded audio. The card holds one sentence: only the sentence shown is kept, with no other
translation, and it becomes the one shown while studying, even when it was not chosen before.

#### Scenario: Grammar card editing saves gaps

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-save-card from page 4, whose chosen sentence is the German "Das Kind spielt im Garten." translated as "A gyerek a kertben játszik." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-save-card, selects "spielt" in the field "German sentence", clicks "Add Gap from Selection", changes the field "Hungarian translation" to "A gyerek éppen a kertben játszik." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of grammar-save-card is the German "Das Kind [spielt] im Garten." translated as "A gyerek éppen a kertben játszik." in Hungarian

#### Scenario: Grammar card editing saves an edited hint

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-hint-edit-card from page 7, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-hint-edit-card, changes the field "Hint in German" to "sein / der" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** grammar-hint-edit-card has the hint "sein / der"

#### Scenario: Grammar card editing allows adding a hint to a card without one

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-no-hint-edit-card from page 8, without a hint, whose chosen sentence is the German "Der Hund läuft durch den [Park]." translated as "A kutya átfut a parkon." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-no-hint-edit-card, types "der Park" into the field "Hint in German" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** grammar-no-hint-edit-card has the hint "der Park"

#### Scenario: The hint is saved without surrounding spaces, and an empty hint is removed

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-hint-edit-card with the hint "sein"
- **WHEN** the learner changes the field "Hint in German" to "  sein / haben  " and clicks "Update"
- **THEN** grammar-hint-edit-card has the hint "sein / haben"
- **WHEN** the learner changes the field "Hint in German" to "   " and clicks "Update"
- **THEN** grammar-hint-edit-card has no hint
- **AND** while studying, its flashcard shows nothing named "Hint"

#### Scenario: Saving keeps the grammar topic and the learning progress

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the ready grammar card grammar-topic-card with the grammar topic "Präsens", in the review state with 4 repetitions and due in 2 days, whose chosen sentence is the German "Ich [gehe] nach Hause." translated as "Hazamegyek." in Hungarian
- **WHEN** the learner opens its Edit Card page, changes the field "Hungarian translation" to "Megyek haza." and clicks "Update"
- **THEN** the sentence of grammar-topic-card is the German "Ich [gehe] nach Hause." translated as "Megyek haza." in Hungarian
- **AND** it still has the grammar topic "Präsens"
- **AND** it is still ready to study, in the review state with 4 repetitions and due in 2 days

#### Scenario: Saving makes the grammar sentence the chosen one

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding only the ready grammar card json-grammar, due now, with the German sentence "Wir [lernen] Deutsch." translated as "Németül tanulunk." in Hungarian, that is not chosen
- **WHEN** the learner opens the Edit Card page of json-grammar and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard's "Hungarian translation" reads "Németül tanulunk."
- **AND** the flashcard shows "Wir" and "Deutsch." with one gap between them

### Requirement: A grammar card keeps its German sentence

While the "German sentence" field is empty, "Update" SHALL save the grammar card exactly as it was
the last time that field was filled (as opened, when it has not been filled since): the saved card
keeps its German sentence, and changes made to any field while it is empty SHALL NOT be saved.
"Card updated successfully" is still shown (but see "Update again after a save").

#### Scenario: Emptying the German sentence keeps the last version that had one

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-hint-edit-card, with the hint "sein", whose sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner empties the field "German sentence", changes the field "Hint in German" to "haben" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of grammar-hint-edit-card is still the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **AND** it still has the hint "sein"
