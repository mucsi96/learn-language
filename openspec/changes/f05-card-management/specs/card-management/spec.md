## MODIFIED Requirements

### Requirement: Cards table

The "Cards" table SHALL have, in this order, a selection column (see "Selecting cards") and the
columns "ID", "Readiness", "State" and "Reps", with one row per card of the current view that
matches the state filter. A row shows its checkbox, the card's identifier, "DRAFT" or "READY", its
learning state ("NEW", "LEARNING", "REVIEW" or "RELEARNING") and how many times it has been graded
("0" when never). With no cards the table SHALL show its headers and no rows.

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
- **THEN** the "Cards" table shows the columns "ID", "Readiness", "State" and "Reps"
- **AND** the table has no rows
- **AND** the header checkbox reads "Select all 0 cards" and is unchecked

#### Scenario: Cards page of an unknown source

- **GIVEN** a signed-in learner without a source with the identifier no-such-source
- **WHEN** the learner opens the Cards page of no-such-source by its address
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** the "Cards" table has no rows

## ADDED Requirements

### Requirement: Selecting cards

Every row of the "Cards" table SHALL have a checkbox, named "Select card" for assistive technology,
that selects or deselects that card. Clicking the checkbox SHALL only change the selection: it never
counts as clicking the row and never leaves the Cards page. A selected card SHALL stay selected
while the learner scrolls the table. The selection SHALL start empty when the Cards page is opened.

#### Scenario: Selecting and deselecting one card

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund and katze
- **WHEN** the learner clicks the checkbox of the row hund
- **THEN** the checkbox of the row hund is checked and the checkbox of the row katze is not
- **AND** the browser tab title is still "Cards | Learn language"
- **WHEN** the learner clicks the checkbox of the row hund again
- **THEN** no row is selected

### Requirement: Select all

The header of the selection column SHALL hold a checkbox named "Select all N cards", where N counts
the source's cards in the current view that match the state filter, including those not scrolled
into the table yet ("Select all 1 cards" for one). It SHALL be checked when all N (N above 0) are
selected, partly checked when some are, and unchecked when none is. Clicking it when checked or
partly checked SHALL deselect every card; otherwise it SHALL select all N cards.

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

### Requirement: State filter

Above the table the Cards page SHALL offer a "State" filter, named "Filter by state" for assistive
technology, with the options "All", "NEW", "LEARNING", "REVIEW" and "RELEARNING". It SHALL start at
"All", which shows every card of the current view. Choosing a learning state SHALL show only the
cards of the current view in that state, and the header checkbox's count SHALL follow it. The filter
applies within both the default view and the draft view.

#### Scenario: Filtering by a learning state

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card filter-new in the new state and the ready card filter-review in the review state with 3 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "State" filter shows "All" and the table has the rows filter-new and filter-review
- **WHEN** the learner chooses "NEW" in the "State" filter
- **THEN** the table has exactly one row, with ID "filter-new"
- **WHEN** the learner chooses "All" in the "State" filter
- **THEN** the table has the rows filter-new and filter-review again

#### Scenario: Select all respects current filter

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card filter-select-new in the new state and the ready card filter-select-review in the review state with 3 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has 2 rows
- **WHEN** the learner chooses "NEW" in the "State" filter
- **THEN** the table has 1 row, filter-select-new
- **AND** the header checkbox reads "Select all 1 cards"
- **WHEN** the learner clicks the header checkbox
- **THEN** exactly 1 card, filter-select-new, is selected
- **WHEN** the learner chooses "All" in the "State" filter
- **THEN** filter-select-review is not selected

### Requirement: Selection is cleared when the cards shown change

Changing the state filter, or switching between the default view and the draft view, SHALL clear
the selection, so the selection only ever holds cards the learner can see in the current view and
filter.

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

### Requirement: Complete draft cards button

While the selection holds at least one draft card, the Cards page SHALL show a button reading
"Complete N cards", where N is the number of selected cards, named "Complete draft cards" for
assistive technology. It SHALL NOT be shown while nothing is selected or while the selection holds
only cards that are not drafts. While a completion is running the button SHALL be disabled, so the
same cards cannot be completed twice at once.

#### Scenario: Complete draft cards button only visible in draft mode

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the card non-draft-card that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the first row of the table is non-draft-card
- **WHEN** the learner clicks the checkbox of the row non-draft-card
- **THEN** no "Complete draft cards" button is shown

#### Scenario: Selecting drafts offers completion with their count

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), which holds the draft cards ckad-pod, ckad-service and ckad-deployment
- **THEN** no "Complete" button is shown
- **WHEN** the learner clicks the checkbox of the row ckad-pod
- **THEN** the button "Complete 1 cards" is shown
- **WHEN** the learner clicks the checkbox of the row ckad-service
- **THEN** the button "Complete 2 cards" is shown
- **WHEN** the learner clicks the checkboxes of the rows ckad-pod and ckad-service again
- **THEN** no "Complete" button is shown

### Requirement: Completing simple drafts

"Complete N cards" SHALL complete every selected draft. A completed simple draft SHALL become ready
to study at once, with its front, back, topic, category, learning state, repetitions and due date
unchanged. Afterwards the page SHALL report "N card(s) completed" (N cards actually completed),
clear the selection and refresh the table, so completed cards leave the draft view, appear in the
default view and count on the JSON page.

#### Scenario: Bulk completion moves simple draft cards straight to ready state

- **GIVEN** a signed-in learner with the JSON source "CKAD Complete" (identifier ckad-complete, card type Simple, level A1) holding two draft simple cards: ckad-complete-pod with front "What is a Pod?" and back "The smallest deployable unit.", and ckad-complete-service with front "What is a Service?" and back "A stable endpoint for a set of pods."
- **WHEN** the learner opens the draft view of the Cards page of ckad-complete, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **THEN** the message "2 card(s) completed" is shown
- **AND** the source ckad-complete still holds exactly two cards, ckad-complete-pod and ckad-complete-service, both ready to study
- **AND** ckad-complete-pod still has the front "What is a Pod?" and ckad-complete-service still has the back "A stable endpoint for a set of pods."

#### Scenario: Completed cards leave the draft view and become ready

- **GIVEN** a signed-in learner who imported into the JSON source "CKAD Prep" (identifier ckad-prep), which had no cards, one simple card with id "ckad-pod", frontText "What is a Pod?", backText "The smallest deployable unit.", topic "Pods" and category "Workloads"
- **WHEN** the learner opens the draft view of the Cards page of ckad-prep, clicks the checkbox of the row ckad-pod and clicks "Complete 1 cards"
- **THEN** the message "1 card(s) completed" is shown
- **AND** the "Cards" table of the draft view has no rows and no card is selected
- **WHEN** the learner opens the Cards page of ckad-prep by its plain address
- **THEN** the "Cards" table has exactly one row, with ID "ckad-pod", Readiness "READY", State "NEW" and Reps "0"
- **AND** ckad-pod still has the front "What is a Pod?", the back "The smallest deployable unit.", the topic "Pods" and the category "Workloads"
- **WHEN** the learner opens the JSON page of ckad-prep
- **THEN** the page shows "1 cards in this source"

#### Scenario: Only the selected drafts are completed

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), which holds the draft simple cards ckad-pod and ckad-service
- **WHEN** the learner clicks the checkbox of the row ckad-pod and clicks "Complete 1 cards"
- **THEN** the message "1 card(s) completed" is shown
- **AND** the draft view has exactly one row, with ID "ckad-service" and Readiness "DRAFT"

### Requirement: Cards that cannot be completed

A draft that cannot be completed (for example because it was deleted meanwhile or the request
failed) SHALL stay a draft with its content unchanged, and SHALL NOT be counted in the report; the
other selected drafts are still completed. When no card could be completed, no "card(s) completed"
message SHALL be shown. In every case the selection is cleared and the table refreshed afterwards.

#### Scenario: A failing card does not stop the others

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), who has selected the draft simple cards ckad-pod and ckad-service, and ckad-service is deleted before the learner clicks "Complete 2 cards"
- **WHEN** the learner clicks "Complete 2 cards"
- **THEN** the message "1 card(s) completed" is shown
- **AND** ckad-pod is ready to study

#### Scenario: Nothing completed shows no success message

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), who has selected the draft simple card ckad-pod, and ckad-pod is deleted before the learner clicks "Complete 1 cards"
- **WHEN** the learner clicks "Complete 1 cards"
- **THEN** no "card(s) completed" message is shown
- **AND** no card is selected and the draft view has no rows

### Requirement: Who may complete cards

Completing a card SHALL require a signed-in learner allowed to create decks; anyone else is refused
as forbidden and the card stays a draft with its content unchanged.

#### Scenario: Completing requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the draft simple card ckad-pod
- **WHEN** a request from the app's own site asks to make ckad-pod ready to study
- **THEN** the request is refused as forbidden
- **AND** ckad-pod is still a draft
