## MODIFIED Requirements

### Requirement: Add Source dialog

"Add Source" SHALL open a dialog titled "Add New Source", with all fields empty or unset except study settings with a
preset, in this order: under "General", "Name" (free text); under "Classification", "Card Types" (one or more), "Language
Level" (see "Language levels") and "Source Type" (one; "PDF Document", "Image Collection", "JSON" or "Word Triage", in
this order); then "Content" and "Study Settings", which begins with "New card introduction". It SHALL end with "Cancel"
and "Create".

#### Scenario: Creating a JSON source with simple cards

- **GIVEN** a signed-in learner on the Sources page without a source named "CKAD Prep"
- **WHEN** the learner clicks "Add Source"
- **AND** enters the name "CKAD Prep", chooses the source type "JSON", the card type "Simple" and the language level "A1"
- **THEN** the dialog shows "Cards are added by importing a JSON array after creating the source."
- **WHEN** the learner checks "Practice typing the answer" and clicks "Create"
- **THEN** the "Add New Source" dialog closes
- **AND** the Sources page lists "CKAD Prep" with the level "A1" without reloading the page
- **AND** the product remembers a source with the identifier ckad-prep, the name "CKAD Prep", the source type JSON, the card types Simple only, the language level A1 and typing practice turned on

### Requirement: Source actions menu

Every row of the "Sources" table SHALL end with a button "Actions for <source name>" that opens a menu, in this order:
"Cards", the Cards page (see `card-management`); "Pages", the page viewer of a PDF source (see `source-pages`) or image
collection (see `image-sources`) or the JSON page of a JSON source (see `json-card-import`), or instead "Import Words"
for a word triage source (see `word-triage`); "Edit" (see "Editing a source"); and "Delete" (see "Deleting a source").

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

### Requirement: Card types of a source

"Card Types" SHALL offer, in this order, "Vocabulary" (German words with translations), "Speech" (German sentences with
translations), "Grammar" (German sentences practising a grammar pattern) and "Simple" (question and answer cards), in any
combination. A word triage source SHALL have Vocabulary only (see `word-triage`). The source SHALL remember its card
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
- **THEN** it offers, in this order, "PDF Document", "Image Collection", "JSON" and "Word Triage"
- **WHEN** the learner chooses "PDF Document"
- **THEN** the text "PDF files only" and the field "Start Page" holding 1 are shown, and "Practice typing the answer" is not
- **WHEN** the learner chooses "JSON" instead
- **THEN** neither "PDF files only" nor "Start Page" is shown, and "Practice typing the answer" is

#### Scenario: A source that starts on a later page

- **GIVEN** a signed-in learner on the Sources page without a source named "Goethe A1"
- **WHEN** the learner adds a source named "Goethe A1" with the source type "PDF Document", a PDF of 29 pages, the start page 9, the card type "Speech" and the level "A1 - Beginner"
- **AND** chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 of the PDF is shown
