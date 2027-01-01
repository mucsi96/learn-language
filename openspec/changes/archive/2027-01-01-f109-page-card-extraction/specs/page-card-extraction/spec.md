# Spec Delta

## ADDED Requirements

### Requirement: Page images follow the rules for the pages of a PDF

Unless a requirement says otherwise for page images, whatever this capability says about the pages of a PDF source SHALL
apply to those of an image collection (see `image-sources`) too, for words, sentences and sentences with gaps alike:
selecting, the card type, asking the models and their failures, whose cards count, "Create N Cards", the created cards
and remembered areas. What is said there about a PDF holds for the page image.

#### Scenario: Words of a page image become cards

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Chips Image Source" (identifier chips-image-source, level A1, card type Vocabulary, format type flowing text) without cards and page images
- **WHEN** the learner opens page 1 of chips-image-source, picks the file "menschen-a1-1-9.png" with "browse" and drags over a part of the picture
- **THEN** the region "Selected area 1" is shown there, and "Confirm selection" with the number 1 and "Cancel selection"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied", without examples, and translates them as "hallani" and "dal"
- **THEN** one region "Extracted region" is shown where the area was, and the button "Create 2 Cards"
- **AND** "gpt-5.6-sol" was asked once to find words, for flowing text and learners at the level A1
- **WHEN** the learner clicks "Create 2 Cards", and "gpt-5.6-sol" finds no duplicates, answers that "hören" is a verb and "das Lied" a neuter noun and gives every translation it is asked for
- **THEN** the dialog "Creating Cards" shows "2 / 2" and the button "Close"
- **AND** chips-image-source holds exactly two cards, horen-hallani and lied-dal, both from page 1 and waiting in review
- **WHEN** the learner clicks "Close"
- **THEN** no button whose name begins with "Create" is shown

#### Scenario: Sentences of a page image become cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Dialoge" (identifier dialoge, card type Speech) without cards, with the page image "eins.png"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** the button "Create 2 Cards" is shown
- **WHEN** the learner clicks "Create 2 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** dialoge holds exactly two sentence cards, 5b5c1de9333fd9b6 for "Hören Sie." and d1a5463f2d36ff61 for "Wie heißt das Lied?", both from page 1 and waiting in review

#### Scenario: Sentences with gaps of a page image become cards

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Grammar) without cards, with the page image "eins.png"
- **WHEN** the learner chooses "Grammar" as "Card type", selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "Das [ist] Paco."
- **THEN** "Card type" shows "Grammar" and is unavailable, and the button "Create 1 Cards" is shown
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** arbeitsblatt holds exactly one card, the grammar card 2e0cf999eb6089b8 for "Das [ist] Paco." with the grammar topic "Verbs", from page 1 and waiting in review

#### Scenario: Finding words on a page image fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification shows "An error occurred." followed by "Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** the picture is shown without a region "Extracted region" and without a button whose name begins with "Create"

#### Scenario: Scrolling a page image with a finger

- **GIVEN** a signed-in learner on a touch screen of 390 by 500 pixels, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png" of 2000 by 3000 pixels, at the top of the page
- **WHEN** the learner drags upwards with a finger by 200 pixels, starting on the picture
- **THEN** the page is scrolled down and no region "Selected area 1" is shown

### Requirement: Selecting on a page image

On a page image a drag SHALL be able to start anywhere on the picture, also on printed text, as the picture has no text
of its own. The picture itself SHALL NOT be dragged along. Selected, confirmed and remembered areas SHALL stay around the
same part of the picture, whatever its size on the screen.

#### Scenario: The window gets narrower

- **GIVEN** a signed-in learner on a screen of 1400 by 900 pixels, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png" of 800 by 1200 pixels, whose upper half is red and whose lower half is blue
- **WHEN** the learner drags from a quarter of the picture's width and height to half of both
- **THEN** the region "Selected area 1" begins at a quarter of the width and height of the region "Page content" and ends at half of both, give or take 2 pixels
- **WHEN** the window becomes 900 pixels wide
- **THEN** "Selected area 1" still begins at a quarter of the width and height of the region "Page content" and ends at half of both, give or take 2 pixels

#### Scenario: Releasing outside the picture

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png"
- **WHEN** the learner starts a drag 100 pixels below the upper edge of the picture and releases the mouse button above the picture, at the height of "Next page" and 200 pixels further to the right
- **THEN** the region "Selected area 1" is shown and ends at the upper edge of the region "Page content"

### Requirement: What the models get of a page image

The models SHALL get exactly the selected parts of the page images, as shown on the page: in their colours, upright also
for a photo taken sideways, and as sharp as the image itself. This SHALL work for every accepted kind of image. Of an
animated image the first picture counts.

#### Scenario: Areas of several page images are one request

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page images "rot.png" (page 1), which is red, and "blau.png" (page 2), which is blue
- **WHEN** the learner selects an area on page 2, clicks "Previous page", selects an area on page 1 and clicks "Confirm selection"
- **THEN** "gpt-5.6-sol" is asked once to find words, with the blue picture before the red one
- **WHEN** "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **THEN** page 1 shows one region "Extracted region" and the button "Create 2 Cards"
- **WHEN** the learner clicks "Next page"
- **THEN** page 2 shows one region "Extracted region" and the button "Create 2 Cards"

#### Scenario: Only the selected part is read

- **GIVEN** a signed-in learner in a window 1280 pixels wide, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png" of 3200 by 4800 pixels, whose upper half is red and whose lower half is blue
- **WHEN** the learner drags from a quarter of the picture's width and height to three quarters of its width and 45 percent of its height, and clicks "Confirm selection"
- **THEN** the picture "gpt-5.6-sol" gets is entirely red, and 1600 pixels wide and 960 high, give or take 20 pixels

#### Scenario: A photo taken sideways is read upright

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "foto.jpg", a phone photo stored as 1200 by 800 pixels with the note that it has to be turned by 90 degrees, which is shown upright, its upper half red and its lower half blue
- **WHEN** the learner drags over the picture from a tenth of its width and 40 percent of its height to nine tenths of its width and 60 percent of its height, and clicks "Confirm selection"
- **THEN** the picture "gpt-5.6-sol" gets is wider than it is high, its upper half red and its lower half blue
- **AND** the region "Extracted region" is shown where the learner dragged

#### Scenario: Every accepted kind of image is read

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without cards, with the page images "a.png", "b.jpg", "c.jpeg", "d.gif" and "E.WEBP" (pages 1 to 5), each of them green
- **WHEN** the learner selects an area on each of the five pages and clicks "Confirm selection"
- **THEN** "gpt-5.6-sol" gets a green picture of each of the five areas
- **WHEN** it finds "hören" and translates it as "hallani"
- **THEN** the button "Create 1 Cards" is shown

### Requirement: What was found on a page image

A page image has no text that could be highlighted, be a link or offer "Remove". What was found in it SHALL show in the
number of "Create N Cards". Words and sentences that have a card, known words and words that could not be translated are
therefore not counted, by the same rules as for a PDF, and no notification is shown because of them.

#### Scenario: Only new words are counted

- **GIVEN** a signed-in learner with the known word "und", with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png", which holds only the vocabulary card horen-hallani for "hören", translated as "hallani"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection", "gpt-5.6-sol" finds "hören", "und", "das Lied" and "heißen", translates "hören" as "hallani" and "das Lied" as "dal", and refuses to translate "heißen"
- **THEN** the button "Create 1 Cards" and one region "Extracted region" are shown, and the region "Page content" has no link
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: Every word has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png", which holds only the vocabulary card horen-hallani for "hören", translated as "hallani"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and translates it as "hallani"
- **THEN** the indicator "Loading regions" is gone, one region "Extracted region" is shown and no button whose name begins with "Create"

#### Scenario: A possible duplicate is left out in the review

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png", which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and "abfahren", without examples, and translates them as "de" and "elindulni"
- **THEN** the button "Create 2 Cards" is shown
- **WHEN** the learner clicks "Create 2 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", the learner ticks "Skip new card abfahren-elindulni" and clicks "Continue (1 new, 1 skipped)", and "gpt-5.6-sol" gives every other answer it is asked for
- **THEN** arbeitsblatt holds exactly two cards, abfahren-elhagyni and aber-de

### Requirement: Page of a card from page images

As no text of a page image stands for a word or sentence, a card created from page images SHALL be from the page of the
first area of its request, in the order of their numbers, whichever page is shown when it is created.

#### Scenario: One request over two page images

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without cards, with the page images "eins.png" (page 1) and "zwei.png" (page 2)
- **WHEN** the learner selects an area on page 2 and then one on page 1, clicks "Confirm selection", and "gpt-5.6-sol" finds "hören" and "das Lied", without examples, and translates them as "hallani" and "dal"
- **AND** the learner clicks "Create 2 Cards" on page 1 and "gpt-5.6-sol" finds no duplicates and gives every other answer it is asked for
- **THEN** horen-hallani and lied-dal are both from page 2

#### Scenario: One request for each page image

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without cards, with the page images "eins.png" (page 1) and "zwei.png" (page 2), who has confirmed an area on page 1, in which "hören" was found, without examples, and translated as "hallani"
- **WHEN** the learner clicks "Next page", selects an area, clicks "Confirm selection", "gpt-5.6-sol" finds "das Lied", without examples, and translates it as "dal", and the learner clicks "Create 2 Cards" and "gpt-5.6-sol" finds no duplicates and gives every other answer it is asked for
- **THEN** horen-hallani is from page 1 and lied-dal from page 2

### Requirement: Pages without an image while selecting

On a page of an image collection without an image nothing can be selected. Like every page of the source it SHALL still
show "Card type", "Confirm selection", "Cancel selection", "Create N Cards" and the indicator "Loading regions" whenever
the other pages do. Adding a page image SHALL keep the areas on the other pages and what was found in them.

#### Scenario: Adding a page between two selections

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the only page image "eins.png" (page 1), with "Selected area 1" on it
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" is shown, and "Confirm selection" with the number 1 and "Cancel selection"
- **WHEN** the learner drags across the drop zone
- **THEN** "Confirm selection" still shows the number 1
- **WHEN** the learner picks the file "zwei.png" with "browse" and drags over a part of its picture
- **THEN** the region "Selected area 2" is shown and "Confirm selection" shows the number 2
- **WHEN** the learner clicks "Confirm selection"
- **THEN** "gpt-5.6-sol" is asked once to find words, with the area of "eins.png" before that of "zwei.png"

#### Scenario: Creating is offered on an empty page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without cards, with the only page image "eins.png" (page 1), who has confirmed an area in which "hören" was found and translated as "hallani"
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" and the button "Create 1 Cards" are shown
- **WHEN** the learner picks the file "zwei.png" with "browse"
- **THEN** the picture "zwei.png" is shown without a region "Extracted region", and the button "Create 1 Cards"

### Requirement: Remembered areas of a page image

Areas that became cards SHALL be remembered for the page image they were selected on, by the rules for a PDF, and be
outlined on it on later visits. They SHALL NOT be outlined on another page image, also when it has the same file name.

#### Scenario: The areas are outlined on later visits

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without cards, with two different page images that are both named "image.png" (pages 1 and 2), who has confirmed an area from a quarter of the width and height of the picture on page 1 to half of both, in which "hören" was found, without examples, and translated as "hallani"
- **WHEN** the learner clicks "Create 1 Cards", "gpt-5.6-sol" finds no duplicates and gives every other answer it is asked for, and the learner clicks "Close" and reloads the page
- **THEN** page 1 shows exactly one region "Extracted region", from a quarter of the width and height of the region "Page content" to half of both, give or take 2 pixels
- **AND** no button whose name begins with "Create" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** page 2 shows its picture without a region "Extracted region"

#### Scenario: Areas of two page images

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without cards, with the page images "eins.png" (page 1) and "zwei.png" (page 2), who has confirmed one area on each page together, in which "hören" was found, without examples, and translated as "hallani"
- **WHEN** the learner clicks "Create 1 Cards" on page 2, "gpt-5.6-sol" finds no duplicates and gives every other answer it is asked for, and the learner clicks "Close" and reloads the page
- **THEN** page 2 shows exactly one region "Extracted region"
- **WHEN** the learner clicks "Previous page"
- **THEN** page 1 shows exactly one region "Extracted region"

### Requirement: Deleting a page image forgets its areas

"Delete image" SHALL remove the selected, confirmed and remembered areas on that page image for good. Words and sentences
found only in its areas SHALL no longer count as found; those of a request that also has an area on another page image
SHALL stay. Areas on other page images stay, and the selected ones among them are numbered from 1 again. Cards already
created SHALL stay. When deleting fails, all areas are kept.

#### Scenario: A new picture on the same page has no areas

- **GIVEN** a signed-in learner on page 2 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page images "eins.png" (page 1) and "zwei.png" (page 2), each with one remembered area, holding the vocabulary card lied-dal for "das Lied", translated as "dal", from page 2
- **THEN** one region "Extracted region" is shown
- **WHEN** the learner clicks "Delete image" and picks the file "besser.png" with "browse"
- **THEN** page 2 shows the picture "besser.png" without a region "Extracted region"
- **WHEN** the learner reloads the page
- **THEN** page 2 shows the picture "besser.png" without a region "Extracted region"
- **WHEN** the learner clicks "Previous page"
- **THEN** page 1 shows one region "Extracted region", and arbeitsblatt still holds the card lied-dal

#### Scenario: Selected areas on the deleted picture

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page images "eins.png" (page 1) and "zwei.png" (page 2), with "Selected area 1" on page 1 and "Selected area 2" on page 2
- **WHEN** the learner clicks "Delete image"
- **THEN** the region "Image upload dropzone" is shown, and "Confirm selection" shows the number 1
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Selected area 1" is shown and no region "Selected area 2"

#### Scenario: Words found on the deleted picture

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Speech) without cards, with the page images "eins.png" (page 1) and "zwei.png" (page 2), who has chosen "Vocabulary" as "Card type" and confirmed an area on page 1, in which "hören" was found and translated as "hallani", and then one on page 2, in which "das Lied" was found and translated as "dal"
- **THEN** the button "Create 2 Cards" is shown
- **WHEN** the learner clicks "Delete image" on page 2
- **THEN** the region "Image upload dropzone" and the button "Create 1 Cards" are shown
- **WHEN** the learner clicks "Previous page" and "Delete image"
- **THEN** no button whose name begins with "Create" is shown, and "Card type" shows "Vocabulary" and is available

#### Scenario: Words found in areas of two pictures

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without cards, with the page images "eins.png" (page 1) and "zwei.png" (page 2), who has confirmed one area on each page together, in which "hören" and "das Lied" were found and translated as "hallani" and "dal"
- **WHEN** the learner clicks "Delete image" on page 2
- **THEN** the button "Create 2 Cards" is still shown
- **WHEN** the learner clicks "Previous page"
- **THEN** page 1 shows one region "Extracted region"

#### Scenario: Deleting fails

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png", with one remembered area and "Selected area 1" beside it
- **WHEN** the learner clicks "Delete image" and deleting fails with the reason "Service unavailable"
- **THEN** the picture "eins.png" is still shown with one region "Extracted region" and the region "Selected area 1"
- **WHEN** the learner reloads the page
- **THEN** one region "Extracted region" is shown

### Requirement: Areas of a page image that is gone

An area SHALL only ever be read from the page image it was selected on. When that image was deleted meanwhile, for
example in another browser tab, finding words or sentences in the area SHALL fail as not found without asking a model,
also when another image has taken its page.

#### Scenario: The picture was replaced in another tab

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the only page image "eins.png", with "Selected area 1" on it, and since then "eins.png" was deleted in another browser tab and "besser.png" added as page 1
- **WHEN** the learner clicks "Confirm selection" in the first tab
- **THEN** a notification beginning with "An error occurred." is shown, no region "Extracted region" and no button whose name begins with "Create"
- **AND** the product remembers no AI call
- **WHEN** the learner reloads the page
- **THEN** the picture "besser.png" is shown without a region "Selected area 1" or "Extracted region"

### Requirement: Requests about areas of page images

Having words or sentences found in areas of page images, and having such areas remembered, SHALL require a signed-in
learner allowed to create decks; anyone else is refused as forbidden. For an area on a page without an image the request
SHALL be refused as not found, and as invalid for one that is empty, reaches beyond the picture as shown, or is on an
image that cannot be read. It is refused as a whole: no model is asked and no area remembered.

#### Scenario: Areas of page images require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of Extraction, no remembered AI calls, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png" (page 1) without remembered areas
- **WHEN** requests from the app's own site ask for the words in an area of page 1 of arbeitsblatt, and to remember this area
- **THEN** both requests are refused as forbidden, and the product remembers no AI call and no area for arbeitsblatt

#### Scenario: Areas of page images that make no sense

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of Extraction, no remembered AI calls, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) without remembered areas, with the page images "eins.png" of 800 by 1200 pixels (page 1) and "kaputt.png", which holds only the text "no picture" (page 2)
- **WHEN** requests from the app's own site ask for the words in an area of page 1 without width, in one of page 1 that reaches beyond the right edge, in one of page 2, and in an area of page 1 together with one without height
- **THEN** each of the four requests is refused as invalid
- **WHEN** a request from the app's own site asks for the words in an area of page 1 together with one of page 3
- **THEN** the request is refused as not found
- **WHEN** requests from the app's own site ask to remember the same areas
- **THEN** they are refused in the same way
- **AND** the product remembers no AI call and no area for arbeitsblatt

#### Scenario: The edges of a photo taken sideways

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "foto.jpg", a phone photo stored as 1200 by 800 pixels with the note that it has to be turned by 90 degrees, so that it is shown higher than wide
- **WHEN** the learner selects an area in the lowest tenth of the picture and clicks "Confirm selection"
- **THEN** one region "Extracted region" is shown there, and no notification beginning with "An error occurred."

## MODIFIED Requirements

### Requirement: Selecting an area of a page

On a page of a source that offers selecting (see "Sources that offer selecting"), dragging with the mouse from a place
without text SHALL select the rectangle between the start and the end of the drag. A dashed rectangle SHALL follow the
pointer while dragging. The selected area SHALL be outlined as a region named "Selected area <number>" that shows its
number. The page's text or picture stays readable.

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

Selecting SHALL be offered only for PDF sources and image collections (see `image-sources`) whose card types include
Vocabulary, Speech or Grammar, alone or among others. On the pages of other sources dragging SHALL select nothing, and
no choice "Card type" SHALL be shown.

#### Scenario: A source for sentences

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is available

#### Scenario: A source for grammar

- **GIVEN** a signed-in learner on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is available

#### Scenario: A source for simple cards

- **GIVEN** a signed-in learner on page 1 of the PDF source "Fragen" (identifier fragen, card type Simple), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown

#### Scenario: Several card types with Vocabulary

- **GIVEN** a signed-in learner on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), which has the texts "aber" and, further down on the right, "Vor der Abfahrt rufe ich an."
- **WHEN** the learner, without having chosen a card type, drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** the region "Selected area 1" is shown around both texts

#### Scenario: Several card types without Vocabulary

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card types Speech and Grammar), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is unavailable
- **WHEN** the learner chooses "Speech" as "Card type"
- **THEN** "Confirm selection" is available

#### Scenario: Several card types without Vocabulary and Speech

- **GIVEN** a signed-in learner on page 1 of the PDF source "Grammatik" (identifier grammatik, card types Grammar and Simple), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is unavailable
- **WHEN** the learner chooses "Grammar" as "Card type"
- **THEN** "Confirm selection" is available

#### Scenario: An image collection

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Grammar) with the page image "eins.png"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner drags from the middle of the picture 200 pixels to the right and 100 pixels down
- **THEN** the region "Selected area 1" is shown there, "Confirm selection" is unavailable and the text "Select a card type first" is shown
- **WHEN** the learner chooses "Vocabulary" as "Card type"
- **THEN** "Confirm selection" is available

#### Scenario: An image collection for simple cards

- **GIVEN** a signed-in learner on page 1 of the image collection "Notizen" (identifier notizen, card type Simple) with the page image "eins.png"
- **WHEN** the learner drags from the middle of the picture 200 pixels to the right and 100 pixels down
- **THEN** no region "Selected area 1", no button "Confirm selection" and no choice "Card type" is shown
