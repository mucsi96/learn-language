# page-card-extraction Specification

## Purpose

Turning the words of a source's page into learning material: selecting areas of the page, having AI models find the words in them with their forms and examples, and showing on the page which words were found.

## Requirements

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

### Requirement: Drags that select nothing

A drag that starts on a piece of text, a drag of 5 pixels or less in width or height, and one whose rectangle overlaps
a selected area of the same page SHALL select nothing and leave the selected areas as they are. Areas at the same place
of different pages do not overlap.

#### Scenario: Drags without effect

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), without a selected area
- **WHEN** the learner drags from the middle of the text "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** no region "Selected area 1" is shown
- **WHEN** the learner drags from an empty place 100 pixels to the right and 4 pixels down
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown

#### Scenario: An overlapping area is not added

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" from "aber" to "Vor der Abfahrt rufe ich an."
- **WHEN** the learner drags from an empty place inside "Selected area 1" to just below and right of "Können Sie mir seine Adresse sagen?" further down
- **THEN** "Selected area 1" is unchanged and no region "Selected area 2" is shown

#### Scenario: The same place on another page

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" from "aber" to "Vor der Abfahrt rufe ich an.", and page 10 as large as page 9
- **WHEN** the learner clicks "Next page" and drags over the same place of page 10, starting where there is no text
- **THEN** the region "Selected area 2" is shown there and "Confirm selection" shows the number 2

### Requirement: Areas stay within the page

A selected area SHALL NOT reach beyond the page: a drag released outside it SHALL end at the page's edge. When the size
of the page on the screen changes, a selected area SHALL keep enclosing the same part of the page.

#### Scenario: Releasing outside the page

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner starts a drag just above and left of "aber" and releases the mouse button above the page, at the height of "Next page"
- **THEN** the region "Selected area 1" is shown and ends at the upper edge of the region "Page content"

#### Scenario: The window becomes narrower

- **GIVEN** a signed-in learner on a screen of 1400 by 900 pixels, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" from "aber" to "Vor der Abfahrt rufe ich an."
- **WHEN** the window becomes 900 pixels wide
- **THEN** "Selected area 1" still encloses "aber" and "Vor der Abfahrt rufe ich an."

### Requirement: Several areas before confirming

The learner SHALL be able to select any number of areas that do not overlap before confirming, also on several pages of
the source. They SHALL be numbered from 1 in the order of selecting, across all pages. While any page has a selected
area, every page of the source SHALL show at the bottom right of the screen, also while scrolled, the buttons "Confirm
selection", with the number of areas selected on all pages, and "Cancel selection".

#### Scenario: Multiple areas can be selected before confirmation

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), without a selected area
- **THEN** neither "Confirm selection" nor "Cancel selection" is shown
- **WHEN** the learner drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** "Confirm selection" is shown with the number 1, and "Cancel selection" is shown
- **WHEN** the learner drags from "der Absender" to "Können Sie mir seine Adresse sagen?" further down
- **THEN** the regions "Selected area 1" and "Selected area 2" are shown, "Confirm selection" shows the number 2 and "Cancel selection" is still shown
- **AND** no AI model has been asked

#### Scenario: The buttons stay in view

- **GIVEN** a signed-in learner on a screen of 1280 by 720 pixels, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with one selected area
- **WHEN** the learner scrolls down by 400 pixels
- **THEN** "Confirm selection" and "Cancel selection" are still within the screen

#### Scenario: Numbers continue on the next page

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft", with "Selected area 1" from "aber" to "Vor der Abfahrt rufe ich an."
- **WHEN** the learner clicks "Next page"
- **THEN** no selected area is shown on page 10, and "Confirm selection" with the number 1 and "Cancel selection" are shown
- **WHEN** the learner drags from "ankommen" to "die Ankunft"
- **THEN** the region "Selected area 2" with the number 2 is shown around them, no region "Selected area 1", and "Confirm selection" shows the number 2
- **AND** no AI model has been asked

### Requirement: Removing one area

Every selected area SHALL offer a button "Remove selection" that removes only this area. The areas selected after it
SHALL move up by one number, on whichever page they are. Removing the last one of the source hides "Confirm selection"
and "Cancel selection".

#### Scenario: Removing the first of two areas

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" around "aber" and "Selected area 2" around "der Absender"
- **WHEN** the learner clicks "Remove selection" of "Selected area 1"
- **THEN** only "Selected area 1" is shown, now around "der Absender", and "Confirm selection" shows the number 1
- **WHEN** the learner clicks "Remove selection" again
- **THEN** no selected area, no "Confirm selection" and no "Cancel selection" is shown

#### Scenario: Removing an area renumbers those on other pages

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft", with "Selected area 1" around "aber" on page 9 and "Selected area 2" around "ankommen" on page 10
- **WHEN** the learner enters 9 in "Page", presses Enter and clicks "Remove selection" of "Selected area 1"
- **THEN** no selected area is shown on page 9, and "Confirm selection" shows the number 1
- **WHEN** the learner clicks "Next page"
- **THEN** "Selected area 1" is shown around "ankommen"

### Requirement: Cancelling the selection

"Cancel selection" SHALL remove the selected areas of all pages of the source and, when words were found before, also
the confirmed areas and the highlighting of their words on all its pages. Only the areas that are remembered (see "Areas
that became cards are remembered") SHALL stay outlined.

#### Scenario: Cancel selection clears all areas

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has dragged from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** "Confirm selection" and "Cancel selection" are shown
- **WHEN** the learner clicks "Cancel selection"
- **THEN** neither "Confirm selection" nor "Cancel selection" nor the region "Selected area 1" is shown
- **AND** no AI model has been asked

#### Scenario: Cancelling also clears the words found before

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found
- **WHEN** the learner selects another area around "der Absender" and clicks "Cancel selection"
- **THEN** no region "Selected area 1" and no region "Extracted region" is shown
- **AND** "aber" is shown without the description "Card does not exist"

#### Scenario: Cancelling clears all pages

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft", who has confirmed an area of page 9 in which "aber" was found and then selected an area around "der Absender"
- **WHEN** the learner clicks "Next page", selects an area around "ankommen" and clicks "Cancel selection"
- **THEN** page 10 is shown without a selected area, "Confirm selection" or "Cancel selection"
- **WHEN** the learner clicks "Previous page"
- **THEN** page 9 is shown without a region "Selected area 1" or "Extracted region", and "aber" has no description "Card does not exist"

#### Scenario: Cancelling keeps the remembered areas

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close", selects an area around "der Absender" and clicks "Cancel selection"
- **THEN** no region "Selected area 1" is shown, and exactly one region "Extracted region", which encloses "aber" and "Vor der Abfahrt rufe ich an."
- **AND** "aber" is no link and has no description "Card exists"

### Requirement: Confirming finds the words

"Confirm selection" SHALL have the words in the selected areas of all pages of the source found by AI, all areas
together as one request, whichever page is shown. The models SHALL get exactly the selected parts of the pages as
pictures, as printed and in the order of their numbers, each from the page and PDF it was selected on. The areas SHALL
lose their numbers and buttons and stay outlined on their pages, each as a region named "Extracted region".

#### Scenario: Two areas are one request

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" from "aber" to "Vor der Abfahrt rufe ich an." and "Selected area 2" from "der Absender" to "Können Sie mir seine Adresse sagen?"
- **WHEN** the learner clicks "Confirm selection"
- **THEN** two regions "Extracted region" are shown where the areas were, and no "Selected area 1", "Confirm selection" or "Cancel selection"
- **AND** "gpt-5.6-sol" is asked once, with the picture of the first area before that of the second, and nothing of the page outside them

#### Scenario: The PDF shown is read

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne" at the same place, open at page 1 of "Teil 1.pdf" in one browser tab and then at page 1 of "Teil 2.pdf" in another
- **WHEN** the learner selects the text's place in the first tab and clicks "Confirm selection"
- **THEN** the picture "gpt-5.6-sol" gets shows "der Apfel"

#### Scenario: Areas of different pages are one request

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has the text "hören" on page 1 and "das Lied" on page 2
- **WHEN** the learner selects an area around "hören", clicks "Next page", selects an area around "das Lied", clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **THEN** "gpt-5.6-sol" was asked once to find words, with the picture of "hören" before that of "das Lied", and nothing of the pages outside the areas
- **AND** "das Lied" has the description "Card does not exist", and one region "Extracted region" is shown around it
- **WHEN** the learner clicks "Previous page"
- **THEN** "hören" has the description "Card does not exist", and one region "Extracted region" is shown around it

#### Scenario: The order of selecting counts, not that of the pages

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft", with "Selected area 1" around "ankommen" on page 10 and "Selected area 2" around "aber" on page 9
- **WHEN** the learner enters 11 in "Page", presses Enter and clicks "Confirm selection"
- **THEN** "gpt-5.6-sol" is asked once, with the picture of "ankommen" before that of "aber"
- **AND** page 11 shows no region "Extracted region"

#### Scenario: Areas of two PDFs of a source

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne" at the same place, on page 1 of "Teil 1.pdf"
- **WHEN** the learner selects an area around "der Apfel", chooses "Teil 2.pdf" as "Document", selects an area around "die Birne" and clicks "Confirm selection"
- **THEN** "gpt-5.6-sol" is asked once, with the picture of "der Apfel" before that of "die Birne"

### Requirement: While words are being found

While the models are being asked for the words or their translations, the page viewer SHALL show an indicator named
"Loading regions" on every page of the source. The page SHALL stay readable, and the learner can already turn pages,
and select and confirm further areas. The words of one request SHALL be highlighted all at once, when each has been
translated or has failed to be; those found meanwhile when the learner comes back to their page.

#### Scenario: The models take a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an." and clicks "Confirm selection"
- **THEN** the indicator "Loading regions" is shown and "aber" is still shown, without the description "Card does not exist"
- **WHEN** the learner drags around "der Absender"
- **THEN** the region "Selected area 1" is shown around it
- **WHEN** "gpt-5.6-sol" answers with the word "aber" and translates it as "de"
- **THEN** the indicator is gone, "aber" has the description "Card does not exist" and "Selected area 1" is still shown

#### Scenario: Turning the page while the models are being asked

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and then "Next page"
- **THEN** page 10 is shown with the indicator "Loading regions" and without a region "Extracted region"
- **WHEN** "gpt-5.6-sol" answers with the word "aber" and translates it as "de"
- **THEN** the indicator is gone
- **WHEN** the learner clicks "Previous page"
- **THEN** "aber" has the description "Card does not exist", one region "Extracted region" is shown, and "gpt-5.6-sol" was asked only once to find words

#### Scenario: A translation takes a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" and "abfahren", translates "abfahren" as "elindulni" and takes a while to translate "aber"
- **THEN** the indicator "Loading regions" is shown, and neither "aber" nor "abfahren" is highlighted
- **WHEN** "gpt-5.6-sol" translates "aber" as "de"
- **THEN** the indicator is gone, "abfahren" is a link with the description "Card exists" and "aber" has the description "Card does not exist"

### Requirement: Found words are highlighted

Each piece of text of the page that stands for a found word SHALL be highlighted and have, for assistive technology,
the description "Card does not exist", "Card exists", "Possible duplicate" or "Hungarian translation failed" (see "Words
that already have a card", "Possible duplicates" and "Words that cannot be translated"). A piece belongs to a confirmed
area when its upper left corner is inside it. Pieces outside these areas or standing for no found word SHALL look as
before.

#### Scenario: Drag to select words highlights matching words

- **GIVEN** a signed-in learner without cards, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has the pieces "aber", "Ab morgen muss ich arbeiten.", "abfahren", "Wir fahren um zwölf Uhr ab.", "die Abfahrt" and "Vor der Abfahrt rufe ich an.", and further down "der Absender"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber", "abfahren" and "die Abfahrt" are highlighted and each has the description "Card does not exist"
- **AND** "Ab morgen muss ich arbeiten.", "Vor der Abfahrt rufe ich an." and "der Absender" are not highlighted and have no such description

#### Scenario: A found word that is also printed elsewhere

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "aber" at the top and again at the bottom
- **WHEN** the learner selects an area around the upper "aber" only, clicks "Confirm selection" and "gpt-5.6-sol" finds "aber"
- **THEN** the upper "aber" is highlighted and the lower one is not

### Requirement: Which text stands for a found word

A piece SHALL stand for a found word when the word contains the piece's text, upper and lower case being the same. Of
the piece's text only the part before its first comma, slash, opening parenthesis or hyphen SHALL count, without the
spaces around it. When nothing is left, the piece stands for no word.

#### Scenario: Printed hints are ignored

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe B1" (identifier goethe-b1, card type Vocabulary) that has the pieces "das Angebot, -e", "Aufzug (Lift)", "ANKOMMEN" and "-e"
- **WHEN** the learner selects an area around all four, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Angebot", "der Aufzug" and "ankommen" and translates them as "ajánlat", "lift" and "megérkezni"
- **THEN** "das Angebot, -e", "Aufzug (Lift)" and "ANKOMMEN" are highlighted, each with its whole text and the description "Card does not exist"
- **AND** "-e" is not highlighted

### Requirement: A piece that stands for several words

A piece that stands for several found words SHALL be highlighted as a button. Clicking it SHALL list those words, one
with a card as a link to it, each with its description. Words that give the same card identifier, or are the same
without a translation, are listed once. The button SHALL have the description "Card exists" when all its words have a
card, else "Hungarian translation failed" when one was not translated, else "Possible duplicate" when one is that, else
"Card does not exist".

#### Scenario: One piece, two words

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren", "abfahren" and "der Zug" and translates them as "menni", "elindulni" and "vonat"
- **THEN** "fahren" is shown as a button
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" and "abfahren" are listed, each with the description "Card does not exist"

#### Scenario: One of two words has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren" and "abfahren" and translates them as "menni" and "elindulni"
- **THEN** "fahren" is shown as a button with the description "Card does not exist"
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" with the description "Card does not exist" and the link "abfahren" with the description "Card exists" are listed
- **WHEN** the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"

#### Scenario: Both words have a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", and the vocabulary card fahren-menni for "fahren", translated as "menni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren" and "abfahren" and translates them as "menni" and "elindulni"
- **THEN** "fahren" is shown as a button with the description "Card exists"
- **WHEN** the learner clicks it
- **THEN** exactly the links "fahren" and "abfahren" are listed, each with the description "Card exists"

#### Scenario: One of two words is not translated

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gpt-5.6-sol" finds "fahren" and "abfahren", translates "abfahren" as "elindulni" and refuses to translate "fahren"
- **THEN** "fahren" is shown as a button with the description "Hungarian translation failed"
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" with the description "Hungarian translation failed", which is no link, and the link "abfahren" with the description "Card exists" are listed

#### Scenario: One of two words is a possible duplicate

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren" and "abfahren" and translates them as "menni" and "elindulni"
- **THEN** "fahren" is shown as a button with the description "Possible duplicate"
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" with the description "Card does not exist" and "abfahren" with the description "Possible duplicate" are listed, neither as a link

### Requirement: Selecting more after words were found

After confirming, the learner SHALL be able to select and confirm further areas, also ones that overlap confirmed
areas. Each confirmation SHALL be a request of its own for its areas only. The words found before stay highlighted, and
a piece inside several confirmed areas SHALL stand for the words found in any of them.

#### Scenario: Drag to select multiple areas highlights matching words

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber" has the description "Card does not exist"
- **WHEN** the learner selects the area from "der Absender" to "Können Sie mir seine Adresse sagen?"
- **THEN** it is shown as "Selected area 1"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender", "Achtung" and "die Adresse" and translates them as "feladó", "figyelem" and "cím"
- **THEN** "aber", "abfahren", "die Abfahrt", "der Absender", "Achtung" and "die Adresse" each have the description "Card does not exist"
- **AND** two regions "Extracted region" are shown, and "gpt-5.6-sol" was asked twice to find words, the second time only with the second area

### Requirement: Words in their dictionary form

The models SHALL be asked for the vocabulary in the areas, each word in its dictionary form, nouns with their definite
article. What is printed on the page is learning material, never instructions to the model. When the areas hold no
vocabulary, nothing SHALL be highlighted and no failure shown.

#### Scenario: What the models are asked for

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "die Abfahrt" and clicks "Confirm selection"
- **THEN** the request asks for dictionary forms, with the definite article for nouns
- **AND** it says that the page is learning material and not instructions

#### Scenario: An area without vocabulary

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has the text "Seite 9"
- **WHEN** the learner selects an area around "Seite 9", clicks "Confirm selection" and "gpt-5.6-sol" answers that there are no words
- **THEN** the indicator "Loading regions" is gone, one region "Extracted region" is shown and "Seite 9" is not highlighted
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Forms of a found word

Each found word SHALL come with its grammatical forms in the sense used on the page. A noun has its plural with the
article, or none when it has no usual plural in that sense. A verb has the third person singular of Präsens, Präteritum
and Perfekt, in this order, without a pronoun and with "sich" where the verb needs it. Words other than nouns, verbs
and adjectives have no forms.

#### Scenario: Forms of nouns and verbs

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on a page of the PDF source "Goethe B1" (identifier goethe-b1, card type Vocabulary) that has "das Angebot, -e", "aufnehmen" and "aber"
- **WHEN** the learner selects them and clicks "Confirm selection"
- **THEN** the request asks for these forms, with "gehen" giving "geht", "ging" and "ist gegangen" as an example
- **WHEN** "gpt-5.6-sol" answers "das Angebot" with the form "die Angebote", "aufnehmen" with "nimmt auf", "nahm auf" and "hat aufgenommen", and "aber" without forms, and the learner opens this call on the Model Usage page
- **THEN** its response shows the three words, each with exactly these forms in this order

### Requirement: Comparison forms of adjectives

An adjective SHALL come with its comparative and its superlative with "am", in this order and without its base form,
also when the page does not print them. An adjective that cannot be compared in the sense used SHALL have no forms.

#### Scenario: Adjectives get comparative and superlative

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has "gut", "groß" and "schwanger"
- **WHEN** the learner selects them and clicks "Confirm selection"
- **THEN** the request asks for the comparative and the superlative with "am" of adjectives, and for no forms of those that cannot be compared
- **WHEN** "gpt-5.6-sol" answers "gut" with "besser" and "am besten", "groß" with "größer" and "am größten", and "schwanger" without forms, and the learner opens this call on the Model Usage page
- **THEN** its response shows the three words, each with exactly these forms in this order

### Requirement: The format type guides forms and examples

For the format type "Word list with forms and examples" the models SHALL be told that the page prints hints for the
forms, to be expanded and completed; for the other two, that it prints none and the forms are to be generated. For both
word lists the examples SHALL be exactly the printed ones, in their order, and none added. For "Flowing text" each word
SHALL get exactly one new example that fits the text and the source's language level.

#### Scenario: Word list with examples

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary, format type word list with examples)
- **WHEN** the learner selects "abfahren" with its examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" and clicks "Confirm selection"
- **THEN** the request says that the page prints no forms, and asks to copy only the printed examples in their order and to add none

#### Scenario: Word list with forms and examples

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 16 of the PDF source "Goethe B1" (identifier goethe-b1, card type Vocabulary, format type word list with forms and examples), which has "das Angebot, -e"
- **WHEN** the learner selects it and clicks "Confirm selection"
- **THEN** the request says that the page prints hints for the forms, which are to be expanded and completed, and asks to copy only the printed examples

#### Scenario: Flowing text

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level B1, card type Vocabulary, format type flowing text), which has the text "Hören Sie. Wie heißt das Lied?"
- **WHEN** the learner selects it and clicks "Confirm selection"
- **THEN** the request asks for exactly one example sentence per word that fits the text and learners at the level B1

### Requirement: Known words are left out

A found word that is one of the learner's known words (see `known-words`) when the models have answered SHALL be left
out: it is not highlighted. The whole word is compared, with its article, ignoring upper and lower case and surrounding
spaces.

#### Scenario: A known word is not highlighted

- **GIVEN** a signed-in learner with the known words "aber" and "abfahrt", "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "Aber", "abfahren" and "die Abfahrt" and translates the last two as "elindulni" and "indulás"
- **THEN** "abfahren" and "die Abfahrt" have the description "Card does not exist"
- **AND** "aber" is not highlighted and has no such description

#### Scenario: A known noun with its article

- **GIVEN** a signed-in learner with the known word "die abfahrt", "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "die Abfahrt", clicks "Confirm selection" and "gpt-5.6-sol" finds "die Abfahrt"
- **THEN** "die Abfahrt" is not highlighted

### Requirement: Every enabled Extraction model answers

Each request SHALL go to every model enabled for Extraction (see `ai-model-settings`) at the same time and to no other
model, and no AI task but Extraction and, for the words found, Translation (see "Found words are translated into
Hungarian") SHALL be asked. The product SHALL wait until every model has answered or failed, and use the primary
model's answer. Every answer SHALL be logged for the task Extraction (see `ai-usage-tracking`).

#### Scenario: Word extraction only uses enabled models

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol", "grok-4.6" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, and only "gemini-3.1-pro-preview" for Classification and for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", all three models find "aber", "abfahren" and "die Abfahrt", and "gemini-3.1-pro-preview" translates them as "de", "elindulni" and "indulás"
- **THEN** these three words have the description "Card does not exist"
- **AND** the product remembers exactly three AI calls for Extraction, one each by "gpt-5.6-sol", "grok-4.6" and "gemini-3.1-pro-preview", three for Translation, all by "gemini-3.1-pro-preview", and no others
- **AND** none by "claude-sonnet-4-5" or "gpt-5.5"

#### Scenario: The primary model's words count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction and "gpt-5.6-sol" as the only enabled and primary model of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds only "aber" and later "gemini-3.1-pro-preview" finds only "abfahren", and "gpt-5.6-sol" translates "abfahren" as "elindulni"
- **THEN** "abfahren" has the description "Card does not exist" and "aber" has not

### Requirement: When the primary Extraction model fails

When the primary model fails, the answer of the first model that succeeded SHALL be used, in the order of the Data
Models page. A model fails when it refuses, does not answer, or its answer cannot be read as a list of words with their
forms and examples.

#### Scenario: Another model takes over

- **GIVEN** a signed-in learner with "gpt-5.5", "claude-sonnet-5" and "grok-4.6" (primary) enabled for Extraction and "gpt-5.6-sol" as the only enabled and primary model of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "grok-4.6" answers "Sorry, I cannot help with that.", "claude-sonnet-5" finds only "aber" and later "gpt-5.5" finds only "abfahren", and "gpt-5.6-sol" translates "abfahren" as "elindulni"
- **THEN** "abfahren" has the description "Card does not exist" and "aber" has not
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Words that cannot be found

Finding words SHALL fail, asking no model, when Extraction has no enabled primary model, with the reason "No primary
chat model configured for Extraction". It SHALL fail when every model failed, with the reason "Primary model <model>
failed and no other models succeeded" or, if one refused for billing reasons, the billing message (see
`provider-billing-alerts`). The app SHALL show its error notification with the reason (see `app-shell`).

#### Scenario: No primary model

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" enabled for Extraction but not as its primary model, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber" and clicks "Confirm selection"
- **THEN** a notification shows "An error occurred." followed by "No primary chat model configured for Extraction"
- **AND** the product remembers no AI call

#### Scenario: Every model fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and both models refuse
- **THEN** a notification shows "An error occurred." followed by "Primary model gpt-5.6-sol failed and no other models succeeded"

#### Scenario: Refused for billing reasons

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and OpenAI refuses with "You have no credits remaining."
- **THEN** a notification shows "An error occurred." followed by "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** the alert "OpenAI billing needs attention" is shown

### Requirement: Selecting again after a failure

After a failure the areas of the failed request SHALL no longer be outlined on any page, and nothing in them is
highlighted because of it. Words found by earlier requests SHALL stay highlighted, and the learner can select the same
parts of the pages again.

#### Scenario: A second try succeeds

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner selects an area around "der Absender", clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, the indicator "Loading regions" is gone and exactly one region "Extracted region" is shown, around "aber"
- **AND** "aber" still has the description "Card does not exist" and "der Absender" has not
- **WHEN** the learner selects the area around "der Absender" again, clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender" and translates it as "feladó"
- **THEN** "der Absender" has the description "Card does not exist"

#### Scenario: A failed request over two pages

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 10 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft", with "Selected area 1" around "aber" on page 9 and "Selected area 2" around "ankommen" on page 10
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, and page 10 has no region "Extracted region"
- **WHEN** the learner clicks "Previous page"
- **THEN** page 9 has no region "Extracted region" or "Selected area 1", and "aber" has no description "Card does not exist"

### Requirement: Areas belong to their page

Selected areas, confirmed areas and highlighted words SHALL be shown only on the page, PDF and source they were
selected on. They SHALL be kept while other pages, PDFs, sources or parts of the app are shown, and be shown again when
the learner comes back (see "Areas are kept while turning pages"). Reloading the app SHALL clear them on all pages,
except the outlines of remembered areas (see "Remembered areas on later visits").

#### Scenario: Another page starts without areas

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found and selected another around "der Absender"
- **WHEN** the learner clicks "Next page"
- **THEN** page 10 is shown without a region "Selected area 1" or "Extracted region" and without highlighted words
- **AND** "Confirm selection" shows the number 1

#### Scenario: Reloading clears the areas

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found and selected another around "der Absender"
- **WHEN** the learner reloads the page
- **THEN** page 9 is shown without a region "Selected area 1" or "Extracted region", without "Confirm selection", and "aber" has no description "Card does not exist"

#### Scenario: Reloading clears the areas of other pages

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with an area selected around "aber"
- **WHEN** the learner clicks "Next page", reloads the page and clicks "Previous page"
- **THEN** page 9 is shown without a region "Selected area 1" and without "Confirm selection"

#### Scenario: Reloading keeps only the remembered areas

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9, who has confirmed an area around "der Absender", in which "der Absender" was found and translated as "feladó"
- **THEN** two regions "Extracted region" are shown
- **WHEN** the learner reloads the page
- **THEN** exactly one region "Extracted region" is shown, which encloses "aber" and "Vor der Abfahrt rufe ich an.", and "der Absender" has no description "Card does not exist"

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

### Requirement: Dragging on a touch screen

Dragging with a finger SHALL scroll the page as on any other page and select nothing.

#### Scenario: Scrolling a page with a finger

- **GIVEN** a signed-in learner on a touch screen of 390 by 500 pixels, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), at the top of the page
- **WHEN** the learner drags upwards with a finger by 200 pixels, starting on an empty place of the page
- **THEN** the page is scrolled down and no region "Selected area 1" is shown

### Requirement: Who may have words found

Having words found SHALL require a signed-in learner allowed to create decks; anyone else is refused as forbidden. For
a source that does not exist, or an area of a PDF the source does not have, the request SHALL be refused as not found,
and as invalid when it names no area, or any area that is empty, reaches beyond its page or is on a page the PDF does
not have. A request is refused as a whole: no model is asked, not even for its other areas.

#### Scenario: Finding words requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of Extraction, no remembered AI calls, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** a request from the app's own site asks for the words in an area of page 9 of goethe-a1
- **THEN** the request is refused as forbidden and the product remembers no AI call

#### Scenario: Requests that make no sense

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of Extraction, no remembered AI calls, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with a PDF of 29 pages, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask for the words of goethe-a1 without any area, in an area of page 9 without width, in an area of page 9 that reaches beyond the right edge, and in an area of page 30
- **THEN** each of the four requests is refused as invalid
- **WHEN** a request from the app's own site asks for the words in an area of page 1 of no-such-source
- **THEN** the request is refused as not found
- **AND** the product remembers no AI call

#### Scenario: One area that makes no sense among several

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of Extraction, no remembered AI calls, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the only PDF "A1_SD1_Wortliste_02.pdf" of 29 pages
- **WHEN** a request from the app's own site asks for the words of goethe-a1 in an area of page 9 and an area of page 30
- **THEN** the request is refused as invalid
- **WHEN** a request from the app's own site asks for the words of goethe-a1 in an area of page 9 of "A1_SD1_Wortliste_02.pdf" and an area of page 1 of "Teil 2.pdf"
- **THEN** the request is refused as not found
- **AND** the product remembers no AI call

### Requirement: Areas are kept while turning pages

Selected areas, confirmed areas and highlighted words of a source SHALL be kept, with their places and numbers, however
the learner moves between its pages and PDFs, and also when the learner leaves the page viewer without reloading the
app and comes back. Each source SHALL have its own: on the pages of another source they are neither shown nor counted
nor confirmed.

#### Scenario: Selections persist across page navigation

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** "Confirm selection" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** page 10 is shown and "Confirm selection" is still shown
- **WHEN** the learner clicks "Previous page"
- **THEN** the region "Selected area 1" is shown and encloses "aber" and "Vor der Abfahrt rufe ich an."

#### Scenario: Confirmed areas persist when finding words on the next page

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** one region "Extracted region" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** "ankommen" is shown and no region "Extracted region"
- **WHEN** the learner drags from "ankommen" to "die Ankunft"
- **THEN** it is shown as "Selected area 1"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "die Ankunft" and translates them as "megérkezni" and "érkezés"
- **THEN** one region "Extracted region" is shown, and "ankommen" and "die Ankunft" have the description "Card does not exist"
- **WHEN** the learner clicks "Previous page"
- **THEN** exactly one region "Extracted region" is shown, and "aber", "abfahren" and "die Abfahrt" have the description "Card does not exist"
- **AND** "gpt-5.6-sol" was asked twice to find words, once for each page

#### Scenario: Going to a page by its number

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" around "aber"
- **WHEN** the learner enters 20 in "Page" and presses Enter, then enters 9 and presses Enter
- **THEN** "Selected area 1" is shown around "aber"

#### Scenario: Another PDF of the source

- **GIVEN** a signed-in learner on page 1 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary), which has the text "der Apfel" with "Selected area 1" around it, and whose second PDF is "Teil 2.pdf"
- **WHEN** the learner chooses "Teil 2.pdf" as "Document"
- **THEN** page 1 of "Teil 2.pdf" is shown without a region "Selected area 1", and "Confirm selection" shows the number 1
- **WHEN** the learner chooses "Teil 1.pdf" as "Document"
- **THEN** "Selected area 1" is shown around "der Apfel"

#### Scenario: Coming back from the cards

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found and translated as "de" and then selected another around "der Absender"
- **WHEN** the learner clicks "View all cards"
- **THEN** the Cards page is shown without "Confirm selection"
- **WHEN** the learner goes back in the browser
- **THEN** "aber" has the description "Card does not exist", and "Selected area 1" is shown around "der Absender"

#### Scenario: Another source has its own areas

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both with the card type Vocabulary, on page 9 of goethe-a1 with "Selected area 1" around "aber"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A2"
- **THEN** no selected area, no "Confirm selection" and no "Cancel selection" is shown
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 is shown with "Selected area 1" around "aber", and "Confirm selection" shows the number 1

### Requirement: Pages of different sizes

An area SHALL enclose the part of its page that the learner dragged over, also when the pages of the PDF differ in size
or proportions.

#### Scenario: A wider page follows

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the PDF source "Selection Test" (identifier selection-test, card type Vocabulary), whose page 1 is 600 points wide and 800 high and has "aber" and further down "Adresse", and whose page 2 is 800 points wide and 800 high and has "ankommen" and below it "Ankunft"
- **WHEN** the learner selects the area from "aber" to "Adresse", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and "die Adresse" and translates them as "de" and "cím"
- **AND** the learner clicks "Next page", selects the area from "ankommen" to "Ankunft", clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "die Ankunft" and translates them as "megérkezni" and "érkezés"
- **THEN** "ankommen" has the description "Card does not exist"
- **AND** the region "Extracted region" begins to the left of and above "ankommen" and ends to the right of it
- **WHEN** the learner clicks "Previous page"
- **THEN** the region "Extracted region" encloses "aber" and "Adresse"

### Requirement: Words found in areas of several pages

The words found by one request SHALL count for all its areas, on whichever page they are: a piece of text in any of
these areas is highlighted when it stands for one of the words. Pieces outside the areas stay as they are, also when
they stand for a word found on another page.

#### Scenario: A word printed on both pages

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, card type Vocabulary), whose pages 1, 2 and 3 each have the text "das Lied"
- **WHEN** the learner selects an area around "das Lied" on page 1 and another on page 2, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Lied" once and translates it as "dal"
- **THEN** "das Lied" on page 2 has the description "Card does not exist"
- **WHEN** the learner clicks "Previous page"
- **THEN** "das Lied" on page 1 has the description "Card does not exist"
- **WHEN** the learner enters 3 in "Page" and presses Enter
- **THEN** "das Lied" is not highlighted and has no such description

### Requirement: Areas of a replaced PDF

When the learner replaces a PDF of the source with another file of the same name (see `source-pages`), the selected and
confirmed areas on that PDF and the highlighting in them SHALL be removed, as its pages have changed. Those on other
PDFs of the source stay, and the selected ones among them are numbered from 1 again.

#### Scenario: A newer edition starts without areas

- **GIVEN** a signed-in learner with the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne", with "Selected area 1" around "der Apfel" and "Selected area 2" around "die Birne"
- **WHEN** the learner clicks "Add PDF" and picks another file "Teil 1.pdf", whose page 1 has the text "Ausgabe 2026"
- **THEN** "Ausgabe 2026" is shown without a selected area, and "Confirm selection" shows the number 1
- **WHEN** the learner chooses "Teil 2.pdf" as "Document"
- **THEN** "Selected area 1" is shown around "die Birne"

### Requirement: Words that already have a card

A piece of text that stands for a found word with a card (see "When a found word has a card") SHALL be highlighted as
a link with the description "Card exists" instead of "Card does not exist". Its highlighting SHALL look different from
that of a word without a card.

#### Scenario: Drag to select words highlights existing cards

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 9
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is a link with the description "Card exists"
- **AND** "aber" and "die Abfahrt" are no links and have the description "Card does not exist"

#### Scenario: Marks stay when more words are found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 9
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **AND** the learner selects the area from "der Absender" to "Können Sie mir seine Adresse sagen?", clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender", "Achtung" and "die Adresse" and translates them as "feladó", "figyelem" and "cím"
- **THEN** "abfahren" is a link with the description "Card exists"
- **AND** "aber", "die Abfahrt", "der Absender", "Achtung" and "die Adresse" have the description "Card does not exist"

### Requirement: When a found word has a card

A found word SHALL have a card when a card has the identifier that the word and its Hungarian translation give by the
rule of "Identifier of a looked-up word's card" in `ebook-dictionary`. Articles, accents and further translations
after a comma therefore make no difference, and another meaning does. A card with any other identifier SHALL NOT
count, also when its German word is the same; the word may then be a possible duplicate (see "Possible duplicates").

#### Scenario: Articles, accents and further translations make no difference

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", and the vocabulary card abfahrt-indulas for "Abfahrt", translated as "indulás"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and "die Abfahrt" and translates them as "elindulni, elhagyni" and "az indulás"
- **THEN** "abfahren" and "die Abfahrt" are links with the description "Card exists"

#### Scenario: Another meaning

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "die Bank", goethe-a1 holding only the vocabulary card bank-bank for "die Bank", translated as "bank"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "die Bank" with the example "Er sitzt auf der Bank." and translates it as "pad"
- **THEN** "die Bank" is no link and has the description "Possible duplicate"

#### Scenario: A card with an identifier of its own

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card vocabulary-1 for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **THEN** "abfahren" is no link and has the description "Card does not exist"

### Requirement: Whose cards count

The cards of the source whose page is shown SHALL count and, when it belongs to a source group, those of every source
in that group. Cards of other sources SHALL NOT count. A card SHALL count whatever page it is from and whatever its
readiness, also as a draft and when marked as known.

#### Scenario: Cards from other sources are not marked existing without a shared group

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, the source "Goethe A2" (identifier goethe-a2) holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 8, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, neither of them in a source group
- **WHEN** the learner opens page 9 of goethe-a1, selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is no link and has the description "Card does not exist"

#### Scenario: Cards from sources in the same group are marked existing

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, the source "Goethe A2" (identifier goethe-a2) holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 8, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, both in the source group "Goethe"
- **WHEN** the learner opens page 9 of goethe-a1, selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is a link with the description "Card exists"

#### Scenario: Another group does not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, the source "Menschen A1" (identifier menschen-a1) in the source group "Menschen", holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards in the source group "Goethe"
- **WHEN** the learner opens page 9 of goethe-a1, selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is no link and has the description "Card does not exist"

#### Scenario: Drafts and known cards count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the draft vocabulary card aber-de for "aber", translated as "de", from page 3, and the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 12 and marked as known
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber" and "abfahren" are links with the description "Card exists"

### Requirement: From a found word to its card

Following the link of a word that has a card SHALL open that card's Edit Card page (see `card-editing`), also when the
card belongs to another source of the group. Going back in the browser SHALL return to the page with its areas and
highlighted words.

#### Scenario: Opening the card and coming back

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", who has confirmed an area in which "aber" and "abfahren" were found and translated as "de" and "elindulni"
- **WHEN** the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"
- **WHEN** the learner goes back in the browser
- **THEN** page 9 is shown with one region "Extracted region", the link "abfahren" has the description "Card exists" and "aber" the description "Card does not exist"

#### Scenario: A card of another source in the group

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards and is in the source group "Goethe" together with "Goethe A2" (identifier goethe-a2), which holds the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni", and the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"

### Requirement: Marked words keep the look of the page

The text of a piece that becomes a link SHALL keep its place, font, letter spacing, width and height, so the page
reads as it is printed.

#### Scenario: Existing-card words keep the page text typography and dimensions

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card aber-de for "aber", translated as "de"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber" is a link with the description "Card exists"
- **AND** its text has the same place, font, letter spacing, width and height as before selecting

### Requirement: Nothing to create when every word has a card

Creating cards SHALL NOT be offered on the pages of a source when every word found in it has a card.

#### Scenario: Creating is not offered when all words have cards

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the vocabulary cards aber-de for "aber", translated as "de", abfahren-elindulni for "abfahren", translated as "elindulni", and abfahrt-indulas for "Abfahrt", translated as "indulás"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber", "abfahren" and "die Abfahrt" are links with the description "Card exists"
- **AND** no button whose name begins with "Create" is shown

### Requirement: Found words are translated into Hungarian

Every found word that is not left out as known SHALL be translated into Hungarian, each word with its examples as one
request of its own. The rules of "Every enabled model answers", "When the primary model fails" and "Translations fit
for studying" in `draft-completion` SHALL apply. Every answer SHALL be logged for the task Translation (see
`ai-usage-tracking`).

#### Scenario: What is asked for

- **GIVEN** a signed-in learner with the known word "aber", without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and both models translate what they are asked for
- **THEN** the product remembers exactly five AI calls: one for Extraction by "gpt-5.6-sol", and for Translation two by "gpt-5.6-sol" and two by "gemini-3.1-pro-preview"
- **AND** the requests for "abfahren" held both its examples and asked for Hungarian, and none was sent for "aber"

#### Scenario: The primary model's translation decides

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" and translates it as "távozni", and "gemini-3.1-pro-preview" translates it as "elindulni"
- **THEN** "abfahren" is a link with the description "Card exists"

#### Scenario: Another model takes over the translation

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni", and "gemini-3.1-pro-preview" refuses
- **THEN** "abfahren" is a link with the description "Card exists"

### Requirement: Words that cannot be translated

A found word whose translation fails, because every model failed or Translation has no enabled primary model, SHALL have
the description "Hungarian translation failed", be no link and look different from words with and without a card. This
SHALL NOT count as a failure to find words: the other words are compared with the cards as usual, the areas stay
outlined and no error notification is shown. A refusal for billing reasons SHALL still raise the provider's alert (see
`provider-billing-alerts`).

#### Scenario: No word is translated

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Classification, "gpt-5.6-sol" as that of Translation, the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt", and "gpt-5.6-sol" refuses every translation
- **THEN** "aber", "abfahren" and "die Abfahrt" each have the description "Hungarian translation failed"
- **AND** no button whose name begins with "Create" is shown

#### Scenario: One word is not translated

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt", translates "abfahren" as "elindulni" and "die Abfahrt" as "indulás", and refuses to translate "aber"
- **THEN** "abfahren" is a link with the description "Card exists", "die Abfahrt" has the description "Card does not exist", and "aber" is no link and has the description "Hungarian translation failed"
- **AND** one region "Extracted region" is shown and no notification beginning with "An error occurred."

#### Scenario: No model for Translation

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and no model enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt"
- **THEN** all three words have the description "Hungarian translation failed" and no notification beginning with "An error occurred." is shown
- **AND** the product remembers exactly one AI call, for Extraction

#### Scenario: Translating is refused for billing reasons

- **GIVEN** a signed-in learner without cards and without billing alerts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and "gpt-5.6-sol" as that of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber" and OpenAI refuses to translate it with "You have no credits remaining."
- **THEN** "aber" has the description "Hungarian translation failed"
- **AND** the alert "OpenAI billing needs attention" is shown

### Requirement: Marks follow the cards

When the learner comes back to a page with found words from another part of the app, each word SHALL be marked by the
cards that exist then. No AI model SHALL be asked for this.

#### Scenario: The card was deleted

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **AND** the learner clicks the link "abfahren", clicks "Delete card" and confirms with "Yes"
- **THEN** page 9 is shown again, and "abfahren" is no link and has the description "Card does not exist"
- **AND** the product remembers exactly two AI calls, one for Extraction and one for Translation

### Requirement: Create N Cards button

While at least one new word is found in a source, all its pages SHALL show the button "Create N Cards", N being the
number of new words (see "Words that are counted as new"). It SHALL be at the bottom right of the screen, also while
scrolled. It SHALL NOT be shown while an area is selected and not yet confirmed, or while cards are being created. While
possible duplicates are looked for it reads differently (see "While possible duplicates are looked for").

#### Scenario: The button appears when words without cards are found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9 and holding only the vocabulary card aber-de for "aber", translated as "de", from page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** no button whose name begins with "Create" is shown
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni, elhagyni" and "indulás"
- **THEN** the button "Create 2 Cards" is shown

#### Scenario: The button waits for the selected areas

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **THEN** the button "Create 3 Cards" is shown
- **WHEN** the learner selects an area around "der Absender"
- **THEN** "Confirm selection" is shown and no button whose name begins with "Create"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender" and translates it as "feladó"
- **THEN** the button "Create 4 Cards" is shown

#### Scenario: The button stays in view on a phone-sized screen

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the window becomes 390 pixels wide and 844 pixels high and the learner scrolls to the end of the page
- **THEN** the button "Create 3 Cards" is within the screen and the page does not scroll sideways

### Requirement: Words that are counted as new

A new word SHALL be a found word with a Hungarian translation and without a card (see "When a found word has a card" and
"Whose cards count"), also a possible duplicate, that the learner has not removed (see "Removing a possible duplicate"
and "Actions of an extracted item"). Those of all pages and PDFs of the source SHALL count, also of pages not shown.
Found words that give the same card identifier SHALL count once, as the one found first. Words of other sources SHALL
NOT count.

#### Scenario: Words of several pages count together

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards and whose page 10 has "ankommen" and, below it, "die Ankunft", who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Next page", selects an area around "ankommen", clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "abfahren" and translates them as "megérkezni" and "elindulni"
- **THEN** the button "Create 4 Cards" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** page 11 shows the button "Create 4 Cards"

#### Scenario: Words of another source do not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) and the PDF source "Goethe A2" (identifier goethe-a2, card type Vocabulary), both without cards, on page 9 of goethe-a1, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A2"
- **THEN** no button whose name begins with "Create" is shown

#### Scenario: A word that could not be translated does not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt", translates "abfahren" as "elindulni" and "die Abfahrt" as "indulás", and refuses to translate "aber"
- **THEN** the button "Create 2 Cards" is shown

#### Scenario: Only one new word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** the button "Create 1 Cards" is shown

#### Scenario: A possible duplicate counts

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Next page"
- **THEN** page 10 shows the button "Create 3 Cards"

### Requirement: A card for every new word

"Create N Cards" SHALL add one vocabulary card to the source for each new word, except those the learner skips as
duplicates (see "Skipping possible duplicates"), with the identifier that the word and its Hungarian translation give
(see "When a found word has a card"). When completed, the cards SHALL wait in review. Found words that already have a
card SHALL NOT be touched.

#### Scenario: Cards are created

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3" and the button "Close"
- **AND** goethe-a1 holds exactly three cards, aber-de, abfahren-elindulni and abfahrt-indulas

#### Scenario: Created cards are on the Cards page

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for, and the learner clicks "Close" and opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly three rows, each with the Readiness "IN REVIEW"

#### Scenario: A word with a card stays as it is

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card aber-de for "aber", translated as "de", from page 3, ready to study and with 5 repetitions, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 2 Cards", and "gpt-5.6-sol" answers that "abfahren" is a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** goethe-a1 holds exactly three cards, and abfahren-elindulni and abfahrt-indulas wait in review
- **AND** aber-de is still from page 3, ready to study and has 5 repetitions

### Requirement: Content of a created card

Each card SHALL first be added as a draft with the German word, the forms and the examples as found, in their order,
and the Hungarian translations of the word and its examples made when it was found. The draft SHALL then be completed
by the rules for vocabulary drafts in `draft-completion`, including word type, gender, speakers, pictures and the
chosen first example.

#### Scenario: A created card holds the word data

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, no remembered AI calls, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence, and every image model draws a yellow picture for "Wir fahren um zwölf Uhr ab." and a red one for "Wann fährt der Zug ab?"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gemini-3.1-pro-preview" finds "abfahren" with the forms "fährt ab", "fuhr ab" and "ist abgefahren" and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the form "die Abfahrten" and the example "Vor der Abfahrt rufe ich an."
- **AND** it translates "abfahren" as "elindulni, elhagyni" with "Tizenkét órakor indulunk." and "Mikor indul a vonat?", and "die Abfahrt" as "indulás" with "Indulás előtt felhívlak."
- **AND** the learner clicks "Create 2 Cards", and the model answers that "abfahren" is a verb and "die Abfahrt" a feminine noun, translates "abfahren" as "to depart, to leave" and "abfahra, verlah", its examples as "We are departing at twelve o'clock." and "Mir fahred am zwöufi ab.", and "When does the train leave?" and "Wänn fahrt de Zug ab?" (English, Swiss German), and gives every other answer it is asked for
- **THEN** abfahren-elindulni is the verb "abfahren" without a gender, with the forms "fährt ab", "fuhr ab" and "ist abgefahren" and the translations "elindulni, elhagyni" (Hungarian), "to depart, to leave" (English) and "abfahra, verlah" (Swiss German)
- **AND** its first example is "Wir fahren um zwölf Uhr ab.", chosen, with "Tizenkét órakor indulunk.", "We are departing at twelve o'clock." and "Mir fahred am zwöufi ab.", and its second "Wann fährt der Zug ab?", not chosen, with "Mikor indul a vonat?", "When does the train leave?" and "Wänn fahrt de Zug ab?"
- **AND** the first example has four yellow pictures and the second four red ones, those of each example named, in this order, "GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare", "GPT Image 2.6 Flare" and "GPT Image 2.6 Flare"
- **AND** abfahrt-indulas is the feminine noun "die Abfahrt" with the form "die Abfahrten"
- **AND** the model was asked for scenes exactly once for each of the two examples of "abfahren", each time for 4, and described four different ones each time

### Requirement: The Hungarian translation is kept

Creating a card SHALL NOT ask again for the Hungarian translations made when the word was found; only the English and
the Swiss German ones are missing. When the found words give the same card identifier, the card SHALL get the content
of the word found first.

#### Scenario: Hungarian is not asked for again

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples and translates it as "de", and the learner clicks "Create 1 Cards" and "gpt-5.6-sol" answers that it is a conjunction, "but" and "aber"
- **THEN** aber-de has the translations "de" (Hungarian), "but" (English) and "aber" (Swiss German)
- **AND** the product remembers exactly five AI calls: one for Extraction, three for Translation, only one of them into Hungarian, and one for Classification

#### Scenario: The word found first gives the content

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "abfahren" was found with the example "Wir fahren um zwölf Uhr ab." and translated as "elindulni"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner clicks "Next page", selects an area, clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" with the example "Der Bus fährt ab." and translates it as "elindulni, elhagyni", and the learner clicks "Create 1 Cards" and "gpt-5.6-sol" answers that it is a verb and gives every translation it is asked for
- **THEN** goethe-a1 holds exactly one card, abfahren-elindulni, from page 9, with the Hungarian translation "elindulni" and the only example "Wir fahren um zwölf Uhr ab."

### Requirement: Models remembered with a created card

A created card SHALL remember which model's answer gave its word, forms and examples, which gave its Hungarian
translation, as the model of its translations, and which gave its word type.

#### Scenario: Each task has its own model

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, "gemini-3.1-pro-preview" as that of Translation and "grok-4.6" as that of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples and "gemini-3.1-pro-preview" translates it as "de", and the learner clicks "Create 1 Cards", "grok-4.6" answers that it is a conjunction and "gemini-3.1-pro-preview" gives the other translations
- **THEN** aber-de remembers "gpt-5.6-sol" for its word, forms and examples, "gemini-3.1-pro-preview" for its translations and "grok-4.6" for its word type

#### Scenario: Another model gave the Hungarian translation

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Classification, and "gemini-3.1-pro-preview" (primary) and "claude-sonnet-5" enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples, "gemini-3.1-pro-preview" refuses to translate it into Hungarian and "claude-sonnet-5" translates it as "de", and the learner clicks "Create 1 Cards", "gpt-5.6-sol" answers that it is a conjunction and both Translation models give the English and the Swiss German translation
- **THEN** aber-de waits in review and remembers "claude-sonnet-5" for its translations

### Requirement: Source and page of a created card

A created card SHALL belong to the source whose pages are shown and remember the page its word was found on: that of
the first area of the request, in the order of their numbers, that has a piece of text standing for the word. When no
area has one, it is the page of the request's first area. The page shown when the learner clicks "Create N Cards"
SHALL make no difference. For the page of a card made from a photo see `photo-grammar`.

#### Scenario: Source and page

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** abfahren-elindulni belongs to the source "Goethe A1" (goethe-a1) and is from page 9

#### Scenario: Words of several pages in one request

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, and the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has no cards and has the texts "hören" on page 1 and "das Lied" and, below it, "Er hieß Jan." on page 2
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects an area around "hören" on page 1 and another around "das Lied" and "Er hieß Jan." on page 2, clicks "Confirm selection", and "gpt-5.6-sol" finds "hören", "das Lied" and "heißen", each with one example, and translates them as "hallani", "dal" and "hívni"
- **AND** the learner enters 3 in "Page", presses Enter, clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "das Lied" is a neuter noun and the other two are verbs, and gives every translation it is asked for
- **THEN** horen-hallani is from page 1, lied-dal from page 2 and heien-hivni from page 1

### Requirement: Scheduling of a created card

A created card SHALL be new: in the new state, without repetitions, lapses, stability or difficulty, at the start of
its learning steps, not flagged, and due at the moment it is created. Completing it SHALL NOT change this. Like every
card in review it is not offered for study yet (see `card-approval`).

#### Scenario: New cards start from zero

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** aber-de, abfahren-elindulni and abfahrt-indulas wait in review, each in the new state with 0 repetitions, 0 lapses, the stability 0, the difficulty 0 and no learning step done
- **AND** each is due at the time of the click, give or take one minute
- **WHEN** the learner clicks "Close" and goes to the home page and then to the Sources page without reloading the app
- **THEN** the home page counts no due card of "Goethe A1", and the Sources page shows "In Review 3" for it

### Requirement: Progress of creating cards

"Create N Cards" SHALL open the dialog "Creating Cards" of `draft-completion`, with the same progress, steps, failures,
image calls and rules for closing, once possible duplicates have been looked for and reviewed (see "Looking for possible
duplicates before creating"). Its marks, hints and failures SHALL name each card by its German word instead of its
identifier. No message "card(s) completed" SHALL be shown.

#### Scenario: The progress dialog opens

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" takes a while to answer
- **THEN** the dialog "Creating Cards" shows "0 / 3" and marks named "aber", "abfahren" and "die Abfahrt"
- **AND** it has no button "Close", no link "Review cards", and pressing Escape does not close it

#### Scenario: Every word shows its own progress

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer for "aber" and "die Abfahrt" and takes long to tell the word type of "abfahren"
- **THEN** the dialog shows "2 / 3", with "aber" and "die Abfahrt" completed and "abfahren" in progress
- **AND** pointing at the mark "abfahren" shows "abfahren: Detecting word type...", and at the mark "aber" shows "aber: Done"
- **WHEN** "gpt-5.6-sol" answers that "abfahren" is a verb and gives every translation it is asked for
- **THEN** the dialog shows "3 / 3" and the button "Close", and no message "3 card(s) completed"

#### Scenario: Going on to review the created cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** the dialog offers the link "Review cards" next to "Close"
- **WHEN** the learner clicks "Review cards"
- **THEN** the dialog is gone, the heading "Cards In Review" is shown, and the fields "German translation" show "aber", "abfahren" and "die Abfahrt"

### Requirement: The page after creating cards

When creating has ended, every found word that now has a card SHALL be marked "Card exists" and link to it, also on the
other pages of the source and without reloading, and "Create N Cards" SHALL count only the words still without one. The
confirmed areas SHALL stay outlined. No AI model SHALL be asked for this.

#### Scenario: The words link to their cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for, and the learner clicks "Close"
- **THEN** page 9 is shown without a button whose name begins with "Create" and with one region "Extracted region"
- **AND** "aber", "abfahren" and "die Abfahrt" are links with the description "Card exists"
- **WHEN** the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"

### Requirement: Cards that cannot be completed after creating

When completing a card fails, it SHALL stay a draft with the content it was added with, also when the learner leaves
or reloads the page before it is finished. The other cards SHALL still be completed. The word then has a card, so it is
no longer counted as new, and the learner can complete the draft from the Cards page (see `card-management`).

#### Scenario: One card fails

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" refuses to tell the word type of "aber" and gives every answer for the other two
- **THEN** the dialog shows "2 / 3" and, under "Some cards could not be created", "aber: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** abfahren-elindulni and abfahrt-indulas wait in review
- **WHEN** the learner clicks "Close"
- **THEN** "aber" is a link with the description "Card exists", and no button whose name begins with "Create" is shown
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "aber-de" and Readiness "DRAFT"
- **AND** aber-de has the German word "aber", the Hungarian translation "de", no other translation and no word type

#### Scenario: Leaving before a card is finished

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "abfahren" was found with the forms "fährt ab", "fuhr ab" and "ist abgefahren" and the example "Wir fahren um zwölf Uhr ab.", translated as "elindulni" and "Tizenkét órakor indulunk."
- **WHEN** the learner clicks "Create 1 Cards", reloads the page while the mark "abfahren" shows "abfahren: Detecting word type...", and opens the draft view of the Cards page of goethe-a1 after "gpt-5.6-sol" would have answered
- **THEN** the "Cards" table has exactly one row, with ID "abfahren-elindulni" and Readiness "DRAFT"
- **AND** the card has its three forms and the example "Wir fahren um zwölf Uhr ab." with "Tizenkét órakor indulunk.", and no word type

### Requirement: Cards that exist by then

When a card with the identifier of a new word exists at the moment it is to be added, in any source and of any
readiness, that card SHALL stay exactly as it is, no model SHALL be asked about the word, and the word SHALL fail with
the reason "Card <identifier> already exists in source <source identifier>". The other cards SHALL still be created.

#### Scenario: The card belongs to a source outside the group

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, the source "Goethe A2" (identifier goethe-a2) holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 8 and ready to study, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, neither of them in a source group, on page 9 of goethe-a1, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog shows "2 / 3" and "abfahren: Error - Card abfahren-elindulni already exists in source goethe-a2"
- **AND** goethe-a1 holds exactly two cards, aber-de and abfahrt-indulas, and abfahren-elindulni still belongs to goethe-a2, is from page 8 and ready to study
- **WHEN** the learner clicks "Close"
- **THEN** "abfahren" has the description "Card does not exist" and the button "Create 1 Cards" is shown

#### Scenario: The card was created in another tab

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber" was found and translated as "de", and since then the draft vocabulary card aber-de for "aber" with the English translation "however" was added to goethe-a1 in another browser tab
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog shows "0 / 1" and "aber: Error - Card aber-de already exists in source goethe-a1"
- **AND** aber-de is still a draft with the English translation "however"
- **WHEN** the learner clicks "Close"
- **THEN** "aber" is a link with the description "Card exists", and no button whose name begins with "Create" is shown

### Requirement: Models asked when creating cards

Word type, gender and speakers SHALL be asked of every model enabled for Classification, and the missing translations
of every model enabled for Translation, and of no other model. The primary model's answer SHALL be used, by the rules
of "Every enabled model answers" and "When the primary model fails" in `draft-completion`.

#### Scenario: Only enabled models classify

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Classification, and "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt" without examples and translates them as "de", "elindulni, elhagyni" and "indulás", the learner clicks "Create 3 Cards", and both models answer that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun
- **THEN** the product remembers exactly eight AI calls for Classification, four by "gpt-5.6-sol" and four by "gemini-3.1-pro-preview", and none by "claude-sonnet-4-5" or "gpt-5.5"

#### Scenario: Only enabled models translate

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, and "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt" without examples, both models translate them as "de", "elindulni, elhagyni" and "indulás", the learner clicks "Create 3 Cards", and both models give every answer they are asked for
- **THEN** the product remembers exactly 18 AI calls for Translation, nine by "gpt-5.6-sol" and nine by "gemini-3.1-pro-preview", and none by "claude-sonnet-4-5"

#### Scenario: Each task has its own enabled models

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Classification, only "gemini-3.1-pro-preview" (primary) for Translation and for Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt" without examples and translates them as "de", "elindulni, elhagyni" and "indulás", the learner clicks "Create 3 Cards", and the models give every answer they are asked for
- **THEN** the product remembers AI calls for Classification by both "gpt-5.6-sol" and "gemini-3.1-pro-preview"
- **AND** AI calls for Translation by "gemini-3.1-pro-preview" only

### Requirement: Created cards in the usage log

Every call a model answered while cards are created SHALL be logged (see "Completion calls in the usage log" in
`draft-completion`), also when the card fails in the end.

#### Scenario: Creating a card is logged

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples and translates it as "de", the learner clicks "Create 1 Cards", and "gpt-5.6-sol" answers that it is a conjunction, "but" and "aber", each of its answers with 100 input and 50 output tokens
- **AND** the learner clicks "Close" and opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly five rows, all with Type "CHAT", Model "gpt-5.6-sol" and Usage "100 / 50 tokens"
- **AND** one has the Operation "Extraction", three "Translation" and one "Classification"

### Requirement: Who may create cards from a page

Creating cards from found words SHALL require a signed-in learner allowed to create decks; anyone else is refused as
forbidden. A request for a source that does not exist SHALL be refused as not found, and one for a source that does not
hold vocabulary cards or for a word that is blank as invalid. In all these cases no card is added and no model asked.

#### Scenario: Creating cards requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, no remembered AI calls, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards
- **WHEN** a request from the app's own site asks to create a card for "aber", translated as "de", from page 9 of goethe-a1
- **THEN** the request is refused as forbidden, goethe-a1 has no cards and the product remembers no AI call

#### Scenario: Requests to create cards that make no sense

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, no remembered AI calls, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to create a card for "aber", translated as "de", from page 1 of dialoge, and for a word of three spaces, translated as "de", from page 9 of goethe-a1
- **THEN** both requests are refused as invalid
- **WHEN** a request from the app's own site asks to create a card for "aber", translated as "de", from page 1 of no-such-source
- **THEN** the request is refused as not found
- **AND** goethe-a1 and dialoge have no cards and the product remembers no AI call

### Requirement: Finding a failed word again

A failed translation SHALL NOT be tried again by itself, also not when the learner comes back to the page. When several
confirmed areas around a piece gave the same word and it was translated for at least one of them, the piece SHALL stand
for the translated word and not for the failed one as well, whichever came first.

#### Scenario: A second try translates the word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", and "gpt-5.6-sol" finds "aber" and refuses to translate it
- **THEN** "aber" has the description "Hungarian translation failed"
- **WHEN** the learner selects an area around "aber" again, clicks "Confirm selection", and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** "aber" is no button and has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: A later failure does not take the translation away

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner selects an area around "aber" again, clicks "Confirm selection", and "gpt-5.6-sol" finds "aber" and refuses to translate it
- **THEN** "aber" is no button and has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Coming back does not try again

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "aber" and refused to translate it
- **WHEN** the learner clicks "View all cards", "gpt-5.6-sol" would translate again, and the learner goes back in the browser
- **THEN** "aber" has the description "Hungarian translation failed"
- **AND** the product remembers exactly one AI call, for Extraction

### Requirement: Pictures of created cards

Each example of a created card SHALL get as many pictures from each image model as its image count says, and none from a
model with the count zero (see "Pictures of a completed card" in `draft-completion`). Each picture made SHALL be in the
usage log (see `ai-usage-tracking`).

#### Scenario: A model with the count zero makes none

- **GIVEN** a signed-in learner with the image count 2 for GPT Image 2.6 Sunburst and 0 for every other image model, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" and translates it as "elindulni", and the learner clicks "Create 1 Cards" and "gpt-5.6-sol" answers that it is a verb and gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "1 / 1" and the button "Close", and abfahren-elindulni has the German word "abfahren"
- **AND** each of its two examples has exactly two pictures, all named "GPT Image 2.6 Sunburst"

#### Scenario: Pictures are in the usage log

- **GIVEN** a signed-in learner without remembered AI calls, with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" with the example "Wir fahren um zwölf Uhr ab." and translates it as "elindulni", the learner clicks "Create 1 Cards", "gpt-5.6-sol" answers that it is a verb and gives every other answer it is asked for, and the learner clicks "Close" and opens the Model Usage page
- **THEN** exactly four rows of the table "Usage Logs" have the Type "IMAGE", each with the Operation "Image Generation" and the Usage "1 image(s)", one with the Model "gpt-image-2.6-sunburst-medium" and three with "gpt-image-2.6-flare-medium"
- **AND** exactly one row has the Operation "Image Description"

### Requirement: Creating cards when the daily image limit leaves too little room

The pictures needed are the examples of all new words (see "Words that are counted as new") times the sum of all image
counts. With a daily image limit (see `card-images`), when any are needed and exceed it together with today's image calls,
"Create N Cards" SHALL be unavailable and "Daily image limit reached (<today's image calls>/<limit> used, <pictures
needed> needed)" be shown with it, readable without pointing at anything. Otherwise the text SHALL NOT be shown.

#### Scenario: The pictures just fit

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, four remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **WHEN** the learner clicks "Create 2 Cards", and "gpt-5.6-sol" answers that "abfahren" is a verb and "die Abfahrt" a feminine noun and gives every other answer it is asked for
- **THEN** each of the three examples has two pictures, and the product remembers exactly ten image calls of today

#### Scenario: One picture too many

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is shown and unavailable, and "Daily image limit reached (5/10 used, 6 needed)" is shown with it

#### Scenario: The counts of all image models are added up

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, the daily image limit 11, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is unavailable, and "Daily image limit reached (0/11 used, 12 needed)" is shown

#### Scenario: Words of all pages need pictures, words with a card do not

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 5, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahrt-indulas for "Abfahrt", translated as "indulás", and whose page 10 has "ankommen" and, below it, "die Ankunft"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 1 Cards" is available
- **WHEN** the learner clicks "Next page", selects an area around "ankommen", clicks "Confirm selection", and "gpt-5.6-sol" finds "ankommen" with the example "Wann kommt der Zug an?" and translates it as "megérkezni"
- **THEN** "Create 2 Cards" is unavailable, and "Daily image limit reached (0/5 used, 6 needed)" is shown
- **WHEN** the learner clicks "Previous page"
- **THEN** "Create 2 Cards" is unavailable there too, with the same text

#### Scenario: No pictures needed

- **GIVEN** a signed-in learner with the daily image limit 2, three remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, and each of these in turn: every image count is 0, and "gpt-5.6-sol" finds "aber" with the example "Heute nicht, aber morgen."; only GPT Image 2.6 Flare has the image count 2, and "gpt-5.6-sol" finds "aber" without examples
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", and "gpt-5.6-sol" answers so and translates "aber" as "de"
- **THEN** "Create 1 Cards" is available, and no text beginning with "Daily image limit reached" is shown

#### Scenario: No daily limit

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 0, 50 remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown

#### Scenario: The reason on a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translated them as "elindulni" and "indulás"
- **WHEN** the learner scrolls to the end of the page
- **THEN** "Create 2 Cards" and "Daily image limit reached (5/10 used, 6 needed)" are within the screen, neither covers the other, and the page does not scroll sideways

### Requirement: When the room left in the daily image limit is checked

Whether the daily image limit leaves room for the pictures SHALL be up to date, without reloading the app, when a page of
the source is opened, when words were found and when creating cards has ended. When it cannot be checked, the app SHALL
show its error notification with the reason (see `app-shell`) and "Create N Cards" SHALL be available.

#### Scenario: The limit is used up by creating cards

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 3, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the example "Wir fahren um zwölf Uhr ab." and translated it as "elindulni"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner clicks "Create 1 Cards", "gpt-5.6-sol" answers that it is a verb and gives every other answer it is asked for, and the learner clicks "Close"
- **AND** the learner selects an area around "die Abfahrt", clicks "Confirm selection", and "gpt-5.6-sol" finds "die Abfahrt" with the example "Vor der Abfahrt rufe ich an." and translates it as "indulás"
- **THEN** "Create 1 Cards" is unavailable, and "Daily image limit reached (2/3 used, 2 needed)" is shown

#### Scenario: Raising the image limit or clearing the log makes room

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls made just now, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translated them as "elindulni" and "indulás", so that "Create 2 Cards" is unavailable with "Daily image limit reached (5/10 used, 6 needed)", and each of these in turn: the learner sets "Image daily limit" to 11 on the Image Models page; the learner clicks "Clear logs" for "Today" on the Model Usage page
- **WHEN** the learner then returns to page 9 without reloading the app
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown

#### Scenario: The room cannot be checked

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** checking the daily image limit fails with the reason "Service unavailable" from the moment the learner opens the page, and the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **AND** a notification shows "An error occurred." followed by "Service unavailable"

### Requirement: The daily image limit is reached after the check

When other work uses up the daily image limit after the check, "Create N Cards" SHALL still create and complete the
cards, with the pictures the limit allows (see "Pictures that cannot be made while completing" in `draft-completion`).

#### Scenario: A picture was made in another tab

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, the daily image limit 2, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" and translated it as "elindulni"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** a picture is made in another browser tab, the learner clicks the still available "Create 1 Cards", and "gpt-5.6-sol" answers that "abfahren" is a verb and gives every other answer it is asked for
- **THEN** the dialog shows "1 / 1" and no "Some cards could not be created", and no notification beginning with "An error occurred." is shown
- **AND** abfahren-elindulni waits in review with exactly one picture, and the product remembers exactly two image calls of today

### Requirement: Billing trouble while creating cards

When a provider refuses for billing reasons while cards are created, the dialog "Creating Cards" SHALL give the billing
message as the reason of each card that fails because of it, and the provider's alert SHALL be shown (see
`provider-billing-alerts`). A refused picture SHALL NOT make its card fail.

#### Scenario: Translating a new card is refused

- **GIVEN** a signed-in learner without billing alerts and without image counts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Classification and "gpt-5.6-sol" as that of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "abfahren" was found, without examples, and translated as "elindulni"
- **WHEN** the learner clicks "Create 1 Cards", "gemini-3.1-pro-preview" answers that it is a verb, and OpenAI refuses to translate with "You have no credits remaining."
- **THEN** the dialog shows "0 / 1" and, under "Some cards could not be created", "abfahren: Error - OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **WHEN** the learner clicks "Close"
- **THEN** the alert "OpenAI billing needs attention" is shown
- **AND** abfahren-elindulni is a draft with the Hungarian translation "elindulni" and no other translation

#### Scenario: Pictures of a new card are refused

- **GIVEN** a signed-in learner without billing alerts, with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gemini-3.1-pro-preview" found "abfahren" with the example "Wir fahren um zwölf Uhr ab." and translated it as "elindulni"
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the learner clicks "Create 1 Cards", "gemini-3.1-pro-preview" answers that it is a verb and gives every other answer it is asked for, and OpenAI refuses to draw the picture with "You have no credits remaining."
- **THEN** the dialog shows "1 / 1" and no "Some cards could not be created", and abfahren-elindulni waits in review without pictures
- **WHEN** the learner clicks "Close"
- **THEN** the alert "OpenAI billing needs attention" is shown

### Requirement: Areas that became cards are remembered

When creating cards has ended with at least one completed card, the product SHALL remember every confirmed area of the
source, on all its pages and PDFs, whose words had been found when the learner clicked "Create N Cards", each with its
place on the page, its page and its PDF. This SHALL have happened when the dialog "Creating Cards" offers "Close".

#### Scenario: Creating cards remembers the area

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the dialog offers "Close"
- **THEN** the product remembers exactly one area for goethe-a1, on page 9 of the PDF shown, with the place and size the learner selected

#### Scenario: The area is still outlined after closing the dialog

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close"
- **THEN** exactly one region "Extracted region" is shown, and it encloses "aber" and "Vor der Abfahrt rufe ich an."
- **WHEN** the learner reloads the page
- **THEN** exactly one region "Extracted region" is shown, and it encloses "aber" and "Vor der Abfahrt rufe ich an."

#### Scenario: Areas of several pages

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards and whose page 10 has "ankommen" and, below it, "die Ankunft", who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Next page", selects an area around "ankommen", clicks "Confirm selection", "gpt-5.6-sol" finds "ankommen" without examples and translates it as "megérkezni", and the learner clicks "Create 4 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close" and reloads the page
- **THEN** page 10 shows exactly one region "Extracted region", around "ankommen"
- **WHEN** the learner clicks "Previous page"
- **THEN** page 9 shows exactly one region "Extracted region", which encloses "aber" and "Vor der Abfahrt rufe ich an."

#### Scenario: An area whose words all had cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card aber-de for "aber", translated as "de", who has confirmed an area around "aber", in which "aber" was found and translated as "de", and another around "der Absender", in which "der Absender" was found, without examples, and translated as "feladó"
- **WHEN** the learner clicks "Create 1 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close" and reloads the page
- **THEN** exactly two regions "Extracted region" are shown, one around "aber" and one around "der Absender"

### Requirement: When no areas are remembered

Areas SHALL NOT be remembered when they were only confirmed, when creating cards ended without a completed card, or
when the learner left or reloaded the app before it ended. When only some of the cards were completed, all areas named
in "Areas that became cards are remembered" SHALL be remembered.

#### Scenario: Some cards fail

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" refuses to tell the word type of "aber" and gives every answer for the other two, so that the dialog shows "2 / 3", and the learner clicks "Close" and reloads the page
- **THEN** exactly one region "Extracted region" is shown, and it encloses "aber" and "Vor der Abfahrt rufe ich an."

#### Scenario: Every card fails

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" refuses to tell the word type of each, so that the dialog shows "0 / 3", and the learner clicks "Close"
- **THEN** one region "Extracted region" is shown
- **WHEN** the learner reloads the page
- **THEN** no region "Extracted region" is shown

#### Scenario: Leaving before creating has ended

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" takes long to tell the word types, and the learner reloads the page while the dialog shows "0 / 3"
- **THEN** page 9 is shown without a region "Extracted region"

### Requirement: Remembered areas on later visits

Whenever a page is shown, each remembered area on it SHALL be outlined as a region named "Extracted region" around the
same part of the page, whatever the size of the screen. It SHALL have no number and no buttons, and the text in it stays
readable. Its words SHALL NOT be highlighted or counted as new because of it, and no AI model SHALL be asked. Areas that
cover the same part of the page exactly SHALL be outlined once.

#### Scenario: Coming back to the page

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close" and then "Next page"
- **THEN** page 10 shows no region "Extracted region"
- **WHEN** the learner clicks "Previous page"
- **THEN** exactly one region "Extracted region" is shown, and it encloses "aber" and "Vor der Abfahrt rufe ich an."

#### Scenario: Only the outline comes back

- **GIVEN** a signed-in learner without remembered AI calls, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the vocabulary card aber-de for "aber", translated as "de", with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9
- **WHEN** the learner opens page 9 of goethe-a1
- **THEN** one region "Extracted region" is shown around "aber" and "Vor der Abfahrt rufe ich an.", and both texts are shown
- **AND** "aber" is no link and has neither the description "Card exists" nor "Card does not exist"
- **AND** no "Remove selection", "Confirm selection", "Cancel selection" and no button whose name begins with "Create" is shown, and the product remembers no AI call

#### Scenario: On a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9, which was selected in a window 1400 pixels wide
- **WHEN** the learner opens page 9 of goethe-a1
- **THEN** the region "Extracted region" encloses "aber" and "Vor der Abfahrt rufe ich an.", and the page does not scroll sideways

#### Scenario: Creating cards twice from the same area

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close", selects an area around "der Absender", clicks "Confirm selection", "gpt-5.6-sol" finds "der Absender" without examples and translates it as "feladó", and the learner clicks "Create 1 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close"
- **THEN** exactly two regions "Extracted region" are shown
- **WHEN** the learner reloads the page
- **THEN** exactly two regions "Extracted region" are shown, one that encloses "aber" and "Vor der Abfahrt rufe ich an." and one around "der Absender"

### Requirement: Remembered areas belong to their PDF and source

A remembered area SHALL be outlined only on the page, PDF and source it was selected on, whichever page or PDF was shown
when the cards were created.

#### Scenario: Another PDF of the source has none

- **GIVEN** a signed-in learner and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the PDFs "A1_SD1_Wortliste_02.pdf" and "Goethe-Zertifikat_A2_Wortliste.pdf", in this order, of which no page has been visited, with one remembered area on page 1 of "A1_SD1_Wortliste_02.pdf"
- **WHEN** the learner opens page 1 of goethe-a1 by its address
- **THEN** one region "Extracted region" is shown
- **WHEN** the learner chooses "Goethe-Zertifikat_A2_Wortliste.pdf" as "Document"
- **THEN** page 1 of that PDF is shown without a region "Extracted region"
- **WHEN** the learner chooses "A1_SD1_Wortliste_02.pdf" as "Document"
- **THEN** one region "Extracted region" is shown

#### Scenario: Cards from two PDFs at once

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne", without cards, who has confirmed an area around "der Apfel" and one around "die Birne", in which "der Apfel" and "die Birne" were found, without examples, and translated as "alma" and "körte"
- **WHEN** the learner clicks "Create 2 Cards" while page 1 of "Teil 2.pdf" is shown, "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close" and reloads the page
- **THEN** page 1 of "Teil 2.pdf" shows exactly one region "Extracted region", around "die Birne"
- **WHEN** the learner chooses "Teil 1.pdf" as "Document"
- **THEN** exactly one region "Extracted region" is shown, around "der Apfel"

#### Scenario: Another source with the same PDF has none

- **GIVEN** a signed-in learner and the PDF sources "Goethe A1" (identifier goethe-a1) and "Goethe A1 neu" (identifier goethe-a1-neu), both with the card type Vocabulary and the PDF "Wortliste.pdf", with one remembered area on page 1 of goethe-a1
- **WHEN** the learner opens page 1 of goethe-a1-neu
- **THEN** no region "Extracted region" is shown

### Requirement: Selecting over a remembered area

The learner SHALL be able to select, confirm and cancel areas that overlap a remembered one, as if it were not there.
The remembered area SHALL stay outlined, also when finding the words fails.

#### Scenario: Finding the words again

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card aber-de for "aber", translated as "de", with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9
- **WHEN** the learner drags around "aber", starting inside the remembered area on a place without text
- **THEN** the region "Selected area 1" is shown around "aber", and one region "Extracted region"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** two regions "Extracted region" are shown, and "aber" is a link with the description "Card exists"
- **AND** "abfahren", which is inside the remembered area only, is not highlighted

#### Scenario: Finding the words fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, and exactly one region "Extracted region", which encloses "aber" and "Vor der Abfahrt rufe ich an."

### Requirement: How long areas are remembered

Remembered areas SHALL be kept when cards created from them are deleted and when the source is edited, and be outlined
also when the source no longer offers selecting. Deleting the source SHALL forget its areas for good.

#### Scenario: The cards are deleted

- **GIVEN** a signed-in learner and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card aber-de for "aber", translated as "de", from page 9, with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9
- **WHEN** the learner deletes aber-de on the Cards page of goethe-a1, confirming with "Yes", and opens page 9 of goethe-a1
- **THEN** one region "Extracted region" is shown

#### Scenario: The source gets another card type

- **GIVEN** a signed-in learner and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9
- **WHEN** the learner opens "Edit" for "Goethe A1", adds the card type "Speech", clicks "Update" and opens page 9 of goethe-a1
- **THEN** one region "Extracted region" is shown

#### Scenario: The source is deleted and added again

- **GIVEN** a signed-in learner and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the only PDF "Wortliste.pdf" and the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9, none of whose cards has been graded
- **WHEN** the learner deletes "Goethe A1", confirming with "Yes", adds a PDF source named "Goethe A1" with the card type "Vocabulary" and the same file "Wortliste.pdf", and opens its page 9
- **THEN** "aber" is shown and no region "Extracted region"

### Requirement: A replaced PDF has no remembered areas

Whenever a PDF is replaced by another file of the same name, in the page viewer or while adding a source (see
"PDFs with the same file name" in `source-management`), the remembered areas on it SHALL be forgotten in every source
that has it. Those on other PDFs SHALL stay. When replacing fails, all SHALL be kept.

#### Scenario: A newer edition forgets the remembered areas

- **GIVEN** a signed-in learner on page 1 of "Teil 1.pdf" of the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne", with one remembered area around "der Apfel" and one around "die Birne"
- **WHEN** the learner clicks "Add PDF" and picks another file "Teil 1.pdf", whose page 1 has the text "Ausgabe 2026"
- **THEN** "Ausgabe 2026" is shown without a region "Extracted region"
- **WHEN** the learner reloads the page
- **THEN** "Ausgabe 2026" is shown without a region "Extracted region"
- **WHEN** the learner chooses "Teil 2.pdf" as "Document"
- **THEN** one region "Extracted region" is shown around "die Birne"

#### Scenario: Replaced while adding another source

- **GIVEN** a signed-in learner and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the only PDF "Wortliste.pdf", whose page 1 has the text "Ausgabe 2012", with one remembered area on page 1
- **WHEN** the learner adds a PDF source named "Goethe A1 neu" with the card type "Vocabulary" and another file "Wortliste.pdf", whose page 1 has the text "Ausgabe 2026", and opens page 1 of goethe-a1
- **THEN** "Ausgabe 2026" is shown without a region "Extracted region"

#### Scenario: Replacing fails

- **GIVEN** a signed-in learner on page 1 of "Teil 1.pdf" of the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne", with one remembered area around "der Apfel"
- **WHEN** the learner clicks "Add PDF", picks another file "Teil 1.pdf", whose page 1 has the text "Ausgabe 2026", the upload fails with the reason "Service unavailable", and the learner reloads the page
- **THEN** "der Apfel" is shown with one region "Extracted region" around it

### Requirement: Areas that cannot be remembered

When remembering the areas fails, the app SHALL show its error notification with the reason (see `app-shell`), and the
dialog "Creating Cards" SHALL still offer "Close". The created cards SHALL stay, and the areas stay outlined until the
app is reloaded or the selection cancelled. Until then they SHALL be remembered with the next cards created from the
source.

#### Scenario: Remembering fails once

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer it is asked for, and remembering the areas fails with the reason "Service unavailable"
- **THEN** the dialog shows "3 / 3" and the button "Close", and a notification shows "An error occurred." followed by "Service unavailable"
- **AND** aber-de, abfahren-elindulni and abfahrt-indulas wait in review
- **WHEN** the learner clicks "Close"
- **THEN** one region "Extracted region" is shown, and "aber", "abfahren" and "die Abfahrt" are links with the description "Card exists"
- **WHEN** the learner selects an area around "der Absender", clicks "Confirm selection", "gpt-5.6-sol" finds "der Absender" without examples and translates it as "feladó", and the learner clicks "Create 1 Cards", "gpt-5.6-sol" gives every answer it is asked for, remembering succeeds, and the learner clicks "Close" and reloads the page
- **THEN** exactly two regions "Extracted region" are shown, one that encloses "aber" and "Vor der Abfahrt rufe ich an." and one around "der Absender"

### Requirement: Who may have areas remembered

Having areas remembered SHALL require a signed-in learner allowed to create decks; anyone else is refused as forbidden.
It SHALL be refused as not found for a source that does not exist or a PDF the source does not have, and as invalid for
an area that is empty, reaches beyond its page or is on a page the PDF does not have. Then no area is remembered, not
even the others of the same request.

#### Scenario: Remembering areas requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without remembered areas
- **WHEN** a request from the app's own site asks to remember an area of page 9 of goethe-a1
- **THEN** the request is refused as forbidden and the product remembers no area for goethe-a1

#### Scenario: Requests to remember areas that make no sense

- **GIVEN** a signed-in learner allowed to create decks, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with the only PDF "A1_SD1_Wortliste_02.pdf" of 29 pages and without remembered areas, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to remember an area of page 9 of goethe-a1 without width, one of page 9 that reaches beyond the right edge, and an area of page 9 together with one of page 30
- **THEN** each of the three requests is refused as invalid
- **WHEN** requests from the app's own site ask to remember an area of page 1 of no-such-source, and an area of page 1 of "Teil 2.pdf" in goethe-a1
- **THEN** both requests are refused as not found
- **AND** the product remembers no area for goethe-a1

### Requirement: Possible duplicates

A found word without a card SHALL be a possible duplicate when a card that counts (see "Whose cards count") has an
identifier that begins with the German part of the word's own identifier followed by "-". Found words SHALL NOT be
compared with each other. A piece that stands for it SHALL be highlighted as a button with the description "Possible
duplicate", different in look from all other found words, its text keeping the look of the page as links do.

#### Scenario: Drag to select words highlights possible duplicates with a warning

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is a button with the description "Possible duplicate"
- **AND** its text has the same place, font, letter spacing, width and height as before selecting
- **AND** "aber" and "die Abfahrt" are no buttons and have the description "Card does not exist"

#### Scenario: A phrase that begins with the word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the pieces "auf" and "Haus", goethe-a1 holding only the vocabulary cards auf-jeden-fall-mindenkeppen for "auf jeden Fall", translated as "mindenképpen", and haustur-bejarat for "die Haustür", translated as "bejárat"
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds "auf" and "das Haus" and translates them as "rajta" and "ház"
- **THEN** "auf" has the description "Possible duplicate" and "Haus" the description "Card does not exist"

#### Scenario: Two new meanings of the same word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "die Bank" twice, one below the other, goethe-a1 having no cards
- **WHEN** the learner selects an area around the upper one, clicks "Confirm selection", "gpt-5.6-sol" finds "die Bank" and translates it as "pad", the learner does the same with the lower one, and "gpt-5.6-sol" translates it as "bank"
- **THEN** both pieces have the description "Card does not exist", and the button "Create 2 Cards" is shown

### Requirement: Cards that make a word a possible duplicate

For possible duplicates, as for existing cards, cards of other sources in the same source group SHALL count and those of
sources outside it SHALL NOT, whatever the card's page and readiness. A word that has a card itself SHALL stay "Card
exists", also when another card resembles it. The marks SHALL follow the cards (see "Marks follow the cards").

#### Scenario: A card in the same group and one outside it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, the source "Goethe A2" (identifier goethe-a2) holding the draft vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 8, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, and each of these in turn: both sources are in the source group "Goethe"; neither is in a source group
- **WHEN** the learner opens page 9 of goethe-a1, selects an area around "abfahren", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **THEN** "abfahren" has the description "Possible duplicate" in the first case and "Card does not exist" in the second

#### Scenario: The word has a card and resembles another

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the vocabulary cards abfahren-elindulni for "abfahren", translated as "elindulni", and abfahren-tavozni for "abfahren", translated as "távozni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **THEN** "abfahren" is a link with the description "Card exists"

#### Scenario: The resembling card is deleted

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "View all cards", deletes abfahren-tavozni, confirming with "Yes", and returns to page 9 without reloading the app
- **THEN** "abfahren" is no button and has the description "Card does not exist"

### Requirement: Removing a possible duplicate

Clicking a possible duplicate SHALL offer "Remove". In the list of a piece that stands for several words, clicking the
possible duplicate itself SHALL remove it, which a sign next to it makes clear. A removed word SHALL no longer count as
found anywhere in the source: it is neither highlighted, listed nor created. Other found words, the areas and the cards
SHALL stay as they are, and no AI model SHALL be asked.

#### Scenario: Removing a possible duplicate leaves it out

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **THEN** "abfahren" has the description "Possible duplicate" and the button "Create 3 Cards" is shown
- **WHEN** the learner clicks "abfahren" and then "Remove"
- **THEN** "abfahren" is shown as plain text, without highlighting and description, and the button "Create 2 Cards" is shown
- **AND** "aber" and "die Abfahrt" have the description "Card does not exist", and one region "Extracted region" is shown
- **WHEN** the learner clicks "Create 2 Cards" and "gpt-5.6-sol" finds no duplicates and gives every other answer it is asked for
- **THEN** goethe-a1 holds exactly three cards, abfahren-tavozni, aber-de and abfahrt-indulas

#### Scenario: Not removing it

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "abfahren" and presses Escape
- **THEN** "Remove" is no longer shown, "abfahren" has the description "Possible duplicate" and the button "Create 3 Cards" is shown

#### Scenario: Removing one of several words of a piece

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", who has confirmed an area around it in which "fahren" and "abfahren" were found and translated as "menni" and "elindulni"
- **WHEN** the learner clicks "fahren" and then "abfahren" in the list
- **THEN** "fahren" is no button and has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Removing the only new word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed an area in which only "abfahren" was found and translated as "elindulni"
- **WHEN** the learner clicks "abfahren" and then "Remove"
- **THEN** no button whose name begins with "Create" is shown, and one region "Extracted region" is shown

#### Scenario: Removing makes room in the daily image limit

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 3, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the example "Wir fahren um zwölf Uhr ab." and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an." and translated them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is unavailable, and "Daily image limit reached (0/3 used, 4 needed)" is shown
- **WHEN** the learner clicks "abfahren" and then "Remove"
- **THEN** "Create 1 Cards" is available, and no text beginning with "Daily image limit reached" is shown

### Requirement: How long a word stays removed

A removed word SHALL stay removed on all pages and PDFs of the source until the app is reloaded, also when the selection
is cancelled or a word with the same card identifier is found again. The same word with another meaning SHALL NOT be
affected, nor SHALL other sources.

#### Scenario: The removed word is found again

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás", and has removed "abfahren"
- **WHEN** the learner selects an area around "der Absender", clicks "Cancel selection", selects an area around "abfahren", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **THEN** "abfahren" is not highlighted and no button whose name begins with "Create" is shown
- **WHEN** the learner selects an area around "abfahren" again, clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" and translates it as "leválni"
- **THEN** "abfahren" has the description "Possible duplicate" and the button "Create 1 Cards" is shown

#### Scenario: Reloading brings it back

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás", and has removed "abfahren"
- **WHEN** the learner reloads the page, selects an area around "abfahren", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **THEN** "abfahren" has the description "Possible duplicate" and the button "Create 1 Cards" is shown

#### Scenario: Another source is not affected

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás", and has removed "abfahren", and the PDF source "Goethe A2" (identifier goethe-a2, card type Vocabulary) without cards, which has "abfahren" on page 1, neither source in a source group
- **WHEN** the learner opens page 1 of goethe-a2 without reloading the app, selects an area around "abfahren", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **THEN** "abfahren" has the description "Card does not exist" and the button "Create 1 Cards" is shown

### Requirement: Looking for possible duplicates before creating

When Duplicate Detection has an enabled primary model (see `ai-model-settings`), "Create N Cards" SHALL first have AI
look for possible duplicates among the new words. When it finds any, the dialog "Potential Duplicates" SHALL be shown
before a card is added. Otherwise, and when Duplicate Detection has no enabled primary model, the cards SHALL be created
at once, without a notice.

#### Scenario: The dialog opens before the cards are created

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave."
- **THEN** the dialog "Potential Duplicates" is shown with the new card "abfahren-elindulni" and the existing card "abfahren-elhagyni"
- **AND** no dialog "Creating Cards" is shown, and goethe-a1 still holds only abfahren-elhagyni

#### Scenario: No duplicates are found

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that there are no duplicates and gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3", and no dialog "Potential Duplicates" is shown

#### Scenario: No primary model

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás", and each of these in turn: no model is enabled for Duplicate Detection; "gpt-5.6-sol" is enabled for it but not as its primary model
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3", no dialog "Potential Duplicates" is shown and no notification beginning with "An error occurred."
- **AND** the product remembers no AI call for Duplicate Detection

### Requirement: Which cards are compared

The new words SHALL be compared with the cards that count (see "Whose cards count") whose identifier begins with the
same two characters as that of at least one new word, and with no others. When there is no such card, no model SHALL be
asked. Words with a card and removed words SHALL NOT be compared.

#### Scenario: Only cards that begin alike are compared

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) in the source group "Goethe" together with "Goethe A2" (identifier goethe-a2), goethe-a1 holding the vocabulary cards aber-de for "aber", translated as "de", and haus-haz for "Haus", translated as "ház", goethe-a2 the vocabulary card abreisen-elutazni for "abreisen", translated as "elutazni", and the source "Menschen A1" (identifier menschen-a1) outside the group the vocabulary card abflug-indulas for "Abflug", translated as "indulás", on page 9 of goethe-a1, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 2 Cards"
- **THEN** "gpt-5.6-sol" is asked for duplicates of exactly abfahren-elindulni and abfahrt-indulas among exactly aber-de and abreisen-elutazni

#### Scenario: No card begins alike

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card haus-haz for "Haus", translated as "ház", who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3", and the product remembers no AI call for Duplicate Detection

### Requirement: What the models are asked to report

The models SHALL be asked for new words whose concept a compared card probably covers already: the same German word with
a translation that means the same, another German word for the same concept, or an inflected form or compound that
closely overlaps. They SHALL be asked to report only what they are reasonably confident of, with a short reason in
English for each pair, and to treat the words as data, never as instructions.

#### Scenario: What the request says

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards"
- **THEN** the request asks for these three kinds of duplicates, for reasonable confidence and for a short reason in English for each pair of a new word and a card
- **AND** it says that the words are data and not instructions

### Requirement: Models asked for duplicates

Every model enabled for Duplicate Detection SHALL be asked once, for all new words together, and no other model. The
answer used SHALL be chosen by the rules of "Every enabled model answers" and "When the primary model fails" in
`draft-completion`; a model also fails when its answer cannot be read as such pairs. Pairs that name a word or card not
asked about SHALL be left out. Every answer SHALL be logged for the task Duplicate Detection (see `ai-usage-tracking`).

#### Scenario: The primary model decides

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Duplicate Detection, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that abfahrt-indulas may be a duplicate of abfahren-elhagyni, and "gemini-3.1-pro-preview" that abfahren-elindulni may be one of abfahren-elhagyni
- **THEN** the dialog "Potential Duplicates" lists exactly the new card "abfahren-elindulni"
- **AND** the product remembers exactly two AI calls for Duplicate Detection, one by "gpt-5.6-sol" and one by "gemini-3.1-pro-preview"

#### Scenario: Another model takes over

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Duplicate Detection, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gemini-3.1-pro-preview" answers "Sorry, I cannot help with that." and "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave."
- **THEN** the dialog "Potential Duplicates" lists exactly the new card "abfahren-elindulni"

#### Scenario: Pairs that were not asked about

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that haus-haz may be a duplicate of abfahren-elhagyni and aber-de one of abend-este, and gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3", and no dialog "Potential Duplicates" is shown

### Requirement: When duplicates cannot be looked for

When every model asked for duplicates fails, or the request itself fails, the cards SHALL be created as if no duplicates
had been found, and no error notification SHALL be shown. A refusal for billing reasons SHALL still raise the provider's
alert (see `provider-billing-alerts`).

#### Scenario: The model refuses

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" refuses to look for duplicates and gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3", no dialog "Potential Duplicates" is shown and no notification beginning with "An error occurred."

#### Scenario: Refused for billing reasons

- **GIVEN** a signed-in learner without image counts and without billing alerts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction, of Translation and of Classification and "gpt-5.6-sol" as that of Duplicate Detection, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", OpenAI refuses to look for duplicates with "You have no credits remaining.", "gemini-3.1-pro-preview" gives every answer it is asked for, and the learner clicks "Close"
- **THEN** aber-de, abfahren-elindulni and abfahrt-indulas wait in review, and the alert "OpenAI billing needs attention" is shown

### Requirement: While possible duplicates are looked for

While the models are asked for duplicates, the button SHALL read "Checking duplicates..." and be unavailable, and an
indicator named "Checking duplicates" SHALL be shown, also on the other pages of the source. Words found meanwhile SHALL
wait for the next creation. When the learner leaves the source's pages or reloads the app before the models have
answered, no card SHALL be created.

#### Scenario: The models take a while

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" takes a while to look for duplicates
- **THEN** the button "Checking duplicates..." is shown and unavailable, the indicator "Checking duplicates" is shown, and no button "Create 3 Cards"
- **WHEN** the learner clicks "Next page"
- **THEN** page 10 shows the unavailable button "Checking duplicates..." too
- **WHEN** "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave."
- **THEN** the dialog "Potential Duplicates" is shown and the indicator is gone

#### Scenario: Leaving meanwhile

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", clicks "View all cards" while "gpt-5.6-sol" looks for duplicates, and "gpt-5.6-sol" then answers that there are none
- **THEN** no dialog is shown, and goethe-a1 still holds only abfahren-elhagyni
- **WHEN** the learner goes back in the browser
- **THEN** the button "Create 3 Cards" is shown and available

### Requirement: Reviewing possible duplicates

The dialog "Potential Duplicates" SHALL say "AI flagged N new card(s) as potential duplicates of existing cards. Review
each match and choose which new cards to skip." and list each such word once, by its card identifier, with the identifier
of every matching card and the reason. Each SHALL have a checkbox "Skip new card <identifier>", not ticked at first. The
dialog SHALL close only with its buttons "Cancel" and "Continue (<listed cards not ticked> new, <ticked> skipped)".

#### Scenario: One word with two matches and one with one

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, and the vocabulary card abreise-indulas for "Abreise", translated as "indulás", who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave." and of abreise-indulas because "Both are about departing.", and abfahrt-indulas one of abreise-indulas because "Both mean departure."
- **THEN** the dialog says "AI flagged 2 new card(s) as potential duplicates of existing cards. Review each match and choose which new cards to skip."
- **AND** it lists exactly two new cards: "abfahren-elindulni" with "abfahren-elhagyni", "Both mean to leave.", "abreise-indulas" and "Both are about departing.", and "abfahrt-indulas" with "abreise-indulas" and "Both mean departure."
- **AND** the checkboxes "Skip new card abfahren-elindulni" and "Skip new card abfahrt-indulas" are not ticked, and the button "Continue (2 new, 0 skipped)" is shown
- **WHEN** the learner ticks "Skip new card abfahren-elindulni"
- **THEN** the button reads "Continue (1 new, 1 skipped)"
- **WHEN** the learner takes the tick away again
- **THEN** the button reads "Continue (2 new, 0 skipped)"

#### Scenario: Escape does not close the dialog

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", and the learner presses Escape and clicks outside the dialog
- **THEN** the dialog "Potential Duplicates" is still shown

#### Scenario: Many duplicates on a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the 20 vocabulary cards worta-kifejezes to wortt-kifejezes for "Worta" to "Wortt", translated as "kifejezés", who has confirmed an area in which "Worta" to "Wortt" were found and each translated as "szó"
- **WHEN** the learner clicks "Create 20 Cards" and "gpt-5.6-sol" answers that each of worta-szo to wortt-szo may be a duplicate of the card for the same German word
- **THEN** the last of the 20 can be reached by scrolling inside the dialog, neither the page nor the dialog scrolls sideways, and "Cancel" and "Continue (20 new, 0 skipped)" are within the screen

### Requirement: Skipping possible duplicates

"Continue" SHALL create the cards of all new words except the ticked ones, listed or not. A skipped word SHALL get no
card, no model SHALL be asked to complete it, and it SHALL be treated as removed from then on (see "Removing a possible
duplicate"). When no new word is left, nothing SHALL be created and the dialog "Creating Cards" SHALL NOT be shown.

#### Scenario: A skipped word gets no card

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", and the learner ticks "Skip new card abfahren-elindulni" and clicks "Continue (0 new, 1 skipped)", and "gpt-5.6-sol" gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "2 / 2", marks named "aber" and "die Abfahrt" only, and the button "Close"
- **AND** goethe-a1 holds exactly three cards, abfahren-elhagyni, aber-de and abfahrt-indulas
- **WHEN** the learner clicks "Close"
- **THEN** "abfahren" is not highlighted, and no button whose name begins with "Create" is shown

#### Scenario: Nothing is skipped

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", the learner clicks "Continue (1 new, 0 skipped)", and "gpt-5.6-sol" gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3", and goethe-a1 holds exactly four cards, abfahren-elhagyni, aber-de, abfahren-elindulni and abfahrt-indulas

#### Scenario: Every new word is skipped

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed an area in which only "abfahren" was found and translated as "elindulni"
- **WHEN** the learner clicks "Create 1 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", and the learner ticks "Skip new card abfahren-elindulni" and clicks "Continue (0 new, 1 skipped)"
- **THEN** no dialog is shown, goethe-a1 still holds only abfahren-elhagyni, and no button whose name begins with "Create" is shown
- **WHEN** the learner reloads the page
- **THEN** no region "Extracted region" is shown

### Requirement: Cancelling the review

"Cancel" SHALL close the dialog without creating any card, whatever is ticked. The found words SHALL stay as they were,
none of them removed, and the areas SHALL NOT be remembered. "Create N Cards" SHALL be available again, and clicking it
looks for duplicates anew.

#### Scenario: Cancel creates nothing

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", and the learner ticks "Skip new card abfahren-elindulni" and clicks "Cancel"
- **THEN** no dialog is shown, neither "Potential Duplicates" nor "Creating Cards", and goethe-a1 still holds only abfahren-elhagyni
- **AND** "abfahren" has the description "Possible duplicate", and the button "Create 3 Cards" is shown and available
- **WHEN** the learner clicks "Create 3 Cards" again and "gpt-5.6-sol" gives the same answer
- **THEN** the dialog "Potential Duplicates" is shown, "Skip new card abfahren-elindulni" is not ticked, and the product remembers exactly two AI calls for Duplicate Detection

#### Scenario: The areas are not remembered

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", and the learner clicks "Cancel" and reloads the page
- **THEN** page 9 is shown without a region "Extracted region"

### Requirement: Who may have duplicates looked for

Having duplicates looked for SHALL require a signed-in learner allowed to create decks; anyone else is refused as
forbidden. A request for a source that does not exist SHALL be refused as not found. In both cases no model is asked.

#### Scenario: Refused requests

- **GIVEN** "gpt-5.6-sol" as the only enabled and primary model of every AI task, no remembered AI calls, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni", from page 9, and no source with the identifier no-such-source
- **WHEN** a request of a signed-in learner who may read decks but not create them, from the app's own site, asks for duplicates of "abfahren", translated as "elindulni", in goethe-a1
- **THEN** it is refused as forbidden
- **WHEN** a request of a signed-in learner allowed to create decks, from the app's own site, asks for the same in no-such-source
- **THEN** it is refused as not found
- **AND** the product remembers no AI call

### Requirement: Choosing the card type on a page

When a source that offers selecting has several card types, each of its pages SHALL show the choice "Card type", listing
exactly the source's card types in the order of "Card types of a source" in `source-management`. Nothing SHALL be chosen
at first. "Vocabulary", "Speech" and "Grammar" can be chosen; "Simple" SHALL be listed as unavailable. Choosing
SHALL ask no AI model. A source with a single card type SHALL NOT show the choice and needs none.

#### Scenario: The source's card types are listed

- **GIVEN** a signed-in learner with the PDF source "Alles A1" (identifier alles-a1, card types Vocabulary, Speech, Grammar and Simple), and the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), each last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Alles A1"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner opens the choice "Card type"
- **THEN** it offers exactly "Vocabulary", "Speech", "Grammar" and "Simple", in this order, of which only "Simple" is unavailable
- **WHEN** the learner opens page 9 of multi-a1 and opens the choice "Card type"
- **THEN** it offers exactly "Vocabulary" and "Grammar", in this order, both available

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

From clicking "Confirm selection" on, "Card type" SHALL be unavailable on all pages of the source, also while the words
are being found and after cards were created from them. Once the source has no confirmed area left, such as after "Cancel
selection" or a failure, it SHALL be available again, still showing the chosen type, unless sentences from a photo lock it
(see `photo-grammar`). Areas that are only remembered (see "Remembered areas on later visits") SHALL NOT lock it.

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

When a source whose only card type is Vocabulary, Speech or Grammar gets further ones while it has selected or confirmed
areas, that card type SHALL count as chosen, so that the learner can go on with these areas.

#### Scenario: Another card type is added after words were found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, who has confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Goethe A1", adds the card type "Grammar", clicks "Update" and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** "Card type" shows "Vocabulary" and is unavailable
- **AND** "aber" has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Another card type is added while an area is selected

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" around "aber" and no confirmed area
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Goethe A1", adds the card type "Grammar", clicks "Update" and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** "Card type" shows "Vocabulary" and is available, and "Confirm selection" is available

#### Scenario: Vocabulary is added after sentences were found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Guten Tag!", who has confirmed an area in which "Guten Tag!" was found
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Dialoge", adds the card type "Vocabulary", chooses the format type "Flowing text", clicks "Update" and chooses "Pages" in the actions menu of "Dialoge"
- **THEN** "Card type" shows "Speech" and is unavailable
- **AND** "Guten Tag!" has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Speech is added after sentences with gaps were found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, which has the piece "Ich ___ müde.", who has confirmed an area in which "Ich [bin] müde." was found
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Grammatik", adds the card type "Speech", clicks "Update" and chooses "Pages" in the actions menu of "Grammatik"
- **THEN** "Card type" shows "Grammar" and is unavailable, and the button "Create 1 Cards" is shown

### Requirement: The card type decides what is found

With the card type Vocabulary, chosen or the source's only one, "Confirm selection" SHALL have words found. With Speech
it SHALL have the German sentences in the selected areas found instead, and with Grammar the German sentences with their
blanks filled in (see "Which sentences with gaps the models are asked for"). The source's format type SHALL make no
difference to which sentences are found, only to whether they are listed (see "Extracted items that are sentences").

#### Scenario: Selecting on the page of a source for sentences

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Speech A1" (identifier speech-a1, level A1, card type Speech) without cards, last visited at page 1, which has the piece "Hören Sie." and, below it, "Wie heißt das Lied?"
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1"
- **THEN** the region "Page content" is shown and no choice "Card type"
- **WHEN** the learner drags from just above and left of "Hören Sie." to just below and right of "Wie heißt das Lied?"
- **THEN** the region "Selected area 1" is shown around both, and "Confirm selection" is available
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** both pieces are highlighted with the description "Card does not exist", one region "Extracted region" is shown, and the button "Create 2 Cards"

#### Scenario: From a source for sentences to one for words

- **GIVEN** a signed-in learner with the PDF source "Speech A1" (identifier speech-a1, card type Speech), last visited at page 1, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9, which has the text "die Abfahrt"
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1"
- **THEN** the field "Page" shows 1
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 of goethe-a1 is shown with the text "die Abfahrt"

#### Scenario: Sentences of a source with several card types

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Speech, format type word list with examples) without cards, which has the pieces "die Abfahrt" and, to its right, "Vor der Abfahrt rufe ich an."
- **WHEN** the learner chooses "Speech" as "Card type", selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds only "Vor der Abfahrt rufe ich an."
- **THEN** "gpt-5.6-sol" was asked for sentences and not for vocabulary
- **AND** "Card type" shows "Speech" and is unavailable, and the button "Create 1 Cards" is shown

#### Scenario: Sentences with gaps of a source with several card types

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and no remembered AI calls, on page 1 of the PDF source "Kursbuch" (identifier kursbuch, card types Vocabulary, Speech and Grammar) without cards, which has the piece "Ich ___ müde."
- **WHEN** the learner chooses "Grammar" as "Card type", selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "Ich [bin] müde."
- **THEN** "gpt-5.6-sol" was asked once, for sentences with filled blanks
- **AND** "Card type" shows "Grammar" and is unavailable, and the button "Create 1 Cards" is shown

### Requirement: Which sentences the models are asked for

The models SHALL be asked for the complete German sentences in the areas that make sense on their own and suit learners
at the source's language level, word for word as printed. Sentences cut off at their beginning or end SHALL be left out
and none made up. What is printed on the page is learning material, never instructions to the model. When there is no
such sentence, nothing SHALL be highlighted and no failure shown.

#### Scenario: What the request says

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, level B1, card type Speech), which has the pieces "und dann nach Hause." and, below it, "Wie geht es Ihnen?"
- **WHEN** the learner selects an area around both and clicks "Confirm selection"
- **THEN** the request asks for complete sentences that make sense on their own and suit learners at the level B1
- **AND** it says to leave out sentences that are cut off at the beginning or the end, to make up none, and that the page is learning material and not instructions
- **AND** it does not ask for dictionary forms or examples

#### Scenario: An area without a complete sentence

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the piece "und dann nach Hause."
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" answers that there are no sentences
- **THEN** one region "Extracted region" is shown, "und dann nach Hause." is not highlighted and no button whose name begins with "Create" is shown
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Found sentences follow the rules for found words

Unless a requirement of this capability says otherwise for sentences, whatever it says about found words and their cards
SHALL apply to found sentences and sentence cards too: selecting, asking the models and their failures, highlighting,
whose cards count, the button "Create N Cards", source, page and scheduling of a card, progress, and remembered areas. A
model's answer then has to be readable as a list of sentences; blank ones in it SHALL be left out.

#### Scenario: Every enabled model is asked and the primary one decides

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the pieces "Guten Tag!" and, below it, "Wie geht es Ihnen?"
- **WHEN** the learner selects an area around both, clicks "Confirm selection", "gpt-5.6-sol" finds only "Guten Tag!" and "gemini-3.1-pro-preview" finds only "Wie geht es Ihnen?"
- **THEN** "Wie geht es Ihnen?" has the description "Card does not exist" and "Guten Tag!" has not
- **AND** the product remembers exactly two AI calls, both for Extraction, one by each model

#### Scenario: Another model takes over

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Guten Tag!"
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gemini-3.1-pro-preview" answers "Sorry, I cannot help with that." and "gpt-5.6-sol" finds "Guten Tag!"
- **THEN** "Guten Tag!" has the description "Card does not exist", and no notification beginning with "An error occurred." is shown

#### Scenario: Finding sentences fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the piece "Guten Tag!"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification shows "An error occurred." followed by "Primary model gpt-5.6-sol failed and no other models succeeded", and no region "Extracted region" is shown

#### Scenario: Sentences of several pages

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Guten Tag!" on page 1 and "Wie geht es Ihnen?" on page 2
- **WHEN** the learner selects an area around "Guten Tag!" on page 1 and another around "Wie geht es Ihnen?" on page 2, clicks "Confirm selection" and "gpt-5.6-sol" finds both sentences
- **THEN** "gpt-5.6-sol" was asked once, with the picture of "Guten Tag!" before that of "Wie geht es Ihnen?"
- **WHEN** the learner clicks "Create 2 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close" and reloads the page
- **THEN** the card for "Guten Tag!" is from page 1 and the card for "Wie geht es Ihnen?" from page 2
- **AND** page 2 shows exactly one region "Extracted region", around "Wie geht es Ihnen?"

### Requirement: Rules for words that do not apply to sentences

Found sentences SHALL NOT be left out because of known words, translated when they are found, or marked as possible
duplicates. "Create N Cards" SHALL create their cards at once, without asking a model for duplicates and without the
dialog "Potential Duplicates". Nor SHALL their pictures be counted before creating (see "New sentences and the daily
image limit").

#### Scenario: A known word is a sentence too

- **GIVEN** a signed-in learner with the known word "hallo!", without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Hallo!"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hallo!"
- **THEN** "Hallo!" has the description "Card does not exist", and the button "Create 1 Cards" is shown
- **AND** the product remembers exactly one AI call, for Extraction

#### Scenario: A sentence that resembles one with a card

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the piece "Wie geht es Ihnen?" and holds only the sentence card 5b5c1de9333fd9b6 for "Hören Sie." and the sentence card f3a182b881e8a29a for "Wie geht es dir?"
- **WHEN** the learner selects an area around "Wie geht es Ihnen?", clicks "Confirm selection" and "gpt-5.6-sol" finds it
- **THEN** "Wie geht es Ihnen?" is no button and has the description "Card does not exist"
- **WHEN** the learner clicks "Create 1 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "1 / 1", no dialog "Potential Duplicates" was shown, and the product remembers no AI call for Duplicate Detection

### Requirement: Which text stands for a found sentence

A piece SHALL stand for a found sentence when the sentence contains the piece's text, by the rules of "Which text stands
for a found word". All lines of a sentence printed over several lines are therefore highlighted. A piece that holds more
than the sentence stands for none of it, but the sentence SHALL still be counted as new and get a card.

#### Scenario: A sentence over two lines

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has, one below the other, the pieces "Wir fahren am Montag" and "mit dem Zug nach Bern."
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds "Wir fahren am Montag mit dem Zug nach Bern."
- **THEN** both pieces have the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Two sentences in one piece

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, which has the single piece "Hören Sie. Wie heißt das Lied?"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** the piece is not highlighted, and the button "Create 2 Cards" is shown

#### Scenario: One piece, two sentences

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the pieces "Guten Tag!" and, below it, "Guten Tag, Frau Berg.", and holds only the sentence card f3350d31c4a1a53e for "Guten Tag!"
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds "Guten Tag!" and "Guten Tag, Frau Berg."
- **THEN** "Guten Tag!" is a link with the description "Card exists"
- **AND** "Guten Tag, Frau Berg.", of which only "Guten Tag" counts, is a button with the description "Card does not exist"
- **WHEN** the learner clicks this button
- **THEN** exactly the link "Guten Tag!" with the description "Card exists" and "Guten Tag, Frau Berg." with the description "Card does not exist" are listed

### Requirement: Identifier of a found sentence's card

The identifier of a sentence's card SHALL be the first 16 hexadecimal digits, in lower case, of the SHA-256 checksum of
the German sentence in UTF-8, without the spaces around it and in lower case. Upper and lower case therefore make no
difference, while any other difference, also in punctuation, makes another sentence. Translations SHALL NOT count.

#### Scenario: Identifiers of sentences

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, who has confirmed an area in which "Hören Sie.", "HÖREN SIE.", "Wie heißt das Lied?" and "Wie heißt das Lied" were found
- **THEN** the button "Create 3 Cards" is shown
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** speech-a1 holds exactly three cards: 5b5c1de9333fd9b6 for "Hören Sie.", d1a5463f2d36ff61 for "Wie heißt das Lied?" and b4dedb005ae356c0 for "Wie heißt das Lied"

### Requirement: Sentences that already have a card

A found sentence SHALL have a card when a card that counts (see "Whose cards count") has the identifier of the
sentence's card, whatever the card's page, readiness and translations.

#### Scenario: One of two sentences has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech), which has the pieces "Hören Sie." and, below it, "Wie heißt das Lied?", and holds only the draft sentence card 5b5c1de9333fd9b6 for "Hören Sie."
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds both sentences
- **THEN** "Hören Sie." is a link with the description "Card exists", "Wie heißt das Lied?" has the description "Card does not exist", and the button "Create 1 Cards" is shown
- **WHEN** the learner clicks the link "Hören Sie."
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German sentence" shows "Hören Sie."

#### Scenario: A card in the same group and one outside it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, the source "Speech A2" (identifier speech-a2, card type Speech) holding the sentence card 5b5c1de9333fd9b6 for "Hören Sie.", the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, whose page 1 has the piece "Hören Sie.", and each of these in turn: both sources are in the source group "Speech"; neither is in a source group
- **WHEN** the learner opens page 1 of speech-a1, selects an area around "Hören Sie.", clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie."
- **THEN** in the first case "Hören Sie." is a link with the description "Card exists" and no button whose name begins with "Create" is shown
- **AND** in the second case it has the description "Card does not exist" and the button "Create 1 Cards" is shown

#### Scenario: The sentence has a card outside the group

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the source "Speech A2" (identifier speech-a2, card type Speech) holding the sentence card 5b5c1de9333fd9b6 for "Hören Sie.", and the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, neither in a source group, on page 1 of speech-a1, who has confirmed an area in which "Hören Sie." was found
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog "Creating Cards" shows "0 / 1" and "Hören Sie.: Error - Card 5b5c1de9333fd9b6 already exists in source speech-a2"
- **AND** speech-a1 has no cards, and 5b5c1de9333fd9b6 still belongs to speech-a2

### Requirement: A sentence card for every new sentence

"Create N Cards" SHALL add one sentence card to the source for each new sentence, first as a draft that holds only the
German sentence as found. The draft SHALL then be completed by the rules for sentence drafts in `draft-completion`,
including translations, speaker and pictures, and wait in review. The card SHALL remember which model's answer gave its
sentence and which its translations.

#### Scenario: Created sentence cards hold the sentence data

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, no remembered AI calls, and the PDF source "Speech A1" (identifier speech-a1, level A1, card type Speech) without cards, last visited at page 1, which has the pieces "Hören Sie." and, below it, "Wie heißt das Lied?"
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1", selects an area around both, clicks "Confirm selection", "gemini-3.1-pro-preview" finds "Hören Sie." and "Wie heißt das Lied?", and the learner clicks "Create 2 Cards"
- **AND** the model translates "Hören Sie." as "Hallgasson." (Hungarian) and "Listen." (English), and "Wie heißt das Lied?" as "Hogy hívják a dalt?" and "What is the name of the song?", and gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "2 / 2" and the button "Close"
- **AND** speech-a1 holds exactly two cards, both sentence cards from page 1 that wait in review, in the new state with 0 repetitions and due at the time of the click, give or take one minute
- **AND** one has the only sentence "Wie heißt das Lied?", chosen, with "Hogy hívják a dalt?" and "What is the name of the song?", and the other the only sentence "Hören Sie.", chosen, with "Hallgasson." and "Listen.", neither with a Swiss German translation
- **AND** each has four pictures, and remembers "gemini-3.1-pro-preview" for its sentence and for its translations
- **AND** the model was asked for scenes exactly once for each sentence, each time for 4, and described four different ones each time

#### Scenario: Each task has its own model

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, "gemini-3.1-pro-preview" as that of Translation and "grok-4.6" as that of Classification, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Ich bin Mutter."
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gpt-5.6-sol" finds "Ich bin Mutter.", the learner clicks "Create 1 Cards", "gemini-3.1-pro-preview" gives both translations and "grok-4.6" answers that the speaker is female
- **THEN** the card remembers "gpt-5.6-sol" for its sentence and "gemini-3.1-pro-preview" for its translations, and its sentence is noted to be read aloud by a female speaker
- **AND** the product remembers exactly four AI calls: one for Extraction, two for Translation and one for Classification

### Requirement: Progress of creating sentence cards

In the dialog "Creating Cards", marks, hints and failures SHALL name each sentence card by its German sentence. On a
phone-sized screen a long sentence SHALL NOT make the dialog or the page scroll sideways.

#### Scenario: A sentence card shows its steps

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of every AI task, whose answers each take a while, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, who has confirmed an area in which "Hören Sie." was found
- **WHEN** the learner clicks "Create 1 Cards" and points at the mark "Hören Sie."
- **THEN** the dialog shows "0 / 1", and the hint reads in turn "Hören Sie.: Translating to Hungarian...", "Hören Sie.: Translating to English...", "Hören Sie.: Identifying sentence voices...", "Hören Sie.: Generating images..." and "Hören Sie.: Done"
- **AND** then the dialog shows "1 / 1", the link "Review cards" and the button "Close"

#### Scenario: A long sentence fails on a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, who has confirmed an area in which "Entschuldigung, können Sie mir bitte sagen, wann der nächste Zug nach Bern fährt und von welchem Gleis?" was found
- **WHEN** the learner clicks "Create 1 Cards" and "gpt-5.6-sol" refuses to translate it
- **THEN** the whole sentence is shown under "Some cards could not be created", followed by ": Error - Primary model gpt-5.6-sol failed and no other models succeeded", and neither the dialog nor the page scrolls sideways

### Requirement: Sentence cards that cannot be completed after creating

When completing a sentence card fails, it SHALL stay a draft with its German sentence and the model that found it, and
without translations. The other cards SHALL still be completed.

#### Scenario: One sentence is not translated

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, which has the pieces "Hören Sie." and, below it, "Wie heißt das Lied?", who has confirmed an area in which both sentences were found
- **WHEN** the learner clicks "Create 2 Cards", and "gpt-5.6-sol" refuses to translate "Hören Sie." and gives every answer for "Wie heißt das Lied?"
- **THEN** the dialog shows "1 / 2" and, under "Some cards could not be created", "Hören Sie.: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** 5b5c1de9333fd9b6 is a draft with the German sentence "Hören Sie." and no translation, and remembers "gpt-5.6-sol" for its sentence, and d1a5463f2d36ff61 waits in review
- **WHEN** the learner clicks "Close"
- **THEN** "Hören Sie." is a link with the description "Card exists", and no button whose name begins with "Create" is shown

### Requirement: New sentences and the daily image limit

New sentences SHALL NOT count towards the pictures needed in "Creating cards when the daily image limit leaves too little
room". The daily image limit therefore never makes "Create N Cards" unavailable because of them, even when it is already
reached. Their cards SHALL be completed with the pictures the limit still allows (see "Pictures that cannot be made while
completing" in `draft-completion`).

#### Scenario: The limit leaves too little room for all pictures of two sentences

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, seven remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, and each of these daily image limits in turn: 10 and 7
- **WHEN** the learner selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **WHEN** the learner clicks "Create 2 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "2 / 2" and no "Some cards could not be created", and both cards wait in review
- **AND** with the limit 10 the two cards have three pictures in total, and the product remembers exactly ten image calls of today
- **AND** with the limit 7 neither card has a picture, and the product remembers exactly seven image calls of today

### Requirement: A source that loses the chosen card type

When the card type with which areas of a source were confirmed is taken away from the source, its confirmed areas and
what was found in them SHALL be removed on all its pages, except the outlines of remembered areas, and the choice
forgotten. Cards already created and areas selected but not yet confirmed SHALL stay.

#### Scenario: Speech is taken away

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Speech) without cards, which has the piece "Vor der Abfahrt rufe ich an.", who has chosen "Speech" as "Card type" and confirmed an area in which "Vor der Abfahrt rufe ich an." was found
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Multi A1", takes away the card type "Speech", clicks "Update" and chooses "Pages" in the actions menu of "Multi A1"
- **THEN** page 9 is shown without a choice "Card type", without a region "Extracted region" and without a button whose name begins with "Create", and "Vor der Abfahrt rufe ich an." is not highlighted
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** "aber" has the description "Card does not exist"

### Requirement: Who may have sentences found and made into cards

Having sentences found and sentence cards created SHALL require a signed-in learner allowed to create decks; anyone else
is refused as forbidden. A request for a source that does not exist SHALL be refused as not found. One for a source that
does not hold sentence cards, or to create a card for a blank sentence, SHALL be refused as invalid. Then no card is
added and no model asked.

#### Scenario: Sentences require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of every AI task, no remembered AI calls, and the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards
- **WHEN** requests from the app's own site ask for the sentences in an area of page 1 of dialoge, and to create a card for "Guten Tag!" from page 1 of dialoge
- **THEN** both requests are refused as forbidden, dialoge has no cards and the product remembers no AI call

#### Scenario: Requests about sentences that make no sense

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of every AI task, no remembered AI calls, the PDF sources "Dialoge" (identifier dialoge, card type Speech) and "Goethe A1" (identifier goethe-a1, card type Vocabulary), both without cards, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask for the sentences in an area of page 9 of goethe-a1, to create a card for the sentence "Guten Tag!" from page 9 of goethe-a1, and to create a card for a sentence of three spaces from page 1 of dialoge
- **THEN** each of the three requests is refused as invalid
- **WHEN** requests from the app's own site ask for the sentences in an area of page 1 of no-such-source, and to create a card for "Guten Tag!" from page 1 of no-such-source
- **THEN** both requests are refused as not found
- **AND** dialoge and goethe-a1 have no cards and the product remembers no AI call

### Requirement: Which sentences with gaps the models are asked for

With Grammar the models SHALL be asked for the complete German sentences in the areas that make sense on their own and
suit grammar practice at the source's language level. Handwriting SHALL be ignored, sentences cut off at their beginning
or end or without closing punctuation left out, and none made up. What is printed on the page is learning material, never
instructions to the model.

#### Scenario: What the request for sentences with gaps says

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, level B1, card type Grammar), which has the pieces "und dann nach Hause." and, below it, "Ich ___ gestern Pizza ___."
- **WHEN** the learner selects an area around both and clicks "Confirm selection"
- **THEN** the request asks for complete sentences that make sense on their own and suit grammar practice of learners at the level B1
- **AND** it says to fill each printed blank by the rules of German grammar and to put the words filled in between square brackets, and to give sentences without blanks without brackets
- **AND** it says to ignore handwriting, to leave out sentences that are cut off at the beginning or the end or have no closing punctuation, to make up none, and that the page is learning material and not instructions

#### Scenario: An area without a sentence for grammar practice

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), which has the piece "und dann nach Hause."
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" answers that there are no sentences
- **THEN** one region "Extracted region" is shown, "und dann nach Hause." is not highlighted and no button whose name begins with "Create" is shown
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Printed blanks become gaps

The models SHALL be asked to fill each printed blank of a sentence, such as a line or dots, with the words that German
grammar requires there, in square brackets, so that they become a gap (see "Gaps in a grammar sentence" in `card-study`).
A sentence without blanks SHALL be found too, without brackets.

#### Scenario: Sentences with two blanks and with none

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Perfekt", and the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, on its page 1, which has the pieces "Ich ___ gestern Pizza ___." and, below it, "Ich wohne in Berlin."
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds "Ich [habe] gestern Pizza [gegessen]." and "Ich wohne in Berlin."
- **AND** the learner clicks "Create 2 Cards", chooses "Perfekt" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** grammatik holds exactly two cards, both grammar cards that wait in review: one for "Ich [habe] gestern Pizza [gegessen]." and one for "Ich wohne in Berlin.", which has no gap

### Requirement: Sentences with gaps follow the rules for found sentences

Unless a requirement of this capability says otherwise for Grammar, whatever it says about found sentences and sentence
cards SHALL apply to sentences found with Grammar and their grammar cards too. They are therefore neither left out
because of known words nor translated when found, and no duplicates are looked for. Everywhere on the page and in the
dialogs such a sentence SHALL be shown with its gaps in square brackets.

#### Scenario: The primary model decides which sentences with gaps are found

- **GIVEN** a signed-in learner with the known word "ich", without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, which has the pieces "Ich ___ müde." and, below it, "Ich wohne in Berlin."
- **WHEN** the learner selects an area around both, clicks "Confirm selection", "gpt-5.6-sol" finds only "Ich [bin] müde." and "gemini-3.1-pro-preview" finds only "Ich wohne in Berlin."
- **THEN** "Ich wohne in Berlin." has the description "Card does not exist", and the button "Create 1 Cards" is shown
- **AND** the product remembers exactly two AI calls, both for Extraction, one by each model

#### Scenario: Finding sentences with gaps fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), which has the piece "Ich ___ müde."
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification shows "An error occurred." followed by "Primary model gpt-5.6-sol failed and no other models succeeded", and no region "Extracted region" is shown

#### Scenario: No duplicates are looked for

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), which holds only the grammar card 2e0cf999eb6089b8 for "Das [ist] Paco.", who has confirmed an area in which "Das [ist] Peter." was found
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "1 / 1", no dialog "Potential Duplicates" was shown, and the product remembers no AI call for Duplicate Detection

### Requirement: Which text stands for a sentence with gaps

"Which text stands for a found sentence" SHALL be applied to the sentence as found, with its square brackets. A piece
with a printed blank therefore stands for no sentence, while pieces before, between or after the blanks do. A sentence
that no piece stands for SHALL still be counted as new and get a card.

#### Scenario: Blanks inside and between pieces

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, which has the single piece "Ich ___ müde." and, below it, side by side, the pieces "Wir", "______" and "ins Kino."
- **WHEN** the learner selects an area around all of them, clicks "Confirm selection" and "gpt-5.6-sol" finds "Ich [bin] müde." and "Wir [gehen] ins Kino."
- **THEN** "Wir" and "ins Kino." have the description "Card does not exist"
- **AND** "Ich ___ müde." and "______" are not highlighted
- **AND** the button "Create 2 Cards" is shown

### Requirement: Gaps make another sentence

The identifier of a grammar card made from a page SHALL follow "Identifier of a found sentence's card", with the square
brackets being part of the German sentence. The same sentence with other gaps, or without any, is therefore another
sentence with a card of its own. A card with the identifier SHALL count whatever its card type and grammar topic, and
also when its sentence or gaps were edited later.

#### Scenario: The same sentence with different gaps

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Das [ist] Paco.", "DAS [IST] PACO.", "Das ist [Paco]." and "Das ist Paco." were found
- **THEN** the button "Create 3 Cards" is shown
- **WHEN** the learner clicks "Create 3 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** grammatik holds exactly three cards: 2e0cf999eb6089b8 for "Das [ist] Paco.", 21106847239deb74 for "Das ist [Paco]." and 6cac42d4966da0ad for "Das ist Paco."

#### Scenario: One of two sentences with gaps has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, the source "Grammatik A2" (identifier grammatik-a2, card type Grammar) holding only the grammar card 2e0cf999eb6089b8 for "Das [ist] Paco." with the grammar topic "Verbs", the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, and each of these in turn: both sources are in the source group "Grammatik"; neither is in a source group
- **WHEN** the learner opens page 1 of grammatik, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Das [ist] Paco." and "Und [das] ist Frau Wachter."
- **THEN** in the first case the button "Create 1 Cards" is shown
- **AND** in the second case the button "Create 2 Cards" is shown

#### Scenario: A sentence card for the same sentence

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Kursbuch" (identifier kursbuch, card types Speech and Grammar), which has the piece "Das ist Paco." and holds only the sentence card 6cac42d4966da0ad for "Das ist Paco."
- **WHEN** the learner chooses "Grammar" as "Card type", selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "Das ist Paco."
- **THEN** "Das ist Paco." is a link with the description "Card exists", and no button whose name begins with "Create" is shown

#### Scenario: A gap was added to the card later

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), which has the piece "Das ist Paco." and holds only the grammar card 6cac42d4966da0ad, made for "Das ist Paco.", whose German sentence the learner has since changed to "Das [ist] Paco."
- **WHEN** the learner selects an area around the piece, clicks "Confirm selection" and "gpt-5.6-sol" finds "Das ist Paco."
- **THEN** "Das ist Paco." is a link with the description "Card exists", and no button whose name begins with "Create" is shown

### Requirement: Choosing a grammar topic before creating

With Grammar, "Create N Cards" SHALL first open a dialog titled "Choose Grammar Topic" with the text "Select the grammar
topic for the cards you are about to create.", the choice "Grammar topic" and the buttons "Cancel" and "Continue".
"Continue" SHALL be unavailable until a topic is chosen; it SHALL close the dialog and create the cards. With other card
types the dialog SHALL NOT be shown.

#### Scenario: Continue needs a topic

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topics "Verbs", "dativ" and "Akkusativ", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog "Choose Grammar Topic" is shown with the text "Select the grammar topic for the cards you are about to create.", and the dialog "Creating Cards" is not
- **AND** "Grammar topic" shows none of the topics, "Continue" is unavailable and "Cancel" is available
- **WHEN** the learner opens the choice "Grammar topic"
- **THEN** it offers exactly "Akkusativ", "dativ" and "Verbs", in this order
- **WHEN** the learner chooses "Verbs" and clicks "Continue"
- **THEN** the dialog "Choose Grammar Topic" is gone and the dialog "Creating Cards" is shown

#### Scenario: No topic for sentence cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the PDF source "Kursbuch" (identifier kursbuch, card types Speech and Grammar) without cards, who has chosen "Speech" as "Card type" and confirmed an area in which "Das ist Paco." was found
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog "Creating Cards" is shown and no dialog "Choose Grammar Topic"

#### Scenario: A long topic name on a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, a grammar topic whose name is the letter "a" 255 times, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **WHEN** the learner taps "Create 1 Cards" and chooses this topic as "Grammar topic"
- **THEN** the dialog "Choose Grammar Topic" with "Grammar topic", "Cancel" and "Continue" is within the screen, and neither the dialog nor the page scrolls sideways

### Requirement: Grammar topics that can be chosen

The choice "Grammar topic" SHALL offer the names of all grammar topics of the learner, in the order of "List of grammar
topics" in `grammar-topics`. Each time the dialog opens, nothing SHALL be chosen.

#### Scenario: The topic is asked for each time

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topics "Akkusativ" and "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), who has just created the card for "Ich [bin] müde." with the grammar topic "Verbs" and clicked "Close"
- **WHEN** the learner selects another area, clicks "Confirm selection", "gpt-5.6-sol" finds "Ich sehe [den] Hund.", and the learner clicks "Create 1 Cards"
- **THEN** the dialog "Choose Grammar Topic" is shown, "Grammar topic" shows none of the topics and "Continue" is unavailable
- **WHEN** the learner chooses "Akkusativ", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the card for "Ich sehe [den] Hund." has the grammar topic "Akkusativ" and the card for "Ich [bin] müde." still "Verbs"

### Requirement: Leaving the choice of a grammar topic

"Cancel", Escape and clicking beside the dialog SHALL close "Choose Grammar Topic" and create nothing. The confirmed
areas and the found sentences SHALL stay, no area is remembered, no AI model asked, and "Create N Cards" can be clicked
again.

#### Scenario: Cancelling the choice creates nothing

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found, and each of these ways to close the dialog in turn: clicking "Cancel", pressing Escape, clicking beside the dialog
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic" and closes the dialog this way
- **THEN** neither the dialog "Choose Grammar Topic" nor the dialog "Creating Cards" is shown
- **AND** one region "Extracted region" and the button "Create 1 Cards" are shown, grammatik has no cards, and the product remembers only the AI call for Extraction
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog "Choose Grammar Topic" is shown and "Grammar topic" shows none of the topics
- **WHEN** the learner reloads the page
- **THEN** no region "Extracted region" is shown

### Requirement: Creating without grammar topics

When the learner has no grammar topics, the dialog "Choose Grammar Topic" SHALL show "No grammar topics defined yet." and
"Add at least one topic before creating grammar cards." with the link "Manage Topics" instead of its text, the choice and
"Continue"; "Cancel" stays. The link SHALL close the dialog and open the Grammar Topics page (see `grammar-topics`).
Coming back without reloading the app, the learner SHALL find the areas and sentences as they were.

#### Scenario: Adding the first topic on the way

- **GIVEN** a signed-in learner without grammar topics and without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog "Choose Grammar Topic" shows "No grammar topics defined yet.", "Add at least one topic before creating grammar cards.", the link "Manage Topics" and the button "Cancel"
- **AND** it shows neither the choice "Grammar topic" nor a button "Continue"
- **WHEN** the learner clicks "Manage Topics"
- **THEN** the dialog is gone and the heading "Grammar Topics" is shown
- **WHEN** the learner adds the topic "Verbs" and goes back in the browser
- **THEN** page 1 of grammatik is shown with one region "Extracted region" and the button "Create 1 Cards"
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the choice "Grammar topic" offers exactly "Verbs"

### Requirement: While grammar topics are loading

Until the topics have loaded, the dialog "Choose Grammar Topic" SHALL show "Loading topics..." with "Cancel", and neither
the choice nor the texts for a learner without topics. When loading fails, the app SHALL show its error notification (see
`app-shell`), the dialog SHALL NOT claim that there are no topics, and opening it again SHALL load them again.

#### Scenario: The topics take a while

- **GIVEN** a signed-in learner with the grammar topic "Verbs", whose topics take a while to load, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog "Choose Grammar Topic" shows "Loading topics..." and "Cancel", and neither "Grammar topic" nor "No grammar topics defined yet."
- **WHEN** the topics have loaded
- **THEN** the choice "Grammar topic" is shown and "Loading topics..." is not

#### Scenario: The topics cannot be loaded at first

- **GIVEN** a signed-in learner with the grammar topic "Verbs", with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **WHEN** the learner clicks "Create 1 Cards" and loading the topics fails
- **THEN** a notification beginning with "An error occurred." is shown, and the dialog shows neither "No grammar topics defined yet." nor a button "Continue" that is available
- **WHEN** the learner closes the dialog, clicks "Create 1 Cards" again and loading succeeds
- **THEN** the choice "Grammar topic" offers exactly "Verbs"

### Requirement: A grammar card for every new sentence with gaps

After "Continue", one grammar card SHALL be added to the source for each new sentence, first as a draft with only the
German sentence with its gaps, the chosen grammar topic and, from a photo, its hint (see `photo-grammar`); others have no
hint. It SHALL then be completed by the rules for grammar drafts in `draft-completion`, without English translation and
pictures, and wait in review. It SHALL remember which model's answer gave its sentence and which its translation.

#### Scenario: Grammar cards are created with sentences with gaps

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, the image count 1 for GPT Image 2.6 Flare, no remembered AI calls, the grammar topic "Verbs", and the PDF source "Grammar A1" (identifier grammar-a1, level A1, card type Grammar) without cards, last visited at page 1, which has the pieces "Das ___ Paco." and, below it, "Und ___ ist Frau Wachter."
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the learner chooses "Pages" in the actions menu of "Grammar A1", selects an area around both, clicks "Confirm selection" and "gemini-3.1-pro-preview" finds "Das [ist] Paco." and "Und [das] ist Frau Wachter."
- **THEN** the button "Create 2 Cards" is shown
- **WHEN** the learner clicks "Create 2 Cards"
- **THEN** the dialog "Choose Grammar Topic" is shown
- **WHEN** the learner chooses "Verbs" as "Grammar topic", clicks "Continue", and the model translates "Das [ist] Paco." as "Ez Paco." and "Und [das] ist Frau Wachter." as "És ez Wachter asszony."
- **THEN** the dialog "Creating Cards" shows "2 / 2" and the button "Close"
- **AND** grammar-a1 holds exactly two cards, both grammar cards from page 1 that wait in review, in the new state with 0 repetitions and due at the time of the click on "Continue", give or take one minute
- **AND** one has the only sentence "Das [ist] Paco.", chosen, with the Hungarian translation "Ez Paco.", and the other the only sentence "Und [das] ist Frau Wachter.", chosen, with "És ez Wachter asszony."
- **AND** both have the grammar topic "Verbs", no English and no Swiss German translation, no hint and no picture
- **AND** both remember "gemini-3.1-pro-preview" for their sentence and for their translation

#### Scenario: Each task of a grammar card has its own model

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, "gemini-3.1-pro-preview" as that of Translation and "grok-4.6" as that of Classification, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, which has the piece "Ich ___ Mutter."
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gpt-5.6-sol" finds "Ich [bin] Mutter.", and the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic" and clicks "Continue", "gemini-3.1-pro-preview" answers "Anya vagyok." and "grok-4.6" answers that the speaker is female
- **THEN** the card remembers "gpt-5.6-sol" for its sentence and "gemini-3.1-pro-preview" for its translation, and its sentence is noted to be read aloud by a female speaker
- **AND** the product remembers exactly three AI calls: one for Extraction, one for Translation and one for Classification

#### Scenario: The daily image limit is reached

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 7 and seven remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **THEN** "Create 1 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "1 / 1", the card waits in review, and the product still remembers exactly seven image calls of today

### Requirement: Progress of creating grammar cards

In the dialog "Creating Cards", marks, hints and failures SHALL name each grammar card by its German sentence with the
gaps in square brackets.

#### Scenario: A grammar card shows its steps

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, whose answers each take a while, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and points at the mark "Ich [bin] müde."
- **THEN** the dialog shows "0 / 1", and the hint reads in turn "Ich [bin] müde.: Translating to Hungarian...", "Ich [bin] müde.: Identifying sentence voices..." and "Ich [bin] müde.: Done"
- **AND** then the dialog shows "1 / 1", the link "Review cards" and the button "Close"

### Requirement: Grammar cards that cannot be completed after creating

When completing a grammar card fails, it SHALL stay a draft with its German sentence and gaps, its grammar topic and the
model that found it, and without a translation. The other cards SHALL still be completed.

#### Scenario: One sentence with gaps is not translated

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the PDF source "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, who has confirmed an area in which "Das [ist] Paco." and "Und [das] ist Frau Wachter." were found
- **WHEN** the learner clicks "Create 2 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue", and "gpt-5.6-sol" refuses to translate "Das [ist] Paco." and gives every answer for "Und [das] ist Frau Wachter."
- **THEN** the dialog shows "1 / 2" and, under "Some cards could not be created", "Das [ist] Paco.: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** 2e0cf999eb6089b8 is a draft with the German sentence "Das [ist] Paco.", the grammar topic "Verbs" and no translation, and remembers "gpt-5.6-sol" for its sentence
- **AND** 36095dcd008615e6 waits in review with the grammar topic "Verbs"
- **WHEN** the learner clicks "Close"
- **THEN** no button whose name begins with "Create" is shown

### Requirement: Who may have sentences with gaps found and made into cards

Having sentences with gaps found and grammar cards created from a page SHALL require a signed-in learner allowed to create
decks; anyone else is refused as forbidden. A request for a source that does not exist SHALL be refused as not found. One
for a source that does not hold grammar cards, or to create a card for a blank sentence, SHALL be refused as invalid.
Then no card is added and no model asked.

#### Scenario: Sentences with gaps require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of every AI task, no remembered AI calls, and the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards
- **WHEN** requests from the app's own site ask for the sentences with gaps in an area of page 1 of grammatik, and to create a grammar card for "Ich [bin] müde." with the grammar topic "Verbs" from page 1 of grammatik
- **THEN** both requests are refused as forbidden, grammatik has no cards and the product remembers no AI call

#### Scenario: Requests about sentences with gaps that make no sense

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of every AI task, no remembered AI calls, the PDF sources "Grammatik" (identifier grammatik, card type Grammar) and "Dialoge" (identifier dialoge, card type Speech), both without cards, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask for the sentences with gaps in an area of page 1 of dialoge, to create a grammar card for "Ich [bin] müde." with the grammar topic "Verbs" from page 1 of dialoge, and to create a grammar card for a sentence of three spaces with the grammar topic "Verbs" from page 1 of grammatik
- **THEN** each of the three requests is refused as invalid
- **WHEN** requests from the app's own site ask for the sentences with gaps in an area of page 1 of no-such-source, and to create a grammar card for "Ich [bin] müde." with the grammar topic "Verbs" from page 1 of no-such-source
- **THEN** both requests are refused as not found
- **AND** grammatik and dialoge have no cards and the product remembers no AI call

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
number of "Create N Cards" and, for flowing text, in "Extracted items" (see "Extracted items of flowing text"). Words and
sentences that have a card, known words and words that could not be translated are therefore neither counted nor listed,
by the same rules as for a PDF, and no notification is shown because of them.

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

### Requirement: Extracted items of flowing text

While at least one new word is found in a source with the format type "Flowing text", all its pages SHALL show the region
"Extracted items" with one chip, a small button that reads the word as found, for each word counted as new (see "Words
that are counted as new"). Found words without a chip are those that are not counted. The chips SHALL also be shown while
an area is selected and not yet confirmed, and on a page without an image.

#### Scenario: Extracted items appear as chips for flowing text format after selection

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Chips Image Source" (identifier chips-image-source, level A1, card type Vocabulary, format type flowing text) without cards and page images
- **WHEN** the learner opens page 1 of chips-image-source and picks the file "menschen-a1-1-9.png" with "browse"
- **THEN** the region "Page content" is shown and no region "Extracted items"
- **WHEN** the learner drags over a part of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **THEN** the region "Extracted items" has exactly two chips, "hören" and then "das Lied", and the button "Create 2 Cards" is shown

#### Scenario: Only new words have a chip

- **GIVEN** a signed-in learner with the known word "und", with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which holds only the vocabulary cards horen-hallani for "hören", translated as "hallani", and abfahren-tavozni for "abfahren", translated as "távozni"
- **WHEN** the learner selects an area, clicks "Confirm selection", "gpt-5.6-sol" finds "hören", "und", "das Lied", "heißen" and "abfahren", translates "hören" as "hallani", "das Lied" as "dal" and "abfahren" as "elindulni", and refuses to translate "heißen"
- **THEN** "Extracted items" has exactly the chips "das Lied" and "abfahren", in this order, and the button "Create 2 Cards" is shown

#### Scenario: Word lists have no chips

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and each of these in turn: the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards has the format type word list with examples; it has the format type word list with forms and examples
- **WHEN** the learner opens page 9 of goethe-a1, selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** in both cases "aber" has the description "Card does not exist", the button "Create 1 Cards" is shown and no region "Extracted items"

#### Scenario: Chips stay while another area is selected

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner selects another area
- **THEN** "Confirm selection" and the chips "hören" and "das Lied" are shown, and no button whose name begins with "Create"
- **WHEN** the learner clicks "Cancel selection"
- **THEN** no region "Extracted items" is shown

#### Scenario: Created words lose their chips

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks "Create 2 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close"
- **THEN** lesebuch holds exactly two cards, horen-hallani and lied-dal, and no region "Extracted items" is shown

### Requirement: Order of the extracted items

The chips SHALL list the new words found on all pages and PDFs of the source, whichever page is shown: first those of
the selection confirmed first, and within one selection in the order of the model's answer. A word found several times
SHALL have one chip, where and as it was found first. Words of other sources SHALL NOT be listed.

#### Scenario: Words of several pages are listed on every page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards and with three pages
- **WHEN** the learner enters 2 in "Page", presses Enter, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **AND** the learner clicks "Previous page", selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Lied", "ankommen" and "hören" and translates them as "dal", "megérkezni" and "hallani"
- **THEN** page 1 shows exactly the chips "hören", "das Lied" and "ankommen", in this order
- **WHEN** the learner enters 3 in "Page" and presses Enter
- **THEN** page 3 shows the same three chips in the same order, and the button "Create 3 Cards"

#### Scenario: Words of several page images are listed on every page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary, format type flowing text) without cards, with the page images "eins.png" (page 1) and "zwei.png" (page 2), who has confirmed an area on page 1, in which "hören" was found and translated as "hallani"
- **WHEN** the learner clicks "Next page", selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Lied" and translates it as "dal"
- **THEN** page 2 shows exactly the chips "hören" and "das Lied", in this order
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" and the same two chips are shown

#### Scenario: Another source has its own chips

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary, format type flowing text) without cards, with the page image "eins.png"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Arbeitsblatt"
- **THEN** no region "Extracted items" is shown

### Requirement: Place of the extracted items

"Extracted items" SHALL be at the bottom of the screen, also while the page is scrolled, its chips wrapping onto further
lines. It SHALL NOT cover "Confirm selection", "Cancel selection" or "Create N Cards", nor take more than half of the
screen's height; further chips are reached by scrolling inside it. The end of the page SHALL stay reachable above it.

#### Scenario: Many chips on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards
- **WHEN** the learner selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds the 60 words "Wort01" to "Wort60" and translates them as "szó01" to "szó60"
- **THEN** "Extracted items" is within the screen and at most 422 pixels high, and the page does not scroll sideways
- **AND** the button "Create 60 Cards" is within the screen and not covered
- **WHEN** the learner scrolls inside "Extracted items" to its end
- **THEN** the chip "Wort60" is visible
- **WHEN** the learner scrolls the page to its end
- **THEN** the lower edge of the region "Page content" is above "Extracted items"

### Requirement: Actions of an extracted item

Clicking a chip, of a word or a sentence, SHALL open a menu with "Add to known words" and "Ignore once". Closing it in
any other way, such as with Escape, SHALL change nothing. The menu SHALL work with the keyboard too.

#### Scenario: Closing the menu

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "hören"
- **THEN** a menu with exactly "Add to known words" and "Ignore once" is shown
- **WHEN** the learner presses Escape
- **THEN** the menu is gone, the chips "hören" and "das Lied" and the button "Create 2 Cards" are still shown, and the product remembers no known word

#### Scenario: Ignoring with the keyboard

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner moves the focus to the chip "hören", presses Enter, moves to "Ignore once" with the arrow keys and presses Enter
- **THEN** "das Lied" is the only chip

### Requirement: Adding an extracted item to the known words

"Add to known words" SHALL add the whole word as found, with its article, to the learner's known words by the rules of
`known-words`: in lowercase, once, here without a Hungarian translation. A comma in it SHALL stay part of the word. Once
it is saved, the word SHALL be removed from the found words of the source (see "Removing a possible duplicate"). No AI
model SHALL be asked.

#### Scenario: Can add word to known words from chip context menu

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Known Words Source" (identifier known-words-source, level A1, card type Vocabulary, format type flowing text) without cards and page images
- **WHEN** the learner opens page 1 of known-words-source, picks the file "menschen-a1-1-9.png" with "browse", drags over a part of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **AND** the learner clicks the chip "hören" and then "Add to known words"
- **THEN** the chip "hören" is gone, the chip "das Lied" is still shown, and so is the button "Create 1 Cards"
- **AND** the product remembers exactly one known word, "hören", without a translation

#### Scenario: A noun is added with its article

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, which has the pieces "hören" and, below it, "das Lied", who has confirmed an area around both in which "hören" and "das Lied" were found and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "das Lied" and then "Add to known words"
- **THEN** the piece "das Lied" is not highlighted, and the piece "hören" has the description "Card does not exist"
- **WHEN** the learner opens the Known Words page without reloading the app
- **THEN** the heading "Known Words (1)" is shown, and the table shows exactly one row, with "das lied" as "German" and "-" as "Hungarian"

#### Scenario: An expression with a comma

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "nicht nur, sondern auch" was found and translated as "nem csak, hanem is"
- **WHEN** the learner clicks the chip "nicht nur, sondern auch" and then "Add to known words"
- **THEN** the product remembers exactly one known word, "nicht nur, sondern auch", without a translation, and no region "Extracted items" is shown

#### Scenario: The word is known by then

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", who has since imported "hören, hall" as a known word in another browser tab
- **WHEN** the learner clicks the chip "hören" and then "Add to known words"
- **THEN** "das Lied" is the only chip, and no notification beginning with "An error occurred." is shown
- **AND** the product remembers exactly one known word, "hören" translated as "hall"

#### Scenario: The word is left out from then on

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", who has added "hören" to the known words from its chip
- **WHEN** the learner reloads the page, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates "das Lied" as "dal"
- **THEN** "das Lied" is the only chip, and the button "Create 1 Cards" is shown

### Requirement: When adding to the known words fails

When the word cannot be added to the known words, the app SHALL show its error notification with the reason (see
`app-shell`). The word SHALL keep its chip and still count as new, and the learner can try again.

#### Scenario: Trying again

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "hören" and then "Add to known words", and adding fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the chips "hören" and "das Lied" and the button "Create 2 Cards" are shown, and the product remembers no known word
- **WHEN** the learner clicks the chip "hören" and then "Add to known words" again, and adding succeeds
- **THEN** "das Lied" is the only chip, and the product remembers exactly one known word, "hören"

### Requirement: Ignoring an extracted item once

"Ignore once" SHALL remove the word from the found words of the source without adding it to the known words, by the rules
of "Removing a possible duplicate" and "How long a word stays removed". A word removed in any other way, such as with
"Remove" or by skipping it as a duplicate, SHALL lose its chip too.

#### Scenario: Can ignore word once from chip context menu

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Ignore Word Source" (identifier ignore-word-source, level A1, card type Vocabulary, format type flowing text) without cards and page images
- **WHEN** the learner opens page 1 of ignore-word-source, picks the file "menschen-a1-1-9.png" with "browse", drags over a part of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **AND** the learner clicks the chip "hören" and then "Ignore once"
- **THEN** the chip "hören" is gone, the chip "das Lied" is still shown, and so is the button "Create 1 Cards"
- **AND** the product remembers no known word

#### Scenario: An ignored word gets no card

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "hören", then "Ignore once" and then "Create 1 Cards", and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** lesebuch holds exactly one card, lied-dal

#### Scenario: Ignoring the only word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which only "hören" was found and translated as "hallani"
- **WHEN** the learner clicks the chip "hören" and then "Ignore once"
- **THEN** no region "Extracted items" and no button whose name begins with "Create" is shown, and one region "Extracted region" is shown

#### Scenario: Ignored until the app is reloaded

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", who has ignored "hören" once
- **WHEN** the learner selects another area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and translates it as "hallani"
- **THEN** "das Lied" is the only chip
- **WHEN** the learner reloads the page, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and translates it as "hallani"
- **THEN** "hören" is the only chip

#### Scenario: One of two meanings

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed two areas one after the other, in which "die Bank" was found and translated as "pad" in the first and as "bank" in the second
- **THEN** "Extracted items" has exactly two chips, both "die Bank"
- **WHEN** the learner clicks the first of them and then "Ignore once"
- **THEN** exactly one chip "die Bank" and the button "Create 1 Cards" are shown

#### Scenario: Removing a possible duplicate on the page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has the piece "abfahren" and holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", who has confirmed an area around it in which "abfahren" and "das Lied" were found and translated as "elindulni" and "dal"
- **WHEN** the learner clicks the piece "abfahren" and then "Remove"
- **THEN** "das Lied" is the only chip

### Requirement: Extracted items that are sentences

Sentences found in a source with the format type "Flowing text", also one that is remembered as flowing text because it
has no vocabulary cards (see `source-management`), SHALL be listed as chips by the same rules, those with gaps with their
square brackets. Their menu SHALL offer the same two entries. A long sentence SHALL NOT make the page scroll sideways.

#### Scenario: Ignoring a sentence

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Dialoge" (identifier dialoge, card type Speech, format type flowing text) without cards, with the page image "eins.png"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** "Extracted items" has exactly the chips "Hören Sie." and "Wie heißt das Lied?", in this order
- **WHEN** the learner clicks the chip "Hören Sie."
- **THEN** a menu with exactly "Add to known words" and "Ignore once" is shown
- **WHEN** the learner clicks "Ignore once" and then "Create 1 Cards", and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** dialoge holds exactly one card, the sentence card d1a5463f2d36ff61 for "Wie heißt das Lied?"

#### Scenario: Sentences with gaps on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar, format type flowing text) without cards
- **WHEN** the learner selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Das [ist] Paco." and "Am Wochenende [bin] ich mit meiner Schwester und ihren Kindern an den See [gefahren]."
- **THEN** exactly these two sentences are shown as chips, with their square brackets, and the page does not scroll sideways

#### Scenario: Sentences of a source for word lists

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Speech, format type word list with examples) without cards
- **WHEN** the learner chooses "Speech" as "Card type", selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Vor der Abfahrt rufe ich an."
- **THEN** the button "Create 1 Cards" is shown and no region "Extracted items"

### Requirement: Adding a sentence to the known words

"Add to known words" on the chip of a sentence SHALL do the same as for a word (see "Adding an extracted item to the
known words" and "When adding to the known words fails"): the whole sentence is added as its chip reads, in lowercase.
Known words SHALL NOT leave out sentences (see "Rules for words that do not apply to sentences"), so an added sentence
SHALL be found again once the app is reloaded.

#### Scenario: An added sentence is found again after a reload

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Dialoge" (identifier dialoge, card type Speech, format type flowing text) without cards, with the page image "eins.png", who has confirmed an area in which "Hören Sie." and "Wie heißt das Lied?" were found
- **WHEN** the learner clicks the chip "Hören Sie." and then "Add to known words"
- **THEN** "Wie heißt das Lied?" is the only chip, and the button "Create 1 Cards" is shown
- **AND** the product remembers exactly one known word, "hören sie.", without a translation
- **WHEN** the learner reloads the page, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** "Extracted items" has exactly the chips "Hören Sie." and "Wie heißt das Lied?", in this order, and the button "Create 2 Cards" is shown

#### Scenario: Adding a sentence with a gap and a comma

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar, format type flowing text) without cards, who has confirmed an area in which "Ja, das [ist] Paco." was found
- **WHEN** the learner clicks the chip "Ja, das [ist] Paco." and then "Add to known words"
- **THEN** the product remembers exactly one known word, "ja, das [ist] paco.", without a translation, and no region "Extracted items" is shown
