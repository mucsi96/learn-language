## ADDED Requirements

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

"Update" SHALL save, for a sentence card, the German sentence and its Hungarian and English
translations as shown, keeping the sentence's pictures (with their favourite marks) and the card's
recorded audio. The saved sentence SHALL be the one the card shows while studying, even when it was
not chosen before. A sentence card holds one sentence: saving keeps only the sentence shown. The
page does not show a Swiss German translation of the sentence, and saving SHALL remove the one the
sentence had.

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

### Requirement: Speaker of a sentence

The speaker gender noted for reading a sentence aloud SHALL be kept when a sentence card is saved
with its German sentence unchanged, and dropped when the German sentence was changed.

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

### Requirement: A sentence card keeps its German sentence

While the "German sentence" field is empty, "Update" SHALL save the sentence card exactly as it was
the last time that field was filled (as opened, when it has not been filled since): the saved card
keeps its German sentence, and changes made to any field while it is empty SHALL NOT be saved.
"Card updated successfully" is still shown, except when "Update" was already clicked successfully
and nothing was changed since while the card could be saved (see "Saving with Update").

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
empty SHALL NOT be saved. "Card updated successfully" is still shown, except when "Update" was already
clicked successfully and nothing was changed since while the card could be saved (see "Saving with
Update").

#### Scenario: Emptying the back keeps the last version that had both

- **GIVEN** a signed-in learner on the Edit Card page of the simple card ckad-pod with the front "What is a Pod?", the back "The smallest deployable unit." and the topic "Pods"
- **WHEN** the learner empties the field "Back text", changes the field "Topic" to "Workloads" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** ckad-pod still has the back "The smallest deployable unit." and the topic "Pods"

## MODIFIED Requirements

### Requirement: Saving with Update

Changes on the page SHALL NOT change the card until the learner clicks "Update", which saves the
card's content as shown (a vocabulary card's word, translations, word type, gender, forms, examples
and chosen example; sentence and simple cards as their own requirements say) and then shows "Card
updated successfully". Saving SHALL keep the card's source, pictures, readiness, learning state,
repetitions, due date and learning history. Leaving without "Update" discards the changes.
The first "Update" after opening the page SHALL save the card as shown even when nothing was
changed. After a successful save, clicking "Update" again SHALL save nothing and show no message
until a field is changed again while the card can be saved (its required fields filled, as the
"keeps" requirements of each card type say).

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

#### Scenario: Update again without a change saves nothing

- **GIVEN** a signed-in learner on the Edit Card page of the simple card ckad-pod with the back "The smallest deployable unit.", who changed the field "Back text" to "The smallest unit you can deploy." and clicked "Update", which showed "Card updated successfully"
- **WHEN** the learner clicks "Update" again without changing any field
- **THEN** no "Card updated successfully" message is shown for this click
- **WHEN** the learner changes the field "Back text" to "The smallest deployable unit." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** ckad-pod has the back "The smallest deployable unit."
