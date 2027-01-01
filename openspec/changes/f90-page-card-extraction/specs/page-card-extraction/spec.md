# Spec Delta

## ADDED Requirements

### Requirement: Choosing the card type on a page

When a source that offers selecting has several card types, each of its pages SHALL show the choice "Card type", listing
exactly the source's card types in the order of "Card types of a source" in `source-management`. Nothing SHALL be chosen
at first. Only "Vocabulary" can be chosen; the others SHALL be listed as unavailable. Choosing SHALL ask no AI model. A
source with a single card type SHALL NOT show the choice and needs none.

#### Scenario: The source's card types are listed

- **GIVEN** a signed-in learner with the PDF source "Alles A1" (identifier alles-a1, card types Vocabulary, Speech, Grammar and Simple), and the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), each last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Alles A1"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner opens the choice "Card type"
- **THEN** it offers exactly "Vocabulary", "Speech", "Grammar" and "Simple", in this order, of which only "Vocabulary" is available
- **WHEN** the learner opens page 9 of multi-a1 and opens the choice "Card type"
- **THEN** it offers exactly "Vocabulary" and "Grammar", in this order

#### Scenario: Sources with a single card type do not show the choice

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the region "Page content" is shown and no choice "Card type"
- **WHEN** the learner drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** "Confirm selection" is shown and available

### Requirement: Confirming needs a card type

While areas are selected and the source's choice "Card type" is shown without a chosen type, "Confirm selection" SHALL
be unavailable and the text "Select a card type first" SHALL be shown beside it. "Cancel selection" and "Remove
selection" SHALL stay available. Once a type is chosen, the text SHALL be gone and the areas selected before can be
confirmed.

#### Scenario: Sources with several card types require choosing one

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, and the PDF source "Multi A1" (identifier multi-a1, start page 9, level A1, card types Vocabulary and Grammar, format type word list with forms and examples) without cards, last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Multi A1"
- **THEN** the choice "Card type" is shown
- **WHEN** the learner drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** "Confirm selection" is shown with the number 1 and is unavailable, and the text "Select a card type first" is shown
- **WHEN** the learner chooses "Vocabulary" as "Card type"
- **THEN** "Confirm selection" is available, "Selected area 1" is still shown and the text "Select a card type first" is not
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** the choice "Card type" shows "Vocabulary" and is unavailable
- **AND** "aber" has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Cancelling without a card type

- **GIVEN** a signed-in learner on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), without a chosen card type, with "Selected area 1" around "aber"
- **WHEN** the learner clicks "Cancel selection"
- **THEN** no region "Selected area 1", no "Confirm selection" and no text "Select a card type first" is shown

#### Scenario: Confirming on a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), without a chosen card type, with "Selected area 1" around "aber", which was selected in a window 1400 pixels wide
- **THEN** "Card type" is entirely within the screen width and the page does not scroll sideways
- **WHEN** the learner scrolls to the end of the page
- **THEN** "Confirm selection", "Cancel selection" and the text "Select a card type first" are within the screen

### Requirement: The card type is locked while areas are confirmed

From clicking "Confirm selection" on, the choice "Card type" SHALL be unavailable on all pages of the source, also while
the words are being found and after cards were created from them. It SHALL be available again, still showing the chosen
type, as soon as the source has no confirmed area left, such as after "Cancel selection" or a failure. Areas that are
only remembered (see "Remembered areas on later visits") SHALL NOT lock it.

#### Scenario: Locked while the words are being found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, which takes a while to answer, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), with "Vocabulary" chosen as "Card type" and "Selected area 1" around "aber"
- **THEN** the choice "Card type" is available
- **WHEN** the learner clicks "Confirm selection"
- **THEN** the indicator "Loading regions" is shown, and "Card type" shows "Vocabulary" and is unavailable
- **WHEN** the learner clicks "Next page"
- **THEN** "Card type" shows "Vocabulary" and is unavailable on page 10 too

#### Scenario: Cancelling the selection unlocks it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), who has chosen "Vocabulary" as "Card type" and confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner selects an area around "der Absender" and clicks "Cancel selection"
- **THEN** no region "Extracted region" is shown, and "Card type" shows "Vocabulary" and is available

#### Scenario: A failure unlocks it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), with "Vocabulary" chosen as "Card type", "Selected area 1" around "aber" and no confirmed area
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, and "Card type" shows "Vocabulary" and is available

#### Scenario: Still locked after creating cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar) without cards, who has chosen "Vocabulary" as "Card type" and confirmed an area in which "aber" was found, without examples, and translated as "de"
- **WHEN** the learner clicks "Create 1 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close"
- **THEN** multi-a1 holds exactly one card, the vocabulary card aber-de, and "Card type" is unavailable
- **WHEN** the learner reloads the page
- **THEN** one region "Extracted region" is shown, and "Card type" is available and shows none of the card types

### Requirement: The chosen card type is kept

The chosen card type SHALL be kept on all pages and PDFs of the source, and also when the learner leaves the page viewer
without reloading the app and comes back. Each source SHALL have its own. Reloading the app SHALL forget it.

#### Scenario: Turning pages keeps the chosen card type

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, and the PDF source "Selection Test" (identifier selection-test, card types Vocabulary and Grammar) in no source group, holding only the vocabulary card aber-de for "aber", translated as "de", whose page 1 is 600 points wide and 800 high and has, one below the other, "aber", "abfahren", "Abfahrt", "Absender", "Achtung" and "Adresse", and whose page 2 is 800 points wide and 800 high and has "ankommen" and below it "Ankunft"
- **WHEN** the learner opens page 1 of selection-test, chooses "Vocabulary" as "Card type", selects the area from "aber" to "Adresse", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren", "Abfahrt", "Absender", "Achtung" and "Adresse" and translates them as "de", "elindulni", "indulás", "feladó", "figyelem" and "cím"
- **THEN** the button "Create 5 Cards" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** "ankommen" is shown and "Card type" shows "Vocabulary"
- **WHEN** the learner selects the area from "ankommen" to "Ankunft", clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "Ankunft" and translates them as "megérkezni" and "érkezés"
- **THEN** the button "Create 7 Cards" is shown, and "ankommen" has the description "Card does not exist"
- **AND** the region "Extracted region" begins to the left of and above "ankommen" and ends to the right of it

#### Scenario: Another PDF of the source

- **GIVEN** a signed-in learner on page 1 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch, card types Vocabulary and Grammar) with the PDFs "Teil 1.pdf" and "Teil 2.pdf", with "Vocabulary" chosen as "Card type" and no area selected
- **WHEN** the learner chooses "Teil 2.pdf" as "Document"
- **THEN** "Card type" shows "Vocabulary"

#### Scenario: Each source has its own card type

- **GIVEN** a signed-in learner with the PDF sources "Multi A1" (identifier multi-a1) and "Multi A2" (identifier multi-a2), both with the card types Vocabulary and Grammar, on a page of multi-a1 with "Vocabulary" chosen as "Card type"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Multi A2"
- **THEN** "Card type" shows none of the card types
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Multi A1"
- **THEN** "Card type" shows "Vocabulary"

#### Scenario: Reloading forgets the card type

- **GIVEN** a signed-in learner on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), with "Vocabulary" chosen as "Card type"
- **WHEN** the learner reloads the page
- **THEN** "Card type" shows none of the card types

### Requirement: A source that gets further card types

When a source whose only card type is Vocabulary gets further ones while it has selected or confirmed areas,
"Vocabulary" SHALL count as chosen, so that the learner can go on with these areas.

#### Scenario: Another card type is added after words were found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, who has confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Goethe A1", adds the card type "Grammar", clicks "Update" and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** "Card type" shows "Vocabulary" and is unavailable
- **AND** "aber" has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Another card type is added while an area is selected

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" around "aber" and no confirmed area
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Goethe A1", adds the card type "Grammar", clicks "Update" and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** "Card type" shows "Vocabulary" and is available, and "Confirm selection" is available

## MODIFIED Requirements

### Requirement: Selecting an area of a page

On a page of a PDF source that offers selecting (see "Sources that offer selecting"), dragging with the mouse from a
place without text SHALL select the rectangle between the start and the end of the drag. A dashed rectangle SHALL
follow the pointer while dragging. The selected area SHALL be outlined as a region named "Selected area <number>" that
shows its number. The page's text stays readable.

#### Scenario: Dragging selects an area

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), on page 9, which has "aber" at the top left and "Vor der Abfahrt rufe ich an." further down on the right
- **WHEN** the learner presses the mouse button just above and left of "aber" and moves the pointer to just below and right of "Vor der Abfahrt rufe ich an."
- **THEN** a dashed rectangle spans from the start to the pointer
- **WHEN** the learner releases the mouse button
- **THEN** the region "Selected area 1" is shown with the number 1 and encloses "aber" and "Vor der Abfahrt rufe ich an."
- **AND** both texts are still shown, and no AI model has been asked

#### Scenario: Dragging upwards

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner drags from just below and right of "Vor der Abfahrt rufe ich an." to just above and left of "aber"
- **THEN** the region "Selected area 1" encloses both texts

### Requirement: Sources that offer selecting

Selecting SHALL be offered only for sources whose card types include Vocabulary, alone or among others. On the pages of
other sources dragging SHALL select nothing, and no choice "Card type" SHALL be shown.

#### Scenario: A source for sentences

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown

#### Scenario: Several card types with Vocabulary

- **GIVEN** a signed-in learner on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), which has the texts "aber" and, further down on the right, "Vor der Abfahrt rufe ich an."
- **WHEN** the learner, without having chosen a card type, drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** the region "Selected area 1" is shown around both texts

#### Scenario: Several card types without Vocabulary

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card types Speech and Grammar), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **THEN** no choice "Card type" is shown
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown
