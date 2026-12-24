## REMOVED Requirements

### Requirement: Add Source button awaits source creation

**Reason**: Source creation is available now; the button no longer stays disabled.

**Migration**: Replaced by "Add Source button opens the new source dialog" below.

## ADDED Requirements

### Requirement: Add Source button opens the new source dialog

The "Add Source" button SHALL be shown whether or not sources exist, and SHALL be enabled.
Activating it SHALL open the new source dialog, a modal dialog with the level-2 heading
"Add New Source".

#### Scenario: Add Source opens the dialog
- **GIVEN** the default sources
- **WHEN** the user opens `/sources` and activates the button "Add Source"
- **THEN** a dialog with the heading "Add New Source" is visible

#### Scenario: Add Source without sources
- **GIVEN** no sources exist
- **WHEN** the user opens `/sources` and activates the button "Add Source"
- **THEN** a dialog with the heading "Add New Source" is visible


### Requirement: New source dialog fields

The dialog SHALL show, in order: a section "General" with the text field "Name" (empty); a section
"Classification" with the selects "Card Types" (several values allowed, none chosen), "Language
Level" and "Source Type" (none chosen); a section "Content"; and the buttons "Cancel" and "Create".
Each section title SHALL be a level-3 heading.

#### Scenario: A fresh dialog
- **WHEN** the user opens the new source dialog
- **THEN** the headings "General", "Classification" and "Content" are visible
- **AND** the textbox "Name" is empty and the selects "Card Types", "Language Level" and
  "Source Type" have no value
- **AND** the buttons "Cancel" and "Create" are visible

### Requirement: New source dialog options

"Card Types" SHALL offer "Vocabulary"; "Source Type" SHALL offer "PDF Document"; "Language Level"
SHALL offer "A1 - Beginner", "A2 - Elementary", "B1 - Intermediate", "B2 - Upper Intermediate",
"C1 - Advanced" and "C2 - Proficient"; "Format Type" SHALL offer "Word list with examples", "Word
list with forms and examples" and "Flowing text", in these orders. Closing the open "Card Types"
list with Escape SHALL keep the dialog open.

#### Scenario: Level options
- **WHEN** the user opens the "Language Level" select of the new source dialog
- **THEN** the options are, in order, "A1 - Beginner", "A2 - Elementary", "B1 - Intermediate",
  "B2 - Upper Intermediate", "C1 - Advanced" and "C2 - Proficient"

#### Scenario: Format options
- **GIVEN** the card type "Vocabulary" is chosen
- **WHEN** the user opens the "Format Type" select
- **THEN** the options are, in order, "Word list with examples", "Word list with forms and
  examples" and "Flowing text"

#### Scenario: Escape closes only the card type list
- **WHEN** the user opens "Card Types", chooses "Vocabulary" and presses Escape
- **THEN** the option list is closed, "Card Types" shows "Vocabulary" and the dialog with the
  heading "Add New Source" is still visible

### Requirement: Format Type follows the card types

The select "Format Type" SHALL be shown in the "Classification" section only while the chosen card
types include "Vocabulary".

#### Scenario: Format Type appears with vocabulary
- **GIVEN** a fresh new source dialog without a "Format Type" select
- **WHEN** the user chooses the card type "Vocabulary"
- **THEN** the select "Format Type" is visible, without a value

### Requirement: Content section follows the source type

Without a chosen source type, the "Content" section SHALL show only the text "Images will be added
from the page view after creating the source.". With "PDF Document" it SHALL show the PDF drop zone
and the number field "Start Page", which starts at 1.

#### Scenario: No source type chosen
- **WHEN** the user opens the new source dialog
- **THEN** the text "Images will be added from the page view after creating the source." is
  visible and no "Start Page" field is shown

#### Scenario: PDF source type
- **WHEN** the user chooses the source type "PDF Document"
- **THEN** the text "Drag and drop a PDF file here or browse", the text "PDF files only", a file
  input "Upload PDF file" and the field "Start Page" with the value 1 are visible

### Requirement: PDF file choice

The drop zone SHALL take one file, chosen through "browse" (file input "Upload PDF file", accepting
`.pdf`) or dropped on it. A file whose name does not end in `.pdf` (any case) SHALL be refused with
the text "Only PDF files are allowed". A chosen file SHALL replace the drop zone text with its name,
its size in MB with two decimals and a button "Remove file", which removes it again.

#### Scenario: A PDF is chosen
- **WHEN** the user chooses the file `test-file.pdf` with the content "PDF content" in "Upload PDF
  file"
- **THEN** the text "test-file.pdf", the text "0.00 MB" and the button "Remove file" are visible

#### Scenario: Removing the file
- **GIVEN** the file `test-file.pdf` is chosen
- **WHEN** the user activates "Remove file"
- **THEN** the text "Drag and drop a PDF file here or browse" is visible again and "test-file.pdf"
  is not

#### Scenario: A file that is not a PDF
- **WHEN** the user drops the file `notes.txt` on the drop zone
- **THEN** the text "Only PDF files are allowed" is visible and no file is chosen

### Requirement: Create needs every required field

"Create" SHALL be enabled only when the name is not empty, at least one card type, a language
level and a source type are chosen, a format type is chosen while "Vocabulary" is a chosen card
type, "Start Page" is empty or at least 1, and a PDF file is chosen.

#### Scenario: validates required fields when creating source
- **WHEN** the user opens the new source dialog
- **THEN** the button "Create" is disabled
- **WHEN** the user chooses the card type "Vocabulary", presses Escape and chooses the source type
  "PDF Document"
- **THEN** "Create" is still disabled
- **WHEN** the user fills "Name" with "Test Name", chooses the file `test.pdf` (content "PDF
  content"), fills "Start Page" with 1, chooses the level "A1" and the format "Word list with forms
  and examples"
- **THEN** "Create" is enabled

#### Scenario: A start page below 1
- **GIVEN** every required field is filled
- **WHEN** the user fills "Start Page" with 0
- **THEN** "Create" is disabled

#### Scenario: No file
- **GIVEN** every required field except the file is filled
- **THEN** "Create" is disabled

### Requirement: Creating a PDF source

"Create" SHALL upload the chosen file, close the dialog and create the source with the dialog's
values, the card limit 50, the new card limit 50, the new card introduction `DIRECT`, no typing
practice, the AI language Hungarian, no partner and no group, plus one document for the uploaded
file without a page number. The source list SHALL then reload and show the new source.

#### Scenario: can create a new source
- **GIVEN** the default sources
- **WHEN** the user opens the new source dialog, fills "Name" with "Test Source", chooses the card
  type "Vocabulary", presses Escape, chooses the source type "PDF Document", chooses the file
  `test-file.pdf` (content "PDF content"), fills "Start Page" with 1, chooses the level "B2" and
  the format "Word list with examples", and activates "Create"
- **THEN** the heading "Add New Source" is not visible
- **AND** the text "Test Source" is visible
- **AND** the stored source `test-source` has the name "Test Source", start page 1, level `B2`,
  card types `VOCABULARY`, format `WORD_LIST_WITH_EXAMPLES`, typing practice false and AI language
  `HUNGARIAN`
- **AND** `test-source` has exactly one document, with the file name `test-file.pdf` and no page
  number

#### Scenario: Stored defaults and file
- **WHEN** the user creates the source "Test Source" as above
- **THEN** the stored source `test-source` has the source type `PDF`, card limit 50, new card limit
  50, new card introduction `DIRECT`, no bookmarked page, no learning partner and no group
- **AND** the file storage holds `sources/test-file.pdf` with the content "PDF content"

### Requirement: Source id from the name

A new source's id SHALL be its name decomposed (NFKD), with "ß" written "ss", accents removed,
lower-cased, every run of characters other than `a-z` and `0-9` replaced by "-", leading and
trailing "-" removed, cut to 50 characters and trailing "-" removed again.

#### Scenario: German name
- **WHEN** the user creates a PDF source named "Straße der Wörter: Übungen A2"
- **THEN** the stored source's id is `strasse-der-worter-ubungen-a2`

#### Scenario: Long name
- **WHEN** the user creates a PDF source named "Goethe Zertifikat B1 Wortliste mit Beispielsätzen und Formen"
- **THEN** the stored source's id is `goethe-zertifikat-b1-wortliste-mit-beispielsatzen`

### Requirement: Failed upload keeps the dialog open

When the upload fails, the dialog SHALL stay open with its values and the chosen file, show the
text "Upload failed" in the drop zone, and create no source.

#### Scenario: Storing the file fails
- **GIVEN** the file storage cannot store `sources/test-file.pdf` (a directory of that name is in
  the way), so the upload answers `500`
- **WHEN** the user fills every required field for "Test Source" with the file `test-file.pdf` and
  activates "Create"
- **THEN** the heading "Add New Source" and the text "Upload failed" are visible
- **AND** no source `test-source` is stored

### Requirement: Cancelling the new source dialog

"Cancel", Escape and a click outside the dialog SHALL close it without uploading or creating
anything and without asking for confirmation.

#### Scenario: can cancel source creation
- **GIVEN** the default sources
- **WHEN** the user opens the new source dialog, fills "Name" with "Test Cancelled" and activates
  "Cancel"
- **THEN** the heading "Add New Source" is not visible
- **AND** no heading "Confirmation" is visible
- **AND** the text "Test Cancelled" is not visible
- **AND** no source `test-cancelled` is stored

#### Scenario: Escape closes the dialog
- **WHEN** the user opens the new source dialog, fills "Name" with "Test Cancelled" and presses
  Escape
- **THEN** the heading "Add New Source" is not visible and no source `test-cancelled` is stored

### Requirement: PDF upload API

`POST /api/source/upload` SHALL require a valid access token with the API scope and the role
`createDeck` (`401` without or with an invalid token, `403` without the role). It SHALL take a
multipart form part `file`, store it as `sources/<its file name>` in the file storage (replacing a
file of that name) and answer `200` with `{"fileName":"<its file name>","detail":"File uploaded
successfully"}`.

#### Scenario: Uploading a PDF
- **WHEN** a client posts the part `file` named `test-file.pdf` with the content "PDF content" and
  the owner's access token
- **THEN** the response status is `200` and the body is
  `{"fileName":"test-file.pdf","detail":"File uploaded successfully"}`
- **AND** the file storage holds `sources/test-file.pdf` with the content "PDF content"

#### Scenario: Upload without the createDeck role
- **WHEN** a client posts a PDF with a valid access token whose only role is `readDecks`
- **THEN** the response status is `403` and nothing is stored

#### Scenario: Upload without a token
- **WHEN** a client posts a PDF without an `Authorization` header
- **THEN** the response status is `401`

### Requirement: PDF upload API refuses other files

The upload SHALL answer `400` with `{"error":"Only PDF files are allowed"}` when the file name does
not end in `.pdf` (any case), `400` without a `file` part, `413` when the request is larger than
10 MB (10 485 760 bytes), and `500` when `sources/<file name>` resolves outside the storage
directory or the file cannot be written. None of them SHALL store a file.

#### Scenario: Not a PDF
- **WHEN** a client posts the part `file` named `notes.txt` with the owner's access token
- **THEN** the response status is `400` and the body is `{"error":"Only PDF files are allowed"}`

#### Scenario: Upper-case extension
- **WHEN** a client posts the part `file` named `SCAN.PDF` with the owner's access token
- **THEN** the response status is `200` and `sources/SCAN.PDF` is stored

#### Scenario: Too large
- **WHEN** a client posts a PDF of 11 000 000 bytes with the owner's access token
- **THEN** the response status is `413`

#### Scenario: Escaping the storage directory
- **WHEN** a client posts the part `file` named `../../escape.pdf` with the owner's access token
- **THEN** the response status is `500` and no file `escape.pdf` is written outside the storage

#### Scenario: One level up stays inside the storage
- **WHEN** a client posts the part `file` named `../up.pdf` with the owner's access token
- **THEN** the response status is `200`, the body's `fileName` is `"../up.pdf"` and the file is
  stored as `up.pdf` at the storage directory's root

### Requirement: Source creation API

`POST /api/source` SHALL require the role `createDeck` like the upload. It SHALL take a JSON object
with `id`, `name`, `sourceType`, `fileName`, `startPage`, `languageLevel`, `cardTypes`,
`formatType`, `cardLimit`, `newCardLimit`, `newCardIntroduction`, `typingPractice` and
`aiLanguage` in the source list's wire formats, store the source and answer `200` with `{}`.

#### Scenario: Creating through the API
- **WHEN** a client posts
  `{"id":"api-source","name":"API Source","sourceType":"pdf","fileName":"api.pdf","startPage":3,"languageLevel":"C1","cardTypes":["vocabulary"],"formatType":"flowingText","cardLimit":20,"newCardLimit":5,"newCardIntroduction":"TABLE","typingPractice":true,"aiLanguage":"english"}`
  with the owner's access token
- **THEN** the response status is `200` and the body is `{}`
- **AND** the stored source `api-source` has the name "API Source", source type `PDF`, start page
  3, level `C1`, card types `VOCABULARY`, format `FLOWING_TEXT`, card limit 20, new card limit 5,
  new card introduction `TABLE`, typing practice true and AI language `ENGLISH`
- **AND** it has one document `api.pdf` without a page number

#### Scenario: Creation without the createDeck role
- **WHEN** a client posts a source with a valid access token whose only role is `readDecks`
- **THEN** the response status is `403` and nothing is stored

### Requirement: Source creation API defaults

An absent or `null` `startPage` SHALL be stored as 1, `typingPractice` as false,
`newCardIntroduction` as `DIRECT` and `aiLanguage` as `HUNGARIAN`; absent limits, level and format
SHALL be stored as none. A document SHALL be stored only for the source type `pdf` with a
`fileName`. Codes SHALL match ignoring case, except `newCardIntroduction` (`DIRECT` or `TABLE`
exactly). An unknown code SHALL answer `400` and store nothing.

#### Scenario: Minimal request
- **WHEN** a client posts `{"id":"minimal","name":"Minimal","sourceType":"pdf","cardTypes":["vocabulary"]}`
  with the owner's access token
- **THEN** the response status is `200`
- **AND** `minimal` has start page 1, typing practice false, new card introduction `DIRECT`, AI
  language `HUNGARIAN`, no level, no format, no card limit and no new card limit
- **AND** `minimal` has no document

#### Scenario: Unknown level
- **WHEN** a client posts a source with `"languageLevel":"D1"` and the owner's access token
- **THEN** the response status is `400` and nothing is stored

#### Scenario: Codes in another case
- **WHEN** a client posts `{"id":"cased","name":"Cased","sourceType":"PDF","languageLevel":"b1","cardTypes":["VOCABULARY"],"formatType":"FLOWINGTEXT","aiLanguage":"English"}`
  with the owner's access token
- **THEN** the response status is `200`
- **AND** `cased` has source type `PDF`, level `B1`, card types `VOCABULARY`, format
  `FLOWING_TEXT` and AI language `ENGLISH`

#### Scenario: Lower-case new card introduction
- **WHEN** a client posts a source with `"newCardIntroduction":"direct"` and the owner's access
  token
- **THEN** the response status is `400` and nothing is stored

### Requirement: Creating an existing source id replaces it

Creating a source whose id is already stored SHALL replace that source's stored settings with the
request's (its bookmarked page and bookmarked document cleared, its partner and group removed),
keep its documents and cards, and add the new document.

#### Scenario: Creating over goethe-a1
- **GIVEN** the default sources
- **WHEN** a client posts `{"id":"goethe-a1","name":"Goethe A1 neu","sourceType":"pdf","fileName":"neu.pdf","startPage":2,"languageLevel":"A2","cardTypes":["vocabulary"],"formatType":"wordListWithExamples"}`
  with the owner's access token
- **THEN** the response status is `200`
- **AND** `goethe-a1` has the name "Goethe A1 neu", start page 2, level `A2`, format
  `WORD_LIST_WITH_EXAMPLES` and no bookmarked page
- **AND** `goethe-a1` has the documents `A1_SD1_Wortliste_02.pdf` and `neu.pdf`

### Requirement: Environment source option lists

`GET /api/environment` SHALL include `languageLevels`, `sourceFormatTypes` and `sourceTypes`: arrays
of `{"code","displayName"}` in the legacy order, with the codes and texts of the dialog's options
(levels `A1`…`C2`; formats `wordListWithExamples`, `wordListWithFormsAndExamples`, `flowingText`;
source types `pdf` "PDF Document", `images` "Image Collection", `ebookDictionary` "Ebook
Dictionary", `json` "JSON", `wordTriage` "Word Triage", `audioCollection` "Audio Collection").

#### Scenario: Environment lists
- **WHEN** a client calls `GET /api/environment` with the owner's access token
- **THEN** `languageLevels` is
  `[{"code":"A1","displayName":"A1 - Beginner"},{"code":"A2","displayName":"A2 - Elementary"},{"code":"B1","displayName":"B1 - Intermediate"},{"code":"B2","displayName":"B2 - Upper Intermediate"},{"code":"C1","displayName":"C1 - Advanced"},{"code":"C2","displayName":"C2 - Proficient"}]`
- **AND** `sourceFormatTypes` is
  `[{"code":"wordListWithExamples","displayName":"Word list with examples"},{"code":"wordListWithFormsAndExamples","displayName":"Word list with forms and examples"},{"code":"flowingText","displayName":"Flowing text"}]`
- **AND** `sourceTypes` is
  `[{"code":"pdf","displayName":"PDF Document"},{"code":"images","displayName":"Image Collection"},{"code":"ebookDictionary","displayName":"Ebook Dictionary"},{"code":"json","displayName":"JSON"},{"code":"wordTriage","displayName":"Word Triage"},{"code":"audioCollection","displayName":"Audio Collection"}]`
