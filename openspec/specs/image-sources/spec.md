# image-sources Specification

## Purpose

Learning sources made of page images: adding and editing an image collection, adding pictures as its pages in the page viewer, reading and deleting them, which files are accepted, and who may change them.

## Requirements

### Requirement: Adding an image collection

Once "Image Collection" is chosen as the source type, the "Add Source" dialog SHALL show under "Content" the text "Images
will be added from the page view after creating the source." It SHALL offer neither a place to choose a PDF nor "Start
Page" nor "Practice typing the answer". The new source SHALL have no page images, start at page 1 and have typing
practice turned off.

#### Scenario: Can create an image source

- **GIVEN** a signed-in learner on the Sources page without a source named "Test Image Source"
- **WHEN** the learner clicks "Add Source", enters the name "Test Image Source" and chooses the card type "Vocabulary" and the source type "Image Collection"
- **THEN** the text "Images will be added from the page view after creating the source." is shown
- **AND** no field "Start Page", no text "PDF files only" and no "Practice typing the answer" is shown
- **WHEN** the learner chooses the language level "A1 - Beginner" and the format type "Word list with examples" and clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Test Image Source" with the level "A1" without reloading
- **AND** the product remembers an image collection with the identifier test-image-source, the name "Test Image Source", the start page 1, the card types Vocabulary only, the format type word list with examples and typing practice turned off
- **AND** test-image-source has no page images

#### Scenario: A PDF chosen before is not added

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Arbeitsblatt", the source type "PDF Document", the file "test-file.pdf", the card type "Speech" and the level "A1 - Beginner"
- **WHEN** the learner chooses the source type "Image Collection" instead and clicks "Create"
- **THEN** the product remembers the image collection arbeitsblatt, which has neither a PDF nor a page image

### Requirement: Card types and format of an image collection

An image collection SHALL take any combination of card types. With Vocabulary among them it SHALL remember the format
type the learner chose; without Vocabulary but with Speech or Grammar it SHALL be remembered as flowing text, and no
"Format Type" SHALL be offered. A new one with only Simple has no format type.

#### Scenario: Can create a speech source with image collection

- **GIVEN** a signed-in learner on the Sources page without a source named "Test Speech Source"
- **WHEN** the learner clicks "Add Source", enters the name "Test Speech Source" and chooses the card type "Speech", the language level "A1 - Beginner" and the source type "Image Collection"
- **THEN** no "Format Type" choice is shown
- **WHEN** the learner clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Test Speech Source"
- **AND** the product remembers the image collection test-speech-source with the card types Speech only and the format type flowing text

#### Scenario: Can create a grammar source with image collection

- **GIVEN** a signed-in learner on the Sources page without a source named "Test Grammar Source"
- **WHEN** the learner clicks "Add Source", enters the name "Test Grammar Source" and chooses the card type "Grammar", the language level "A1 - Beginner" and the source type "Image Collection"
- **THEN** no "Format Type" choice is shown
- **WHEN** the learner clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Test Grammar Source"
- **AND** the product remembers the image collection test-grammar-source with the card types Grammar only and the format type flowing text

#### Scenario: Can create a source with multiple card types

- **GIVEN** a signed-in learner on the Sources page without a source named "Test Multi Type Source"
- **WHEN** the learner clicks "Add Source", enters the name "Test Multi Type Source" and chooses the card types "Vocabulary" and "Grammar", the language level "A1 - Beginner", the source type "Image Collection" and the format type "Word list with examples", and clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Test Multi Type Source"
- **AND** the product remembers the image collection test-multi-type-source with the card types Vocabulary and Grammar, in that order, and the format type word list with examples

#### Scenario: Can create a source with simple card type

- **GIVEN** a signed-in learner on the Sources page without a source named "Test Simple Source"
- **WHEN** the learner clicks "Add Source", enters the name "Test Simple Source" and chooses the card type "Simple", the language level "A1 - Beginner" and the source type "Image Collection", and clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Test Simple Source"
- **AND** the product remembers the image collection test-simple-source with the card types Simple only and without a format type

### Requirement: Required fields of an image collection

Besides what every source needs, adding an image collection SHALL need a format type when "Vocabulary" is among its card
types, and no file.

#### Scenario: The format type is needed for vocabulary

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Arbeitsblatt", the source type "Image Collection", the card type "Vocabulary" and the level "A1 - Beginner"
- **THEN** the "Create" button is disabled
- **WHEN** the learner chooses the format type "Flowing text"
- **THEN** the "Create" button is enabled

### Requirement: Editing an image collection

For an image collection the "Edit Source" dialog SHALL show "Image Collection" as the "Source Type", not changeable, the
"Format Type" and the text under "Content" as when adding, and neither "Start Page" nor "Practice typing the answer".
"Update" SHALL be disabled while a needed format type is missing. Saving SHALL keep the page images and the last visited
page.

#### Scenario: The source type is disabled during edit

- **GIVEN** a signed-in learner with the image collection "Edit Image Source" (identifier edit-image-source, level A1, card type Vocabulary, format type flowing text)
- **WHEN** the learner clicks "Actions for Edit Image Source" and chooses "Edit"
- **THEN** the "Edit Source" dialog is shown
- **AND** "Source Type" shows "Image Collection" and cannot be changed, and "Format Type" shows "Flowing text"
- **AND** the text "Images will be added from the page view after creating the source." is shown, and neither "Start Page" nor "Practice typing the answer"

#### Scenario: Adding vocabulary needs a format type

- **GIVEN** a signed-in learner with the image collection "Notizen" (identifier notizen, card type Simple) without a format type
- **WHEN** the learner opens "Edit" for "Notizen" and also chooses the card type "Vocabulary"
- **THEN** "Format Type" is shown with nothing chosen and the "Update" button is disabled
- **WHEN** the learner chooses the format type "Word list with examples"
- **THEN** the "Update" button is enabled

#### Scenario: Saving changes keeps the pages

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), last visited at page 2
- **WHEN** the learner opens "Edit" for "Arbeitsblatt", changes the name to "Arbeitsblatt neu" and clicks "Update"
- **THEN** "Pages" in the actions menu of "Arbeitsblatt neu" opens page 2, showing the picture "zwei.png"
- **AND** page 1 still shows the picture "eins.png"

### Requirement: Adding an image collection under a taken identifier

When an image collection is added whose identifier already belongs to another source (see "Adding a source under a taken
identifier" in `source-management`), its format type SHALL replace that source's too, it SHALL start at page 1, and the
page shown last is forgotten. Cards and page images the source has SHALL be kept.

#### Scenario: A JSON source becomes an image collection

- **GIVEN** a signed-in learner with the JSON source "Arbeitsblatt" (identifier arbeitsblatt) holding the vocabulary card lernen-tanulni
- **WHEN** the learner adds a source named "arbeitsblatt" with the source type "Image Collection", the card type "Vocabulary", the format type "Flowing text" and the level "A1 - Beginner"
- **THEN** the Sources page lists exactly one source with the identifier arbeitsblatt, which still holds the card lernen-tanulni
- **AND** "Pages" in its actions menu opens page 1 with the region "Image upload dropzone"

#### Scenario: An image collection is added again

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), last visited at page 2
- **WHEN** the learner adds a source named "Arbeitsblatt" with the source type "Image Collection", the card type "Speech" and the level "A2 - Elementary"
- **THEN** "Pages" in the actions menu of "Arbeitsblatt" opens page 1, showing the picture "eins.png"
- **AND** page 2 shows the picture "zwei.png"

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

### Requirement: Turning the pages of an image collection

"Previous page" SHALL be disabled on page 1. "Next page" SHALL never be disabled, so that the learner can go on to an
empty page after the last image. The field "Page" and the address SHALL open any page from 1 on, with or without an
image; a number below 1 or an emptied field SHALL open page 1. Every page opened SHALL be remembered as the last visited
one.

#### Scenario: Going on after the last image

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the only page image "eins.png" (page 1)
- **THEN** "Previous page" is disabled and "Next page" is not
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" is shown, the field "Page" shows 2, and neither "Previous page" nor "Next page" is disabled
- **WHEN** the learner clicks "Previous page"
- **THEN** the picture "eins.png" is shown and the field "Page" shows 1

#### Scenario: Going to a page by its number

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2)
- **WHEN** the learner enters 7 in "Page" and presses Enter
- **THEN** the region "Image upload dropzone" is shown and the address names the page 7
- **WHEN** the learner enters 2 in "Page" and presses Enter
- **THEN** the picture "zwei.png" is shown
- **WHEN** the learner enters 0 in "Page" and presses Enter
- **THEN** the picture "eins.png" is shown and the field "Page" shows 1

### Requirement: Drop zone on a page without an image

A page without an image SHALL show, instead of the region "Page content", a region named "Image upload dropzone" with the
text "Drag and drop an image here or browse" and the hint "PNG, JPG, JPEG, GIF, WEBP". A page with an image SHALL NOT
show it.

#### Scenario: Image source shows empty dropzone initially

- **GIVEN** a signed-in learner with the image collection "Empty Image Source" (identifier empty-image-source, level A1, card type Vocabulary, format type flowing text) without page images
- **WHEN** the learner opens page 1 of empty-image-source by its address
- **THEN** the region "Image upload dropzone" is shown with the texts "Drag and drop an image here or browse" and "PNG, JPG, JPEG, GIF, WEBP"
- **AND** no region "Page content" is shown

### Requirement: Adding a page image

The learner SHALL add an image to the source by dropping it on the drop zone or by picking it with "browse", which can
also be used with the keyboard. Images are added one at a time: when several files are dropped together, only the first
is added. The product SHALL remember the image's file name and page number.

#### Scenario: Can upload image to image source from page view

- **GIVEN** a signed-in learner with the image collection "Upload Image Source" (identifier upload-image-source, level A1, card type Vocabulary, format type flowing text) without page images
- **WHEN** the learner opens page 1 of upload-image-source by its address
- **THEN** the text "Drag and drop an image here or browse" is shown
- **WHEN** the learner picks the file "test-image.png" with "browse"
- **THEN** the region "Page content" is shown with the picture, without reloading the page, and no drop zone
- **AND** upload-image-source has exactly one page image, "test-image.png" as page 1

#### Scenario: Dropping an image

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner drops the files "eins.png" and "zwei.png" together, in this order, on the drop zone
- **THEN** the picture "eins.png" is shown
- **AND** arbeitsblatt has exactly one page image, "eins.png" as page 1

### Requirement: Page number of an added image

An added image SHALL become the page after the last page that has an image, or page 1 when there is none, whichever empty
page it was added on. The viewer SHALL then show that page.

#### Scenario: Adding page after page

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the only page image "eins.png" (page 1)
- **WHEN** the learner clicks "Next page" and picks the file "zwei.png" with "browse"
- **THEN** the picture "zwei.png" is shown and the field "Page" shows 2

#### Scenario: Adding on an empty page further on

- **GIVEN** a signed-in learner on page 7 of the image collection "Arbeitsblatt" (identifier arbeitsblatt), which is empty, with the page images "eins.png" (page 1) and "zwei.png" (page 2)
- **WHEN** the learner picks the file "drei.png" with "browse"
- **THEN** the picture "drei.png" is shown, the field "Page" shows 3 and the address names the page 3
- **AND** page 7 is still empty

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

### Requirement: Accepted image files

Only files whose name ends in ".png", ".jpg", ".jpeg", ".gif" or ".webp", in upper or lower case, SHALL be accepted. For
any other file the drop zone SHALL show "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" and add nothing; the
message goes away when an accepted file is chosen. Asking to add another file without the page viewer SHALL be refused as
invalid.

#### Scenario: Every accepted kind is shown

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner adds "a.png", "b.jpg", "c.jpeg", "d.gif" and "E.WEBP", clicking "Next page" after each
- **THEN** pages 1 to 5 of arbeitsblatt show these five pictures, in this order

#### Scenario: Another kind of file is rejected

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner drops the file "notes.txt" on the drop zone
- **THEN** the message "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" is shown and arbeitsblatt has no page images
- **WHEN** the learner drops the file "eins.png" on the drop zone
- **THEN** the picture "eins.png" is shown and the message is gone

#### Scenario: Adding another kind of file without the page viewer

- **GIVEN** a signed-in learner allowed to create decks, with the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** a request from the app's own site asks to add the file "Wortliste.pdf" to arbeitsblatt
- **THEN** the request is refused as invalid and arbeitsblatt has neither a PDF nor a page image

### Requirement: While an image is being added

While an image is being uploaded, the page viewer SHALL show an indicator named "Uploading", and the drop zone SHALL NOT
offer to add another one.

#### Scenario: The upload takes a while

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images, and the product answering slowly
- **WHEN** the learner picks the file "eins.png" with "browse"
- **THEN** the indicator "Uploading" is shown and the text "Drag and drop an image here or browse" is not
- **WHEN** the upload has finished
- **THEN** the picture "eins.png" is shown and the indicator is gone

### Requirement: Images that cannot be added

A page image may be up to 10 MB. When an upload fails, the drop zone SHALL show "Upload failed", and the app SHALL show
its notification beginning with "An error occurred." (see `app-shell`). The source's page images SHALL stay as they were,
and the learner can try again.

#### Scenario: A failed upload can be tried again

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner picks the file "eins.png" with "browse" and the upload fails with the reason "Service unavailable"
- **THEN** the drop zone shows "Upload failed" and "Drag and drop an image here or browse", and a notification shows "An error occurred." followed by "Service unavailable"
- **AND** arbeitsblatt has no page images
- **WHEN** the learner picks the file "eins.png" again and the upload succeeds
- **THEN** the picture "eins.png" is shown and "Upload failed" is not

#### Scenario: An image that is too large

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner picks the file "gross.png" of 11 MB with "browse"
- **THEN** the drop zone shows "Upload failed" and a notification beginning with "An error occurred." is shown
- **AND** arbeitsblatt has no page images

#### Scenario: A photo of several megabytes

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner picks the file "foto.jpg" of 9 MB with "browse"
- **THEN** the picture "foto.jpg" is shown

### Requirement: Page images with the same file name

Page images SHALL be independent of each other, also when they have the same file name, in one source or in several:
adding or deleting one SHALL NOT change another.

#### Scenario: Two screenshots with the same name

- **GIVEN** a signed-in learner on page 2, which is empty, of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "image.png" (page 1), which is red
- **WHEN** the learner picks another file "image.png", which is blue, with "browse"
- **THEN** page 2 shows the blue picture and page 1 still the red one
- **WHEN** the learner clicks "Delete image" on page 2 and then "Previous page"
- **THEN** the red picture is shown

#### Scenario: The same name in another source

- **GIVEN** a signed-in learner with the image collections "Arbeitsblatt" (identifier arbeitsblatt) with the page image "image.png" (page 1), which is red, and "Lesetext" (identifier lesetext) without page images
- **WHEN** the learner adds another file "image.png", which is blue, on page 1 of lesetext
- **THEN** page 1 of lesetext shows the blue picture and page 1 of arbeitsblatt still the red one

### Requirement: Deleting a page image

"Delete image" SHALL delete the picture of the page shown for good, without asking for confirmation, and show the drop
zone on that page. The other page images SHALL keep their page numbers, and the cards of the source SHALL stay as they
are.

#### Scenario: Can delete image from image source

- **GIVEN** a signed-in learner on page 1 of the image collection "Delete Image Source" (identifier delete-image-source, level A1, card type Vocabulary, format type flowing text) with the only page image "test-image.png" (page 1)
- **THEN** the region "Page content" is shown
- **WHEN** the learner clicks "Delete image"
- **THEN** the region "Image upload dropzone" is shown without reloading the page, and neither a confirmation nor "Delete image"
- **AND** delete-image-source has no page images

#### Scenario: Other pages keep their numbers

- **GIVEN** a signed-in learner on page 2 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png", "zwei.png" and "drei.png" (pages 1 to 3), holding the vocabulary card lernen-tanulni from page 2
- **WHEN** the learner clicks "Delete image"
- **THEN** the region "Image upload dropzone" is shown and the field "Page" shows 2
- **AND** page 1 still shows "eins.png", page 3 still shows "drei.png", and arbeitsblatt still holds the card lernen-tanulni
- **WHEN** the learner picks the file "vier.png" with "browse" on page 2
- **THEN** the picture "vier.png" is shown and the field "Page" shows 4

#### Scenario: Replacing the last picture

- **GIVEN** a signed-in learner on page 2 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2)
- **WHEN** the learner clicks "Delete image" and picks the file "besser.png" with "browse"
- **THEN** the picture "besser.png" is shown, not "zwei.png", and the field "Page" shows 2
- **WHEN** the learner reloads the page
- **THEN** the picture "besser.png" is shown again

### Requirement: A page image that cannot be deleted

When deleting a page image fails, the app SHALL show its notification beginning with "An error occurred." (see
`app-shell`), and the picture SHALL stay. Asking to delete the image of a page without one, or of a source that does not
exist, SHALL be refused as not found.

#### Scenario: A failed deletion keeps the picture

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png"
- **WHEN** the learner clicks "Delete image" and deleting fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the picture "eins.png" is still shown

#### Scenario: Nothing to delete

- **GIVEN** a signed-in learner allowed to create decks, with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the only page image "eins.png" (page 1), and without a source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to delete the image of page 2 of arbeitsblatt and that of page 1 of no-such-source
- **THEN** both requests are refused as not found and arbeitsblatt still has "eins.png"

### Requirement: Files that are not readable pictures

Whether an accepted file can be read as a picture SHALL NOT be checked when it is added. A page whose file cannot be read
SHALL show no picture, and the app its notification beginning with "An error occurred." (see `app-shell`). "Delete image"
and the controls for turning pages SHALL stay usable there.

#### Scenario: A text file with the name of a picture

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images
- **WHEN** the learner picks the file "kaputt.png", which holds only the text "no picture", with "browse"
- **THEN** a notification beginning with "An error occurred." is shown and no picture
- **WHEN** the learner clicks "Delete image"
- **THEN** the region "Image upload dropzone" is shown and arbeitsblatt has no page images

### Requirement: How long page images are kept

Page images SHALL be kept until the learner deletes them or their source. The removal of unused pictures of cards when
the service starts (see `media-retention`) SHALL NOT affect them. Deleting an image collection SHALL remove its page
images with it, so that a new source with the same identifier starts without any.

#### Scenario: Page images survive a start of the service

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png" (page 1), and the JSON source "Goethe A1" holding the vocabulary card hund for "Hund"
- **WHEN** the service starts again and the learner opens page 1 of arbeitsblatt
- **THEN** the picture "eins.png" is shown

#### Scenario: A deleted source takes its pages with it

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png" (page 1) and without cards
- **WHEN** the learner deletes "Arbeitsblatt" on the Sources page, confirming with "Yes", adds a new image collection named "Arbeitsblatt" with the card type "Speech" and the level "A1 - Beginner" and chooses "Pages" in its actions menu
- **THEN** page 1 shows the region "Image upload dropzone"

### Requirement: Who may change page images

Adding and deleting page images SHALL require a signed-in learner allowed to create decks; anyone else is refused as
forbidden. An image can be added only to an existing image collection: for a source of another type the request is refused
as invalid, and for one that does not exist as not found. When refused, nothing is added or deleted.

#### Scenario: Changing page images requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the only page image "eins.png" (page 1)
- **WHEN** requests from the app's own site ask to add the image "zwei.png" to arbeitsblatt and to delete the image of its page 1
- **THEN** both requests are refused as forbidden
- **AND** arbeitsblatt still has exactly one page image, "eins.png" as page 1

#### Scenario: Only image collections take images

- **GIVEN** a signed-in learner allowed to create decks, with the PDF source "Goethe A1" (identifier goethe-a1) with one PDF and the JSON source "CKAD Prep" (identifier ckad-prep), and without a source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to add the image "eins.png" to goethe-a1 and to ckad-prep
- **THEN** both requests are refused as invalid, goethe-a1 still has exactly one PDF, and neither source has a page image
- **WHEN** a request from the app's own site asks to add the image "eins.png" to no-such-source
- **THEN** the request is refused as not found
