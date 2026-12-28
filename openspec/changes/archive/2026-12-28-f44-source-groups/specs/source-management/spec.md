# source-management Specification Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
