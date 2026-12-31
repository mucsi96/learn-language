## ADDED Requirements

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

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt"
- **THEN** one region "Extracted region" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** "ankommen" is shown and no region "Extracted region"
- **WHEN** the learner drags from "ankommen" to "die Ankunft"
- **THEN** it is shown as "Selected area 1"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "die Ankunft"
- **THEN** one region "Extracted region" is shown, and "ankommen" and "die Ankunft" have the description "Card does not exist"
- **WHEN** the learner clicks "Previous page"
- **THEN** exactly one region "Extracted region" is shown, and "aber", "abfahren" and "die Abfahrt" have the description "Card does not exist"
- **AND** "gpt-5.6-sol" was asked twice, once for each page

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

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found and then selected another around "der Absender"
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

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Selection Test" (identifier selection-test, card type Vocabulary), whose page 1 is 600 points wide and 800 high and has "aber" and further down "Adresse", and whose page 2 is 800 points wide and 800 high and has "ankommen" and below it "Ankunft"
- **WHEN** the learner selects the area from "aber" to "Adresse", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and "die Adresse"
- **AND** the learner clicks "Next page", selects the area from "ankommen" to "Ankunft", clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "die Ankunft"
- **THEN** "ankommen" has the description "Card does not exist"
- **AND** the region "Extracted region" begins to the left of and above "ankommen" and ends to the right of it
- **WHEN** the learner clicks "Previous page"
- **THEN** the region "Extracted region" encloses "aber" and "Adresse"

### Requirement: Words found in areas of several pages

The words found by one request SHALL count for all its areas, on whichever page they are: a piece of text in any of
these areas is highlighted when it stands for one of the words. Pieces outside the areas stay as they are, also when
they stand for a word found on another page.

#### Scenario: A word printed on both pages

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, card type Vocabulary), whose pages 1, 2 and 3 each have the text "das Lied"
- **WHEN** the learner selects an area around "das Lied" on page 1 and another on page 2, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Lied" once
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

## MODIFIED Requirements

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
the confirmed areas and the highlighting of their words on all its pages. Every page then looks as it did before
anything was selected.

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

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has the text "hören" on page 1 and "das Lied" on page 2
- **WHEN** the learner selects an area around "hören", clicks "Next page", selects an area around "das Lied", clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied"
- **THEN** "gpt-5.6-sol" was asked once, with the picture of "hören" before that of "das Lied", and nothing of the pages outside the areas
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

While the models are being asked, the page viewer SHALL show an indicator named "Loading regions" on every page of the
source. The page SHALL stay readable, and the learner can already turn pages, and select and confirm further areas.
The words found meanwhile SHALL be highlighted when the learner comes back to their page.

#### Scenario: The models take a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an." and clicks "Confirm selection"
- **THEN** the indicator "Loading regions" is shown and "aber" is still shown, without the description "Card does not exist"
- **WHEN** the learner drags around "der Absender"
- **THEN** the region "Selected area 1" is shown around it
- **WHEN** "gpt-5.6-sol" answers with the word "aber"
- **THEN** the indicator is gone, "aber" has the description "Card does not exist" and "Selected area 1" is still shown

#### Scenario: Turning the page while the models are being asked

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and then "Next page"
- **THEN** page 10 is shown with the indicator "Loading regions" and without a region "Extracted region"
- **WHEN** "gpt-5.6-sol" answers with the word "aber"
- **THEN** the indicator is gone
- **WHEN** the learner clicks "Previous page"
- **THEN** "aber" has the description "Card does not exist", one region "Extracted region" is shown, and "gpt-5.6-sol" was asked only once

### Requirement: Selecting again after a failure

After a failure the areas of the failed request SHALL no longer be outlined on any page, and nothing in them is
highlighted because of it. Words found by earlier requests SHALL stay highlighted, and the learner can select the same
parts of the pages again.

#### Scenario: A second try succeeds

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found
- **WHEN** the learner selects an area around "der Absender", clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, the indicator "Loading regions" is gone and exactly one region "Extracted region" is shown, around "aber"
- **AND** "aber" still has the description "Card does not exist" and "der Absender" has not
- **WHEN** the learner selects the area around "der Absender" again, clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender"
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
the learner comes back (see "Areas are kept while turning pages"). Reloading the app SHALL clear them on all pages.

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
