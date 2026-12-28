# study-dashboard Specification Delta

## ADDED Requirements

### Requirement: Source tiles by group

When at least one source belongs to a group (see `source-groups`), the home page SHALL show the tiles
in one section per group that has a source, headed by the group's name and named "<group name>
sources", in the order of the Source Groups page. Sources without a group SHALL follow in a last
section headed "Ungrouped" and named "Ungrouped sources", left out when there are none. Every source
SHALL appear exactly once, also when nothing is due. Groups without sources SHALL NOT be shown.

#### Scenario: Groups sources into a section per source group

- **GIVEN** a signed-in learner with the source group "Goethe" and the sources "Goethe A1" and "Goethe A2", both in "Goethe", and "Goethe B1" without a group, none holding any card
- **WHEN** the learner opens the home page
- **THEN** the heading "Goethe" is shown
- **AND** the section "Goethe sources" shows the tiles "Goethe A1" and "Goethe A2", in that order, and not "Goethe B1"

#### Scenario: Shows ungrouped sources in a section below the groups

- **GIVEN** a signed-in learner with the source group "Goethe" and the sources "Goethe A1" in "Goethe" and "Goethe A2" and "Goethe B1" without a group
- **WHEN** the learner opens the home page
- **THEN** the heading "Ungrouped" is shown below the section "Goethe sources"
- **AND** the section "Ungrouped sources" shows the tiles "Goethe A2" and "Goethe B1" and not "Goethe A1"

#### Scenario: Group sections are in alphabetical order and Ungrouped is last

- **GIVEN** a signed-in learner who added the source groups "Zertifikat", "Menschen", "deutsch aktuell" and "Leer", in that order, with the sources "Alltag" in "Zertifikat", "Beruf" in "Menschen", "Chor" in "deutsch aktuell" and "Dialoge" without a group
- **WHEN** the learner opens the home page
- **THEN** the section headings are, from top to bottom, "deutsch aktuell", "Menschen", "Zertifikat" and "Ungrouped"
- **AND** no heading "Leer" is shown

#### Scenario: No Ungrouped section when every source is grouped

- **GIVEN** a signed-in learner with the source group "Goethe" and the only source "Goethe A1" in it
- **WHEN** the learner opens the home page
- **THEN** the section "Goethe sources" shows the tile "Goethe A1"
- **AND** no heading "Ungrouped" is shown

#### Scenario: A grouped source is studied from its tile

- **GIVEN** a signed-in learner with the source group "Goethe" and the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) in it, holding one ready simple card in the new state, due yesterday, and no study session of today
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile in the section "Goethe sources" shows a count of 1 labelled "New"
- **WHEN** the learner clicks the tile
- **THEN** the study page of goethe-a1 is shown with the heading "Ready to study?"

#### Scenario: Grouped tiles on a phone-sized screen

- **GIVEN** a signed-in learner with the source group "Goethe-Zertifikat Prüfungsvorbereitung und Wortschatz" and the sources "Goethe A1" in it and "Goethe B1" without a group
- **WHEN** the learner opens the home page on a screen of 390 by 844 pixels
- **THEN** the page does not scroll sideways
- **AND** both section headings and both tiles are entirely within the screen width

### Requirement: Source tiles without grouped sources

When no source belongs to a group, whether or not groups exist, the home page SHALL show the tiles
without any group heading.

#### Scenario: Shows no group headings when no sources are grouped

- **GIVEN** a signed-in learner with the source group "Menschen" and the sources "Goethe A1", "Goethe A2" and "Goethe B1", none in a group
- **WHEN** the learner opens the home page
- **THEN** neither the heading "Ungrouped" nor the heading "Menschen" is shown
- **AND** the headings "Goethe A1", "Goethe A2" and "Goethe B1" are shown, each on its own tile

## MODIFIED Requirements

### Requirement: Source tiles

The home page SHALL show every source of the learner as its own tile, in ascending order of the
sources' identifiers (the order of the Sources page), within each section when sources are grouped
(see "Source tiles by group"). Each tile is named after the source and is headed by the source's
name, with the source's due counts (see "Due counts per learning state") next to the name. A source
with nothing due SHALL still be shown.

#### Scenario: Displays source list

- **GIVEN** a signed-in learner with the sources "Goethe A1" (identifier goethe-a1), "Goethe A2" (identifier goethe-a2) and "Goethe B1" (identifier goethe-b1), none holding any card
- **WHEN** the learner opens the home page
- **THEN** the headings "Goethe A1", "Goethe A2" and "Goethe B1" are shown, each on its own tile
- **AND** from top to bottom in the order "Goethe A1", "Goethe A2", "Goethe B1"

#### Scenario: Tiles follow the order of the source identifiers

- **GIVEN** a signed-in learner with the sources "Zahlen und Farben" (identifier zahlen-und-farben), "Alltag Deutsch" (identifier alltag-deutsch) and "Beruf" (identifier beruf), added in that order
- **WHEN** the learner opens the home page
- **THEN** the tiles are, in reading order, "Alltag Deutsch", "Beruf", "Zahlen und Farben"
