# source-pages Delta

## ADDED Requirements

### Requirement: Source switcher on the page viewer

The page viewer SHALL show in the header, next to the elements every page's header has, a source switcher: a button
whose name and text is the name of the source whose page is shown. It SHALL stay while the learner turns pages.

#### Scenario: The switcher names the source shown

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2)
- **WHEN** the learner opens page 9 of goethe-a1 by its address
- **THEN** the header shows a button named "Goethe A1" and none named "Goethe A2"
- **WHEN** the learner clicks "Next page"
- **THEN** the text "Seite 10" is shown and the header still shows a button named "Goethe A1"

### Requirement: Sources in the switcher of the page viewer

Pressing the switcher SHALL open a menu with one entry per source of the learner, including the one shown, named after
the source and in ascending order of the sources' identifiers. Unlike on the study page, the entries SHALL show no due
counts. Pressing Escape or clicking outside the menu SHALL close it without changing the page.

#### Scenario: Every source is listed

- **GIVEN** a signed-in learner with the PDF sources "Goethe B1" (identifier goethe-b1), "Goethe A2" (identifier goethe-a2) and "Goethe A1" (identifier goethe-a1), added in that order
- **WHEN** the learner opens page 9 of goethe-a1 by its address and presses the button "Goethe A1"
- **THEN** the menu shows exactly the entries "Goethe A1", "Goethe A2" and "Goethe B1", from top to bottom

#### Scenario: No due counts on the page viewer

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens page 9 of goethe-a1 and presses the button "Goethe A1"
- **THEN** the menu entry "Goethe A1" shows the name of the source and no count

#### Scenario: Escape closes the menu

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the PDF source "Goethe A2" (identifier goethe-a2)
- **WHEN** the learner presses the button "Goethe A1" and then Escape
- **THEN** no menu entry "Goethe A2" is shown
- **AND** the field "Page" still shows 9 and the main heading is "Goethe A1"

### Requirement: Switching to another PDF source

Choosing a PDF source in the switcher SHALL open its page viewer as "Pages" in its actions menu does: at its last
visited page or, when no page has been visited yet, at its start page. The app SHALL NOT reload, and the switcher then
names the chosen source. Going back in the browser SHALL return to the page the learner came from.

#### Scenario: Source switcher opens another PDF source

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1), whose page 9 has the text "die Abfahrt", and "Goethe A2" (identifier goethe-a2), last visited at page 8, which has the text "die Adresse"
- **WHEN** the learner opens page 9 of goethe-a1 by its address
- **THEN** the text "die Abfahrt" is shown
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** the address names the source goethe-a2 and the page 8
- **AND** the text "die Adresse" is shown, the main heading is "Goethe A2" and the field "Page" shows 8
- **AND** the header shows a button named "Goethe A2" and none named "Goethe A1"
- **WHEN** the learner goes back in the browser
- **THEN** the text "die Abfahrt" is shown and the header shows a button named "Goethe A1"

#### Scenario: From a source of sentences to one of words

- **GIVEN** a signed-in learner with the PDF sources "Speech A1" (identifier speech-a1, card type Speech, start page 1), of which no page has been visited, and "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9, which has the text "die Abfahrt"
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1"
- **THEN** the field "Page" shows 1
- **WHEN** the learner presses the button "Speech A1" and chooses "Goethe A1"
- **THEN** the address names the source goethe-a1 and the page 9
- **AND** the text "die Abfahrt" is shown

#### Scenario: A source that was never opened

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the PDF source "Goethe B1" (identifier goethe-b1, start page 16) with a PDF of 104 pages, of which no page has been visited
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe B1"
- **THEN** the main heading is "Goethe B1" and the field "Page" shows 16

### Requirement: Switching to a source without a PDF

Choosing a JSON source in the switcher SHALL open its JSON page (see `json-card-import`). Choosing a source added by an
e-book lookup, which has no pages, SHALL open the draft view of its Cards page (see `card-management`).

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

### Requirement: Returning to a source by switching

Switching away from a source and back SHALL show the page of the PDF that was shown last, with the areas selected there
(see `page-card-extraction`). Choosing the source whose page is shown SHALL keep that page.

#### Scenario: Back to the page shown last

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the PDF source "Goethe A2" (identifier goethe-a2)
- **WHEN** the learner clicks "Next page", so that "Seite 10" is shown, switches to "Goethe A2" and then, from the switcher, back to "Goethe A1"
- **THEN** the text "Seite 10" is shown and the field "Page" shows 10

#### Scenario: Back to the PDF shown last

- **GIVEN** a signed-in learner on page 9 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch), which also has the PDF "Teil 2.pdf", whose page 1 has the text "Teil 2, Seite 1", and with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Teil 2.pdf" as "Document", switches to "Goethe A1" and then, from the switcher, back to "Kursbuch"
- **THEN** the text "Teil 2, Seite 1" is shown and "Document" shows "Teil 2.pdf"

#### Scenario: Selected areas stay with their source

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both with the card type Vocabulary, on page 9 of goethe-a1 with "Selected area 1" around "aber"
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** no selected area and no "Confirm selection" is shown
- **WHEN** the learner presses the button "Goethe A2" and chooses "Goethe A1"
- **THEN** page 9 is shown with "Selected area 1" around "aber"

#### Scenario: Choosing the source shown

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9
- **WHEN** the learner opens page 11 of goethe-a1 by its address, and once "Seite 11" is shown presses the button "Goethe A1" and chooses "Goethe A1"
- **THEN** the text "Seite 11" is shown and the field "Page" shows 11

### Requirement: Source switcher while loading or for an unknown source on the page viewer

While the learner's sources are still being found out, the page viewer SHALL show a placeholder of similar size in the
switcher's place and no switcher button. When the address names no source of the learner, the button SHALL read "Select
source", and its menu SHALL still lead to the learner's sources.

#### Scenario: A placeholder while the sources are found out

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) and the product answering slowly
- **WHEN** the learner opens page 9 of goethe-a1 by its address
- **THEN** a placeholder is shown in the header and no button named "Goethe A1", until that button appears in its place

#### Scenario: From an unknown source to an existing one

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9, and without a source with the identifier no-such-source
- **WHEN** the learner opens page 1 of no-such-source by its address
- **THEN** the header shows a button named "Select source"
- **WHEN** the learner presses it and chooses "Goethe A1"
- **THEN** the text "Seite 9" is shown and the header shows a button named "Goethe A1"

### Requirement: Source switcher of the page viewer on a phone

On a phone-sized screen the source switcher SHALL stay in the header, entirely visible, alongside the "Learn language"
link and the "Profile menu" button, also when the source has a long name.

#### Scenario: A long name on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the PDF source "Goethe-Zertifikat B1 Wortliste mit Beispielen" (identifier goethe-zertifikat-b1-wortliste-mit-beispielen)
- **WHEN** the learner opens page 1 of the source by its address
- **THEN** the button named "Goethe-Zertifikat B1 Wortliste mit Beispielen", the link "Learn language" and the button "Profile menu" are entirely within the screen width
- **AND** the screen does not scroll sideways
