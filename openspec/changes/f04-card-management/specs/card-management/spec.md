## ADDED Requirements

### Requirement: Cards page

Every source SHALL have a Cards page, reachable directly by an address naming the source's
identifier and surviving a reload. Its browser tab title SHALL be "Cards | Learn language". It SHALL
show a table named "Cards" of the source's cards (see "Cards table"). While the cards are loading it
SHALL show a loading indicator named "Loading cards".

#### Scenario: Page title shows Cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens the Cards page of goethe-a1 directly by its address
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** the "Cards" table is shown

#### Scenario: The Cards page survives a reload

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the card hund that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1 and reloads the page
- **THEN** the browser tab title is still "Cards | Learn language"
- **AND** the "Cards" table still has the row hund

### Requirement: Cards table

The "Cards" table SHALL have, in this order, the columns "ID", "Readiness", "State" and "Reps", and
one row per card of the source in the current view (see "Default view" and "Draft view"). Each row
shows the card's identifier; "DRAFT" for a draft or "READY" for a card ready to study; its learning
state "NEW", "LEARNING", "REVIEW" or "RELEARNING"; and how many times it has been studied (graded),
"0" when never. When the view has no cards the table SHALL show its headers and no rows.

#### Scenario: Displays cards in table

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two cards that are ready to study: test-card-1 in the new state with 0 repetitions, and test-card-2 in the review state with 5 repetitions, last studied today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has a row with ID "test-card-1", State "NEW" and Reps "0"
- **AND** a row with ID "test-card-2", State "REVIEW" and Reps "5"
- **AND** both rows show the Readiness "READY"

#### Scenario: Only the source's own cards are listed

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1), holding the ready card hund, and "Goethe A2" (identifier goethe-a2), holding the ready card katze
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "hund"

#### Scenario: A source without cards shows an empty table

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) without cards
- **WHEN** the learner opens the Cards page of ckad-prep
- **THEN** the "Cards" table shows the columns "ID", "Readiness", "State" and "Reps"
- **AND** the table has no rows

#### Scenario: Cards page of an unknown source

- **GIVEN** a signed-in learner without a source with the identifier no-such-source
- **WHEN** the learner opens the Cards page of no-such-source by its address
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** the "Cards" table has no rows

### Requirement: Every card is reachable

The table SHALL list every card of the view, however many there are, without the learner having to
page through it: scrolling reaches all of them.

#### Scenario: Every card of a large source can be reached

- **GIVEN** a signed-in learner with the JSON source "Big Deck" (identifier big-deck) holding 250 ready cards, big-001 to big-250, where big-001 is due first and big-250 last
- **WHEN** the learner opens the Cards page of big-deck and scrolls to the end of the table
- **THEN** each of the 250 cards, big-001 to big-250, has been shown once, in that order
- **AND** no paging control had to be used

### Requirement: Cards page on a phone

On a phone-sized screen the Cards page SHALL fit the screen width without scrolling the page
sideways; a table wider than the screen scrolls sideways inside itself.

#### Scenario: Cards table on a phone-sized screen

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card test-card-1
- **WHEN** the learner opens the Cards page of goethe-a1 on a screen 390 pixels wide
- **THEN** the page does not scroll sideways
- **AND** the row test-card-1 can be reached in the "Cards" table, scrolling the table sideways if needed to see its "Reps" value

### Requirement: Order of the cards

The rows SHALL be ordered by when each card is next due, earliest first. Cards due at the same
moment SHALL be in ascending order of their identifiers.

#### Scenario: Earliest due card first

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: morgen due tomorrow, gestern due yesterday and heute due today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the rows are, from top to bottom, "gestern", "heute", "morgen"

#### Scenario: Cards due at the same moment are ordered by identifier

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards card-b and card-a, both due at the same moment yesterday
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the rows are, from top to bottom, "card-a", "card-b"

### Requirement: Default view

Opened without choosing a view, the Cards page SHALL show only the source's cards that are ready to
study, and SHALL NOT show draft cards.

#### Scenario: Draft cards are hidden by default

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "ready-card"

### Requirement: Draft view

The Cards page SHALL offer a draft view that shows only the source's draft cards. The draft view
SHALL have its own address, so it can be opened directly, linked, bookmarked and reloaded and stays
the draft view.

#### Scenario: Draft view shows only draft cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1 by its address
- **THEN** the "Cards" table has exactly one row, with ID "draft-card"
- **AND** that row shows the Readiness "DRAFT"

#### Scenario: Imported cards appear in the draft view

- **GIVEN** a signed-in learner who imported into the JSON source "CKAD Prep" (identifier ckad-prep) one simple card with id "ckad-pod", frontText "What is a Pod?" and backText "The smallest deployable unit."
- **WHEN** the learner opens the draft view of the Cards page of ckad-prep
- **THEN** the "Cards" table has exactly one row, with ID "ckad-pod", Readiness "DRAFT", State "NEW" and Reps "0"
- **WHEN** the learner opens the Cards page of ckad-prep without choosing a view
- **THEN** the "Cards" table has no rows

#### Scenario: The draft view survives a reload

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the draft card draft-card and the ready card ready-card
- **WHEN** the learner reloads the page
- **THEN** the "Cards" table still has exactly one row, with ID "draft-card"

### Requirement: Choosing the view

Above the "Cards" table the page SHALL offer a choice of view named "Card view" with the two
options "Ready cards" (the default view) and "Draft cards" (the draft view), the option of the view
on show marked as chosen. Choosing an option shows that view on the same page and changes the
page's address to that view's address, so reloading keeps the view chosen.

#### Scenario: Switching between the default view and the draft view

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1 from the source's "Cards" action
- **THEN** the "Card view" choice has "Ready cards" chosen
- **AND** the "Cards" table has exactly one row, with ID "ready-card"
- **WHEN** the learner chooses "Draft cards"
- **THEN** the "Card view" choice has "Draft cards" chosen
- **AND** the "Cards" table has exactly one row, with ID "draft-card"
- **WHEN** the learner reloads the page
- **THEN** the "Card view" choice still has "Draft cards" chosen
- **AND** the "Cards" table still has exactly one row, with ID "draft-card"
- **WHEN** the learner chooses "Ready cards"
- **THEN** the "Cards" table has exactly one row, with ID "ready-card"

### Requirement: Clicking a row

Clicking a row of the "Cards" table SHALL NOT leave the Cards page. A draft card's row SHALL never
open anything; later items let the learner open a card that is not a draft from its row.

#### Scenario: Draft cards do not navigate on row click

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-click-card
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "draft-click-card"
- **WHEN** the learner clicks the row draft-click-card
- **THEN** the browser tab title is still "Cards | Learn language"
- **AND** the "Cards" table still shows the row draft-click-card

### Requirement: Who may see a source's cards

Seeing the cards of a source SHALL require a signed-in learner allowed to read their decks; anyone
else is refused as forbidden and no card is shown.

#### Scenario: Seeing cards requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund
- **WHEN** the learner's request asks for the cards of goethe-a1
- **THEN** the request is refused as forbidden
