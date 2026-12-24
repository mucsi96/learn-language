## ADDED Requirements

### Requirement: Source actions menu

Every row of the "Sources" table SHALL end with a button named "Actions for <source name>" (for
example "Actions for CKAD Prep") that opens a menu of actions for that source. For a JSON source the
menu SHALL offer "Pages", which opens the source's JSON page (see the `json-card-import`
capability). Later items add further entries to this menu.

#### Scenario: Opening a new JSON source's page from the Sources table

- **GIVEN** a signed-in learner who has just added the JSON source "CKAD Prep" with the card type "Simple" and the level "A1" (identifier ckad-prep)
- **WHEN** the learner clicks "Actions for CKAD Prep" in the Sources table
- **THEN** a menu offering "Pages" is shown
- **WHEN** the learner chooses "Pages"
- **THEN** the JSON page of ckad-prep is shown, with its address naming the source ckad-prep
- **AND** the page shows an "Import JSON" button
