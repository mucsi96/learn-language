# card-management Delta

## ADDED Requirements

### Requirement: Source switcher on the Cards page

The Cards page, in each of its views, SHALL show in the header a source switcher that looks and lists the learner's
sources as on the page viewer (see `source-pages`), without due counts. Choosing a source SHALL open that source's Cards
page, whatever the type of the source.

#### Scenario: From the cards of one source to those of another

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) holding the card hund that is ready to study, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the card ckad-pod that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1 and presses the button "Goethe A1" in the header
- **THEN** the menu shows exactly the entries "CKAD Prep" and "Goethe A1", in this order and without counts
- **WHEN** the learner chooses "CKAD Prep"
- **THEN** the Cards page of ckad-prep is shown, with its address naming the source ckad-prep
- **AND** the "Cards" table has exactly one row, with ID "ckad-pod"
- **AND** the header shows a button named "CKAD Prep" and none named "Goethe A1"

#### Scenario: The switcher for the cards of an unknown source

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) and without a source with the identifier no-such-source
- **WHEN** the learner opens the Cards page of no-such-source by its address
- **THEN** the header shows a button named "Select source"

#### Scenario: The switcher of the Cards page on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the JSON source "CKAD Prep" (identifier ckad-prep)
- **WHEN** the learner opens the Cards page of ckad-prep
- **THEN** the button "CKAD Prep", the link "Learn language" and the button "Profile menu" are entirely within the screen width

### Requirement: Switching sources starts with the default view

The Cards page opened by the switcher SHALL start in its default view (see "Default view"), with no filter and no
selected card taken along from the source before. This SHALL hold also when the learner was in another view, such as the
draft view, and when the learner chooses there the source whose cards are shown.

#### Scenario: From the drafts of an e-book to another source

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup, holding the draft card haus-haz, and the PDF source "Goethe A1" (identifier goethe-a1) holding the draft card katze and the card hund that is ready to study
- **WHEN** the learner opens the draft view of the Cards page of level-book, selects the row haus-haz, presses the button "Level Book" in the header and chooses "Goethe A1"
- **THEN** in the "Readiness" filter exactly "READY", "IN REVIEW" and "REVIEWED" are chosen
- **AND** the "Cards" table has exactly one row, with ID "hund", which is not selected

#### Scenario: Filters are not taken along

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) holding the card hund and the JSON source "CKAD Prep" (identifier ckad-prep) holding the card ckad-pod, both ready to study
- **WHEN** the learner opens the Cards page of goethe-a1, types "hund" in the "ID" filter, presses the button "Goethe A1" in the header and chooses "CKAD Prep"
- **THEN** the "ID" filter is empty and the "Cards" table has exactly one row, with ID "ckad-pod"

#### Scenario: From a source's drafts to its other cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1, presses the button "Goethe A1" in the header and chooses "Goethe A1"
- **THEN** the "Cards" table has exactly one row, with ID "ready-card"
