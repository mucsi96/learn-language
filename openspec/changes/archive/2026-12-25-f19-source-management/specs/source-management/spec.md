## MODIFIED Requirements

### Requirement: Add Source dialog

The "Add Source" button SHALL open a dialog titled "Add New Source", with all fields empty or unset
at first except "AI Interaction Language", in this order: under "General", "Name" (free text); under
"Classification", "Card Types" (one or more), "Language Level" (see "Language levels") and "Source
Type" (one; only "JSON" for now); then "Content" and "Study Settings" (see "JSON source options"
and "AI interaction language"). The dialog SHALL end with a "Cancel" and a "Create" button.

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

Every row of the "Sources" table SHALL end with a button named "Actions for <source name>" (for
example "Actions for CKAD Prep") that opens a menu of actions for that source, in this order:
"Cards", which opens the source's Cards page (see the `card-management` capability); for a JSON
source "Pages", which opens its JSON page (see the `json-card-import` capability); "Edit" (see
"Editing a source"); and "Delete" (see "Deleting a source").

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

## ADDED Requirements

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

"Update" SHALL be disabled while the name is empty or no card type or language level is chosen, and
enabled otherwise. It SHALL close the dialog and save the name, card types (in the order they are
offered), language level, AI interaction language and typing practice. The Sources page SHALL then
show the new name and level without reloading the page. The source SHALL keep its identifier, its
page addresses, its cards with their learning progress and every setting the dialog does not show.

#### Scenario: Update requires a name and a card type

- **GIVEN** a signed-in learner who opened "Edit" for the JSON source "Goethe A1" with the card type Vocabulary only
- **THEN** the "Update" button is enabled
- **WHEN** the learner clears the name
- **THEN** the "Update" button is disabled
- **WHEN** the learner enters the name "Goethe A1" again and deselects the card type "Vocabulary"
- **THEN** the "Update" button is disabled
- **WHEN** the learner chooses the card type "Vocabulary" again
- **THEN** the "Update" button is enabled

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
