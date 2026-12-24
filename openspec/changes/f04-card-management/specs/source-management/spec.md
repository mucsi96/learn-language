## MODIFIED Requirements

### Requirement: Source actions menu

Every row of the "Sources" table SHALL end with a button named "Actions for <source name>" (for
example "Actions for CKAD Prep") that opens a menu of actions for that source. For every source the
menu SHALL offer "Cards" as its first entry, which opens the source's Cards page (see the
`card-management` capability). For a JSON source the menu SHALL then offer "Pages", which opens the
source's JSON page (see the `json-card-import` capability). Later items add further entries to this
menu.

#### Scenario: Opening a new JSON source's page from the Sources table

- **GIVEN** a signed-in learner who has just added the JSON source "CKAD Prep" with the card type "Simple" and the level "A1" (identifier ckad-prep)
- **WHEN** the learner clicks "Actions for CKAD Prep" in the Sources table
- **THEN** a menu offering "Pages" is shown
- **WHEN** the learner chooses "Pages"
- **THEN** the JSON page of ckad-prep is shown, with its address naming the source ckad-prep
- **AND** the page shows an "Import JSON" button

#### Scenario: Cards action navigates to cards table

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner clicks "Actions for Goethe A1" in the Sources table
- **THEN** the menu offers "Cards" followed by "Pages"
- **WHEN** the learner chooses "Cards"
- **THEN** the Cards page of goethe-a1 is shown, with its address naming the source goethe-a1
- **AND** the browser tab title is "Cards | Learn language"
