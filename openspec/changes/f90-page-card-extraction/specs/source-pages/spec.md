# Spec Delta

## MODIFIED Requirements

### Requirement: Page viewer controls

The page viewer SHALL show the source's name as its main heading and, above the page, in this order: "Previous page",
a number field "Page" holding the number of the page shown, "Next page", a link named "View all cards" with the
visible text "Cards", and a button named "Add PDF document" with the visible text "Add PDF". Before them come
the choices "Card type" (see `page-card-extraction`) and "Document", in this order, when the source has them.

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
