# Spec Delta

## MODIFIED Requirements

### Requirement: Saving with Update

Changes on the page SHALL NOT change the card until the learner clicks "Update" or new pictures are
saved (see `card-images`). "Update" saves the card's content as shown (for a vocabulary card also its
chosen example and favourite marks; for other kinds as their own requirements say) and then shows
"Card updated successfully". Saving SHALL keep the card's source, pictures, readiness, learning
state, repetitions, due date and learning history. Leaving without "Update" discards the changes.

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
