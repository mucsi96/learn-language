# Spec Delta

## MODIFIED Requirements

### Requirement: Add Source dialog

The "Add Source" button SHALL open a dialog titled "Add New Source", with all fields empty or unset except study
settings with a preset, in this order: under "General", "Name" (free text); under "Classification", "Card Types" (one or
more), "Language Level" (see "Language levels") and "Source Type" (one; "PDF Document", "Image Collection" or "JSON", in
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

### Requirement: Required fields when adding a source

"Create" SHALL be disabled until a name, a source type, at least one card type and a language level are given, and
enabled otherwise; see also "Required fields of a PDF source" and, in `image-sources`, "Required fields of an image
collection". Any name that is not empty counts as given, even only spaces or punctuation. The product SHALL never create
a source without at least one card type, even when asked to without the dialog: such a request is refused as invalid and
nothing is created.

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

Every row of the "Sources" table SHALL end with a button named "Actions for <source name>" that opens a menu of actions
for that source, in this order: "Cards", which opens its Cards page (see `card-management`); "Pages", which opens the
page viewer of a PDF source (see `source-pages`) or of an image collection (see `image-sources`), or the JSON page of a
JSON source (see `json-card-import`); "Edit" (see "Editing a source"); and "Delete" (see "Deleting a source").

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

### Requirement: Card types of a source

"Card Types" SHALL offer, in this order, "Vocabulary" (German words with their translations), "Speech" (German sentences
with their translations), "Grammar" (German sentences practising a grammar pattern) and "Simple" (question and answer
cards); any combination may be chosen for a PDF source, an image collection or a JSON source. The source SHALL remember
its card types in the order they are offered, whatever order the learner picked them in.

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

### Requirement: Saving source changes

"Update" SHALL be disabled while the name is empty, no card type or language level is chosen, a session limit is below
1, or "Editing a PDF source" or `image-sources` says so, else enabled. It SHALL close the dialog and save the name, card
types (in the order offered), language level, limits, AI interaction language and typing practice. The Sources page then
shows the new name and level at once. The source SHALL keep its identifier, page addresses, cards with progress and
unshown settings.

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
- **THEN** it offers, in this order, "PDF Document", "Image Collection" and "JSON"
- **WHEN** the learner chooses "PDF Document"
- **THEN** the text "PDF files only" and the field "Start Page" holding 1 are shown, and "Practice typing the answer" is not
- **WHEN** the learner chooses "JSON" instead
- **THEN** neither "PDF files only" nor "Start Page" is shown, and "Practice typing the answer" is

#### Scenario: A source that starts on a later page

- **GIVEN** a signed-in learner on the Sources page without a source named "Goethe A1"
- **WHEN** the learner adds a source named "Goethe A1" with the source type "PDF Document", a PDF of 29 pages, the start page 9, the card type "Speech" and the level "A1 - Beginner"
- **AND** chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 of the PDF is shown

### Requirement: Format type

For a PDF source or an image collection whose card types include "Vocabulary", the source dialogs SHALL offer, under
"Classification" after "Source Type", the choice "Format Type": how the words are laid out on its pages. It offers, in
this order, "Word list with examples", "Word list with forms and examples" and "Flowing text", with nothing chosen at
first.

#### Scenario: Format types are offered for vocabulary only

- **GIVEN** a signed-in learner who opened the "Add Source" dialog and chose the source type "PDF Document" and the card type "Speech"
- **THEN** no "Format Type" choice is shown
- **WHEN** the learner also chooses the card type "Vocabulary"
- **THEN** "Format Type" is shown after "Source Type", with nothing chosen
- **WHEN** the learner opens the "Format Type" choice
- **THEN** it offers, in this order, "Word list with examples", "Word list with forms and examples" and "Flowing text"
- **WHEN** the learner chooses the source type "Image Collection" instead
- **THEN** "Format Type" is still shown
- **WHEN** the learner chooses the source type "JSON" instead
- **THEN** no "Format Type" choice is shown

### Requirement: Format type of a source without vocabulary

A PDF source or an image collection without vocabulary cards but with speech or grammar cards SHALL be remembered as
flowing text. A new one with only simple cards has no format type. For image collections see `image-sources`.

#### Scenario: A PDF source for grammar cards

- **GIVEN** a signed-in learner on the Sources page without a source named "Grammatik A1"
- **WHEN** the learner adds a source named "Grammatik A1" with the source type "PDF Document", the file "Grammatik.pdf", the card type "Grammar" and the level "A1 - Beginner"
- **THEN** the product remembers the PDF source grammatik-a1 with the format type flowing text

#### Scenario: A PDF source for simple cards

- **GIVEN** a signed-in learner on the Sources page without a source named "Notizen"
- **WHEN** the learner adds a source named "Notizen" with the source type "PDF Document", the file "Notizen.pdf", the card type "Simple" and the level "A1 - Beginner"
- **THEN** the product remembers the PDF source notizen without a format type
