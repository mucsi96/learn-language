# Spec Delta

## MODIFIED Requirements

### Requirement: Page viewer of an image collection

"Pages" in the actions menu of an image collection SHALL open its page viewer at the last visited page, or at page 1,
under the source's name as main heading. Above the page it SHALL show, in this order: "Card type" if the source has it
(see `page-card-extraction`), "Previous page", the number field "Page", "Next page", the link "View all cards" reading
"Cards", "Delete image" if there is one, and "Capture photo" for grammar (see `photo-grammar`), but neither "Document"
nor "Add PDF document".

#### Scenario: Controls of a page with an image

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png" (page 1)
- **WHEN** the learner clicks "Actions for Arbeitsblatt" on the Sources page and chooses "Pages"
- **THEN** the main heading is "Arbeitsblatt", the field "Page" shows 1 and the browser tab title is "1 / arbeitsblatt | Learn language"
- **AND** "Previous page", "Page", "Next page", "View all cards" and "Delete image" are shown in this order
- **AND** neither "Document" nor "Add PDF document" is shown

#### Scenario: Controls of a page without an image

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner chooses "Pages" in the actions menu of "Arbeitsblatt"
- **THEN** the field "Page" shows 1, and "View all cards" is shown but no "Delete image"

#### Scenario: The last visited page is remembered

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), last visited at page 1
- **WHEN** the learner chooses "Pages" in the actions menu of "Arbeitsblatt", clicks "Next page", opens the Sources page again and chooses "Pages" in the actions menu of "Arbeitsblatt"
- **THEN** the picture "zwei.png" is shown and the field "Page" shows 2

#### Scenario: Controls of an image collection with several card types

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Speech) with the only page image "eins.png" (page 1), last visited at page 1
- **WHEN** the learner chooses "Pages" in the actions menu of "Arbeitsblatt"
- **THEN** "Card type", "Previous page", "Page", "Next page", "View all cards" and "Delete image" are shown in this order
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" is shown, and "Card type" is still shown before "Previous page"

#### Scenario: The choice of a card type on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Speech) with the page image "eins.png" of 2000 by 3000 pixels (page 1)
- **WHEN** the learner opens page 1 of arbeitsblatt
- **THEN** "Card type" is entirely within the screen width and the screen does not scroll sideways

#### Scenario: Controls of an image collection with grammar cards

- **GIVEN** a signed-in learner with the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) with the only page image "eins.png" (page 1), last visited at page 1
- **WHEN** the learner chooses "Pages" in the actions menu of "Grammar A1"
- **THEN** "Previous page", "Page", "Next page", "View all cards", "Delete image" and "Capture photo for grammar cards" are shown in this order
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" and "Capture photo for grammar cards" are shown, but no "Delete image"
