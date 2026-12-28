# card-management Specification

## Purpose

A source's Cards page: the table of the source's cards with each card's readiness, learning state and repetitions, their order by due date, the default view that hides drafts and the draft view that shows only them, reaching every card of a large source, the layout on a phone, and who may see a source's cards.

## Requirements

### Requirement: Cards page

Every source SHALL have a Cards page, reachable directly by an address naming the source's
identifier and surviving a reload. Its browser tab title SHALL be "Cards | Learn language". It SHALL
show a table named "Cards" of the source's cards (see "Cards table"). While the cards are loading it
SHALL show a loading indicator.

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

The "Cards" table SHALL have, in this order, a selection column (see "Selecting cards") and the
columns "ID", "Readiness", "State", "Stability", "Reps", "Lapses", "Streak", "Last review" and
"Score", with one row per card that matches every filter. "Readiness" shows the card's readiness
(see "Readiness of a card"), "State" "NEW", "LEARNING", "REVIEW" or "RELEARNING", and "Reps" how
many times the card has been graded ("0" when never). With no cards the table SHALL show its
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

While the table is not sorted by a column (see "Sorting by a column"), the rows SHALL be ordered by
when each card is next due, earliest first. Cards due at the same moment SHALL be in ascending order
of their identifiers.

#### Scenario: Earliest due card first

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: morgen due tomorrow, gestern due yesterday and heute due today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the rows are, from top to bottom, "gestern", "heute", "morgen"

#### Scenario: Cards due at the same moment are ordered by identifier

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards card-b and card-a, both due at the same moment yesterday
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the rows are, from top to bottom, "card-a", "card-b"

### Requirement: Default view

Opened by its plain address (not the draft view's address), the Cards page SHALL start with "READY",
"IN REVIEW" and "REVIEWED" chosen in the "Readiness" filter. It SHALL show the source's cards that
are ready to study, waiting in review or reviewed, and SHALL NOT show draft cards or known cards
until the learner changes that filter.

#### Scenario: Draft cards are hidden by default

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "ready-card"

#### Scenario: Cards in review and reviewed cards are shown by default

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding five cards: entwurf a draft, hund ready to study, katze waiting in review, maus reviewed and vogel marked as known
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** in the "Readiness" filter exactly "READY", "IN REVIEW" and "REVIEWED" are chosen
- **AND** the table has exactly the rows hund, katze and maus

### Requirement: Draft view

The Cards page SHALL offer a draft view that starts with only "DRAFT" chosen in the "Readiness"
filter, so it shows only the source's draft cards until the learner changes that filter. The draft
view SHALL have its own address, so it can be opened directly, linked, bookmarked and reloaded and
stays the draft view.

#### Scenario: Draft view shows only draft cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1 by its address
- **THEN** the "Cards" table has exactly one row, with ID "draft-card"
- **AND** that row shows the Readiness "DRAFT"

#### Scenario: Imported cards appear in the draft view

- **GIVEN** a signed-in learner who imported into the JSON source "CKAD Prep" (identifier ckad-prep) one simple card with id "ckad-pod", frontText "What is a Pod?" and backText "The smallest deployable unit."
- **WHEN** the learner opens the draft view of the Cards page of ckad-prep
- **THEN** the "Cards" table has exactly one row, with ID "ckad-pod", Readiness "DRAFT", State "NEW" and Reps "0"
- **WHEN** the learner opens the Cards page of ckad-prep by its plain address
- **THEN** the "Cards" table has no rows

#### Scenario: The draft view survives a reload

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the draft card draft-card and the ready card ready-card
- **WHEN** the learner reloads the page
- **THEN** the "Cards" table still has exactly one row, with ID "draft-card"

#### Scenario: The draft view starts with the draft filter

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1 by its address
- **THEN** in the "Readiness" filter only "DRAFT" is chosen
- **WHEN** the learner also chooses "READY" in the "Readiness" filter
- **THEN** the table has the rows draft-card and ready-card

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

### Requirement: Who may see a source's cards

Seeing the cards of a source SHALL require a signed-in learner allowed to read their decks; anyone
else is refused as forbidden and no card is shown.

#### Scenario: Seeing cards requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund
- **WHEN** the learner's request asks for the cards of goethe-a1
- **THEN** the request is refused as forbidden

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
the source's cards that match every filter, including those not scrolled into the table yet
("Select all 1 cards" for one). It SHALL be checked when all N (N above 0) are selected, partly
checked when some are, and unchecked when none is. Clicking it when checked or partly checked SHALL
deselect every card; otherwise it SHALL select all N cards.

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

### Requirement: State filter

The Cards page SHALL offer a "State" filter, named "Filter by state" for assistive technology, with
the options "All", "NEW", "LEARNING", "REVIEW" and "RELEARNING". It SHALL start at "All", which
shows cards in any learning state. Choosing a learning state SHALL show only the cards in that
state, and the header checkbox's count SHALL follow it. The filter applies within both the default
view and the draft view.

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

#### Scenario: Filters cards by state

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four ready vocabulary cards: new-card, for the adjective "neu" translated as "new" (English), in the new state; review-card, for the adjective "alt" translated as "old" (English), in the review state with 3 repetitions; learning-card in the learning state; and relearning-card in the relearning state
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has the rows new-card, review-card, learning-card and relearning-card
- **WHEN** the learner chooses "NEW" in the "State" filter
- **THEN** the table has exactly one row, with ID "new-card"
- **WHEN** the learner chooses "LEARNING"
- **THEN** the table has exactly one row, with ID "learning-card"
- **WHEN** the learner chooses "REVIEW"
- **THEN** the table has exactly one row, with ID "review-card"
- **WHEN** the learner chooses "RELEARNING"
- **THEN** the table has exactly one row, with ID "relearning-card"

### Requirement: Selection is cleared when the cards shown change

Changing any filter ("Readiness", "State", "Last review", "Review score" or "ID"), or switching
between the default view and the draft view, SHALL clear the selection, so the selection only ever
holds cards that match the filters.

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

### Requirement: Stability and lapses of a card

"Stability" SHALL show the card's memory stability in days, rounded to the nearest whole day (halves
up) and followed by "d", "0d" for a card never graded. "Lapses" SHALL show how many times the card
was forgotten while in review (see "Counters after grading" in `card-study`), "0" when never.

#### Scenario: Stability and lapses of cards in the table

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four ready cards: hund in the review state with a stability of 12.4 days and 2 lapses, katze in the review state with a stability of 12.5 days and 0 lapses, maus in the learning state with a stability of 0.4 days and 0 lapses, and vogel in the new state, never graded
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row hund shows the Stability "12d" and the Lapses "2"
- **AND** the row katze shows the Stability "13d" and the Lapses "0"
- **AND** the row maus shows the Stability "0d" and the Lapses "0"
- **AND** the row vogel shows the Stability "0d" and the Lapses "0"

### Requirement: Correct and incorrect gradings in the history

For "Streak" and "Score", a grading of Good (the button "Correct") or Easy SHALL count as correct,
and a grading of Again (the button "Incorrect") or Hard as incorrect. Every remembered grading of
the card SHALL count, whichever day it was made and whoever answered it, the learner or a learning
partner.

#### Scenario: Hard counts as incorrect and Easy as correct

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards, each graded once, today: schwer graded Hard and leicht graded Easy
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row schwer shows the Streak "0" and the Score "0%"
- **AND** the row leicht shows the Streak "1" and the Score "100%"

#### Scenario: A learning partner's gradings count too

- **GIVEN** a signed-in learner with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund, graded Again by the learner two days ago and Good by "Alice" yesterday
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row hund shows the Streak "1" and the Score "50%"

### Requirement: Correct streak

"Streak" SHALL show how many of the card's latest gradings in a row were correct, counted back from
the latest one to the most recent incorrect one, or to the first grading when none was incorrect. It
SHALL be "0" when the latest grading was incorrect.

#### Scenario: Displays review information in table

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card reviewed-card from page 9, for the verb "lernen" translated as "to learn" (English), in the review state with 3 repetitions, last graded today, with one remembered grading, Good, made today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "reviewed-card", Reps "3" and Streak "1"

#### Scenario: Displays streak of 0 when last review is incorrect

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card incorrect-streak-card from page 9, for the adjective "schwer" translated as "hard" (English), in the review state with 2 repetitions, graded Good one minute ago and Again just now
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "incorrect-streak-card" and Streak "0"

#### Scenario: Displays correct streak count for multiple consecutive correct reviews

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card multi-streak-card from page 9, for the adjective "gut" translated as "good" (English), in the review state with 4 repetitions, graded Again four minutes ago, Good three minutes ago, Easy two minutes ago and Good one minute ago
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "multi-streak-card" and Streak "3"

### Requirement: Review score

"Score" SHALL show, as a whole percentage followed by "%", half the result of the latest grading
(100% when correct, 0% when incorrect) plus half the share of correct ones among all earlier
gradings, rounded to the nearest whole number (halves up). For a card graded only once it SHALL be
that grading's result alone.

#### Scenario: Displays review score in table

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card score-card from page 9, for the noun "Punkt" translated as "score" (English), in the review state with 3 repetitions, graded Good two days ago, Easy yesterday and Good today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "score-card" and Score "100%"

#### Scenario: Displays review score for mixed reviews

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card mixed-score-card from page 9, for the adjective "gemischt" translated as "mixed" (English), in the review state with 3 repetitions, graded Again two days ago, Good yesterday and Again today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "mixed-score-card" and Score "25%"

#### Scenario: Score of a card graded once

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards, each graded once, today: hund graded Good and katze graded Again
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row hund shows the Score "100%"
- **AND** the row katze shows the Score "0%"

#### Scenario: Scores are rounded to a whole percentage

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards: hund, graded Good, Again, Again and then Good, and katze, graded Good, Again, Again, Again and then Good, one grading a day, the latest today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row hund shows the Score "67%", from 50 for the latest grading and 16.67 for one correct of three earlier ones
- **AND** the row katze shows the Score "63%", from 50 for the latest grading and 12.5 for one correct of four earlier ones

### Requirement: Last review in words

"Last review" SHALL say how many days ago the card was last graded: "Today" for 0, "Yesterday" for 1
and "N days ago" for 2 to 29; "1 month ago" for 30 to 59 and "N months ago" for 60 to 364, a month
being 30 days; "1 year ago" for 365 to 729 and "N years ago" from 730, a year being 365 days. Only
whole months and years SHALL count.

#### Scenario: Recent reviews are told in days

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four ready cards: tag-0 last graded today, tag-1 last graded yesterday, tag-2 last graded 2 days ago and tag-29 last graded 29 days ago
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the Last review of tag-0 is "Today", of tag-1 "Yesterday", of tag-2 "2 days ago" and of tag-29 "29 days ago"

#### Scenario: Older reviews are told in months and years

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding eight ready cards named after how many days ago they were last graded: tag-30, tag-59, tag-60, tag-364, tag-365, tag-729, tag-730 and tag-1095
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the Last review of tag-30 and tag-59 is "1 month ago"
- **AND** of tag-60 "2 months ago" and of tag-364 "12 months ago"
- **AND** of tag-365 and tag-729 "1 year ago"
- **AND** of tag-730 "2 years ago" and of tag-1095 "3 years ago"

### Requirement: Days counted for the last review

The days since the last review SHALL be calendar days counted in UTC, whatever the learner's time
zone and however many hours have passed: a card graded on the current UTC day was reviewed today,
one graded on the UTC day before it yesterday.

#### Scenario: The day changes at midnight UTC

- **GIVEN** a signed-in learner in the time zone Europe/Budapest with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards: spat last graded yesterday at 23:59 UTC, which is already today in Budapest, and fruh last graded today at 00:00 UTC
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row spat shows the Last review "Yesterday"
- **AND** the row fruh shows the Last review "Today"

### Requirement: Cards without a review history

For a card that was never graded, "Streak", "Last review" and "Score" SHALL be empty, not "0" or
"0%". This holds for ready cards and for drafts in the draft view.

#### Scenario: A new card has no streak, last review or score

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card neu-karte and the draft card draft-card, both in the new state and never graded
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row neu-karte shows the Stability "0d", the Reps "0" and the Lapses "0"
- **AND** its "Streak", "Last review" and "Score" are empty
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1
- **THEN** the row draft-card shows the Stability "0d", the Reps "0" and the Lapses "0"
- **AND** its "Streak", "Last review" and "Score" are empty

### Requirement: The history follows the latest grading

The table SHALL show each card's history including every grading made before the Cards page was
opened, also those made moments before.

#### Scenario: A grading shows in the table right away

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding only the ready simple card hund in the review state with 3 repetitions and 0 lapses, due now, whose only remembered grading, Good, was made 5 days ago
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the row hund shows the Reps "3", the Lapses "0", the Streak "1", the Last review "5 days ago" and the Score "100%"
- **WHEN** the learner studies goethe-a1, reveals the card, presses "Incorrect" and opens the Cards page of goethe-a1 again
- **THEN** the row hund shows the State "RELEARNING", the Reps "4", the Lapses "1", the Streak "0", the Last review "Today" and the Score "50%"

### Requirement: Explanations of the column headers

Pointing at a column header SHALL show its explanation: for "Stability" "Memory stability in days —
how long until the recall probability drops to 90%. Higher means stronger memory.", for "Reps"
"Total number of successful reviews for this card." and for "Lapses" "Number of times this card was
forgotten after previously being learned. High lapses indicate a leech card."

#### Scenario: Pointing at a header explains the column

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready card hund
- **WHEN** the learner points at the header "Stability"
- **THEN** the text "Memory stability in days — how long until the recall probability drops to 90%. Higher means stronger memory." is shown
- **WHEN** the learner points at the header "Reps"
- **THEN** the text "Total number of successful reviews for this card." is shown
- **WHEN** the learner points at the header "Lapses"
- **THEN** the text "Number of times this card was forgotten after previously being learned. High lapses indicate a leech card." is shown

### Requirement: Filters above the table

Above the table the Cards page SHALL offer a group named "Card filters" with, in this order, the
filters "Readiness", "State", "Last review", "Review score" and "ID". The table SHALL show only the
cards that match all of them at once, in the order they have without filters. When no card matches,
the table SHALL show its headers and no rows.

#### Scenario: Filters narrow the table down together

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards in the review state, each last graded today: haus-1 graded Good once, haus-2 graded Again once and baum-1 graded Good once
- **WHEN** the learner opens the Cards page of goethe-a1, types "haus" in the "ID" filter and chooses "100%" in the "Review score" filter
- **THEN** the table has exactly one row, with ID "haus-1"
- **WHEN** the learner also chooses "NEW" in the "State" filter
- **THEN** the table shows its headers and no rows
- **AND** the header checkbox reads "Select all 0 cards" and is unchecked

#### Scenario: Filtered cards keep their order

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: haus-b due yesterday, baum-1 due today and haus-a due tomorrow
- **WHEN** the learner opens the Cards page of goethe-a1 and types "haus" in the "ID" filter
- **THEN** the rows are, from top to bottom, "haus-b", "haus-a"

#### Scenario: A filter covers every card of a large source

- **GIVEN** a signed-in learner with the JSON source "Big Deck" (identifier big-deck) holding 250 ready cards, big-001 to big-250, where big-001 is due first and big-250 last
- **WHEN** the learner opens the Cards page of big-deck and, without scrolling, types "big-25" in the "ID" filter
- **THEN** the table has exactly one row, with ID "big-250"
- **AND** the header checkbox reads "Select all 1 cards"

### Requirement: Filters start afresh

Whenever the Cards page is opened, reloaded or returned to from another page, "State", "Last
review" and "Review score" SHALL start at "All", "ID" SHALL start empty, and "Readiness" SHALL start
at the choice of the view (see "Default view" and "Draft view").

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

### Requirement: Filters on a phone

On a phone-sized screen all five filters SHALL fit the screen width, below one another where needed,
and stay usable without scrolling the page sideways.

#### Scenario: Filters on a phone-sized screen

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards hund and katze
- **WHEN** the learner opens the Cards page of goethe-a1 on a screen 390 pixels wide
- **THEN** the filters "Readiness", "State", "Last review", "Review score" and "ID" are all within the screen width
- **AND** the page does not scroll sideways
- **WHEN** the learner types "katze" in the "ID" filter
- **THEN** the table has exactly one row, with ID "katze"

### Requirement: Readiness of a card

"Readiness" SHALL show "DRAFT" for a card still being prepared, "READY" for one ready to study, "IN
REVIEW" for one waiting for the learner's approval, "REVIEWED" for one approved but not ready to
study yet, and "KNOWN" for one marked as known, which is no longer studied.

#### Scenario: Each card shows its own readiness

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four cards in the new state: hund ready to study, katze still waiting in review for the learner's approval, maus reviewed (approved, but not ready to study yet) and vogel marked as known
- **WHEN** the learner opens the Cards page of goethe-a1 and also chooses "KNOWN" in the "Readiness" filter
- **THEN** the row hund shows the Readiness "READY", the row katze "IN REVIEW", the row maus "REVIEWED" and the row vogel "KNOWN"

### Requirement: Readiness filter

The "Readiness" filter, named "Filter by readiness" for assistive technology, SHALL offer "DRAFT",
"READY", "IN REVIEW", "REVIEWED" and "KNOWN", in that order. Any number of them can be chosen at
once, each switched on or off on its own, and the table SHALL show the cards with any chosen
readiness. With none chosen, as with all five, it SHALL show the cards of every readiness.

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

### Requirement: Last review filter

The "Last review" filter, named "Filter by last review time" for assistive technology, SHALL offer
"All", "Today", "Last 3 days", "Last 7 days", "Last 30 days" and "Last 90 days". "Today" SHALL show
the cards last graded today; "Last N days" those last graded today or on one of the N days before.
"All" SHALL show cards whenever they were graded; every other choice leaves out cards that were
never graded.

#### Scenario: Filters cards by last review time

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the review state: recent-card, for the adverb "heute" translated as "today" (English), with 2 repetitions, last graded one minute ago, and old-card, for the adverb "gestern" translated as "yesterday" (English), with 4 repetitions, last graded 60 days ago
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Last review" filter shows "All" and the table has the rows recent-card and old-card
- **WHEN** the learner chooses "Today" in the "Last review" filter
- **THEN** the table has exactly one row, with ID "recent-card"

#### Scenario: Each period includes its earliest day

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding nine ready cards named after how many days ago they were last graded, tag-0, tag-3, tag-4, tag-7, tag-8, tag-30, tag-31, tag-90 and tag-91, and the ready card neu-karte that was never graded
- **WHEN** the learner opens the Cards page of goethe-a1 and chooses "Last 3 days" in the "Last review" filter
- **THEN** the table has exactly the rows tag-0 and tag-3
- **WHEN** the learner chooses "Last 7 days"
- **THEN** the table has exactly the rows tag-0, tag-3, tag-4 and tag-7
- **WHEN** the learner chooses "Last 30 days"
- **THEN** the table has exactly the rows tag-0, tag-3, tag-4, tag-7, tag-8 and tag-30
- **WHEN** the learner chooses "Last 90 days"
- **THEN** the table has every row except tag-91 and neu-karte
- **WHEN** the learner chooses "All"
- **THEN** the table has all ten rows, tag-91 and neu-karte included

### Requirement: Days of the last review filter

The "Last review" filter SHALL count days in the learner's time zone, each starting at the learner's
midnight. The "Last review" column counts them in UTC (see "Days counted for the last review"), so
around midnight a card that the filter counts as graded today can read "Yesterday" in the column.

#### Scenario: Today starts at the learner's midnight

- **GIVEN** a signed-in learner in the time zone Europe/Budapest with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards: fruh last graded today at 00:00 Budapest time, when it was still the day before in UTC, and spat last graded one minute earlier
- **WHEN** the learner opens the Cards page of goethe-a1 and chooses "Today" in the "Last review" filter
- **THEN** the table has exactly one row, with ID "fruh"

### Requirement: Review score filter

The "Review score" filter, named "Filter by review score" for assistive technology, SHALL offer
"All", "0% - 50%", "51% - 75%", "76% - 90%", "91% - 95%", "96% - 99%" and "100%". A band SHALL show
the cards whose "Score", as the table shows it, lies in it, both ends included. "All" SHALL show
cards with any score or none; a band leaves out cards that were never graded.

#### Scenario: Filters cards by review score

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the review state with 2 repetitions: high-score-card, for the adjective "gut" translated as "good" (English), graded Good yesterday and Easy today, and low-score-card, for the adjective "schlecht" translated as "bad" (English), graded Again yesterday and Again today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "Review score" filter shows "All" and the table has the rows high-score-card and low-score-card
- **WHEN** the learner chooses "100%" in the "Review score" filter
- **THEN** the table has exactly one row, with ID "high-score-card"

#### Scenario: Each band holds the scores within its ends

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding seven ready cards, each graded once a day, the latest time today: score-0 graded only Again, score-50 graded Good and then Again, score-75 graded Good, Again and then Good, score-83 graded Good, Good, Again and then Good, score-95 graded Again once, Good nine times and then Good, score-98 graded Again once, Good 24 times and then Good, and score-100 graded only Good; and the ready card neu-karte that was never graded
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the Scores of the seven graded cards are "0%", "50%", "75%", "83%", "95%", "98%" and "100%", as their IDs say, and that of neu-karte is empty
- **WHEN** the learner chooses "0% - 50%" in the "Review score" filter
- **THEN** the table has exactly the rows score-0 and score-50
- **WHEN** the learner chooses "51% - 75%"
- **THEN** the table has exactly one row, with ID "score-75"
- **WHEN** the learner chooses "76% - 90%"
- **THEN** the table has exactly one row, with ID "score-83"
- **WHEN** the learner chooses "91% - 95%"
- **THEN** the table has exactly one row, with ID "score-95"
- **WHEN** the learner chooses "96% - 99%"
- **THEN** the table has exactly one row, with ID "score-98"
- **WHEN** the learner chooses "100%"
- **THEN** the table has exactly one row, with ID "score-100"
- **WHEN** the learner chooses "All"
- **THEN** the table has all eight rows, neu-karte included

### Requirement: ID filter

The "ID" filter, named "Filter by ID" for assistive technology, SHALL be a text field. The table
SHALL show the cards whose identifier contains the typed text anywhere, ignoring upper and lower
case and taking every character literally. It SHALL follow the text as the learner types, at the
latest shortly after a pause, without a confirmation. Empty text, or only spaces, SHALL show every
card.

#### Scenario: Filters cards by ID

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the new state: abc-card, for the noun "Tisch" translated as "table" (English), and xyz-card, for the noun "Stuhl" translated as "chair" (English)
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the "ID" filter is empty and the table has 2 rows
- **WHEN** the learner types "xyz" in the "ID" filter
- **THEN** the table has exactly one row, with ID "xyz-card"
- **WHEN** the learner clears the "ID" filter
- **THEN** the table has the rows abc-card and xyz-card again

#### Scenario: Any part of the identifier matches in any case

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: Hund-kutya, wachhund-1 and katze-macska
- **WHEN** the learner opens the Cards page of goethe-a1 and types "HUND" in the "ID" filter
- **THEN** the table has exactly the rows Hund-kutya and wachhund-1

#### Scenario: Special characters are taken literally

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards: ckad_pod and ckad-pod
- **WHEN** the learner opens the Cards page of goethe-a1 and types "ckad_" in the "ID" filter
- **THEN** the table has exactly one row, with ID "ckad_pod"

#### Scenario: Only spaces filter nothing

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards hund and katze
- **WHEN** the learner opens the Cards page of goethe-a1 and types two spaces in the "ID" filter
- **THEN** the table has the rows hund and katze

### Requirement: Sorting by a column

Clicking the header "ID", "State", "Stability", "Reps", "Lapses", "Streak", "Last review" or "Score"
SHALL sort the table by that column in ascending order, a second click in descending order, and a
third click SHALL end the sorting. The table is sorted by one column at a time: clicking another
header sorts by that column alone, starting with ascending. The headers SHALL work with the keyboard
too. "Readiness" and the selection column SHALL NOT be sortable.

#### Scenario: Sorts cards by reviews count

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the review state: few-reviews from page 9, for the adjective "wenig" translated as "few" (English), with 1 repetition, and many-reviews from page 10, for the adjective "viel" translated as "many" (English), with 10 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has the rows few-reviews and many-reviews
- **WHEN** the learner clicks the header "Reps"
- **THEN** the rows are, from top to bottom, "few-reviews", "many-reviews"
- **WHEN** the learner clicks the header "Reps" again
- **THEN** the rows are, from top to bottom, "many-reviews", "few-reviews"

#### Scenario: The third click brings back the order by due date

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: hund due yesterday with 5 repetitions, katze due today with 9 repetitions and maus due tomorrow with 2 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "Reps"
- **THEN** the rows are, from top to bottom, "maus", "hund", "katze"
- **WHEN** the learner clicks the header "Reps" again
- **THEN** the rows are, from top to bottom, "katze", "hund", "maus"
- **WHEN** the learner clicks the header "Reps" a third time
- **THEN** the rows are, from top to bottom, "hund", "katze", "maus"

#### Scenario: Another header takes over the sorting

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards in the review state: hund with 5 repetitions and 1 lapse, katze with 9 repetitions and 0 lapses, and maus with 2 repetitions and 3 lapses
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "Reps" twice
- **THEN** the rows are, from top to bottom, "katze", "hund", "maus"
- **WHEN** the learner clicks the header "Lapses"
- **THEN** the rows are, from top to bottom, "katze", "hund", "maus", now by ascending lapses
- **WHEN** the learner clicks the header "Lapses" again
- **THEN** the rows are, from top to bottom, "maus", "hund", "katze"

#### Scenario: Sorting with the keyboard

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund, due yesterday with 5 repetitions, and katze, due today with 2 repetitions
- **WHEN** the learner moves the keyboard focus to the header "Reps" and presses Enter
- **THEN** the rows are, from top to bottom, "katze", "hund"

#### Scenario: Readiness cannot be sorted

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds three cards: hund, ready and due yesterday, katze, waiting in review and due today, and maus, ready and due tomorrow
- **WHEN** the learner clicks the header "Readiness"
- **THEN** the rows are still, from top to bottom, "hund", "katze", "maus"
- **AND** no header shows a sorting direction

### Requirement: What each column sorts by

"State" SHALL sort alphabetically by the text shown, so the states ascend as "LEARNING", "NEW",
"RELEARNING", "REVIEW". "Reps", "Lapses", "Streak" and "Score" SHALL sort by the number shown.
"Stability" SHALL sort by the exact stability, not the rounded days. "Last review" SHALL sort by the
exact moment of the latest grading, not the words shown: ascending starts with the card graded
longest ago. For "ID" see "Sorting by ID".

#### Scenario: Sorts cards by state

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards: new-state-card from page 9, for the noun "Anfang" translated as "beginning" (English), in the new state, and review-state-card from page 10, for the noun "Wiederholung" translated as "review" (English), in the review state with 3 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has the rows new-state-card and review-state-card
- **WHEN** the learner clicks the header "State"
- **THEN** the rows are, from top to bottom, "new-state-card", "review-state-card"
- **WHEN** the learner clicks the header "State" again
- **THEN** the rows are, from top to bottom, "review-state-card", "new-state-card"

#### Scenario: All four states sort alphabetically

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four ready cards: hund in the new state, katze in the learning state, maus in the review state and vogel in the relearning state
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "State"
- **THEN** the rows are, from top to bottom, "katze", "hund", "vogel", "maus", with the States "LEARNING", "NEW", "RELEARNING" and "REVIEW"

#### Scenario: Sorts cards by last review

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the review state: reviewed-recently from page 9, for the adjective "frisch" translated as "fresh" (English), with 2 repetitions, last graded just now, and reviewed-long-ago from page 10, for the verb "vergessen" translated as "to forget" (English), with 5 repetitions, last graded 30 days ago
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has the rows reviewed-recently and reviewed-long-ago
- **WHEN** the learner clicks the header "Last review"
- **THEN** the rows are, from top to bottom, "reviewed-long-ago", "reviewed-recently"
- **WHEN** the learner clicks the header "Last review" again
- **THEN** the rows are, from top to bottom, "reviewed-recently", "reviewed-long-ago"

#### Scenario: Cards graded on the same day sort by the moment

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards last graded on the same UTC day 5 days ago: hund at 15:00 UTC, due yesterday, and katze at 09:00 UTC, due today
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "Last review"
- **THEN** the rows are, from top to bottom, "katze", "hund", both with the Last review "5 days ago"

#### Scenario: Sorts cards by review score

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the review state with 2 repetitions: sort-high-score from page 9, for the adjective "stark" translated as "strong" (English), graded Easy yesterday and Easy today, and sort-low-score from page 10, for the adjective "schwach" translated as "weak" (English), graded Again yesterday and Again today
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has the rows sort-high-score and sort-low-score
- **WHEN** the learner clicks the header "Score"
- **THEN** the rows are, from top to bottom, "sort-low-score", "sort-high-score"
- **WHEN** the learner clicks the header "Score" again
- **THEN** the rows are, from top to bottom, "sort-high-score", "sort-low-score"

#### Scenario: Sorting by stability, lapses and streak

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards in the review state: maus due yesterday with a stability of 12.4 days, 10 lapses and one remembered grading, Good; hund due today with a stability of 12.1 days, 2 lapses and one remembered grading, Again; and katze due tomorrow with a stability of 3 days, 0 lapses and two remembered gradings, Good and Good
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "Stability"
- **THEN** the rows are, from top to bottom, "katze", "hund", "maus", with the Stability "3d", "12d" and "12d"
- **WHEN** the learner clicks the header "Lapses"
- **THEN** the rows are, from top to bottom, "katze", "hund", "maus", with the Lapses "0", "2" and "10"
- **WHEN** the learner clicks the header "Streak"
- **THEN** the rows are, from top to bottom, "hund", "maus", "katze", with the Streak "0", "1" and "2"

### Requirement: Sorting by ID

"ID" SHALL sort by when each card is next due, not by the identifier shown: ascending starts with the
card due earliest, descending with the card due latest.

#### Scenario: Sorting by ID orders the cards by due date

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: maus due yesterday, hund due today and katze due tomorrow
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "ID"
- **THEN** the rows are, from top to bottom, "maus", "hund", "katze"
- **AND** the header "ID" is marked as sorted ascending
- **WHEN** the learner clicks the header "ID" again
- **THEN** the rows are, from top to bottom, "katze", "hund", "maus"
- **AND** the header "ID" is marked as sorted descending

### Requirement: Cards without a value when sorting

When the table is sorted by "Streak", "Last review" or "Score", cards that were never graded, whose
cell is empty, SHALL come after all other cards in ascending order and before them in descending
order.

#### Scenario: Never graded cards come last ascending and first descending

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: neu-karte due yesterday and never graded, hund due today and graded once, Good, today, and katze due tomorrow and graded once, Again, 3 days ago
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "Score"
- **THEN** the rows are, from top to bottom, "katze", "hund", "neu-karte"
- **WHEN** the learner clicks the header "Score" again
- **THEN** the rows are, from top to bottom, "neu-karte", "hund", "katze"
- **WHEN** the learner clicks the header "Last review"
- **THEN** the rows are, from top to bottom, "katze", "hund", "neu-karte"
- **WHEN** the learner clicks the header "Last review" again
- **THEN** the rows are, from top to bottom, "neu-karte", "hund", "katze"
- **WHEN** the learner clicks the header "Streak"
- **THEN** the rows are, from top to bottom, "katze", "hund", "neu-karte"
- **WHEN** the learner clicks the header "Streak" again
- **THEN** the rows are, from top to bottom, "neu-karte", "hund", "katze"

### Requirement: Cards with equal values when sorting

Cards with the same value in the sorted column SHALL keep the order they have in the table that is
not sorted (see "Order of the cards"), in ascending and in descending order alike.

#### Scenario: Equal repetitions keep the order by due date

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: katze due yesterday with 3 repetitions, hund due today with 3 repetitions and maus due tomorrow with 1 repetition
- **WHEN** the learner opens the Cards page of goethe-a1 and clicks the header "Reps"
- **THEN** the rows are, from top to bottom, "maus", "katze", "hund"
- **WHEN** the learner clicks the header "Reps" again
- **THEN** the rows are, from top to bottom, "katze", "hund", "maus"

### Requirement: The sorted column is marked

The header of the column the table is sorted by SHALL show whether it is sorted ascending or
descending, visibly and for assistive technology. No other header SHALL show a direction, and none
does while the table is not sorted. The explanations of the headers stay available (see
"Explanations of the column headers").

#### Scenario: The header shows the direction

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund and katze
- **THEN** no header shows a sorting direction
- **WHEN** the learner clicks the header "Reps"
- **THEN** the header "Reps" is marked as sorted ascending and no other header shows a direction
- **AND** pointing at the header "Reps" still shows "Total number of successful reviews for this card."
- **WHEN** the learner clicks the header "Reps" again
- **THEN** the header "Reps" is marked as sorted descending
- **WHEN** the learner clicks the header "Score"
- **THEN** the header "Score" is marked as sorted ascending and "Reps" shows no direction

### Requirement: Sorting together with filters and selection

Sorting SHALL order every card that matches the filters, including those not scrolled into the table
yet. Changing a filter or completing drafts SHALL keep the sorting. Sorting SHALL change neither the
filters nor the selection.

#### Scenario: Sorting covers every card of a large source

- **GIVEN** a signed-in learner with the JSON source "Big Deck" (identifier big-deck) holding 250 ready cards, big-001 to big-250, where big-001 is due first and big-250 last, and each has as many repetitions as its number, from 1 to 250
- **WHEN** the learner opens the Cards page of big-deck and, without scrolling, clicks the header "Reps" twice
- **THEN** the first row is "big-250" with the Reps "250", followed by "big-249"
- **WHEN** the learner scrolls to the end of the table
- **THEN** the last row is "big-001"

#### Scenario: Changing a filter keeps the sorting

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding three ready cards: haus-1 due yesterday with 2 repetitions, baum-1 due today with 9 repetitions and haus-2 due tomorrow with 5 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the header "Reps" twice and types "haus" in the "ID" filter
- **THEN** the rows are, from top to bottom, "haus-2", "haus-1"
- **AND** the header "Reps" is still marked as sorted descending
- **WHEN** the learner clicks the header "Lapses"
- **THEN** the "ID" filter still shows "haus" and the table has exactly the rows haus-1 and haus-2

#### Scenario: Sorting keeps the selection

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund, due yesterday with 5 repetitions, and katze, due today with 2 repetitions
- **WHEN** the learner clicks the checkbox of the row hund and then the header "Reps"
- **THEN** the rows are, from top to bottom, "katze", "hund"
- **AND** the checkbox of the row hund is checked and the checkbox of the row katze is not
- **AND** the header checkbox "Select all 2 cards" is partly checked

#### Scenario: Completing drafts keeps the sorting

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), which holds the draft simple cards ckad-a due yesterday, ckad-b due today and ckad-c due tomorrow
- **WHEN** the learner clicks the header "ID" twice
- **THEN** the rows are, from top to bottom, "ckad-c", "ckad-b", "ckad-a"
- **WHEN** the learner clicks the checkbox of the row ckad-b and clicks "Complete 1 cards"
- **THEN** the message "1 card(s) completed" is shown
- **AND** the rows are, from top to bottom, "ckad-c", "ckad-a"

### Requirement: Sorting starts afresh

Whenever the Cards page is opened, reloaded or returned to from another page, the table SHALL NOT be
sorted by a column.

#### Scenario: A reload ends the sorting

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund, due yesterday with 5 repetitions, and katze, due today with 2 repetitions
- **WHEN** the learner clicks the header "Reps"
- **THEN** the rows are, from top to bottom, "katze", "hund"
- **WHEN** the learner reloads the page
- **THEN** the rows are, from top to bottom, "hund", "katze" and no header shows a sorting direction

#### Scenario: Coming back from a card ends the sorting

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund, due yesterday with 5 repetitions, and katze, due today with 2 repetitions
- **WHEN** the learner clicks the header "Reps", clicks the row katze and, on its Edit Card page, goes back in the browser
- **THEN** the rows are, from top to bottom, "hund", "katze" and no header shows a sorting direction
