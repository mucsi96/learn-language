## ADDED Requirements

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
