# Spec Delta

## MODIFIED Requirements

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
