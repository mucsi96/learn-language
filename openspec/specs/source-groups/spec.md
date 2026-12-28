# source-groups Specification

## Purpose

The named groups of related sources that the learner manages on the "Source Groups" settings page: the page with its loading and empty states, adding a group by name, its readable identifier that never replaces an existing group, the list, deleting a group after confirmation, and who may see and change groups.

## Requirements

### Requirement: Source Groups page

The Settings area (see `app-shell`) SHALL offer the page "Source Groups", with the heading "Source
Groups", the browser tab title "Source Groups | Learn language" and, below the heading, the text
"Group sources together to share known words. A word added to any source in a group is treated as
already known across every source in the same group." The page SHALL be reachable directly by its
address and SHALL survive a reload.

#### Scenario: Opening Source Groups from the settings

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" holds a link "Source Groups", below "Learning Partners" and above "Daily Sessions"
- **WHEN** the learner clicks "Source Groups"
- **THEN** the heading "Source Groups" is shown
- **AND** the link "Source Groups" is marked as the current page

#### Scenario: Opening the Source Groups page by its address

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Source Groups page directly by its address
- **THEN** the heading "Source Groups" is shown
- **AND** the browser tab title is "Source Groups | Learn language"
- **AND** the text "Group sources together to share known words. A word added to any source in a group is treated as already known across every source in the same group." is shown
- **WHEN** the learner reloads the page
- **THEN** the heading "Source Groups" is shown again

#### Scenario: Source Groups fits a phone screen

- **GIVEN** a signed-in learner with the source group "Goethe", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Source Groups page
- **THEN** the navigation "Settings navigation", the heading "Source Groups", the field "Group name" and the buttons "Add group" and "Delete Goethe" are all within the screen width
- **AND** the page does not scroll sideways

### Requirement: Loading source groups

While the groups are loading, the page SHALL show three placeholder rows instead of the list or the
empty state.

#### Scenario: Placeholder rows while loading

- **GIVEN** a signed-in learner with the source group "Goethe", whose groups take a while to load
- **WHEN** the learner opens the Source Groups page
- **THEN** three placeholder rows are shown while the groups load
- **AND** neither "Goethe" nor "No source groups yet" is shown until they have loaded
- **WHEN** the groups have loaded
- **THEN** "Goethe" is shown and the placeholder rows are gone

### Requirement: No source groups yet

When the learner has no source groups, the page SHALL show "No source groups yet" with the hint "Add
a group to share known words between sources" instead of the list.

#### Scenario: Source groups settings page displays empty state

- **GIVEN** a signed-in learner without source groups
- **WHEN** the learner opens the Source Groups page
- **THEN** the heading "Source Groups" is shown
- **AND** the text "No source groups yet" is shown
- **AND** the hint "Add a group to share known words between sources" is shown

### Requirement: Adding a source group

Below the description the page SHALL offer a text field "Group name", showing "Enter group name"
while it is empty, and next to it a button that reads "Add" and is named "Add group". Clicking it,
or pressing Enter in the field, SHALL add a group with the name without surrounding whitespace,
empty the field and show the group in the list without reloading the page.

#### Scenario: Can add a source group

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner enters "Goethe" as "Group name" and clicks "Add group"
- **THEN** "Goethe" is shown on the page
- **AND** "Group name" is empty
- **AND** the product remembers exactly one source group, named "Goethe"

#### Scenario: Can add multiple source groups

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner enters "Goethe" as "Group name" and clicks "Add group"
- **THEN** "Goethe" is shown on the page
- **WHEN** the learner enters "Menschen" as "Group name" and clicks "Add group"
- **THEN** "Menschen" is shown on the page
- **AND** the product remembers exactly two source groups

#### Scenario: Adding with Enter trims the name

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner enters "  Menschen  " as "Group name" and presses Enter
- **THEN** the list shows "Menschen"
- **AND** "Group name" is empty
- **AND** the product remembers exactly one source group, named "Menschen"

### Requirement: A source group needs a name

"Add group" SHALL be disabled while the name is empty or only whitespace, and while a group is being
added. Pressing Enter with such a name SHALL add nothing. The product SHALL refuse as invalid a
group whose name is empty or only whitespace, or longer than 255 characters, even when asked to
without the page, and add nothing.

#### Scenario: Add button is disabled when group name is empty

- **GIVEN** a signed-in learner on the Source Groups page
- **THEN** the "Add group" button is disabled
- **WHEN** the learner enters "   " as "Group name"
- **THEN** the "Add group" button is disabled
- **WHEN** the learner enters "Goethe" as "Group name"
- **THEN** the "Add group" button is enabled

#### Scenario: Enter with a blank name adds nothing

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner enters "   " as "Group name" and presses Enter
- **THEN** "No source groups yet" is still shown
- **AND** no notification beginning with "An error occurred." is shown
- **AND** the product remembers no source group

#### Scenario: A blank name is refused

- **GIVEN** a signed-in learner allowed to create decks, without source groups
- **WHEN** a request from the app's own site asks to add a source group named "   "
- **THEN** the request is refused as invalid
- **AND** the product remembers no source group

#### Scenario: A name that is too long is refused

- **GIVEN** a signed-in learner allowed to create decks, without source groups
- **WHEN** a request from the app's own site asks to add a source group whose name is the letter "a" 256 times
- **THEN** the request is refused as invalid
- **AND** the product remembers no source group

### Requirement: Readable source group identifier

Every new group SHALL get a fixed identifier made from its name by the same rule as a source's (see
"Readable source identifier" in `source-management`), including the limit of 50 characters. Unlike a
source, a group SHALL NOT have an empty identifier: a name without any letter or digit to make one
from is refused as invalid and nothing is added.

#### Scenario: Creates a source group with a readable identifier

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner adds the group "Goethe Zertifikat"
- **THEN** the product remembers it with the name "Goethe Zertifikat" and the identifier goethe-zertifikat

#### Scenario: Identifier from a name with umlauts, ß and punctuation

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner adds the group "Größe & Übung: A1!"
- **THEN** the product remembers it with the name "Größe & Übung: A1!" and the identifier grosse-ubung-a1

#### Scenario: Identifier of a long name is shortened

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner adds the group "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1"
- **THEN** the product remembers it with that whole name and the identifier deutsch-lernen-mit-spass-und-freude-im-alltag-und

#### Scenario: A name without letters or digits is refused

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner enters "!?" as "Group name" and clicks "Add group"
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** "No source groups yet" is still shown
- **AND** the product remembers no source group

### Requirement: An existing source group is never overwritten

Each identifier SHALL belong to at most one group. Adding a group whose identifier is already taken,
by the same name or by another one, SHALL be refused, leave the existing group unchanged and add
nothing. The app's error notification (see `app-shell`) SHALL give the reason "Source group already
exists: " followed by the identifier.

#### Scenario: Does not overwrite an existing group when a new name gives the same identifier

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner enters "Goethe A1" as "Group name" and clicks "Add group"
- **THEN** "Goethe A1" is shown on the page
- **WHEN** the learner enters "Goethe A1!" as "Group name" and clicks "Add group"
- **THEN** a notification shows "An error occurred." followed by "Source group already exists: goethe-a1"
- **AND** the list shows only "Goethe A1"
- **AND** the product remembers exactly one source group, with the identifier goethe-a1 and the name "Goethe A1"

#### Scenario: The same name cannot be added twice

- **GIVEN** a signed-in learner with the source group "Goethe" (identifier goethe), on the Source Groups page
- **WHEN** the learner enters "Goethe" as "Group name" and clicks "Add group"
- **THEN** a notification shows "An error occurred." followed by "Source group already exists: goethe"
- **AND** the product remembers exactly one source group, named "Goethe"

### Requirement: A failed addition keeps the name

When adding a group fails for any reason, the app SHALL show its error notification (see
`app-shell`), the field "Group name" SHALL keep what the learner entered, and "Add group" SHALL be
enabled again, so the learner can correct the name or try again.

#### Scenario: Trying again after a failure

- **GIVEN** a signed-in learner without source groups, on the Source Groups page
- **WHEN** the learner enters "Goethe" as "Group name" and clicks "Add group", and adding fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Group name" still holds "Goethe" and "Add group" is enabled
- **AND** "No source groups yet" is still shown
- **WHEN** the learner clicks "Add group" again and adding succeeds
- **THEN** the list shows "Goethe"
- **AND** "Group name" is empty

### Requirement: List of source groups

When the learner has at least one group, the page SHALL show a list named "Source groups" with one
entry per group, in alphabetical order of the names regardless of upper and lower case. Each entry
SHALL show the group's name, not its identifier, and end with a button named "Delete <group name>"
(for example "Delete Goethe").

#### Scenario: Groups are listed by name

- **GIVEN** a signed-in learner who added the source groups "Menschen", "Goethe" and "deutsch aktuell", in that order
- **WHEN** the learner opens the Source Groups page
- **THEN** the list "Source groups" shows "deutsch aktuell", then "Goethe", then "Menschen"
- **AND** the buttons "Delete deutsch aktuell", "Delete Goethe" and "Delete Menschen" are shown
- **AND** "No source groups yet" is not shown

### Requirement: Deleting a source group

"Delete <group name>" SHALL ask in a dialog titled "Confirmation": Delete source group "<group
name>"? The dialog offers "No" and "Yes". "Yes" closes it and deletes the group for good; the list
then no longer shows it, without reloading the page, and the empty state is shown when no group is
left. "No", or closing the dialog in any other way, such as with Escape, SHALL keep the group.

#### Scenario: Can delete a source group

- **GIVEN** a signed-in learner with the source group "Goethe"
- **WHEN** the learner opens the Source Groups page
- **THEN** "Goethe" is shown
- **WHEN** the learner clicks "Delete Goethe"
- **THEN** a dialog titled "Confirmation" is shown with the text Delete source group "Goethe"?
- **WHEN** the learner clicks "Yes"
- **THEN** "No source groups yet" is shown
- **AND** "Goethe" is no longer shown
- **AND** the product remembers no source group

#### Scenario: Only the chosen group is deleted

- **GIVEN** a signed-in learner with the source groups "Goethe" and "Menschen", on the Source Groups page
- **WHEN** the learner clicks "Delete Goethe" and then "Yes"
- **THEN** the list "Source groups" shows only "Menschen"
- **AND** the product remembers exactly one source group, named "Menschen"

#### Scenario: Answering No or pressing Escape keeps the group

- **GIVEN** a signed-in learner with the source group "Goethe", on the Source Groups page
- **WHEN** the learner clicks "Delete Goethe" and then "No"
- **THEN** the "Confirmation" dialog closes and "Goethe" is still shown
- **WHEN** the learner clicks "Delete Goethe" and presses Escape
- **THEN** the "Confirmation" dialog closes and "Goethe" is still shown
- **AND** the product still remembers the source group "Goethe"

#### Scenario: The name of a deleted group can be used again

- **GIVEN** a signed-in learner with the source group "Goethe" (identifier goethe), on the Source Groups page
- **WHEN** the learner clicks "Delete Goethe" and then "Yes"
- **AND** enters "Goethe" as "Group name" and clicks "Add group"
- **THEN** the list shows "Goethe"
- **AND** the product remembers exactly one source group, with the identifier goethe

### Requirement: Deleting a source group keeps sources and cards

Deleting a source group SHALL NOT delete or change any card, nor delete any source. Every source that
belonged to the group SHALL be left without a group and otherwise unchanged; sources of other groups
SHALL keep theirs.

#### Scenario: Sources and cards outlive a deleted group

- **GIVEN** a signed-in learner with the source group "Goethe" and the JSON source "Goethe A1" (identifier goethe-a1, level A1) holding the vocabulary card lernen-tanulni
- **WHEN** the learner deletes "Goethe" on the Source Groups page, confirming with "Yes"
- **THEN** the Sources page still lists "Goethe A1" with the level "A1"
- **AND** goethe-a1 still holds the card lernen-tanulni

#### Scenario: Deleting a group leaves its sources ungrouped

- **GIVEN** a signed-in learner with the source groups "Goethe" and "Menschen", and the JSON sources "Goethe A1" (identifier goethe-a1, level A1) in "Goethe", holding the vocabulary card lernen-tanulni, and "Menschen A1" (identifier menschen-a1) in "Menschen"
- **WHEN** the learner deletes "Goethe" on the Source Groups page, confirming with "Yes", and opens the Sources page
- **THEN** no heading "Goethe" is shown
- **AND** "Goethe A1" is listed under the heading "Ungrouped" with the level "A1", and "Menschen A1" under the heading "Menschen"
- **AND** the product remembers goethe-a1 without a group and menschen-a1 in "Menschen"
- **AND** goethe-a1 still holds the card lernen-tanulni
- **WHEN** the learner adds a new group "Goethe" on the Source Groups page
- **THEN** the product still remembers goethe-a1 without a group

### Requirement: Deleting a source group that is already gone

Deleting a group that no longer exists SHALL succeed without an error and change nothing else; the
list then no longer shows it.

#### Scenario: A group deleted in another tab

- **GIVEN** a signed-in learner with the source groups "Goethe" and "Menschen", with the Source Groups page open in two browser tabs that both show them
- **AND** the learner has deleted "Goethe" in the first tab
- **WHEN** the learner clicks "Delete Goethe" and then "Yes" in the second tab
- **THEN** the second tab's list shows only "Menschen"
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Who may see and change source groups

Listing source groups SHALL require a signed-in learner allowed to read their decks. Adding and
deleting a source group SHALL require a signed-in learner allowed to create decks; a learner without
that permission is refused as forbidden and nothing changes.

#### Scenario: Adding a group requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, without source groups
- **WHEN** a request from the app's own site asks to add a source group named "Goethe"
- **THEN** the request is refused as forbidden
- **AND** the product remembers no source group

#### Scenario: Deleting a group requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, with the source group "Goethe"
- **WHEN** a request from the app's own site asks to delete "Goethe"
- **THEN** the request is refused as forbidden
- **AND** the product still remembers the source group "Goethe"

#### Scenario: Listing groups requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the source group "Goethe"
- **WHEN** the learner's request asks for the list of source groups
- **THEN** the request is refused as forbidden
