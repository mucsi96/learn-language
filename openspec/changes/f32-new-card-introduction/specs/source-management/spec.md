## ADDED Requirements

### Requirement: New card introduction in the source dialogs

The "Add Source" and "Edit Source" dialogs SHALL offer, as the first field under "Study Settings"
and whatever the source type, the choice "New card introduction" with the options "Start studying
immediately" and "Preview new cards in a table", in this order, and the help text "Choose how
learners meet new cards before studying." Adding a source SHALL preset "Start studying immediately";
editing SHALL show the source's setting.

#### Scenario: The choice is offered when adding a source, on a desktop and on a phone

- **GIVEN** a signed-in learner on the Sources page, on a screen of 1280 by 1000 or 390 by 844 pixels
- **WHEN** the learner clicks "Add Source", chooses the source type "JSON" and scrolls to "New card introduction" in the dialog
- **THEN** "New card introduction" is entirely visible, is the first field under "Study Settings" and shows "Start studying immediately"
- **AND** the text "Choose how learners meet new cards before studying." is shown with it
- **WHEN** the learner opens the choice
- **THEN** it offers "Start studying immediately" and "Preview new cards in a table", the latter entirely visible
- **WHEN** the learner chooses "Preview new cards in a table"
- **THEN** "New card introduction" shows "Preview new cards in a table"

#### Scenario: The choice is offered before a source type is chosen

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner clicks "Add Source"
- **THEN** "New card introduction" shows "Start studying immediately" although no source type is chosen

### Requirement: New card introduction of a source

"Create" and "Update" in the source dialogs SHALL save the "New card introduction" choice, and the
source SHALL remember it (see `new-card-introduction` for what it does). A source for which it was
never chosen starts studying immediately. Saving other changes of a source SHALL keep it.

#### Scenario: The preview setting persists

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1), whose "New card introduction" was never changed
- **WHEN** the learner clicks "Actions for Goethe A1" and chooses "Edit"
- **THEN** "New card introduction" shows "Start studying immediately"
- **WHEN** the learner chooses "Preview new cards in a table", enters 1 as "New Card Limit" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **WHEN** the learner reloads the page and opens "Edit" for "Goethe A1" again
- **THEN** "New card introduction" shows "Preview new cards in a table"

#### Scenario: New source saves the introduction selected in its creation dialog

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner clicks "Add Source", enters the name "Preview on creation", chooses the source type "JSON", the card type "Vocabulary", the language level "A1 - Beginner" and "Preview new cards in a table" as "New card introduction", and clicks "Create"
- **AND** reloads the page and opens "Edit" for "Preview on creation"
- **THEN** "New card introduction" shows "Preview new cards in a table"

#### Scenario: The preview can be turned off again, on a desktop and on a phone

- **GIVEN** a signed-in learner, on a screen of 1280 by 1000 or 390 by 844 pixels, with the JSON source "Introduction settings" (identifier introduction-settings, level A1, card type Vocabulary) set to "Preview new cards in a table"
- **WHEN** the learner opens "Edit" for "Introduction settings" and scrolls to "New card introduction"
- **THEN** it is entirely visible and shows "Preview new cards in a table"
- **WHEN** the learner chooses "Start studying immediately", clicks "Update", reloads the page and opens "Edit" for "Introduction settings" again
- **THEN** "New card introduction" shows "Start studying immediately"

#### Scenario: Saving other changes keeps the introduction

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) set to "Preview new cards in a table"
- **WHEN** the learner opens "Edit" for "Goethe A1", changes the name to "Goethe A1 Updated" and clicks "Update"
- **THEN** the product remembers the source goethe-a1 with the name "Goethe A1 Updated" and still set to "Preview new cards in a table"

#### Scenario: Cancelling keeps the introduction

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) set to "Start studying immediately"
- **WHEN** the learner opens "Edit" for "Goethe A1", chooses "Preview new cards in a table" as "New card introduction" and clicks "Cancel"
- **THEN** the product remembers the source goethe-a1 still set to "Start studying immediately"

## MODIFIED Requirements

### Requirement: Add Source dialog

The "Add Source" button SHALL open a dialog titled "Add New Source", with all fields empty or unset
at first except study settings with a preset, in this order: under "General", "Name" (free text);
under "Classification", "Card Types" (one or more), "Language Level" (see "Language levels") and
"Source Type" (one; only "JSON" for now); then "Content" and "Study Settings", which begins with
"New card introduction". The dialog SHALL end with a "Cancel" and a "Create" button.

#### Scenario: Creating a JSON source with simple cards

- **GIVEN** a signed-in learner on the Sources page without a source named "CKAD Prep"
- **WHEN** the learner clicks "Add Source"
- **AND** enters the name "CKAD Prep", chooses the source type "JSON", the card type "Simple" and the language level "A1"
- **THEN** the dialog shows "Cards are added by importing a JSON array after creating the source."
- **WHEN** the learner checks "Practice typing the answer" and clicks "Create"
- **THEN** the "Add New Source" dialog closes
- **AND** the Sources page lists "CKAD Prep" with the level "A1" without reloading the page
- **AND** the product remembers a source with the identifier ckad-prep, the name "CKAD Prep", the source type JSON, the card types Simple only, the language level A1 and typing practice turned on
