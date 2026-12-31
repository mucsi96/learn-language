## ADDED Requirements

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
- **THEN** it offers, in this order, "PDF Document" and "JSON"
- **WHEN** the learner chooses "PDF Document"
- **THEN** the text "PDF files only" and the field "Start Page" holding 1 are shown, and "Practice typing the answer" is not
- **WHEN** the learner chooses "JSON" instead
- **THEN** neither "PDF files only" nor "Start Page" is shown, and "Practice typing the answer" is

#### Scenario: A source that starts on a later page

- **GIVEN** a signed-in learner on the Sources page without a source named "Goethe A1"
- **WHEN** the learner adds a source named "Goethe A1" with the source type "PDF Document", a PDF of 29 pages, the start page 9, the card type "Speech" and the level "A1 - Beginner"
- **AND** chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 of the PDF is shown

### Requirement: Choosing the PDF

The learner SHALL choose the PDF by dropping it on an area with the text "Drag and drop a PDF file here or browse" and
the hint "PDF files only", or by picking it with "browse". The dialog SHALL then show the file's name, its size in MB
with two decimals and a "Remove file" button, which brings the empty area back. Dropping another PDF SHALL replace the
chosen one.

#### Scenario: Choosing and removing a file

- **GIVEN** a signed-in learner who opened the "Add Source" dialog and chose the source type "PDF Document"
- **THEN** the text "Drag and drop a PDF file here or browse" and the hint "PDF files only" are shown
- **WHEN** the learner picks the file "Wortliste.pdf" of 524,288 bytes with "browse"
- **THEN** "Wortliste.pdf", "0.50 MB" and the button "Remove file" are shown
- **WHEN** the learner clicks "Remove file"
- **THEN** "Wortliste.pdf" is no longer shown and "Drag and drop a PDF file here or browse" is shown again

#### Scenario: Dropping a file

- **GIVEN** a signed-in learner who opened the "Add Source" dialog and chose the source type "PDF Document"
- **WHEN** the learner drops the file "Wortliste.pdf" on the area
- **THEN** "Wortliste.pdf" is shown as the chosen file
- **WHEN** the learner drops the file "Grammatik.pdf" on the area
- **THEN** "Grammatik.pdf" is shown as the chosen file and "Wortliste.pdf" is not

### Requirement: Only PDF files

Only files whose name ends in ".pdf", in upper or lower case, SHALL be accepted. For any other file the dialog SHALL
show "Only PDF files are allowed" and keep the file chosen before, if any; the message goes away when a PDF is chosen.
Uploading another file without the dialog SHALL be refused as invalid. Whether a file can be read as a PDF SHALL NOT
be checked until its pages are opened.

#### Scenario: Another kind of file is rejected

- **GIVEN** a signed-in learner who opened the "Add Source" dialog and chose the source type "PDF Document"
- **WHEN** the learner drops the file "notes.txt" on the area
- **THEN** the message "Only PDF files are allowed" is shown and "notes.txt" is not shown as the chosen file
- **WHEN** the learner drops the file "WORTLISTE.PDF"
- **THEN** "WORTLISTE.PDF" is shown as the chosen file and the message is gone

#### Scenario: Uploading another kind of file without the dialog

- **GIVEN** a signed-in learner allowed to create decks
- **WHEN** a request from the app's own site uploads the file "notes.txt" as a source's PDF
- **THEN** the request is refused as invalid

### Requirement: Format type

For a PDF source whose card types include "Vocabulary", the source dialogs SHALL offer, under "Classification" after
"Source Type", the choice "Format Type": how the words are laid out in the PDF. It offers, in this order, "Word list
with examples", "Word list with forms and examples" and "Flowing text", with nothing chosen at first.

#### Scenario: Format types are offered for vocabulary only

- **GIVEN** a signed-in learner who opened the "Add Source" dialog and chose the source type "PDF Document" and the card type "Speech"
- **THEN** no "Format Type" choice is shown
- **WHEN** the learner also chooses the card type "Vocabulary"
- **THEN** "Format Type" is shown after "Source Type", with nothing chosen
- **WHEN** the learner opens the "Format Type" choice
- **THEN** it offers, in this order, "Word list with examples", "Word list with forms and examples" and "Flowing text"
- **WHEN** the learner chooses the source type "JSON" instead
- **THEN** no "Format Type" choice is shown

### Requirement: Format type of a source without vocabulary

A PDF source without vocabulary cards but with speech or grammar cards SHALL be remembered as flowing text. A new PDF
source with only simple cards has no format type.

#### Scenario: A PDF source for grammar cards

- **GIVEN** a signed-in learner on the Sources page without a source named "Grammatik A1"
- **WHEN** the learner adds a source named "Grammatik A1" with the source type "PDF Document", the file "Grammatik.pdf", the card type "Grammar" and the level "A1 - Beginner"
- **THEN** the product remembers the PDF source grammatik-a1 with the format type flowing text

#### Scenario: A PDF source for simple cards

- **GIVEN** a signed-in learner on the Sources page without a source named "Notizen"
- **WHEN** the learner adds a source named "Notizen" with the source type "PDF Document", the file "Notizen.pdf", the card type "Simple" and the level "A1 - Beginner"
- **THEN** the product remembers the PDF source notizen without a format type

### Requirement: Required fields of a PDF source

To add a PDF source, "Create" SHALL also need a chosen PDF, a "Start Page" of at least 1 and, when "Vocabulary" is
among the card types, a format type. When "Create" is clicked while "Start Page" is empty, the source SHALL start at
page 1. A start page beyond the end of the PDF is accepted; the source then opens at the last page.

#### Scenario: Validates the required fields of a PDF source

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner clicks "Add Source"
- **THEN** the "Create" button is disabled
- **WHEN** the learner chooses the card type "Vocabulary" and the source type "PDF Document"
- **THEN** the "Create" button is still disabled
- **WHEN** the learner enters the name "Test Name", chooses the file "test.pdf", enters 1 as "Start Page" and chooses the language level "A1 - Beginner"
- **THEN** the "Create" button is still disabled
- **WHEN** the learner chooses the format type "Word list with forms and examples"
- **THEN** the "Create" button is enabled

#### Scenario: The PDF and a valid start page are needed

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Test Name", the source type "PDF Document", the file "test.pdf", the card type "Speech" and the level "A1 - Beginner"
- **THEN** the "Create" button is enabled
- **WHEN** the learner enters 0 as "Start Page"
- **THEN** the "Create" button is disabled
- **WHEN** the learner enters 3 as "Start Page" and clicks "Remove file"
- **THEN** the "Create" button is disabled

#### Scenario: Empty start page

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Test Name", the source type "PDF Document", the file "test.pdf", the card type "Speech" and the level "A1 - Beginner"
- **WHEN** the learner empties "Start Page" and clicks "Create"
- **THEN** the product remembers the source test-name with the start page 1

### Requirement: Uploading the PDF

"Create" SHALL upload the chosen PDF, showing that the upload is in progress, and only then close the dialog and add
the source. A PDF may be up to 10 MB. When the upload fails, the dialog SHALL stay open with everything the learner
entered and show "Upload failed", the app SHALL show its notification beginning with "An error occurred." (see
`app-shell`), and no source is added; clicking "Create" again tries again.

#### Scenario: A failed upload can be tried again

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Test Source", the source type "PDF Document", the file "test-file.pdf", the card type "Speech" and the level "A1 - Beginner"
- **WHEN** the learner clicks "Create" and the upload fails with the reason "Service unavailable"
- **THEN** the dialog is still open, holding the name "Test Source" and the file "test-file.pdf", and shows "Upload failed"
- **AND** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no source with the identifier test-source exists
- **WHEN** the learner clicks "Create" again and the upload succeeds
- **THEN** the dialog closes and the Sources page lists "Test Source"

#### Scenario: A PDF that is too large

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Big Book", the source type "PDF Document", the file "big.pdf" of 11 MB, the card type "Speech" and the level "A1 - Beginner"
- **WHEN** the learner clicks "Create"
- **THEN** the dialog is still open and shows "Upload failed", and a notification beginning with "An error occurred." is shown
- **AND** no source with the identifier big-book exists

#### Scenario: A textbook of several megabytes

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner adds a source named "Kursbuch" with the source type "PDF Document", the file "kursbuch.pdf" of 9 MB, the card type "Speech" and the level "A1 - Beginner"
- **THEN** the dialog closes and the Sources page lists "Kursbuch"

### Requirement: PDFs with the same file name

The product SHALL tell PDFs apart by their file name. Uploading a PDF under the file name of one it already has SHALL
replace that PDF's content, so every source with a PDF of that name shows the new content.

#### Scenario: A newer edition under the same file name

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with the PDF "Wortliste.pdf", whose page 1 has the text "Ausgabe 2012"
- **WHEN** the learner adds a PDF source named "Goethe A1 neu" with another file "Wortliste.pdf", whose page 1 has the text "Ausgabe 2026"
- **THEN** page 1 of goethe-a1 and page 1 of goethe-a1-neu both show "Ausgabe 2026"

### Requirement: Adding a PDF source under a taken identifier

When a PDF source is added whose identifier already belongs to another source (see "Adding a source under a taken
identifier"), its start page and format type SHALL replace that source's too, and its last visited page is forgotten.
The PDFs the source already has are kept; its pages are those of the PDF it got first.

#### Scenario: A JSON source becomes a PDF source

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni
- **WHEN** the learner adds a source named "goethe a1" with the source type "PDF Document", a PDF of 29 pages, the start page 9, the card type "Vocabulary", the format type "Flowing text" and the level "A1 - Beginner"
- **THEN** the Sources page lists exactly one source with the identifier goethe-a1, which still holds the card lernen-tanulni
- **AND** "Pages" in its actions menu opens the page viewer at page 9

#### Scenario: A PDF source is added again

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9) with the PDF "A.pdf", whose page 2 has the text "Buch A", last visited at page 11
- **WHEN** the learner adds a PDF source named "Goethe A1" with the file "B.pdf", whose page 2 has the text "Buch B", and the start page 2
- **THEN** "Pages" in the actions menu of "Goethe A1" opens page 2, showing "Buch A"

### Requirement: Editing a PDF source

For a PDF source the "Edit Source" dialog SHALL show "PDF Document" as the "Source Type", not changeable, the "Format
Type" as when adding, and "Start Page" under "Content", but no place to choose a PDF. "Update" SHALL be disabled while
"Start Page" is below 1 or a needed format type is missing. It SHALL save both, keeping the start page when the field
is empty.

#### Scenario: The Edit Source dialog of a PDF source

- **GIVEN** a signed-in learner with the PDF source "Goethe B1" (identifier goethe-b1, start page 16, level B1, card type Vocabulary, format type word list with forms and examples), of which no page has been visited
- **WHEN** the learner opens "Edit" for "Goethe B1"
- **THEN** "Source Type" shows "PDF Document" and cannot be changed, "Format Type" shows "Word list with forms and examples" and "Start Page" holds 16
- **AND** neither "PDF files only" nor "Practice typing the answer" is shown
- **WHEN** the learner enters 0 as "Start Page"
- **THEN** the "Update" button is disabled
- **WHEN** the learner enters 20 as "Start Page", chooses the format type "Flowing text" and clicks "Update"
- **THEN** the product remembers the source goethe-b1 with the start page 20 and the format type flowing text
- **AND** "Pages" in the actions menu of "Goethe B1" opens page 20

#### Scenario: Adding vocabulary to a source without a format type

- **GIVEN** a signed-in learner with the PDF source "Notizen" (identifier notizen, card type Simple) without a format type
- **WHEN** the learner opens "Edit" for "Notizen" and also chooses the card type "Vocabulary"
- **THEN** "Format Type" is shown with nothing chosen and the "Update" button is disabled
- **WHEN** the learner chooses the format type "Word list with examples"
- **THEN** the "Update" button is enabled

#### Scenario: Saving other changes keeps the PDF and the page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with one PDF, last visited at page 11
- **WHEN** the learner opens "Edit" for "Goethe A1", changes the name to "Goethe A1 Updated" and clicks "Update"
- **THEN** "Pages" in the actions menu of "Goethe A1 Updated" opens page 11 of the same PDF

### Requirement: Start page of a visited source

Once a page of a PDF source has been visited, "Start Page" in the "Edit Source" dialog SHALL hold the last visited page,
and the source SHALL keep opening at the last visited page, also after another start page is saved.

#### Scenario: The last visited page wins over the start page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9), last visited at page 11
- **WHEN** the learner opens "Edit" for "Goethe A1"
- **THEN** "Start Page" holds 11
- **WHEN** the learner enters 5 as "Start Page" and clicks "Update"
- **THEN** "Pages" in the actions menu of "Goethe A1" opens page 11

### Requirement: Who may upload PDFs

Uploading a PDF SHALL require a signed-in learner allowed to create decks. A learner without that permission is refused
as forbidden and nothing is kept.

#### Scenario: Uploading requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the PDF source "Goethe A1" (identifier goethe-a1) with the PDF "Wortliste.pdf", whose page 1 has the text "Ausgabe 2012"
- **WHEN** a request from the app's own site uploads another file "Wortliste.pdf", whose page 1 has the text "Ausgabe 2026"
- **THEN** the request is refused as forbidden
- **AND** a learner allowed to create decks still sees "Ausgabe 2012" on page 1 of goethe-a1

## MODIFIED Requirements

### Requirement: Add Source dialog

The "Add Source" button SHALL open a dialog titled "Add New Source", with all fields empty or unset
at first except study settings with a preset, in this order: under "General", "Name" (free text);
under "Classification", "Card Types" (one or more), "Language Level" (see "Language levels") and
"Source Type" (one; "PDF Document" or "JSON", in this order); then "Content" and "Study Settings", which begins with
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

### Requirement: Required fields when adding a source

"Create" SHALL be disabled until a name, a source type, at least one card type and a language level are given, and
enabled once all four are given; a PDF Document also needs what "Required fields of a PDF source" says. Any name that
is not empty counts as given, even only spaces or punctuation. The product SHALL never create a source without at
least one card type, even when asked to without the dialog: such a request is refused as invalid and nothing is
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

Every row of the "Sources" table SHALL end with a button named "Actions for <source name>" (for example "Actions for
CKAD Prep") that opens a menu of actions for that source, in this order: "Cards", which opens its Cards page (see
`card-management`); "Pages", which opens the page viewer of a PDF source (see `source-pages`) or the JSON page of a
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

"Card Types" SHALL offer, in this order, "Vocabulary" (German words with their translations),
"Speech" (German sentences with their translations), "Grammar" (German sentences practising a
grammar pattern) and "Simple" (question and answer cards); any combination may be chosen for a
PDF or JSON source. The source SHALL remember its card types in the order they are offered, whatever order
the learner picked them in.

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
1, or "Editing a PDF source" says so, else enabled. It SHALL close the dialog and save the name, card types (in the
order offered), language level, both limits, AI interaction language and typing practice. The Sources page
then shows the new name and level without reloading. The source SHALL keep its identifier, page addresses, cards
with progress and unshown settings.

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
