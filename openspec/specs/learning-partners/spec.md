# learning-partners Specification

## Purpose

The study partners the learner names on the "Learning Partners" settings page: the page and its loading and empty states, adding a partner by name, the list in the order partners were added, deleting a partner after confirmation (leaving its sources without a partner), and who may see and change partners.

## Requirements

### Requirement: Learning Partners page

The Settings area (see `app-shell`) SHALL offer the page "Learning Partners", with the heading
"Learning Partners", the browser tab title "Learning Partners | Learn language" and, below the
heading, the text "Add learning partners who study with you. Assign a partner to a source to study
together - cards will alternate between you and your partner." The page SHALL be reachable directly
by its address and SHALL survive a reload.

#### Scenario: Opening the Learning Partners page

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Learning Partners page directly by its address
- **THEN** the heading "Learning Partners" is shown
- **AND** the browser tab title is "Learning Partners | Learn language"
- **AND** the text "Add learning partners who study with you. Assign a partner to a source to study together - cards will alternate between you and your partner." is shown

### Requirement: Loading learning partners

While the partners are loading, the page SHALL show three placeholder rows instead of the list or
the empty state.

#### Scenario: Placeholder rows while loading

- **GIVEN** a signed-in learner with the learning partner "Alice", whose partners take a while to load
- **WHEN** the learner opens the Learning Partners page
- **THEN** three placeholder rows are shown while the partners load
- **AND** neither "Alice" nor "No learning partners yet" is shown until they have loaded
- **WHEN** the partners have loaded
- **THEN** "Alice" is shown and the placeholder rows are gone

### Requirement: No learning partners yet

When the learner has no learning partners, the page SHALL show "No learning partners yet" with the
hint "Add a partner to study together" instead of the list.

#### Scenario: Learning partners settings page displays empty state

- **GIVEN** a signed-in learner without learning partners
- **WHEN** the learner opens the Learning Partners page
- **THEN** the heading "Learning Partners" is shown
- **AND** the text "No learning partners yet" is shown
- **AND** the hint "Add a partner to study together" is shown

### Requirement: Adding a learning partner

Below the description the page SHALL offer a text field "Partner name" and, next to it, an "Add"
button. Clicking "Add", or pressing Enter in the field, SHALL add a learning partner with the name
without surrounding whitespace, empty the field and show the partner in the list without reloading
the page. Names need not be unique: two partners may have the same name.

#### Scenario: Can add a learning partner

- **GIVEN** a signed-in learner without learning partners, on the Learning Partners page
- **WHEN** the learner enters "Alice" as "Partner name" and clicks "Add"
- **THEN** "Alice" is shown on the page
- **AND** the product remembers exactly one learning partner, named "Alice"

#### Scenario: Can add multiple learning partners

- **GIVEN** a signed-in learner without learning partners, on the Learning Partners page
- **WHEN** the learner enters "Alice" as "Partner name" and clicks "Add"
- **THEN** "Alice" is shown on the page
- **WHEN** the learner enters "Bob" as "Partner name" and clicks "Add"
- **THEN** "Bob" is shown on the page
- **AND** the product remembers exactly two learning partners

#### Scenario: Adding with Enter trims the name and empties the field

- **GIVEN** a signed-in learner without learning partners, on the Learning Partners page
- **WHEN** the learner enters "  Bob  " as "Partner name" and presses Enter
- **THEN** the list shows "Bob"
- **AND** "Partner name" is empty
- **AND** the product remembers exactly one learning partner, named "Bob"

### Requirement: A learning partner needs a name

"Add" SHALL be disabled while the name is empty or only whitespace, and while a partner is being
added. The product SHALL refuse as invalid a partner whose name is empty or only whitespace, even
when asked to without the page, and add nothing. When adding fails, the app shows its notification
beginning with "An error occurred." (see `app-shell`) and nothing is added.

#### Scenario: Add is disabled without a name

- **GIVEN** a signed-in learner on the Learning Partners page
- **THEN** the "Add" button is disabled
- **WHEN** the learner enters "   " as "Partner name"
- **THEN** the "Add" button is disabled
- **WHEN** the learner enters "Alice" as "Partner name"
- **THEN** the "Add" button is enabled

#### Scenario: A blank name is refused

- **GIVEN** a signed-in learner allowed to create decks, without learning partners
- **WHEN** a request from the app's own site asks to add a learning partner named "   "
- **THEN** the request is refused as invalid
- **AND** the product remembers no learning partner

### Requirement: List of learning partners

When the learner has at least one learning partner, the page SHALL show a list named "Learning
partners" with one entry per partner, in the order they were added, each showing the partner's name
and ending with a button named "Delete <partner name>" (for example "Delete Alice").

#### Scenario: Partners are listed in the order they were added

- **GIVEN** a signed-in learner who added the learning partners "Bob", then "Alice"
- **WHEN** the learner opens the Learning Partners page
- **THEN** the list "Learning partners" shows "Bob", then "Alice"
- **AND** the buttons "Delete Bob" and "Delete Alice" are shown
- **AND** "No learning partners yet" is not shown

### Requirement: Deleting a learning partner

"Delete <partner name>" SHALL ask in a dialog titled "Confirmation": Delete learning partner
"<partner name>"? The dialog offers "No", which closes it and keeps the partner, and "Yes", which
closes it and deletes the partner for good; the list then no longer shows the partner, without
reloading the page, and shows the empty state when no partner is left. Every source that had the
deleted partner SHALL be left without a learning partner; the sources themselves and their cards
are kept.

#### Scenario: Can delete a learning partner

- **GIVEN** a signed-in learner with the learning partner "Alice"
- **WHEN** the learner opens the Learning Partners page
- **THEN** "Alice" is shown
- **WHEN** the learner clicks "Delete Alice"
- **THEN** a dialog titled "Confirmation" is shown with the text Delete learning partner "Alice"?
- **WHEN** the learner clicks "Yes"
- **THEN** "No learning partners yet" is shown
- **AND** "Alice" is no longer shown
- **AND** the product remembers no learning partner

#### Scenario: Answering No keeps the partner

- **GIVEN** a signed-in learner with the learning partner "Alice", on the Learning Partners page
- **WHEN** the learner clicks "Delete Alice" and then "No"
- **THEN** the "Confirmation" dialog closes
- **AND** "Alice" is still shown
- **AND** the product still remembers the learning partner "Alice"

#### Scenario: Deleting a partner leaves their sources without a partner

- **GIVEN** a signed-in learner with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner, holding the vocabulary card lernen-tanulni
- **WHEN** the learner deletes "Alice" on the Learning Partners page, confirming with "Yes"
- **THEN** the product remembers the source goethe-a1 without a learning partner
- **AND** goethe-a1 still holds the card lernen-tanulni
- **WHEN** the learner opens "Edit" for "Goethe A1"
- **THEN** "Learning Partner" does not show "Alice"

### Requirement: Who may see and change learning partners

Listing learning partners SHALL require a signed-in learner allowed to read their decks. Adding and
deleting a learning partner SHALL require a signed-in learner allowed to create decks; a learner
without that permission is refused as forbidden and nothing changes.

#### Scenario: Adding a partner requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, without learning partners
- **WHEN** a request from the app's own site asks to add a learning partner named "Alice"
- **THEN** the request is refused as forbidden
- **AND** the product remembers no learning partner

#### Scenario: Deleting a partner requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, with the learning partner "Alice"
- **WHEN** a request from the app's own site asks to delete "Alice"
- **THEN** the request is refused as forbidden
- **AND** the product still remembers the learning partner "Alice"

#### Scenario: Listing partners requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the learning partner "Alice"
- **WHEN** the learner's request asks for the list of learning partners
- **THEN** the request is refused as forbidden
