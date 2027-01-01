## ADDED Requirements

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

## MODIFIED Requirements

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
