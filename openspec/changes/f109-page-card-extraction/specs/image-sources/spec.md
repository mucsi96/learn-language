# Spec Delta

## MODIFIED Requirements

### Requirement: Page viewer of an image collection

"Pages" in the actions menu of an image collection SHALL open its page viewer at the last visited page, or at page 1. It
SHALL show the source's name as its main heading and, above the page, in this order: "Card type" when the source has it
(see `page-card-extraction`), "Previous page", the number field "Page", "Next page", the link "View all cards" with the
visible text "Cards" and, only with an image, the button "Delete image". It SHALL offer neither "Document" nor "Add PDF
document".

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

### Requirement: Showing a page image

The region "Page content" SHALL show the whole picture in its colours, across the available width and in its own
proportions, and nothing else but the areas selected on it (see `page-card-extraction`). A photo taken sideways SHALL be shown upright. On a phone-sized screen neither the picture
nor the controls nor the drop zone SHALL make the screen scroll sideways. While the picture is loading, the indicator
"Loading page" is shown.

#### Scenario: A picture in its proportions

- **GIVEN** a signed-in learner on a screen of 1280 by 720 pixels, with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png" of 800 by 1200 pixels, whose upper half is red and whose lower half is blue
- **WHEN** the learner opens page 1 of arbeitsblatt
- **THEN** the region "Page content" is 1.5 times as high as it is wide, its upper half red and its lower half blue

#### Scenario: A photo taken sideways

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "foto.jpg", a phone photo stored as 1200 by 800 pixels with the note that it has to be turned by 90 degrees
- **WHEN** the learner opens page 1 of arbeitsblatt
- **THEN** the picture is shown upright, and the region "Page content" is 1.5 times as high as it is wide

#### Scenario: Page images on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png" of 2000 by 3000 pixels (page 1)
- **WHEN** the learner opens page 1 of arbeitsblatt
- **THEN** the screen does not scroll sideways, and the picture, "Previous page", the field "Page", "Next page", "View all cards" and "Delete image" are entirely within the screen width
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" is entirely within the screen width and the screen does not scroll sideways

#### Scenario: A picture takes a while

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), and the product answering slowly
- **WHEN** the learner clicks "Next page"
- **THEN** the indicator "Loading page" is shown, and neither the picture "eins.png" nor the drop zone
- **WHEN** the page has been loaded
- **THEN** the picture "zwei.png" is shown and the indicator is gone
