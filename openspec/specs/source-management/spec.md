# source-management Specification

## Purpose

The learner's learning sources, the textbooks, word lists and prepared card sets every flashcard belongs to: listing them on the Sources page and adding a JSON source with its name, card types, language level and typing-practice choice, a readable identifier made from its name, default study settings, and who may see and add sources.

## Requirements

### Requirement: Sources entry in the profile menu

The profile menu SHALL offer a "Sources" entry. It SHALL be a link to the Sources page, so it can
also be opened in a new tab, and choosing it SHALL show the Sources page.

#### Scenario: Navigating to the Sources page from the profile menu

- **GIVEN** a signed-in learner on the home page
- **WHEN** the learner opens the profile menu
- **THEN** the menu offers a "Sources" entry that links to the Sources page
- **WHEN** the learner chooses "Sources"
- **THEN** the Sources page is shown with the main heading "Sources"

### Requirement: Sources page

The Sources page SHALL have the main heading "Sources", the line "Manage your learning sources"
below it, an "Add Source" button, and the browser tab title "Sources | Learn language". While the
sources are loading it SHALL show a loading indicator named "Loading sources" instead of the
content. The page SHALL be reachable directly by its address and SHALL survive a reload.

#### Scenario: Sources page title

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Sources page directly by its address
- **THEN** the browser tab title is "Sources | Learn language"
- **AND** the main heading "Sources", the line "Manage your learning sources" and the "Add Source" button are shown

### Requirement: Sources table

When at least one source exists, the Sources page SHALL show a table "Sources", or one like it per
group (see "Sources page by group"), one row per source unless "Needs attention only" is on, with the
columns "Name", "Level", "Cards", "States", "Readiness" and "Attention", in this order, before the
actions. Rows SHALL be in ascending order of the sources' identifiers. On a phone-sized screen the
page SHALL NOT scroll sideways; a table wider than the screen scrolls inside itself.

#### Scenario: Sources are listed

- **GIVEN** a signed-in learner with the sources "Goethe A1" (level A1), "Goethe A2" (level A2) and "Goethe B1" (level B1)
- **WHEN** the learner opens the Sources page
- **THEN** the main heading "Sources" is shown
- **AND** the "Sources" table has a row for "Goethe A1", a row for "Goethe A2" and a row for "Goethe B1"
- **AND** the rows show the levels "A1", "A2" and "B1" respectively

#### Scenario: Sources are listed in order of their identifiers

- **GIVEN** a signed-in learner with the sources "Zahlen und Farben" (identifier zahlen-und-farben, level A1), "Alltag Deutsch" (identifier alltag-deutsch, level B2) and "Beruf" (identifier beruf, level C1), added in that order
- **WHEN** the learner opens the Sources page
- **THEN** the rows are, from top to bottom, "Alltag Deutsch", "Beruf", "Zahlen und Farben"

#### Scenario: Columns of the table

- **GIVEN** a signed-in learner with the source "Goethe A1" (level A1)
- **WHEN** the learner opens the Sources page
- **THEN** the "Sources" table shows the columns "Name", "Level", "Cards", "States", "Readiness" and "Attention", in that order
- **AND** the row "Goethe A1" ends with the button "Actions for Goethe A1"

#### Scenario: Sources table on a phone-sized screen

- **GIVEN** a signed-in learner with the source "Goethe A1" (level A1) holding eight vocabulary cards: four ready ones, one in each of the new, learning, review and relearning states, one marked as known, one waiting in review, one reviewed and one draft
- **WHEN** the learner opens the Sources page on a screen of 390 by 844 pixels
- **THEN** the page does not scroll sideways, and the heading "Sources" and the "Add Source" button are entirely visible
- **AND** every count of the row "Goethe A1" and its button "Actions for Goethe A1" can be reached, scrolling the table sideways if needed

### Requirement: Empty Sources page

When the learner has no sources, the Sources page SHALL show the heading "No sources yet", the text
"Create your first source to start adding cards." and the "Add Source" button, and SHALL NOT show
the "Sources" table.

#### Scenario: Empty state when no sources exist

- **GIVEN** a signed-in learner without any source
- **WHEN** the learner opens the Sources page
- **THEN** the heading "No sources yet" is shown
- **AND** the text "Create your first source to start adding cards." is shown
- **AND** the "Add Source" button is shown
- **AND** no "Sources" table is shown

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

### Requirement: Language levels

The "Language Level" choice SHALL offer "A1 - Beginner", "A2 - Elementary", "B1 - Intermediate",
"B2 - Upper Intermediate", "C1 - Advanced" and "C2 - Proficient", in that order. The source
remembers the level as A1, A2, B1, B2, C1 or C2, and the Sources table shows it that way.

#### Scenario: All six levels are offered

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **WHEN** the learner opens the "Language Level" choice
- **THEN** it offers, in this order, "A1 - Beginner", "A2 - Elementary", "B1 - Intermediate", "B2 - Upper Intermediate", "C1 - Advanced" and "C2 - Proficient"
- **WHEN** the learner adds a JSON source named "Profi Deutsch" with the card type "Simple" and the level "C2 - Proficient"
- **THEN** the Sources table lists "Profi Deutsch" with the level "C2"

### Requirement: JSON source options

Once "JSON" is chosen as the source type, the "Add Source" dialog SHALL show the text "Cards are
added by importing a JSON array after creating the source." under "Content" and a "Practice typing
the answer" checkbox, unchecked at first, under "Study Settings". On a phone-sized screen the dialog SHALL fit the screen width, and
when its content is taller than the screen it SHALL scroll inside itself while "Cancel" and
"Create" stay reachable.

#### Scenario: Typing practice is off unless chosen

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner adds a source named "Kubernetes Basics" of type "JSON" with the card type "Simple" and the level "B2", leaving "Practice typing the answer" unchecked
- **THEN** the Sources page lists "Kubernetes Basics" with the level "B2"
- **AND** the product remembers the source kubernetes-basics with typing practice turned off

#### Scenario: Typing practice is offered only for a chosen JSON source type

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **WHEN** no source type has been chosen yet
- **THEN** neither the "Practice typing the answer" checkbox nor the text "Cards are added by importing a JSON array after creating the source." is shown
- **WHEN** the learner chooses the source type "JSON"
- **THEN** both are shown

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

### Requirement: Cancelling source creation

Choosing "Cancel" SHALL close the dialog without asking for confirmation and without creating a
source or changing the list.

#### Scenario: Cancelling creates nothing

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner clicks "Add Source", enters the name "Test Cancelled" and clicks "Cancel"
- **THEN** the "Add New Source" dialog is closed
- **AND** no confirmation dialog is shown
- **AND** "Test Cancelled" is not shown on the Sources page
- **AND** no source with the identifier test-cancelled exists

### Requirement: Readable source identifier

Every source the learner adds SHALL get a fixed identifier made from its name, used in the addresses of
its pages: accented letters lose their accents, "ß" becomes "ss", letters become lower case, every
run of characters other than a-z and 0-9 becomes one "-", and leading and trailing "-" are removed.
The result is cut to at most 50 characters, removing a "-" left at the end. The identifier may be
empty; the source is still created.

#### Scenario: Identifier from a simple name

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "CKAD Prep"
- **THEN** its identifier is ckad-prep

#### Scenario: Identifier from a name with umlauts, ß and punctuation

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "Größe & Übung: A1!"
- **THEN** its identifier is grosse-ubung-a1

#### Scenario: Identifier of a long name is shortened

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1"
- **THEN** its identifier is deutsch-lernen-mit-spass-und-freude-im-alltag-und (49 characters, the trailing "-" after cutting at 50 removed)

#### Scenario: A name without letters a-z or digits gets an empty identifier

- **GIVEN** a signed-in learner without sources
- **WHEN** the learner adds a JSON source named "!?" with the card type "Simple" and the level "A1"
- **THEN** the Sources page lists "!?" with the level "A1"
- **AND** its identifier is empty

### Requirement: Adding a source under a taken identifier

Each identifier belongs to at most one source. Adding a source whose identifier already belongs to
another source SHALL replace that source's name, source type, card types, language level, typing
practice and study settings with the new values. Its cards are kept, no error is shown, and the
Sources page lists one source with that identifier under the new name and level.

#### Scenario: A name whose identifier is taken replaces the existing source

- **GIVEN** a signed-in learner with a source "CKAD Prep" (identifier ckad-prep, level A1)
- **WHEN** the learner adds a JSON source named "ckad prep!" with the card type "Simple" and the level "C1"
- **THEN** no "An error occurred." notification is shown
- **AND** the Sources page lists exactly one source with the identifier ckad-prep, named "ckad prep!" with the level "C1"

### Requirement: Defaults of a new source

A source added on the Sources page SHALL start with these study settings, which later items let the learner see and
change: at most 50 cards per day's study session, at most 50 new cards per session, new cards are
studied immediately (no preview), and the language the AI uses when talking to the learner about
the source's cards is Hungarian. For a source added by an
e-book lookup see "Settings of a new book's source" in `ebook-dictionary`.

#### Scenario: A new source gets the default study settings

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "CKAD Prep" with the card type "Simple" and the level "A1"
- **THEN** the product remembers for ckad-prep a card limit of 50, a new-card limit of 50, new cards studied immediately and Hungarian as the AI interaction language

### Requirement: Who may see and add sources

Listing sources SHALL require a signed-in learner allowed to read their decks. Adding a source SHALL
require a signed-in learner allowed to create decks; a learner without that permission is refused
as forbidden and nothing is created.

#### Scenario: Adding a source requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them
- **WHEN** a request from the app's own site asks to create a JSON source named "Forbidden Source" with the card type Simple and the level A1
- **THEN** the request is refused as forbidden
- **AND** no source with the identifier forbidden-source exists

#### Scenario: Listing sources requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and a source "Goethe A1"
- **WHEN** the learner's request asks for the list of sources
- **THEN** the request is refused as forbidden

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

### Requirement: AI interaction language

The source dialog SHALL offer, under "Study Settings", an "AI Interaction Language" choice with
"Hungarian" and "English", in that order: the language the AI uses when talking to the learner
about the source's cards. When adding a source it SHALL be preset to "Hungarian"; when editing a
source it SHALL show the source's current choice. The source remembers the chosen language.

#### Scenario: A new source can talk to the learner in English

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **THEN** "AI Interaction Language" shows "Hungarian"
- **WHEN** the learner opens the "AI Interaction Language" choice
- **THEN** it offers, in this order, "Hungarian" and "English"
- **WHEN** the learner adds a JSON source named "English Talk" with the card type "Simple", the level "B1" and the AI interaction language "English"
- **THEN** the product remembers the source english-talk with English as the AI interaction language

#### Scenario: A new source talks Hungarian unless chosen otherwise

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** the learner adds a JSON source named "Magyar Talk" with the card type "Simple" and the level "A2", leaving "AI Interaction Language" as it is
- **THEN** the product remembers the source magyar-talk with Hungarian as the AI interaction language

### Requirement: Editing a source

"Edit" in a source's actions menu SHALL open a dialog titled "Edit Source" with the same sections,
fields, order and layout as the "Add Source" dialog, also on a phone-sized screen, filled with the
source's current settings. It SHALL NOT show the source's identifier, and the source type SHALL be
shown but not changeable. The dialog SHALL end with a "Cancel" and an "Update" button.

#### Scenario: Editing an existing source

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, level A1, card type Vocabulary, AI interaction language Hungarian)
- **WHEN** the learner clicks "Actions for Goethe A1" and chooses "Edit"
- **THEN** the "Edit Source" dialog is shown
- **AND** no field for the source's identifier is shown
- **AND** "Name" holds "Goethe A1"
- **WHEN** the learner changes the name to "Goethe A1 Updated", chooses "English" as "AI Interaction Language" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the Sources page lists "Goethe A1 Updated" without reloading the page
- **AND** the product remembers the source goethe-a1 with the name "Goethe A1 Updated" and English as the AI interaction language

#### Scenario: Adding a card type to an existing source

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) with the card type Vocabulary only
- **WHEN** the learner opens "Edit" for "Goethe A1", additionally chooses the card type "Grammar" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source goethe-a1 with the card types Vocabulary and Grammar, in that order

#### Scenario: Typing practice can be turned off when editing a JSON source

- **GIVEN** a signed-in learner with the JSON source "CKAD Toggle" (identifier ckad-toggle, level A1, card type Simple) with typing practice turned on
- **WHEN** the learner clicks "Actions for CKAD Toggle" and chooses "Edit"
- **THEN** "Practice typing the answer" is checked
- **WHEN** the learner unchecks "Practice typing the answer" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source ckad-toggle with typing practice turned off

#### Scenario: The dialog shows the current settings and the source type cannot be changed

- **GIVEN** a signed-in learner with the JSON source "Mixed Deutsch" (identifier mixed-deutsch, level B1, card types Vocabulary, Grammar and Simple, AI interaction language English, typing practice on)
- **WHEN** the learner opens "Edit" for "Mixed Deutsch"
- **THEN** "Name" holds "Mixed Deutsch", "Card Types" shows "Vocabulary", "Grammar" and "Simple", "Language Level" shows "B1 - Intermediate", "Source Type" shows "JSON", "AI Interaction Language" shows "English" and "Practice typing the answer" is checked
- **AND** "Source Type" cannot be changed

#### Scenario: Renaming keeps the identifier and the cards

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, level A1) holding the simple card ckad-pod
- **WHEN** the learner opens "Edit" for "CKAD Prep", changes the name to "Kubernetes Prep" and the language level to "B2 - Upper Intermediate" and clicks "Update"
- **THEN** the Sources page lists "Kubernetes Prep" with the level "B2" and no longer lists "CKAD Prep"
- **AND** the source still has the identifier ckad-prep and still holds the card ckad-pod
- **AND** no source with the identifier kubernetes-prep exists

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

### Requirement: Cancelling or failing an edit

"Cancel" SHALL close the "Edit Source" dialog without changing the source. When saving fails, the
dialog SHALL close, the app SHALL show its notification beginning with "An error occurred." (see the
`app-shell` capability) and the source SHALL stay as it was.

#### Scenario: Cancelling an edit changes nothing

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens "Edit" for "Goethe A1", changes the name to "Something Else" and clicks "Cancel"
- **THEN** the "Edit Source" dialog closes
- **AND** the Sources page still lists "Goethe A1" and not "Something Else"
- **AND** the product remembers the source goethe-a1 with the name "Goethe A1"

#### Scenario: A failed update is reported

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens "Edit" for "Goethe A1", changes the name to "Goethe A1 Updated" and clicks "Update", and saving fails with the reason "Service unavailable"
- **THEN** the "Edit Source" dialog is closed
- **AND** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the product remembers the source goethe-a1 with the name "Goethe A1"

### Requirement: A source keeps at least one card type and its source type

The product SHALL never leave a source without card types and SHALL never change a source's type,
even when asked to without the dialog: such a request is refused as invalid and the source stays
unchanged. Asking to change a source that does not exist SHALL be refused as not found, except
that a request leaving no card types is refused as invalid even for a source that does not exist.

#### Scenario: Changing a source's type is refused

- **GIVEN** a signed-in learner allowed to create decks, with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** a request from the app's own site asks to change goethe-a1 to another source type
- **THEN** the request is refused as invalid
- **AND** the product remembers the source goethe-a1 as a JSON source with the name "Goethe A1"

#### Scenario: Removing every card type from a source is refused

- **GIVEN** a signed-in learner allowed to create decks, with the JSON source "Goethe A1" (identifier goethe-a1) with the card type Vocabulary only
- **WHEN** a request from the app's own site asks to change goethe-a1 to have no card types
- **THEN** the request is refused as invalid
- **AND** the product remembers the source goethe-a1 with the card types Vocabulary only

#### Scenario: A source not found cannot be changed

- **GIVEN** a signed-in learner allowed to create decks, without a source with the identifier no-such-source
- **WHEN** a request from the app's own site asks to rename no-such-source to "Ghost"
- **THEN** the request is refused as not found
- **AND** no source with the identifier no-such-source exists

### Requirement: Deleting a source

"Delete" in a source's actions menu SHALL ask in a dialog titled "Confirmation": Are you sure you
want to delete "<source name>"? All associated cards will also be deleted. This action cannot be
undone. The dialog offers "No", which closes it and keeps everything, and "Yes", which closes it and
deletes the source for good. The Sources page SHALL then no longer list the source, without
reloading the page.

#### Scenario: Deleting a source and its cards

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni, and "Goethe B1" (identifier goethe-b1) holding two ready vocabulary cards, test-card-b1-1 for the noun "test1" and test-card-b1-2 for the noun "test2"
- **WHEN** the learner clicks "Actions for Goethe B1" and chooses "Delete"
- **THEN** a dialog titled "Confirmation" is shown with the text "Are you sure you want to delete "Goethe B1"? All associated cards will also be deleted. This action cannot be undone."
- **WHEN** the learner clicks "Yes"
- **THEN** the "Confirmation" dialog closes
- **AND** the Sources page no longer lists "Goethe B1"
- **AND** no source with the identifier goethe-b1 exists
- **AND** the cards test-card-b1-1 and test-card-b1-2 no longer exist
- **AND** the source goethe-a1 still holds the card lernen-tanulni

#### Scenario: Declining the confirmation keeps the source

- **GIVEN** a signed-in learner with the JSON source "Goethe B1" (identifier goethe-b1) holding the vocabulary card test-card-b1-1
- **WHEN** the learner clicks "Actions for Goethe B1", chooses "Delete" and then "No"
- **THEN** the "Confirmation" dialog closes
- **AND** the Sources page still lists "Goethe B1"
- **AND** the source goethe-b1 still holds the card test-card-b1-1

### Requirement: A failed deletion is reported

When deleting a source fails, the app SHALL show its notification beginning with "An error
occurred." (see the `app-shell` capability) and the source and its cards SHALL stay.

#### Scenario: A failed deletion keeps the source

- **GIVEN** a signed-in learner with the JSON source "Goethe B1" (identifier goethe-b1) holding the vocabulary card test-card-b1-1
- **WHEN** the learner deletes "Goethe B1", confirms with "Yes", and deleting fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the Sources page still lists "Goethe B1"
- **AND** the source goethe-b1 still holds the card test-card-b1-1

### Requirement: A deleted source takes its cards with it

Deleting a source SHALL delete for good every card it holds, with their learning progress and
their place in today's study session, but only when none of its cards has ever been graded. Those
cards are no longer listed, studied or counted as due. Cards of other sources SHALL be unaffected.
Asking to delete a source that does not exist SHALL be refused as not found.

#### Scenario: Deleting a source removes its cards from study

- **GIVEN** a signed-in learner with the JSON source "Goethe B1" (identifier goethe-b1) holding the ready vocabulary card test-card-b1-1, due yesterday, which has never been graded
- **WHEN** the learner deletes "Goethe B1" and confirms with "Yes"
- **THEN** the card test-card-b1-1 no longer exists
- **AND** the home page counts no due card of goethe-b1

#### Scenario: A source not found cannot be deleted

- **GIVEN** a signed-in learner allowed to create decks, without a source with the identifier no-such-source
- **WHEN** a request from the app's own site asks to delete no-such-source
- **THEN** the request is refused as not found

### Requirement: A source with graded cards cannot be deleted

When any card of a source has been graded, deleting the source SHALL fail as a whole: the app shows
its notification beginning with "An error occurred." (see "A failed deletion is reported") and the
source and all its cards, with their gradings, stay.

#### Scenario: A source with graded cards cannot be deleted

- **GIVEN** a signed-in learner with the JSON source "Goethe B1" (identifier goethe-b1) holding the ready vocabulary card test-card-b1-1, which has been graded before
- **WHEN** the learner deletes "Goethe B1" and confirms with "Yes"
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** the Sources page still lists "Goethe B1"
- **AND** the source goethe-b1 still holds the card test-card-b1-1 with its gradings

### Requirement: Who may change and delete sources

Changing a source and deleting a source SHALL require a signed-in learner allowed to create decks.
A learner without that permission is refused as forbidden and the source and its cards stay
unchanged.

#### Scenario: Changing a source requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** a request from the app's own site asks to rename goethe-a1 to "Forbidden Name"
- **THEN** the request is refused as forbidden
- **AND** the product remembers the source goethe-a1 with the name "Goethe A1"

#### Scenario: Deleting a source requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni
- **WHEN** a request from the app's own site asks to delete goethe-a1
- **THEN** the request is refused as forbidden
- **AND** the source goethe-a1 still exists and still holds the card lernen-tanulni

### Requirement: Session limits in the source dialog

The "Add Source" and "Edit Source" dialogs SHALL offer, under "Study Settings" and before "AI
Interaction Language", the number fields "Card Limit" and then "New Card Limit": the most cards,
and the most new cards, a day's study session of the source holds (see `card-study`). Adding a
source SHALL preset both to 50; editing SHALL show the source's limits, 50 for one it lacks. The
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

### Requirement: Learning partner of a source

"Create" and "Update" in the source dialogs SHALL save the "Learning Partner" choice: the source
remembers the chosen partner, and "None" (or leaving it unset) leaves the source without a partner.
Saving other changes of a source SHALL keep its partner unless the learner changes the choice.

#### Scenario: Can assign a learning partner to a source

- **GIVEN** a signed-in learner with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1) without a learning partner
- **WHEN** the learner clicks "Actions for Goethe A1" and chooses "Edit"
- **THEN** the "Edit Source" dialog is shown
- **WHEN** the learner opens the "Learning Partner" choice, chooses "Alice" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source goethe-a1 with "Alice" as its learning partner

#### Scenario: Can remove a learning partner from a source

- **GIVEN** a signed-in learner with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1) without a learning partner
- **WHEN** the learner opens "Edit" for "Goethe A1", chooses "Alice" as "Learning Partner" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source goethe-a1 with "Alice" as its learning partner
- **WHEN** the learner opens the Sources page again, opens "Edit" for "Goethe A1", chooses "None" as "Learning Partner" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source goethe-a1 without a learning partner

### Requirement: Learning partner choice in the source dialogs

The "Add Source" and "Edit Source" dialogs SHALL offer, under "Study Settings", after "New Card
Limit" and before "AI Interaction Language", a "Learning Partner" choice offering "None" followed by
every learning partner of the learner by name, in the order they were added (see
`learning-partners`). Adding a source SHALL leave it unset; editing SHALL show the source's
partner, or nothing chosen when it has none.

#### Scenario: The choice offers None and every partner

- **GIVEN** a signed-in learner who added the learning partners "Bob", then "Alice", with the JSON source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner
- **WHEN** the learner opens "Edit" for "Goethe A1"
- **THEN** "Learning Partner" shows "Alice", under "Study Settings", after "New Card Limit" and before "AI Interaction Language"
- **WHEN** the learner opens the "Learning Partner" choice
- **THEN** it offers, in this order, "None", "Bob" and "Alice"

#### Scenario: A new source can be created with a partner

- **GIVEN** a signed-in learner with the learning partner "Alice", who opened the "Add Source" dialog
- **THEN** "Learning Partner" shows no choice
- **WHEN** the learner enters the name "CKAD Prep", chooses the source type "JSON", the card type "Simple", the language level "A1" and "Alice" as "Learning Partner", and clicks "Create"
- **THEN** the "Add New Source" dialog closes
- **AND** the product remembers the source ckad-prep with "Alice" as its learning partner

#### Scenario: A new source has no partner unless chosen

- **GIVEN** a signed-in learner with the learning partner "Alice"
- **WHEN** the learner adds a JSON source named "Magyar Talk" with the card type "Simple" and the level "A2", leaving "Learning Partner" as it is
- **THEN** the product remembers the source magyar-talk without a learning partner

#### Scenario: Saving other changes keeps the partner

- **GIVEN** a signed-in learner with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner
- **WHEN** the learner opens "Edit" for "Goethe A1", changes the name to "Goethe A1 Updated" and clicks "Update"
- **THEN** the product remembers the source goethe-a1 with the name "Goethe A1 Updated" and "Alice" as its learning partner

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

### Requirement: Card count of a source

The "Cards" column SHALL show how many cards the source holds that are not drafts, whatever their
type, learning state or due date, and "0" when there are none.

#### Scenario: Displays card count for sources

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two ready vocabulary cards, test-card-1 for "lernen" (English "to learn") from page 9 and test-card-2 for "sprechen" (English "to speak") from page 10, the source "Goethe A2" holding one ready vocabulary card, test-card-3 for "hören" (English "to hear") from page 8, and the source "Goethe B1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "2" under "Cards" and "Ready 2" under "Readiness"
- **AND** the row "Goethe A2" shows "1" under "Cards" and "Ready 1" under "Readiness"
- **AND** the row "Goethe B1" shows "0" under "Cards"

#### Scenario: Displays card counts excluding drafts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding three vocabulary cards from page 9: test-card-1 for "test1" and test-card-2 for "test2", both ready to study, and the draft test-card-draft for "draft1"
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "2" under "Cards"
- **AND** "Ready 2" under "Readiness"
- **AND** "1 draft" under "Attention"

#### Scenario: Cards of every readiness except drafts are counted

- **GIVEN** a signed-in learner with the source "Goethe A1" holding five cards: hund ready to study and due in 10 days, katze waiting in review, maus reviewed, vogel marked as known and entwurf a draft
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "4" under "Cards"

### Requirement: Draft count of a source

The "Attention" column SHALL show how many drafts the source holds as "<N> draft", with the same word
for any number, for example "1 draft" and "3 draft". For a source without drafts it SHALL NOT show a
draft count.

#### Scenario: Several drafts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding only the three drafts entwurf-1, entwurf-2 and entwurf-3, and the source "Goethe A2" holding only the ready card hund
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "0" under "Cards" and "3 draft" under "Attention"
- **AND** the row "Goethe A2" shows no draft count

### Requirement: Learning state counts of a source

The "States" column SHALL show, for each learning state that at least one ready card of the source is
in, how many of its ready cards are in it, whenever they are due: a coloured count labelled "New" in
blue, "Learning" in green, "Review" in amber or "Relearning" in red, in this order. Other cards (known,
in review, reviewed or drafts) SHALL NOT be counted. States without a ready card SHALL NOT be shown.

#### Scenario: Displays card state counts only for ready cards

- **GIVEN** a signed-in learner with the source "Goethe A1" holding five vocabulary cards from page 9: test-new-1 for "neu1" and test-new-2 for "neu2", ready and in the new state, test-review-1 for "review1", ready and in the review state, test-known-new for "known1", marked as known and in the new state, and test-in-review-new for "inreview1", waiting in review and in the new state
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "Ready 3", "Known 1" and "In Review 1" under "Readiness"
- **AND** under "States" a count of 2 labelled "New" and a count of 1 labelled "Review"
- **AND** no count labelled "Learning" or "Relearning"

#### Scenario: State counts appear in the order of the learning states

- **GIVEN** a signed-in learner with the source "Goethe A1" holding ten ready cards: one relearning, two in review, three learning and four new
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows under "States", from left to right, a count of 4 labelled "New" in blue, 3 labelled "Learning" in green, 2 labelled "Review" in amber and 1 labelled "Relearning" in red

#### Scenario: Due dates and session limits make no difference

- **GIVEN** a signed-in learner with the source "Goethe A1", with a card limit of 2 and a new-card limit of 1, holding five ready cards: three in the new state due yesterday and two in the review state due in 10 days
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows under "States" a count of 3 labelled "New" and a count of 2 labelled "Review"

#### Scenario: No ready cards, no state counts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding only the card vogel, marked as known and in the review state, and the draft entwurf in the new state
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows no count under "States"

### Requirement: Readiness breakdown of a source

The "Readiness" column SHALL show how many of the source's cards have each readiness, as the label
followed by the number, in the order "Ready", "Known", "In Review", "Reviewed", for example "Ready 3".
A readiness that no card has SHALL NOT be shown, and drafts SHALL NOT appear here. The numbers add up
to the source's "Cards" count.

#### Scenario: Displays readiness breakdown for sources

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two vocabulary cards from page 9: test-ready-1 for "ready1", ready to study, and test-known-1 for "known1", marked as known
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "Ready 1" and "Known 1" under "Readiness"
- **AND** neither "In Review" nor "Reviewed" is shown in that row

#### Scenario: All four kinds of readiness in order

- **GIVEN** a signed-in learner with the source "Goethe A1" holding eleven cards: one reviewed, two waiting in review, three marked as known, four ready to study and one draft
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows under "Readiness", from left to right, "Ready 4", "Known 3", "In Review 2" and "Reviewed 1"
- **AND** "10" under "Cards"

#### Scenario: A source without cards has no breakdown

- **GIVEN** a signed-in learner with the source "Goethe B1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe B1" shows "0" under "Cards" and nothing under "States" and "Readiness"

### Requirement: Card counts are up to date

The card counts SHALL follow every change the learner makes to a source's cards in the app, such as
importing, completing, marking as known, deleting or grading them: coming back to the Sources page
SHALL show the new counts without reloading the page.

#### Scenario: Counts follow an import

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without cards, whose row on the Sources page shows "0" under "Cards"
- **WHEN** the learner opens "Pages" from "Actions for CKAD Prep", imports one simple card with id "ckad-pod", frontText "What is a Pod?" and backText "The smallest deployable unit.", and follows "Back to sources"
- **THEN** the row "CKAD Prep" shows "0" under "Cards" and "1 draft" under "Attention"

#### Scenario: Counts follow cards marked as known

- **GIVEN** a signed-in learner with the source "Goethe A1" holding the ready cards hund and katze, both in the new state, who has seen "Ready 2" in its row on the Sources page
- **WHEN** the learner opens "Cards" from "Actions for Goethe A1", marks hund as known and goes back to the Sources page
- **THEN** the row "Goethe A1" shows "2" under "Cards", "Ready 1" and "Known 1" under "Readiness", and a count of 1 labelled "New" under "States"

### Requirement: Reasons a source needs attention

The "Attention" column SHALL show, for each reason that applies, the number and the reason, in this order: "<N> to
triage" (see "Words to triage on the Sources page" in `word-triage`), then for the source's cards "<N> flagged" (of any
readiness), "<N> draft" (see "Draft count of a source"), "<N> suggested known" (see "Cards suggested as known" in
`card-management`) and "<N> unhealthy" (see `card-health`). The words are the same for any number. A card SHALL count
under every reason that applies.

#### Scenario: Displays flagged and unhealthy card counts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two ready vocabulary cards from page 9, both flagged: test-flagged-1 for the noun "flagged1" translated as "flagged1" (English) and test-flagged-2 for the noun "flagged2" translated as "flagged2" (English), both without a gender and without a Hungarian or Swiss German translation
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "2 flagged" and then "2 unhealthy" under "Attention"
- **AND** neither a draft count, a suggested known count nor "All clear" is shown in that row

#### Scenario: All four reasons in order, with cards counted more than once

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (card type Simple) holding four simple cards: ckad-a, a complete draft, flagged; ckad-b, a complete draft, not flagged; ckad-c, ready to study, flagged, without a back, in the review state with a stability of 50 days, 8 repetitions and 0 lapses; and ckad-d, ready to study, complete, not flagged and in the new state
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" shows under "Attention", from left to right, "2 flagged", "2 draft", "1 suggested known" and "1 unhealthy"

#### Scenario: Only the source's own cards are counted

- **GIVEN** a signed-in learner with the JSON sources "CKAD Prep" and "Docker Basics" (both card type Simple), "CKAD Prep" holding one complete ready simple card in the new state, flagged, and "Docker Basics" holding one ready simple card in the new state, not flagged and without a back
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" shows only "1 flagged" under "Attention"
- **AND** the row "Docker Basics" shows only "1 unhealthy" under "Attention"

#### Scenario: Words to triage come first

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which "sehen" and "denken" wait, holding one complete draft vocabulary card, haus-haz, flagged, and the source "Goethe A1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Word Triage A1" shows under "Attention", from left to right, "2 to triage", "1 flagged" and "1 draft"
- **AND** the row "Goethe A1" shows "All clear"
- **WHEN** the learner turns on "Needs attention only"
- **THEN** the row "Word Triage A1" is shown and the row "Goethe A1" is not

#### Scenario: Words to triage alone need attention

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "sehen" waits
- **WHEN** the learner opens the Sources page and turns on "Needs attention only"
- **THEN** the row "Word Triage A1" is shown with "1 to triage" under "Attention", and not "All clear"

### Requirement: Attention counts link to the cards

Every count of cards under "Attention" SHALL be a link, which can also be opened in a new tab, to the view of the
source's Cards page that lists the counted cards: the flagged, draft, suggested known or unhealthy view (see "Views of
the Cards page" in `card-management`). For assistive technology it SHALL be named "<source name>: <N> <reason> cards",
for example "Goethe A1: 2 flagged cards". For words to triage see "Words to triage on the Sources page" in
`word-triage`.

#### Scenario: Attention badge links to prefiltered cards page

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card flagged-link-card from page 9, for the noun "Hund" translated as "dog" (English), flagged
- **WHEN** the learner opens the Sources page and clicks "1 flagged" in the row "Goethe A1"
- **THEN** the Cards page of goethe-a1 is shown, with the address of its flagged view
- **AND** the "Cards" table has exactly one row, with ID "flagged-link-card"

#### Scenario: Every count opens its own view

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding four simple cards: ckad-flag, ready, complete, flagged and in the new state; ckad-draft, a complete draft; ckad-known, ready, complete and in the review state with a stability of 50 days, 8 repetitions and 0 lapses; and ckad-gap, ready, in the new state and without a back
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" has the links "CKAD Prep: 1 flagged cards", "CKAD Prep: 1 draft cards", "CKAD Prep: 1 suggested known cards" and "CKAD Prep: 1 unhealthy cards"
- **WHEN** the learner follows each of them from the Sources page
- **THEN** the first opens the flagged view of ckad-prep with only the row ckad-flag, the second the draft view with only the row ckad-draft, the third the suggested known view with only the row ckad-known, and the fourth the unhealthy view with only the row ckad-gap

### Requirement: All clear

A source to which no reason for attention applies SHALL show "All clear" under "Attention", as plain
text and not as a link. A source that shows any attention count SHALL NOT show it.

#### Scenario: Shows all clear when a source needs no attention

- **GIVEN** a signed-in learner with the source "Goethe A1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "All clear" under "Attention"

#### Scenario: Cards that need nothing leave a source all clear

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (card type Simple) holding three simple cards, none flagged: ckad-pod, ready, complete and in the new state; ckad-node, complete, marked as known and in the review state with a stability of 50 days, 8 repetitions and 0 lapses; and ckad-volume, waiting in review and without a back
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" shows "3" under "Cards" and "All clear" under "Attention"

### Requirement: Attention follows the cards

What a source shows under "Attention" SHALL follow every change the learner makes to its cards in the
app, including removing a flag and editing a card's content: coming back to the Sources page SHALL
show the new counts, or "All clear", without reloading the page.

#### Scenario: Removing the last flag makes a source all clear

- **GIVEN** a signed-in learner with the source "Goethe A1" holding only the ready vocabulary card hund-kutya in the new state, for the masculine noun "Hund" translated as "kutya" (Hungarian), "dog" (English) and "Hund" (Swiss German), flagged
- **WHEN** the learner opens the Sources page, clicks "1 flagged" in the row "Goethe A1", clicks the row hund-kutya, clicks "Remove flag" and sees "Flag removed successfully"
- **AND** goes back to the Sources page
- **THEN** the row "Goethe A1" shows "All clear" under "Attention"

#### Scenario: Repairing a card lowers the unhealthy count

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two ready vocabulary cards in the new state, haus-luecke for the noun "Haus" translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), and baum-luecke for the noun "Baum" translated as "fa" (Hungarian), "tree" (English) and "Baum" (Swiss German), both without a gender
- **WHEN** the learner opens the Sources page, clicks "2 unhealthy" in the row "Goethe A1", clicks the row haus-luecke, chooses "Neuter" as the gender, clicks "Update" and sees "Card updated successfully"
- **AND** goes back to the Sources page
- **THEN** the row "Goethe A1" shows "1 unhealthy" under "Attention"

#### Scenario: Marking the suggested cards as known makes a source all clear

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (card type Simple) holding two complete ready simple cards, ckad-pod and ckad-node, both in the review state with a stability of 50 days, 8 repetitions and 0 lapses
- **WHEN** the learner opens the Sources page, clicks "2 suggested known" in the row "CKAD Prep", clicks the header checkbox "Select all 2 cards" and clicks "Mark 2 as known"
- **AND** goes back to the Sources page
- **THEN** the row "CKAD Prep" shows "Known 2" under "Readiness" and "All clear" under "Attention"

### Requirement: Needs attention only switch

When the learner has at least one source, the Sources page SHALL offer, next to "Add Source", a switch
"Needs attention only". It SHALL be off each time the page is opened or reloaded, and all sources are
listed then. While it is on, the table SHALL list only the sources that show an attention count, in
the usual order. Without any source the switch SHALL NOT be shown.

#### Scenario: Needs attention only filter hides clear sources

- **GIVEN** a signed-in learner with the source "Goethe A1" holding the ready vocabulary card attention-only-card from page 9, for the noun "Hund" translated as "dog" (English), flagged, and the source "Goethe A2" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the switch "Needs attention only" is off and the rows "Goethe A1" and "Goethe A2" are shown
- **WHEN** the learner turns on "Needs attention only"
- **THEN** the row "Goethe A1" is shown and the row "Goethe A2" is not
- **WHEN** the learner turns "Needs attention only" off again
- **THEN** the rows "Goethe A1" and "Goethe A2" are shown

#### Scenario: Any reason keeps a source listed

- **GIVEN** a signed-in learner with five JSON sources (card type Simple), each holding one simple card: "Quelle A" a complete flagged ready card in the new state, "Quelle B" a complete draft, "Quelle C" a complete ready card in the review state with a stability of 50 days, 8 repetitions and 0 lapses, "Quelle D" a ready card in the new state without a back, and "Quelle E" a complete ready card in the new state, not flagged
- **WHEN** the learner opens the Sources page and turns on "Needs attention only"
- **THEN** the rows are, from top to bottom, "Quelle A", "Quelle B", "Quelle C", "Quelle D"

#### Scenario: The switch starts off again

- **GIVEN** a signed-in learner on the Sources page with "Needs attention only" turned on, with the source "Goethe A1" holding a flagged card and the source "Goethe A2" without cards
- **WHEN** the learner reloads the page
- **THEN** "Needs attention only" is off and the rows "Goethe A1" and "Goethe A2" are shown
- **WHEN** the learner turns it on, clicks "1 flagged" in the row "Goethe A1" and goes back to the Sources page
- **THEN** "Needs attention only" is off and the rows "Goethe A1" and "Goethe A2" are shown

#### Scenario: No switch without sources

- **GIVEN** a signed-in learner without any source
- **WHEN** the learner opens the Sources page
- **THEN** the heading "No sources yet" is shown and no "Needs attention only" switch

#### Scenario: The switch on a phone-sized screen

- **GIVEN** a signed-in learner with the source "Goethe A1" holding a flagged card
- **WHEN** the learner opens the Sources page on a screen of 390 by 844 pixels
- **THEN** the page does not scroll sideways, and the switch "Needs attention only" and the "Add Source" button are entirely visible

### Requirement: No sources need attention

While "Needs attention only" is on and every source is all clear, the Sources page SHALL show the text
"No sources need attention." instead of the "Sources" table. The switch and the "Add Source" button
SHALL stay, and "No sources yet" SHALL NOT be shown.

#### Scenario: Needs attention only filter shows a message when nothing matches

- **GIVEN** a signed-in learner with the source "Goethe A1" without cards and no other source
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" is shown
- **WHEN** the learner turns on "Needs attention only"
- **THEN** the text "No sources need attention." is shown
- **AND** neither the row "Goethe A1", the "Sources" table nor the heading "No sources yet" is shown
- **AND** the switch "Needs attention only" and the "Add Source" button are still shown
- **WHEN** the learner turns "Needs attention only" off again
- **THEN** the row "Goethe A1" is shown and the text "No sources need attention." is not

#### Scenario: A source added while the switch is on stays hidden until it needs attention

- **GIVEN** a signed-in learner on the Sources page with "Needs attention only" turned on, with the source "Goethe A1" without cards and no other source
- **WHEN** the learner adds a JSON source named "CKAD Prep" with the card type "Simple" and the level "A1"
- **THEN** the "Add New Source" dialog closes and the text "No sources need attention." is still shown
- **WHEN** the learner turns "Needs attention only" off
- **THEN** the rows "CKAD Prep" and "Goethe A1" are shown

#### Scenario: Deleting the last source that needs attention

- **GIVEN** a signed-in learner on the Sources page with "Needs attention only" turned on, with the source "Goethe A1" without cards and the source "Goethe B1" holding only a draft that has never been graded
- **WHEN** the learner clicks "Actions for Goethe B1", chooses "Delete" and then "Yes"
- **THEN** the row "Goethe B1" is no longer shown
- **AND** the text "No sources need attention." is shown

### Requirement: Group choice in the source dialogs

The "Add Source" and "Edit Source" dialogs SHALL offer, under "Study Settings", after "Learning
Partner" and before "AI Interaction Language", a "Group" choice offering "None" followed by every
source group of the learner by name, in the order of the Source Groups page (see `source-groups`).
Adding a source SHALL leave it unset; editing SHALL show the source's group, or nothing chosen when
it has none. A group is never required.

#### Scenario: The choice offers None and every group

- **GIVEN** a signed-in learner who added the source groups "Menschen", "Goethe" and "deutsch aktuell", in that order, with the JSON source "Goethe A1" (identifier goethe-a1) in "Goethe"
- **WHEN** the learner opens "Edit" for "Goethe A1"
- **THEN** "Group" shows "Goethe", under "Study Settings", after "Learning Partner" and before "AI Interaction Language"
- **WHEN** the learner opens the "Group" choice
- **THEN** it offers, in this order, "None", "deutsch aktuell", "Goethe" and "Menschen"

#### Scenario: Without groups only None is offered

- **GIVEN** a signed-in learner without source groups, who opened the "Add Source" dialog
- **THEN** "Group" shows no choice
- **WHEN** the learner opens the "Group" choice
- **THEN** it offers only "None"

### Requirement: Group of a source

A source SHALL belong to one source group or to none; a group may hold any number of sources.
"Create" and "Update" in the source dialogs SHALL save the "Group" choice, and "None" (or leaving it
unset) leaves the source without a group. Saving other changes of a source SHALL keep its group.
Changing the group SHALL NOT change the source's cards or their progress.

#### Scenario: Can assign a source to a group

- **GIVEN** a signed-in learner with the source group "Goethe" (identifier goethe) and the JSON source "Goethe A1" (identifier goethe-a1) without a group
- **WHEN** the learner clicks "Actions for Goethe A1" and chooses "Edit"
- **THEN** the "Edit Source" dialog is shown
- **WHEN** the learner opens the "Group" choice, chooses "Goethe" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source goethe-a1 in the group goethe

#### Scenario: Can remove a source from a group

- **GIVEN** a signed-in learner with the source group "Goethe" and the JSON source "Goethe A1" (identifier goethe-a1) in it
- **WHEN** the learner opens "Edit" for "Goethe A1", chooses "None" as "Group" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **AND** the product remembers the source goethe-a1 without a group

#### Scenario: A new source can be created in a group

- **GIVEN** a signed-in learner with the source group "Kubernetes" (identifier kubernetes), who opened the "Add Source" dialog
- **WHEN** the learner enters the name "CKAD Prep", chooses the source type "JSON", the card type "Simple", the language level "A1" and "Kubernetes" as "Group", and clicks "Create"
- **THEN** the "Add New Source" dialog closes
- **AND** the product remembers the source ckad-prep in the group kubernetes

#### Scenario: A new source has no group unless chosen

- **GIVEN** a signed-in learner with the source group "Goethe"
- **WHEN** the learner adds a JSON source named "Magyar Talk" with the card type "Simple" and the level "A2", leaving "Group" as it is
- **THEN** the product remembers the source magyar-talk without a group

#### Scenario: Saving other changes keeps the group

- **GIVEN** a signed-in learner with the source group "Goethe" and the JSON source "Goethe A1" (identifier goethe-a1) in it, holding the vocabulary card lernen-tanulni
- **WHEN** the learner opens "Edit" for "Goethe A1", changes the name to "Goethe A1 Updated" and clicks "Update"
- **THEN** the product remembers the source goethe-a1 with the name "Goethe A1 Updated" and in "Goethe"
- **AND** goethe-a1 still holds the card lernen-tanulni

### Requirement: A source is never put into an unknown group

Adding or changing a source with a group that does not exist SHALL be refused as not found, and
nothing is added or changed.

#### Scenario: The chosen group was deleted in another tab

- **GIVEN** a signed-in learner with the source group "Goethe" and the JSON source "Goethe A1" (identifier goethe-a1) without a group, who opened "Edit" for "Goethe A1" and chose "Goethe" as "Group"
- **AND** the learner has meanwhile deleted "Goethe" in another browser tab
- **WHEN** the learner changes the name to "Goethe A1 Updated" and clicks "Update"
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** the product remembers the source goethe-a1 with the name "Goethe A1" and without a group

#### Scenario: A source is not added to an unknown group

- **GIVEN** a signed-in learner allowed to create decks, without source groups
- **WHEN** a request from the app's own site asks to create a JSON source named "Lost Source" with the card type Simple, the level A1 and the group no-such-group
- **THEN** the request is refused as not found
- **AND** no source with the identifier lost-source exists

### Requirement: Sources page by group

When at least one listed source belongs to a group, the Sources page SHALL show one section per group
that has a listed source, headed by the group's name, in the order of the Source Groups page, each
with a table named "<group name> sources". Listed sources without a group SHALL follow in a last
section headed "Ungrouped" with the table "Ungrouped sources", left out when there are none. Every
listed source SHALL appear exactly once. Groups without a listed source SHALL NOT be shown.

#### Scenario: Groups sources into a table per source group

- **GIVEN** a signed-in learner with the source group "Goethe" and the sources "Goethe A1" and "Goethe A2", both in "Goethe", and "Goethe B1" without a group
- **WHEN** the learner opens the Sources page
- **THEN** the heading "Goethe" is shown
- **AND** the table "Goethe sources" has the rows "Goethe A1" and "Goethe A2", in that order, and no row "Goethe B1"

#### Scenario: Shows ungrouped sources in a table below the groups

- **GIVEN** a signed-in learner with the source group "Goethe" and the sources "Goethe A1" in "Goethe" and "Goethe A2" and "Goethe B1" without a group
- **WHEN** the learner opens the Sources page
- **THEN** the heading "Ungrouped" is shown below the table "Goethe sources"
- **AND** the table "Ungrouped sources" has the rows "Goethe A2" and "Goethe B1" and no row "Goethe A1"

#### Scenario: Groups are in alphabetical order and Ungrouped is last

- **GIVEN** a signed-in learner who added the source groups "Zertifikat", "Menschen", "deutsch aktuell" and "Leer", in that order, with the sources "Alltag" in "Zertifikat", "Beruf" in "Menschen", "Chor" in "deutsch aktuell" and "Dialoge" without a group
- **WHEN** the learner opens the Sources page
- **THEN** the section headings are, from top to bottom, "deutsch aktuell", "Menschen", "Zertifikat" and "Ungrouped"
- **AND** no heading "Leer" is shown

#### Scenario: No Ungrouped section when every source is grouped

- **GIVEN** a signed-in learner with the source group "Goethe" and the only source "Goethe A1" in it
- **WHEN** the learner opens the Sources page
- **THEN** the heading "Goethe" and the row "Goethe A1" are shown
- **AND** neither the heading "Ungrouped" nor a table "Ungrouped sources" is shown

#### Scenario: A source moves to its new section without reloading

- **GIVEN** a signed-in learner on the Sources page with the source group "Goethe" and the sources "Goethe A1" in "Goethe" and "Goethe B1" without a group
- **WHEN** the learner opens "Edit" for "Goethe B1", chooses "Goethe" as "Group" and clicks "Update"
- **THEN** the table "Goethe sources" shows the rows "Goethe A1" and "Goethe B1" without reloading the page
- **AND** the heading "Ungrouped" is no longer shown

#### Scenario: Needs attention only hides groups that are all clear

- **GIVEN** a signed-in learner with the source groups "Goethe" and "Menschen", and the sources "Goethe A1" in "Goethe" holding one flagged card, "Menschen A1" in "Menschen" without cards and "Goethe B1" without a group and without cards
- **WHEN** the learner opens the Sources page and turns on "Needs attention only"
- **THEN** the heading "Goethe" and the row "Goethe A1" are shown
- **AND** neither the heading "Menschen" nor the heading "Ungrouped" is shown
- **WHEN** the learner turns "Needs attention only" off again
- **THEN** the headings "Goethe", "Menschen" and "Ungrouped" are shown, in that order

#### Scenario: Grouped sources on a phone-sized screen

- **GIVEN** a signed-in learner with the source group "Goethe-Zertifikat Prüfungsvorbereitung und Wortschatz" and the sources "Goethe A1" in it and "Goethe B1" without a group
- **WHEN** the learner opens the Sources page on a screen of 390 by 844 pixels
- **THEN** the page does not scroll sideways
- **AND** the headings "Goethe-Zertifikat Prüfungsvorbereitung und Wortschatz" and "Ungrouped" are entirely within the screen width

### Requirement: Sources page without grouped sources

When no listed source belongs to a group, whether or not groups exist, the Sources page SHALL show
all listed sources in the one table "Sources" without any group heading.

#### Scenario: Shows no group headings when no sources are grouped

- **GIVEN** a signed-in learner with the source group "Menschen" and the sources "Goethe A1", "Goethe A2" and "Goethe B1", none in a group
- **WHEN** the learner opens the Sources page
- **THEN** neither the heading "Ungrouped" nor the heading "Menschen" is shown
- **AND** the only table is "Sources", with the rows "Goethe A1", "Goethe A2" and "Goethe B1"

### Requirement: Actions of an e-book's source

The actions menu of a source added by an e-book lookup (see `ebook-dictionary`) SHALL offer "Cards", "Edit" and
"Delete", in this order. It SHALL NOT offer "Pages", because such a source has none.

#### Scenario: The actions of a book

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup
- **WHEN** the learner clicks "Actions for Level Book" in the Sources table
- **THEN** the menu offers exactly "Cards", "Edit" and "Delete", in this order
- **WHEN** the learner chooses "Cards"
- **THEN** the Cards page of level-book is shown

### Requirement: Editing an e-book's source

For a source added by an e-book lookup the "Edit Source" dialog SHALL show "Ebook Dictionary" as the "Source Type",
not changeable, and under "Content" the text "Cards are added when you look up words in this book on your
e-reader." It SHALL NOT offer "Practice typing the answer".

#### Scenario: The Edit Source dialog of a book

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book, level A2, card type Vocabulary) added by an e-book lookup
- **WHEN** the learner clicks "Actions for Level Book" and chooses "Edit"
- **THEN** "Name" holds "Level Book", "Card Types" shows "Vocabulary", "Language Level" shows "A2 - Elementary" and "Source Type" shows "Ebook Dictionary"
- **AND** "Source Type" cannot be changed
- **AND** the text "Cards are added when you look up words in this book on your e-reader." is shown, and no "Practice typing the answer"

#### Scenario: Previewing the new cards of a book

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup
- **WHEN** the learner opens "Edit" for "Level Book"
- **THEN** "New card introduction" is the first field under "Study Settings" and shows "Start studying immediately"
- **WHEN** the learner chooses "Preview new cards in a table", clicks "Update", reloads the page and opens "Edit" for "Level Book" again
- **THEN** "New card introduction" shows "Preview new cards in a table"
- **AND** "Source Type" still shows "Ebook Dictionary"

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
identifier"), its start page and format type SHALL replace that source's too, and the page and PDF shown last are
forgotten. The source's PDFs are kept and the new one is added after them, unless it has one of that file name. The
source then opens the PDF it got first; the others can be chosen in the page viewer (see `source-pages`).

#### Scenario: A JSON source becomes a PDF source

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni
- **WHEN** the learner adds a source named "goethe a1" with the source type "PDF Document", a PDF of 29 pages, the start page 9, the card type "Vocabulary", the format type "Flowing text" and the level "A1 - Beginner"
- **THEN** the Sources page lists exactly one source with the identifier goethe-a1, which still holds the card lernen-tanulni
- **AND** "Pages" in its actions menu opens the page viewer at page 9

#### Scenario: A PDF source is added again

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9) with the PDF "A.pdf", whose page 2 has the text "Buch A", last visited at page 11
- **WHEN** the learner adds a PDF source named "Goethe A1" with the file "B.pdf", whose page 2 has the text "Buch B", and the start page 2
- **THEN** "Pages" in the actions menu of "Goethe A1" opens page 2, showing "Buch A"
- **AND** the choice "Document" shows "A.pdf" and offers exactly "A.pdf" and "B.pdf", in this order

#### Scenario: Adding again forgets the PDF shown last

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with the PDFs "A.pdf", whose page 2 has the text "Buch A", and "B.pdf", in this order, last visited at page 5 of "B.pdf"
- **WHEN** the learner adds a PDF source named "Goethe A1" with the same file "B.pdf" and the start page 2
- **THEN** "Pages" in the actions menu of "Goethe A1" opens page 2, showing "Buch A"
- **AND** the choice "Document" offers exactly "A.pdf" and "B.pdf", in this order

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
