# Spec Delta

## MODIFIED Requirements

### Requirement: Cards table

The "Cards" table SHALL have, in this order, a selection column (see "Selecting cards") and the
columns "ID", "Readiness", "State", "Stability", "Reps", "Lapses", "Streak", "Last review" and
"Score", with one row per card of the view matching every filter. "Readiness" shows the card's
readiness (see "Readiness of a card"), "State" "NEW", "LEARNING", "REVIEW" or "RELEARNING", and
"Reps" how many times the card has been graded ("0" when never). With no cards it SHALL show its
headers and no rows.

#### Scenario: Displays cards in table

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two cards that are ready to study: test-card-1 in the new state with 0 repetitions, and test-card-2 in the review state with 5 repetitions, last studied today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has a row with ID "test-card-1", State "NEW" and Reps "0"
- **AND** a row with ID "test-card-2", State "REVIEW" and Reps "5"
- **AND** both rows show the Readiness "READY"
- **AND** both rows show an unchecked selection checkbox

#### Scenario: Only the source's own cards are listed

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1), holding the ready card hund, and "Goethe A2" (identifier goethe-a2), holding the ready card katze
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "hund"

#### Scenario: A source without cards shows an empty table

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) without cards
- **WHEN** the learner opens the Cards page of ckad-prep
- **THEN** the "Cards" table shows the columns "ID", "Readiness", "State", "Stability", "Reps", "Lapses", "Streak", "Last review" and "Score", in that order
- **AND** the table has no rows
- **AND** the header checkbox reads "Select all 0 cards" and is unchecked

#### Scenario: Cards page of an unknown source

- **GIVEN** a signed-in learner without a source with the identifier no-such-source
- **WHEN** the learner opens the Cards page of no-such-source by its address
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** the "Cards" table has no rows

### Requirement: Default view

Opened by its plain address (not the address of the draft view or the unhealthy view, see
`card-health`), the Cards page SHALL start with "READY", "IN REVIEW" and "REVIEWED" chosen in the
"Readiness" filter. It SHALL show the source's cards that are ready to study, waiting in review or
reviewed, and SHALL NOT show draft cards or known cards until the learner changes that filter.

#### Scenario: Draft cards are hidden by default

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "ready-card"

#### Scenario: Cards in review and reviewed cards are shown by default

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding five cards: entwurf a draft, hund ready to study, katze waiting in review, maus reviewed and vogel marked as known
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** in the "Readiness" filter exactly "READY", "IN REVIEW" and "REVIEWED" are chosen
- **AND** the table has exactly the rows hund, katze and maus

### Requirement: Select all

The header of the selection column SHALL hold a checkbox named "Select all N cards", where N counts
the view's cards that match every filter, including those not scrolled into the table yet ("Select
all 1 cards" for one). It SHALL be checked when all N (N above 0) are selected, partly checked when
some are, and unchecked when none is. Clicking it when checked or partly checked SHALL deselect
every card; otherwise it SHALL select all N cards.

#### Scenario: Selects all filtered cards with header checkbox

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards select-all-1, select-all-2 and select-all-3
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the header checkbox reads "Select all 3 cards"
- **WHEN** the learner clicks the header checkbox
- **THEN** the header checkbox is checked
- **AND** the checkboxes of select-all-1, select-all-2 and select-all-3 are all checked, so 3 cards are selected

#### Scenario: Deselects all cards with header checkbox

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards deselect-1 and deselect-2
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the header checkbox reads "Select all 2 cards"
- **WHEN** the learner clicks the header checkbox
- **THEN** 2 cards are selected
- **WHEN** the learner clicks the header checkbox again
- **THEN** no card is selected and the header checkbox is unchecked

#### Scenario: Partly selected header clears the selection

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund, katze and maus
- **WHEN** the learner clicks the checkbox of the row hund
- **THEN** the header checkbox "Select all 3 cards" is partly checked
- **WHEN** the learner clicks the header checkbox
- **THEN** no card is selected and the header checkbox is unchecked

#### Scenario: Select all includes cards not scrolled to yet

- **GIVEN** a signed-in learner with the JSON source "Big Deck" (identifier big-deck) holding 250 draft cards, big-001 to big-250
- **WHEN** the learner opens the draft view of the Cards page of big-deck and, without scrolling, clicks the header checkbox "Select all 250 cards"
- **THEN** the button "Complete 250 cards" is shown
- **WHEN** the learner scrolls to the end of the table
- **THEN** the checkbox of the row big-250 is checked

#### Scenario: Select all covers only the cards matching every filter

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards haus-1 and haus-2 in the new state, haus-3 in the review state and baum-1 in the new state
- **WHEN** the learner opens the Cards page of goethe-a1, chooses "NEW" in the "State" filter and types "haus" in the "ID" filter
- **THEN** the header checkbox reads "Select all 2 cards"
- **WHEN** the learner clicks the header checkbox
- **THEN** exactly the 2 cards haus-1 and haus-2 are selected

### Requirement: Selection is cleared when the cards shown change

Changing any filter ("Readiness", "State", "Last review", "Review score" or "ID"), or switching
between the default view, the draft view and the unhealthy view (see `card-health`), SHALL clear the
selection, so the selection only ever holds cards that match the filters.

#### Scenario: Changing filter resets selection

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card reset-select-1 in the new state and the ready card reset-select-2 in the review state with 2 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header checkbox "Select all 2 cards"
- **THEN** 2 cards are selected
- **WHEN** the learner chooses "NEW" in the "State" filter
- **THEN** no card is selected
- **AND** the row reset-select-1 shows an unchecked checkbox and the header checkbox "Select all 1 cards" is unchecked

#### Scenario: Changing filter in the draft view hides the completion button

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), which holds the draft cards ckad-pod and ckad-service, both in the new state
- **WHEN** the learner clicks the header checkbox "Select all 2 cards"
- **THEN** the button "Complete 2 cards" is shown
- **WHEN** the learner chooses "NEW" in the "State" filter
- **THEN** no card is selected and no "Complete" button is shown

#### Scenario: Every filter clears the selection

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards hund and katze, both in the review state and graded Good once, today
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the header checkbox "Select all 2 cards" and then also chooses "KNOWN" in the "Readiness" filter
- **THEN** the table still has the rows hund and katze and no card is selected
- **WHEN** the learner clicks the header checkbox and chooses "Today" in the "Last review" filter
- **THEN** the table still has the rows hund and katze and no card is selected
- **WHEN** the learner clicks the header checkbox and chooses "100%" in the "Review score" filter
- **THEN** the table still has the rows hund and katze and no card is selected
- **WHEN** the learner clicks the header checkbox and types "hund" in the "ID" filter
- **THEN** the table has exactly one row, with ID "hund", and no card is selected

#### Scenario: Switching the view clears the selection

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card haus-luecke, for the noun "Haus" without a gender, who opened first the Cards page of goethe-a1 by its plain address and then its unhealthy view
- **WHEN** the learner clicks the checkbox of the row haus-luecke
- **THEN** 1 card is selected
- **WHEN** the learner goes back in the browser to the default view
- **THEN** the table has the row haus-luecke and no card is selected

### Requirement: Filters start afresh

Whenever the Cards page is opened, reloaded or returned to from another page, "State", "Last review"
and "Review score" SHALL start at "All", "ID" SHALL start empty, and "Readiness" SHALL start at the
choice of the view (see "Default view", "Draft view" and, for the unhealthy view, `card-health`).

#### Scenario: A reload resets the filters

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards: hund in the new state and katze in the review state
- **WHEN** the learner opens the Cards page of goethe-a1, chooses "NEW" in the "State" filter and types "hund" in the "ID" filter
- **THEN** the table has exactly one row, with ID "hund"
- **WHEN** the learner reloads the page
- **THEN** the "State", "Last review" and "Review score" filters show "All" and the "ID" filter is empty
- **AND** in the "Readiness" filter exactly "READY", "IN REVIEW" and "REVIEWED" are chosen
- **AND** the table has the rows hund and katze

#### Scenario: Coming back from a card resets the filters

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards: hund in the new state and katze in the review state
- **WHEN** the learner opens the Cards page of goethe-a1, chooses "NEW" in the "State" filter, clicks the row hund and, on its Edit Card page, goes back in the browser
- **THEN** the "State" filter shows "All"
- **AND** the table has the rows hund and katze

#### Scenario: A reload resets the filters of the unhealthy view

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two vocabulary cards for nouns without a gender: hund ready to study and vogel marked as known
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1 and chooses "KNOWN" in the "Readiness" filter
- **THEN** the table has exactly one row, with ID "vogel"
- **WHEN** the learner reloads the page
- **THEN** nothing is chosen in the "Readiness" filter and the table has the rows hund and vogel

### Requirement: Readiness filter

The "Readiness" filter, named "Filter by readiness" for assistive technology, SHALL offer "DRAFT",
"READY", "IN REVIEW", "REVIEWED" and "KNOWN", in that order. Any number of them can be chosen at
once, each switched on or off on its own, and the table SHALL show the cards with any chosen
readiness. With none chosen, as with all five, it SHALL show the view's cards of every readiness.

#### Scenario: Filters cards by readiness

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the vocabulary card ready-card, for the adjective "bereit" translated as "ready" (English), ready to study, and the vocabulary card known-card, for the adjective "bekannt" translated as "known" (English), marked as known
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "ready-card"
- **WHEN** the learner also chooses "KNOWN" in the "Readiness" filter
- **THEN** the table has the rows ready-card and known-card
- **AND** the row known-card shows the Readiness "KNOWN"

#### Scenario: Narrowing down to one readiness

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three cards: hund ready to study, katze waiting in review and maus reviewed
- **WHEN** the learner opens the Cards page of goethe-a1 and switches off "READY" and "REVIEWED" in the "Readiness" filter
- **THEN** the table has exactly one row, with ID "katze" and Readiness "IN REVIEW"

#### Scenario: No readiness chosen shows every card

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding five cards: entwurf a draft, hund ready to study, katze waiting in review, maus reviewed and vogel marked as known
- **WHEN** the learner opens the Cards page of goethe-a1 and switches off "READY", "IN REVIEW" and "REVIEWED" in the "Readiness" filter
- **THEN** the table has the rows entwurf, hund, katze, maus and vogel
- **WHEN** the learner chooses all five options in the "Readiness" filter
- **THEN** the table still has the rows entwurf, hund, katze, maus and vogel

#### Scenario: Drafts shown among other cards can be completed

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) holding the draft simple card ckad-pod and the simple card ckad-service that is ready to study
- **WHEN** the learner opens the Cards page of ckad-prep by its plain address and also chooses "DRAFT" in the "Readiness" filter
- **THEN** the table has the rows ckad-pod and ckad-service
- **WHEN** the learner clicks the checkbox of the row ckad-pod and clicks "Complete 1 cards"
- **THEN** the message "1 card(s) completed" is shown
- **AND** the row ckad-pod shows the Readiness "READY"
