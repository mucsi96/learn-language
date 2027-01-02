## MODIFIED Requirements

### Requirement: Add Source dialog

"Add Source" SHALL open a dialog titled "Add New Source", with all fields empty or unset except presets in study
settings, in this order: under "General", "Name"; under "Classification", "Card Types" (one or more), "Language Level"
(see "Language levels") and "Source Type" (one; "PDF Document", "Image Collection", "JSON", "Word Triage" or "Audio
Collection", in this order); then "Content" and "Study Settings", beginning with "New card introduction". It SHALL end
with "Cancel" and "Create".

#### Scenario: Creating a JSON source with simple cards

- **GIVEN** a signed-in learner on the Sources page without a source named "CKAD Prep"
- **WHEN** the learner clicks "Add Source"
- **AND** enters the name "CKAD Prep", chooses the source type "JSON", the card type "Simple" and the language level "A1"
- **THEN** the dialog shows "Cards are added by importing a JSON array after creating the source."
- **WHEN** the learner checks "Practice typing the answer" and clicks "Create"
- **THEN** the "Add New Source" dialog closes
- **AND** the Sources page lists "CKAD Prep" with the level "A1" without reloading the page
- **AND** the product remembers a source with the identifier ckad-prep, the name "CKAD Prep", the source type JSON, the card types Simple only, the language level A1 and typing practice turned on

### Requirement: Required fields when adding a source

"Create" SHALL be disabled until a name, a source type, at least one card type and a language level are given, and
enabled otherwise; PDF sources, image collections (see `image-sources`) and audio collections (see `story-listening`)
need more. Any name that is not empty counts as given, even only spaces or punctuation. The product SHALL never create a
source without a card type, even when asked to without the dialog: such a request is refused as invalid and nothing is
created.

#### Scenario: Create is enabled only when required fields are filled

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner opens the "Add Source" dialog
- **THEN** the "Create" button is disabled
- **WHEN** the learner chooses the card type "Simple" and the source type "JSON"
- **THEN** the "Create" button is still disabled
- **WHEN** the learner enters the name "Test Name" and chooses the language level "A1"
- **THEN** the "Create" button is enabled

#### Scenario: Each required field is needed

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Test Name", the source type "JSON", the card type "Simple" and the language level "A1"
- **WHEN** the learner clears the name
- **THEN** the "Create" button is disabled
- **WHEN** the learner enters the name "Test Name" again and deselects the card type "Simple"
- **THEN** the "Create" button is disabled
- **WHEN** the learner chooses the card type "Simple" again
- **THEN** the "Create" button is enabled

#### Scenario: A source without card types is refused

- **GIVEN** a signed-in learner allowed to create decks, without a source with the identifier no-card-types
- **WHEN** a request from the app's own site asks to create a JSON source named "No Card Types" with the level A1 and no card types
- **THEN** the request is refused as invalid
- **AND** no source with the identifier no-card-types exists

### Requirement: Source actions menu

Every row of the "Sources" table SHALL end with a button "Actions for <source name>" that opens a menu, in this order:
"Cards" (see `card-management`); "Pages", for a PDF source (see `source-pages`), an image collection (see
`image-sources`) or a JSON source (see `json-card-import`), or instead "Import Words" for a word triage source (see
`word-triage`) or "Stories" for an audio collection (see `story-listening`); "Edit" (see "Editing a source"); and
"Delete" (see "Deleting a source").

#### Scenario: Actions menu lists source actions

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner clicks "Actions for Goethe A1" in the Sources table
- **THEN** the menu offers "Pages", "Cards", "Edit" and "Delete"
- **AND** they are in the order "Cards", "Pages", "Edit", "Delete"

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

#### Scenario: Actions of a PDF source

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner clicks "Actions for Goethe A1" in the Sources table
- **THEN** the menu offers exactly "Cards", "Pages", "Edit" and "Delete", in this order

#### Scenario: Actions of a word triage source

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner clicks "Actions for Word Triage A1" in the Sources table
- **THEN** the menu offers exactly "Cards", "Import Words", "Edit" and "Delete", in this order
- **WHEN** the learner chooses "Import Words"
- **THEN** the main heading "Word triage" and the name "Word Triage A1" are shown

#### Scenario: Actions of an audio collection

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories), whose folder holds the story "Ein gutes Haus"
- **WHEN** the learner clicks "Actions for Other stories" in the Sources table
- **THEN** the menu offers exactly "Cards", "Stories", "Edit" and "Delete", in this order
- **WHEN** the learner chooses "Stories"
- **THEN** the main heading "Other stories" and the link "Ein gutes Haus" are shown

### Requirement: Card types of a source

"Card Types" SHALL offer, in this order, "Vocabulary" (German words with translations), "Speech" (German sentences with
translations), "Grammar" (German sentences practising a grammar pattern) and "Simple" (question and answer cards), in any
combination. A word triage source and an audio collection SHALL have Vocabulary only (see `word-triage` and
`story-listening`). The source SHALL remember its card
types in the order they are offered, whatever order the learner picked them in.

#### Scenario: All four card types are offered

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **WHEN** the learner opens the "Card Types" choice
- **THEN** it offers, in this order, "Vocabulary", "Speech", "Grammar" and "Simple"

#### Scenario: Creating a JSON source with vocabulary cards

- **GIVEN** a signed-in learner on the Sources page without a source named "JSON Vocabulary"
- **WHEN** the learner adds a source named "JSON Vocabulary" with the source type "JSON", the card type "Vocabulary" and the level "A1 - Beginner"
- **THEN** the "Add New Source" dialog closes
- **AND** the product remembers the source json-vocabulary with the card types Vocabulary only

#### Scenario: Creating a JSON source with several card types

- **GIVEN** a signed-in learner on the Sources page without a source named "Mixed Deutsch"
- **WHEN** the learner adds a source named "Mixed Deutsch" with the source type "JSON", picking the card types "Grammar", then "Simple", then "Vocabulary", and the level "B1 - Intermediate"
- **THEN** the product remembers the source mixed-deutsch with the card types Vocabulary, Grammar and Simple, in that order

### Requirement: PDF source options

Once "PDF Document" is chosen as the source type, the "Add Source" dialog SHALL show under "Content" a place to choose
the PDF (see "Choosing the PDF") and below it the number field "Start Page", preset to 1: the page the source opens at
first. It SHALL NOT offer "Practice typing the answer"; typing practice is off for a PDF source.

#### Scenario: Creating a PDF source

- **GIVEN** a signed-in learner on the Sources page without a source named "Test Source"
- **WHEN** the learner clicks "Add Source", enters the name "Test Source", chooses the card type "Vocabulary" and the source type "PDF Document", and chooses the file "test-file.pdf"
- **AND** enters 1 as "Start Page", chooses the language level "B2 - Upper Intermediate" and the format type "Word list with examples", and clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Test Source" with the level "B2" without reloading
- **AND** the product remembers a PDF source with the identifier test-source, the name "Test Source", the start page 1, the level B2, the card types Vocabulary only, the format type word list with examples, typing practice turned off and Hungarian as the AI interaction language
- **AND** test-source has exactly one PDF, named "test-file.pdf"

#### Scenario: Options follow the source type

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **WHEN** the learner opens the "Source Type" choice
- **THEN** it offers, in this order, "PDF Document", "Image Collection", "JSON", "Word Triage" and "Audio Collection"
- **WHEN** the learner chooses "PDF Document"
- **THEN** the text "PDF files only" and the field "Start Page" holding 1 are shown, and "Practice typing the answer" is not
- **WHEN** the learner chooses "JSON" instead
- **THEN** neither "PDF files only" nor "Start Page" is shown, and "Practice typing the answer" is

#### Scenario: A source that starts on a later page

- **GIVEN** a signed-in learner on the Sources page without a source named "Goethe A1"
- **WHEN** the learner adds a source named "Goethe A1" with the source type "PDF Document", a PDF of 29 pages, the start page 9, the card type "Speech" and the level "A1 - Beginner"
- **AND** chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 of the PDF is shown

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

#### Scenario: Every source type offers the choice when adding a source, on a desktop and on a phone

- **GIVEN** a signed-in learner on the Sources page, on a screen of 1280 by 1000 or 390 by 844 pixels
- **WHEN** the learner clicks "Add Source", chooses each of the source types "PDF Document", "Image Collection", "JSON", "Word Triage" and "Audio Collection" in turn, each in a newly opened dialog, and scrolls to "New card introduction"
- **THEN** each time it is entirely visible and shows "Start studying immediately"
- **WHEN** the learner opens the choice
- **THEN** the option "Preview new cards in a table" is entirely visible
- **WHEN** the learner chooses it
- **THEN** "New card introduction" shows "Preview new cards in a table"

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

#### Scenario: Every source type keeps the choice, on a desktop and on a phone

- **GIVEN** a signed-in learner, on a screen of 1280 by 1000 or 390 by 844 pixels, with a source "Introduction settings" (identifier introduction-settings, level A1, card type Vocabulary) set to "Preview new cards in a table", which is in turn a PDF source, an image collection, a source added by an e-book lookup, a JSON source, a word triage source and an audio collection with the collection folder "introduction-settings/"
- **WHEN** the learner opens "Edit" for "Introduction settings" and scrolls to "New card introduction"
- **THEN** it is entirely visible and shows "Preview new cards in a table"
- **WHEN** the learner chooses "Start studying immediately", clicks "Update", reloads the page and opens "Edit" for "Introduction settings" again
- **THEN** "New card introduction" shows "Start studying immediately"
