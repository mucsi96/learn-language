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

When at least one source exists, the Sources page SHALL show a table named "Sources" with the
columns "Name" and "Level" and one row per source, showing the source's name and its language
level (for example "A1"). Rows SHALL be in ascending order of the sources' identifiers (see
"Readable source identifier"). On a phone-sized screen the heading, the "Add Source" button and
the table SHALL fit the screen width without scrolling the page sideways.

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

The "Add Source" button SHALL open a dialog titled "Add New Source", with all fields empty or unset
at first, in this order: under "General", "Name" (free text); under "Classification", "Card Types"
(one or more), "Language Level" (see "Language levels") and "Source Type" (one; only "JSON" for
now); then "Content" and "Study Settings" (see "JSON source options"). The dialog SHALL end with a
"Cancel" and a "Create" button.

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

The "Create" button SHALL be disabled until a name, a source type, at least one card type and a
language level are given, and SHALL be enabled once all four are given. Any name that is not empty
counts as given, including one made only of spaces or punctuation. The product SHALL never create a
source without at least one card type, even when asked to without the dialog: such a request is
refused as invalid and nothing is created.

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

Every new source SHALL get a fixed identifier made from its name, used later in the addresses of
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

A new source SHALL start with these study settings, which later items let the learner see and
change: at most 50 cards per day's study session, at most 50 new cards per session, new cards are
studied immediately (no preview), and the language the AI uses when talking to the learner about
the source's cards is Hungarian.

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

### Requirement: Card types of a source

"Card Types" SHALL offer, in this order, "Vocabulary" (German words with their translations),
"Speech" (German sentences with their translations), "Grammar" (German sentences practising a
grammar pattern) and "Simple" (question and answer cards); any combination may be chosen for a
JSON source. The source SHALL remember its card types in the order they are offered, whatever order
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
