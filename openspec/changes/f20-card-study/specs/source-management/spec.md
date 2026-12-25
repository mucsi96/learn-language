## ADDED Requirements

### Requirement: Session limits in the source dialog

The "Add Source" and "Edit Source" dialogs SHALL offer, under "Study Settings" and before "AI
Interaction Language", two number fields: "Card Limit", the most cards a day's study session of
the source holds, and then "New Card Limit", the most new cards such a session holds (see the
`card-study` capability). When adding a source both SHALL be preset to 50; when editing a source
they SHALL show the source's current limits, and 50 for a limit the source does not have. The
source remembers both limits.

#### Scenario: Edit dialog shows card limit and new card limit fields with defaults

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) with a card limit of 50 and a new-card limit of 50
- **WHEN** the learner clicks "Actions for Goethe A1" and chooses "Edit"
- **THEN** the "Edit Source" dialog is shown
- **AND** a number field "Card Limit" is shown holding 50
- **AND** a number field "New Card Limit" is shown holding 50

#### Scenario: Can edit card limit and new card limit

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) with a card limit of 50 and a new-card limit of 50
- **WHEN** the learner clicks "Actions for Goethe A1" and chooses "Edit"
- **AND** enters 30 as "Card Limit" and 10 as "New Card Limit" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source goethe-a1 with a card limit of 30 and a new-card limit of 10
- **WHEN** the learner opens "Edit" for "Goethe A1" again
- **THEN** "Card Limit" holds 30 and "New Card Limit" holds 10

#### Scenario: A new source can be created with its own limits

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **THEN** "Card Limit" holds 50 and "New Card Limit" holds 50, both under "Study Settings" and before "AI Interaction Language"
- **WHEN** the learner enters the name "CKAD Prep", chooses the source type "JSON", the card type "Simple" and the language level "A1", enters 20 as "Card Limit" and 5 as "New Card Limit" and clicks "Create"
- **THEN** the "Add New Source" dialog closes
- **AND** the product remembers the source ckad-prep with a card limit of 20 and a new-card limit of 5

### Requirement: Valid session limits

Each session limit SHALL be at least 1. While "Card Limit" or "New Card Limit" holds a number
below 1, "Create" and "Update" SHALL be disabled. When "Update" is clicked while a limit field is
empty, the source SHALL keep its previous value of that limit. When "Create" is clicked while a
limit field is empty, the new source SHALL have no such limit, so its sessions are not limited by
it.

#### Scenario: A limit must be at least 1

- **GIVEN** a signed-in learner who opened "Edit" for the JSON source "Goethe A1" with a card limit of 50 and a new-card limit of 50
- **THEN** the "Update" button is enabled
- **WHEN** the learner enters 0 as "Card Limit"
- **THEN** the "Update" button is disabled
- **WHEN** the learner enters 1 as "Card Limit" and 0 as "New Card Limit"
- **THEN** the "Update" button is disabled
- **WHEN** the learner enters 1 as "New Card Limit"
- **THEN** the "Update" button is enabled

#### Scenario: Create is disabled while a limit is invalid

- **GIVEN** a signed-in learner who opened the "Add Source" dialog, entered the name "CKAD Prep" and chose the source type "JSON", the card type "Simple" and the language level "A1"
- **THEN** the "Create" button is enabled
- **WHEN** the learner enters 0 as "New Card Limit"
- **THEN** the "Create" button is disabled
- **WHEN** the learner enters 5 as "New Card Limit"
- **THEN** the "Create" button is enabled

## MODIFIED Requirements

### Requirement: Saving source changes

"Update" SHALL be disabled while the name is empty, no card type or language level is chosen, or a
session limit is below 1, and enabled otherwise. It SHALL close the dialog and save the name, card
types (in the order offered), language level, both session limits, AI interaction language and
typing practice. The Sources page SHALL then show the new name and level without reloading. The
source SHALL keep its identifier, page addresses, cards with their progress and unshown settings.

#### Scenario: Update requires a name and a card type

- **GIVEN** a signed-in learner who opened "Edit" for the JSON source "Goethe A1" with the card type Vocabulary only
- **THEN** the "Update" button is enabled
- **WHEN** the learner clears the name
- **THEN** the "Update" button is disabled
- **WHEN** the learner enters the name "Goethe A1" again and deselects the card type "Vocabulary"
- **THEN** the "Update" button is disabled
- **WHEN** the learner chooses the card type "Vocabulary" again
- **THEN** the "Update" button is enabled

#### Scenario: Saving other changes keeps the limits

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) with a card limit of 30 and a new-card limit of 10
- **WHEN** the learner opens "Edit" for "Goethe A1", changes the name to "Goethe A1 Updated" and clicks "Update"
- **THEN** the product remembers the source goethe-a1 with the name "Goethe A1 Updated", a card limit of 30 and a new-card limit of 10
