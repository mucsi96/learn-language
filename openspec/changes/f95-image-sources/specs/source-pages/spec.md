# Spec Delta

## MODIFIED Requirements

### Requirement: Page viewer controls

For a PDF source, the page viewer SHALL show the source's name as its main heading and, above the page, in this order:
"Previous page", a number field "Page" holding the number of the page shown, "Next page", a link named "View all cards"
with the visible text "Cards", and a button named "Add PDF document" with the visible text "Add PDF". Before them come
"Card type" (see `page-card-extraction`) and "Document", when the source has them. For image collections see
`image-sources`.

#### Scenario: Displays the current page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9) with one PDF of 29 pages, last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the main heading is "Goethe A1"
- **AND** the number field "Page" shows 9
- **AND** "Previous page", "Page", "Next page", "View all cards" and "Add PDF document" are shown in this order

#### Scenario: View all cards is offered as text

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the link "View all cards" is shown with the visible text "Cards"

#### Scenario: Add PDF is offered as text

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the button "Add PDF document" is shown with the visible text "Add PDF"

#### Scenario: Card type and document come first

- **GIVEN** a signed-in learner with the PDF source "Kursbuch" (identifier kursbuch, card types Vocabulary and Grammar) with the PDFs "Teil 1.pdf" and "Teil 2.pdf"
- **WHEN** the learner opens page 1 of kursbuch
- **THEN** "Card type", "Document", "Previous page", "Page", "Next page", "View all cards" and "Add PDF document" are shown in this order

#### Scenario: Card type and document on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the PDF source "Kursbuch" (identifier kursbuch, card types Vocabulary and Grammar) with the PDFs "Teil 1.pdf" and "Teil 2.pdf"
- **WHEN** the learner opens page 1 of kursbuch
- **THEN** the screen does not scroll sideways
- **AND** "Card type", "Document", "Previous page", the field "Page", "Next page", "View all cards" and "Add PDF document" are entirely within the screen width

### Requirement: Switching to a source without a PDF

Choosing an image collection in the switcher SHALL open its page viewer (see `image-sources`) at its last visited page,
or at page 1 when none has been visited yet. Choosing a JSON source SHALL open its JSON page (see `json-card-import`).
Choosing a source added by an e-book lookup, which has no pages, SHALL open the draft view of its Cards page (see
`card-management`).

#### Scenario: To a JSON source

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the JSON source "CKAD Prep" (identifier ckad-prep)
- **WHEN** the learner presses the button "Goethe A1" and chooses "CKAD Prep"
- **THEN** the browser tab title is "JSON / ckad-prep | Learn language"
- **AND** the button "Import JSON" is shown

#### Scenario: To the source of an e-book

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the source "Level Book" (identifier level-book) added by an e-book lookup, holding the draft card haus-haz and the card baum-fa that is ready to study
- **WHEN** the learner presses the button "Goethe A1" and chooses "Level Book"
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** in the "Readiness" filter only "DRAFT" is chosen, and the "Cards" table has exactly one row, with ID "haus-haz"

#### Scenario: To an image collection and back

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9, which has the text "die Abfahrt", and the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), last visited at page 2
- **WHEN** the learner opens page 9 of goethe-a1 by its address, presses the button "Goethe A1" and chooses "Arbeitsblatt"
- **THEN** the address names the source arbeitsblatt and the page 2
- **AND** the picture "zwei.png" is shown, the main heading is "Arbeitsblatt" and the header shows a button named "Arbeitsblatt"
- **WHEN** the learner presses the button "Arbeitsblatt" and chooses "Goethe A1"
- **THEN** the text "die Abfahrt" is shown and the field "Page" shows 9

#### Scenario: To an image collection that was never opened

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images, of which no page has been visited
- **WHEN** the learner presses the button "Goethe A1" and chooses "Arbeitsblatt"
- **THEN** the region "Image upload dropzone" is shown and the field "Page" shows 1
