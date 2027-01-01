# grammar-topics Specification

## Purpose

The learner's list of grammar topics on the "Grammar Topics" settings page: the page with its loading and empty states, adding a topic by name, the alphabetical list, renaming a topic in a dialog, deleting one after confirmation, what this means for cards, and who may see and change topics.

## Requirements

### Requirement: Grammar Topics page

The Settings area (see `app-shell`) SHALL offer the page "Grammar Topics", with the heading "Grammar
Topics", the browser tab title "Grammar Topics | Learn language" and, below the heading, the text
"Maintain the list of grammar topics. When creating grammar cards in bulk, you pick one of these
topics so cards can later be grouped or filtered by topic." The page SHALL be reachable directly by
its address and SHALL survive a reload.

#### Scenario: Opening Grammar Topics from the settings

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" holds a link "Grammar Topics", below "Source Groups" and above "API Tokens"
- **WHEN** the learner clicks "Grammar Topics"
- **THEN** the heading "Grammar Topics" is shown
- **AND** the link "Grammar Topics" is marked as the current page

#### Scenario: Opening the Grammar Topics page by its address

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Grammar Topics page directly by its address
- **THEN** the heading "Grammar Topics" is shown
- **AND** the browser tab title is "Grammar Topics | Learn language"
- **AND** the text "Maintain the list of grammar topics. When creating grammar cards in bulk, you pick one of these topics so cards can later be grouped or filtered by topic." is shown
- **WHEN** the learner reloads the page
- **THEN** the heading "Grammar Topics" is shown again

#### Scenario: Grammar Topics fits a phone screen

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Grammar Topics page
- **THEN** the navigation "Settings navigation", the heading "Grammar Topics", the field "Topic name" and the buttons "Add topic", "Edit Akkusativ" and "Delete Akkusativ" are all within the screen width
- **AND** the page does not scroll sideways
- **WHEN** the learner clicks "Edit Akkusativ"
- **THEN** the dialog "Edit Grammar Topic" with its field and buttons is within the screen width

### Requirement: Loading grammar topics

While the topics are loading, the page SHALL show three placeholder rows instead of the list or the
empty state.

#### Scenario: Placeholder rows while loading

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", whose topics take a while to load
- **WHEN** the learner opens the Grammar Topics page
- **THEN** three placeholder rows are shown while the topics load
- **AND** neither "Akkusativ" nor "No grammar topics yet" is shown until they have loaded
- **WHEN** the topics have loaded
- **THEN** "Akkusativ" is shown and the placeholder rows are gone

### Requirement: No grammar topics yet

When the learner has no grammar topics, the page SHALL show "No grammar topics yet" with the hint
"Add a topic to group your grammar cards" instead of the list.

#### Scenario: Grammar topics settings page displays empty state

- **GIVEN** a signed-in learner without grammar topics
- **WHEN** the learner opens the Grammar Topics page
- **THEN** the heading "Grammar Topics" is shown
- **AND** the text "No grammar topics yet" is shown
- **AND** the hint "Add a topic to group your grammar cards" is shown

### Requirement: Adding a grammar topic

Below the description the page SHALL offer a text field "Topic name", showing "Enter topic name"
while it is empty, and next to it a button that reads "Add" and is named "Add topic". Clicking it,
or pressing Enter in the field, SHALL add a topic with the name without surrounding whitespace,
empty the field and show the topic in the list without reloading the page.

#### Scenario: Can add a grammar topic

- **GIVEN** a signed-in learner without grammar topics, on the Grammar Topics page
- **WHEN** the learner enters "Akkusativ" as "Topic name" and clicks "Add topic"
- **THEN** "Akkusativ" is shown on the page
- **AND** "Topic name" is empty
- **AND** the product remembers exactly one grammar topic, named "Akkusativ"

#### Scenario: Can add multiple grammar topics

- **GIVEN** a signed-in learner without grammar topics, on the Grammar Topics page
- **WHEN** the learner enters "Akkusativ" as "Topic name" and clicks "Add topic"
- **THEN** "Akkusativ" is shown on the page
- **WHEN** the learner enters "Dativ" as "Topic name" and clicks "Add topic"
- **THEN** "Dativ" is shown on the page
- **AND** the product remembers exactly two grammar topics

#### Scenario: Adding with Enter trims the name

- **GIVEN** a signed-in learner without grammar topics, on the Grammar Topics page
- **WHEN** the learner enters "  Dativ  " as "Topic name" and presses Enter
- **THEN** the list shows "Dativ"
- **AND** "Topic name" is empty
- **AND** the product remembers exactly one grammar topic, named "Dativ"

### Requirement: A grammar topic needs a name

"Add topic" SHALL be disabled while the name is empty or only whitespace, and while a topic is being
added. Pressing Enter with such a name SHALL add nothing. The product SHALL refuse as invalid, both
when adding and when renaming, a name that is empty or only whitespace, or longer than 255
characters, even when asked to without the page, and change nothing.

#### Scenario: Add is disabled without a name

- **GIVEN** a signed-in learner on the Grammar Topics page
- **THEN** the "Add topic" button is disabled
- **WHEN** the learner enters "   " as "Topic name"
- **THEN** the "Add topic" button is disabled
- **WHEN** the learner enters "Akkusativ" as "Topic name"
- **THEN** the "Add topic" button is enabled

#### Scenario: Add is disabled while a topic is being added

- **GIVEN** a signed-in learner without grammar topics, on the Grammar Topics page, where adding a topic takes a while
- **WHEN** the learner enters "Akkusativ" as "Topic name" and clicks "Add topic"
- **THEN** the "Add topic" button is disabled until the topic has been added
- **AND** the product then remembers exactly one grammar topic, named "Akkusativ"

#### Scenario: Enter with a blank name adds nothing

- **GIVEN** a signed-in learner without grammar topics, on the Grammar Topics page
- **WHEN** the learner enters "   " as "Topic name" and presses Enter
- **THEN** "No grammar topics yet" is still shown
- **AND** no notification beginning with "An error occurred." is shown
- **AND** the product remembers no grammar topic

#### Scenario: A blank or too long name is refused when adding

- **GIVEN** a signed-in learner allowed to create decks, without grammar topics
- **WHEN** a request from the app's own site asks to add a grammar topic named "   "
- **THEN** the request is refused as invalid
- **WHEN** a request from the app's own site asks to add a grammar topic whose name is the letter "a" 256 times
- **THEN** the request is refused as invalid
- **AND** the product remembers no grammar topic

#### Scenario: A blank or too long name is refused when renaming

- **GIVEN** a signed-in learner allowed to create decks, with the grammar topic "Akkusativ"
- **WHEN** a request from the app's own site asks to rename "Akkusativ" to "   "
- **THEN** the request is refused as invalid
- **WHEN** a request from the app's own site asks to rename "Akkusativ" to the letter "a" 256 times
- **THEN** the request is refused as invalid
- **AND** the product remembers exactly one grammar topic, named "Akkusativ"

### Requirement: Every grammar topic has its own name

No two grammar topics SHALL have the same name. Adding a topic with the name of an existing one, or
renaming a topic to the name of another, SHALL be refused and change nothing. The app's error
notification (see `app-shell`) SHALL give the reason "Grammar topic already exists: " followed by the
name. Names are compared without surrounding whitespace; names that differ only in upper and lower
case are different names.

#### Scenario: The same name cannot be added twice

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on the Grammar Topics page
- **WHEN** the learner enters " Akkusativ " as "Topic name" and clicks "Add topic"
- **THEN** a notification shows "An error occurred." followed by "Grammar topic already exists: Akkusativ"
- **AND** the product remembers exactly one grammar topic, named "Akkusativ"

#### Scenario: A topic cannot take the name of another

- **GIVEN** a signed-in learner with the grammar topics "Akkusativ" and "Dativ", on the Grammar Topics page
- **WHEN** the learner clicks "Edit Akkusativ", enters "Dativ" as "Topic name" and clicks "Save"
- **THEN** a notification shows "An error occurred." followed by "Grammar topic already exists: Dativ"
- **AND** the list still shows "Akkusativ" and "Dativ"
- **AND** the product remembers exactly two grammar topics, named "Akkusativ" and "Dativ"

#### Scenario: Names differing in case are different topics

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on the Grammar Topics page
- **WHEN** the learner enters "akkusativ" as "Topic name" and clicks "Add topic"
- **THEN** the product remembers exactly two grammar topics, named "Akkusativ" and "akkusativ"

### Requirement: A failed addition keeps the topic name

When adding a topic fails for any reason, the app SHALL show its error notification (see
`app-shell`), the field "Topic name" SHALL keep what the learner entered, and "Add topic" SHALL be
enabled again, so the learner can correct the name or try again.

#### Scenario: Trying again after a failure

- **GIVEN** a signed-in learner without grammar topics, on the Grammar Topics page
- **WHEN** the learner enters "Akkusativ" as "Topic name" and clicks "Add topic", and adding fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Topic name" still holds "Akkusativ" and "Add topic" is enabled
- **AND** "No grammar topics yet" is still shown
- **WHEN** the learner clicks "Add topic" again and adding succeeds
- **THEN** the list shows "Akkusativ"
- **AND** "Topic name" is empty

### Requirement: List of grammar topics

When the learner has at least one topic, the page SHALL show a list named "Grammar topics" with one
entry per topic, in alphabetical order of the names regardless of upper and lower case, letters with
umlauts sorting like the same letters without them. Each entry SHALL show the topic's name and end
with two buttons named "Edit <topic name>" and "Delete <topic name>" (for example "Edit Akkusativ"
and "Delete Akkusativ"). Pointing at them SHALL show "Edit topic" and "Delete topic".

#### Scenario: Topics are listed by name

- **GIVEN** a signed-in learner who added the grammar topics "Pronomen", "Präsens", "dativ" and "Akkusativ", in that order
- **WHEN** the learner opens the Grammar Topics page
- **THEN** the list "Grammar topics" shows "Akkusativ", then "dativ", then "Präsens", then "Pronomen"
- **AND** each entry ends with its two buttons, for example "Edit dativ" and "Delete dativ"
- **AND** "No grammar topics yet" is not shown

#### Scenario: Pointing at the buttons explains them

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on the Grammar Topics page
- **WHEN** the learner points at "Edit Akkusativ"
- **THEN** "Edit topic" is shown
- **WHEN** the learner points at "Delete Akkusativ"
- **THEN** "Delete topic" is shown

### Requirement: Renaming a grammar topic

"Edit <topic name>" SHALL open a dialog titled "Edit Grammar Topic" with a text field "Topic name"
holding the topic's name, and the buttons "Cancel" and "Save". "Save", or Enter in the field, SHALL
close the dialog and give the topic the entered name without surrounding whitespace; the list then
shows the new name in its alphabetical place without reloading the page. "Cancel" or Escape SHALL
close the dialog and change nothing.

#### Scenario: Can edit a grammar topic

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ"
- **WHEN** the learner opens the Grammar Topics page
- **THEN** "Akkusativ" is shown
- **WHEN** the learner clicks "Edit Akkusativ"
- **THEN** a dialog titled "Edit Grammar Topic" is shown, whose "Topic name" holds "Akkusativ"
- **WHEN** the learner replaces it with "Dativ" and clicks "Save"
- **THEN** the dialog closes and "Dativ" is shown on the page
- **AND** "Akkusativ" is no longer shown
- **AND** the product remembers exactly one grammar topic, named "Dativ"

#### Scenario: Saving with Enter trims the name and moves the topic

- **GIVEN** a signed-in learner with the grammar topics "Akkusativ" and "Dativ", on the Grammar Topics page
- **WHEN** the learner clicks "Edit Akkusativ", enters "  Genitiv  " as "Topic name" and presses Enter
- **THEN** the dialog closes
- **AND** the list "Grammar topics" shows "Dativ", then "Genitiv"
- **AND** the product remembers exactly two grammar topics, named "Dativ" and "Genitiv"

#### Scenario: Cancelling keeps the name

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on the Grammar Topics page
- **WHEN** the learner clicks "Edit Akkusativ", enters "Dativ" as "Topic name" and clicks "Cancel"
- **THEN** the dialog closes and "Akkusativ" is still shown
- **WHEN** the learner clicks "Edit Akkusativ"
- **THEN** "Topic name" holds "Akkusativ"
- **WHEN** the learner enters "Dativ" as "Topic name" and presses Escape
- **THEN** the dialog closes and "Akkusativ" is still shown
- **AND** the product remembers exactly one grammar topic, named "Akkusativ"

### Requirement: Saving needs a new name

In the dialog "Edit Grammar Topic", "Save" SHALL be disabled while the name without surrounding
whitespace is empty or is the topic's present name. Pressing Enter with such a name SHALL do nothing
and keep the dialog open.

#### Scenario: Save is disabled without a new name

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on the Grammar Topics page
- **WHEN** the learner clicks "Edit Akkusativ"
- **THEN** "Save" is disabled
- **WHEN** the learner enters "   " as "Topic name"
- **THEN** "Save" is disabled
- **WHEN** the learner enters " Akkusativ " as "Topic name"
- **THEN** "Save" is disabled
- **WHEN** the learner presses Enter in the field
- **THEN** the dialog "Edit Grammar Topic" is still shown
- **WHEN** the learner enters "Dativ" as "Topic name"
- **THEN** "Save" is enabled

### Requirement: While a rename is being saved

While a topic's new name is being saved, its edit button SHALL be disabled, and no other topic can
be opened for editing. When saving fails for any reason, the app SHALL show its error notification
(see `app-shell`), the topic SHALL keep its name, and it can be edited again.

#### Scenario: No second edit while a rename is being saved

- **GIVEN** a signed-in learner with the grammar topics "Akkusativ" and "Dativ", on the Grammar Topics page, where saving a new name takes a while
- **WHEN** the learner clicks "Edit Akkusativ", enters "Genitiv" as "Topic name" and clicks "Save"
- **THEN** until the new name is saved, the edit button of that topic is disabled
- **AND** the dialog "Edit Grammar Topic" cannot be opened for "Dativ"
- **WHEN** the new name is saved
- **THEN** the list shows "Dativ", then "Genitiv", and both can be edited

#### Scenario: A failed rename keeps the name

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on the Grammar Topics page
- **WHEN** the learner clicks "Edit Akkusativ", enters "Dativ" as "Topic name" and clicks "Save", and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the list still shows "Akkusativ" and not "Dativ"
- **AND** "Edit Akkusativ" is enabled

### Requirement: Renaming a grammar topic that is gone

Renaming a topic that no longer exists SHALL be refused and add nothing. The app's error
notification SHALL give a reason beginning with "Grammar topic not found".

#### Scenario: A topic deleted in another tab cannot be renamed

- **GIVEN** a signed-in learner with the grammar topics "Akkusativ" and "Dativ", with the Grammar Topics page open in two browser tabs that both show them
- **AND** the learner has deleted "Akkusativ" in the first tab
- **WHEN** the learner clicks "Edit Akkusativ" in the second tab, enters "Genitiv" as "Topic name" and clicks "Save"
- **THEN** a notification shows "An error occurred." followed by a reason beginning with "Grammar topic not found"
- **AND** the product remembers exactly one grammar topic, named "Dativ"

### Requirement: Deleting a grammar topic

"Delete <topic name>" SHALL ask in a dialog titled "Confirmation": Delete grammar topic
"<topic name>"? The dialog offers "No", which closes it and keeps the topic, as does Escape, and
"Yes", which closes it and deletes the topic for good; the list then no longer shows the topic,
without reloading the page, and the empty state is shown when no topic is left.

#### Scenario: Can delete a grammar topic

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ"
- **WHEN** the learner opens the Grammar Topics page
- **THEN** "Akkusativ" is shown
- **WHEN** the learner clicks "Delete Akkusativ"
- **THEN** a dialog titled "Confirmation" is shown with the text Delete grammar topic "Akkusativ"?
- **WHEN** the learner clicks "Yes"
- **THEN** "No grammar topics yet" is shown
- **AND** "Akkusativ" is no longer shown
- **AND** the product remembers no grammar topic

#### Scenario: Only the chosen topic is deleted

- **GIVEN** a signed-in learner with the grammar topics "Akkusativ" and "Dativ", on the Grammar Topics page
- **WHEN** the learner clicks "Delete Akkusativ" and then "Yes"
- **THEN** the list "Grammar topics" shows only "Dativ"
- **AND** the product remembers exactly one grammar topic, named "Dativ"

#### Scenario: Answering No or pressing Escape keeps the topic

- **GIVEN** a signed-in learner with the grammar topic "Akkusativ", on the Grammar Topics page
- **WHEN** the learner clicks "Delete Akkusativ" and then "No"
- **THEN** the "Confirmation" dialog closes and "Akkusativ" is still shown
- **WHEN** the learner clicks "Delete Akkusativ" and presses Escape
- **THEN** the "Confirmation" dialog closes and "Akkusativ" is still shown
- **AND** the product still remembers the grammar topic "Akkusativ"

### Requirement: Deleting a grammar topic that is already gone

Deleting a topic that no longer exists SHALL succeed without an error and change nothing else; the
list then no longer shows it.

#### Scenario: A topic deleted in another tab

- **GIVEN** a signed-in learner with the grammar topics "Akkusativ" and "Dativ", with the Grammar Topics page open in two browser tabs that both show them
- **AND** the learner has deleted "Akkusativ" in the first tab
- **WHEN** the learner clicks "Delete Akkusativ" and then "Yes" in the second tab
- **THEN** the second tab's list shows only "Dativ"
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Cards keep their grammar topic

A grammar card SHALL keep the topic name it was given. Renaming or deleting a grammar topic SHALL
NOT change any card, and a card MAY have a topic that is not in the list; such a topic is not added
to the list.

#### Scenario: Renaming and deleting a topic leave cards unchanged

- **GIVEN** a signed-in learner with the grammar topic "Präsens" and the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-topic-card, in the new state and due now, with the grammar topic "Präsens", whose chosen sentence is the German "Ich [gehe] nach Hause." translated as "Hazamegyek." in Hungarian
- **WHEN** the learner renames "Präsens" to "Gegenwart" on the Grammar Topics page
- **THEN** the product still remembers grammar-topic-card with the grammar topic "Präsens"
- **WHEN** the learner deletes "Gegenwart", confirming with "Yes"
- **THEN** "No grammar topics yet" is shown
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Grammar topic" reads "Präsens"

### Requirement: Who may see and change grammar topics

Listing grammar topics SHALL require a signed-in learner allowed to read their decks. Adding,
renaming and deleting a grammar topic SHALL require a signed-in learner allowed to create decks; a
learner without that permission is refused as forbidden and nothing changes.

#### Scenario: Adding a topic requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, without grammar topics
- **WHEN** a request from the app's own site asks to add a grammar topic named "Akkusativ"
- **THEN** the request is refused as forbidden
- **AND** the product remembers no grammar topic

#### Scenario: Renaming and deleting a topic require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, with the grammar topic "Akkusativ"
- **WHEN** a request from the app's own site asks to rename "Akkusativ" to "Dativ"
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to delete "Akkusativ"
- **THEN** the request is refused as forbidden
- **AND** the product still remembers exactly one grammar topic, named "Akkusativ"

#### Scenario: Listing topics requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the grammar topic "Akkusativ"
- **WHEN** the learner's request asks for the list of grammar topics
- **THEN** the request is refused as forbidden
