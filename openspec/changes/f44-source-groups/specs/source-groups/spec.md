# source-groups Specification Delta

## MODIFIED Requirements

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
