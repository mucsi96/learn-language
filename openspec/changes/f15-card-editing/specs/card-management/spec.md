## MODIFIED Requirements

### Requirement: Clicking a row

Clicking the row of a card that is not a draft in the "Cards" table SHALL open that card's Edit Card
page (see the `card-editing` capability). Clicking the card's "ID" cell SHALL NOT open anything, so
the identifier can be selected and copied, and clicking the row's checkbox only changes the selection
(see "Selecting cards"). A draft card's row SHALL never open anything: clicking it keeps the learner
on the Cards page. Going back from the Edit Card page returns the learner to the Cards page.

#### Scenario: Draft cards do not navigate on row click

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-click-card
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "draft-click-card"
- **WHEN** the learner clicks the row draft-click-card
- **THEN** the browser tab title is still "Cards | Learn language"
- **AND** the "Cards" table still shows the row draft-click-card

#### Scenario: Navigates to card editing on row click

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card click-card from page 9, for the German verb "klicken" translated as "kattintani" (Hungarian), "to click" (English) and "klicke" (Swiss German)
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the first row of the "Cards" table has the ID "click-card"
- **WHEN** the learner clicks the row click-card
- **THEN** the browser tab title is "Edit Card | Learn language"
- **AND** the field "German translation" shows "klicken"

#### Scenario: Clicking the ID cell does not open the card

- **GIVEN** a signed-in learner on the Cards page of the source "Goethe A1" (identifier goethe-a1), which holds the ready vocabulary card click-card
- **WHEN** the learner clicks the "ID" cell of the row click-card
- **THEN** the browser tab title is still "Cards | Learn language"

#### Scenario: Going back returns to the Cards page

- **GIVEN** a signed-in learner who opened the Edit Card page of the ready card click-card from the Cards page of goethe-a1
- **WHEN** the learner goes back in the browser
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** the "Cards" table shows the row click-card
