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

Opened by its plain address, or by an address naming a view that does not exist (see "Views of the
Cards page"), the Cards page SHALL start with "READY", "IN REVIEW" and "REVIEWED" chosen in the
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

#### Scenario: An unknown view is the default view

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1 by the address of its flagged view, with the name of the view changed to "nonsense"
- **THEN** in the "Readiness" filter exactly "READY", "IN REVIEW" and "REVIEWED" are chosen
- **AND** the "Cards" table has exactly one row, with ID "ready-card"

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
between the views of the Cards page (see "Views of the Cards page"), SHALL clear the selection,
so the selection only ever holds cards that match the filters.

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

#### Scenario: Leaving the flagged view clears the selection

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund, flagged, who opened first the Cards page of goethe-a1 by its plain address and then its flagged view
- **WHEN** the learner clicks the checkbox of the row hund
- **THEN** 1 card is selected
- **WHEN** the learner goes back in the browser to the default view
- **THEN** the table has the row hund and no card is selected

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

"Complete N cards" SHALL complete every selected draft, showing its progress (see `draft-completion`,
also for other card types). A simple draft SHALL become ready to study at once, with its
front, back, topic, category, learning state, repetitions and due date unchanged. Afterwards the page
SHALL report "N card(s) completed" (those actually completed), clear the selection and refresh the
table, so completed cards leave the draft view, appear in the default view and count on the JSON page.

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

#### Scenario: Drafts of several card types are completed together

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification, and the source "Goethe A1" (identifier goethe-a1, card types Simple and Speech) holding two drafts: the simple card pod with the front "What is a Pod?" and the back "The smallest deployable unit.", and the sentence card tag for "Guten Tag!" translated as "Jó napot!" (Hungarian) and "Good day!" (English)
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **THEN** the message "2 card(s) completed" is shown and the draft view has no rows
- **WHEN** the learner opens the Cards page of goethe-a1 by its plain address
- **THEN** the row pod shows the Readiness "READY" and the row tag "IN REVIEW"

### Requirement: Cards that cannot be completed

A draft that cannot be completed (for example because it was deleted meanwhile or the request
failed) SHALL stay a draft with its content unchanged, and SHALL NOT be counted in the report; the
other selected drafts are still completed. The learner is told why (see `draft-completion`). When no
card could be completed, no "card(s) completed" message SHALL be shown. In every case the selection is
cleared and the table refreshed afterwards.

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

Whenever the Cards page is opened, reloaded or returned to from another page, "State", "Last review"
and "Review score" SHALL start at "All", "ID" SHALL start empty, and "Readiness" SHALL start at the
choice of the view (see "Default view", "Draft view", "Flagged view", "Suggested known view" and, for
the unhealthy view, `card-health`).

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

#### Scenario: A reload resets the filters of the flagged view

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two flagged cards: hund ready to study and vogel marked as known
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1 and chooses "KNOWN" in the "Readiness" filter
- **THEN** the table has exactly one row, with ID "vogel"
- **WHEN** the learner reloads the page
- **THEN** nothing is chosen in the "Readiness" filter and the table has the rows hund and vogel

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

### Requirement: Actions for the selected cards

While at least one card is selected, the Cards page SHALL offer "Delete N", where N is the number of
selected cards. When no selected card is a draft, it SHALL also offer, after it and in this order,
"Delete audio N", "Mark N as known" and "Move N to draft", whether or not the cards have audio. When
any selected card is a draft, it SHALL offer only "Delete N" and the completion button (see "Complete
draft cards button"). With nothing selected none of them is shown.

#### Scenario: Ready cards offer delete, known and draft

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund and katze
- **THEN** no "Delete", "Delete audio", "Mark as known" or "Move to draft" button is shown
- **WHEN** the learner clicks the header checkbox "Select all 2 cards"
- **THEN** the buttons "Delete 2", "Delete audio 2", "Mark 2 as known" and "Move 2 to draft" are shown, in this order
- **AND** no "Complete draft cards" button is shown
- **WHEN** the learner clicks the checkbox of the row hund
- **THEN** the buttons read "Delete 1", "Delete audio 1", "Mark 1 as known" and "Move 1 to draft"

#### Scenario: Draft cards hide the known and draft actions

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the draft vocabulary card draft-action-card from page 9, for the noun "Entwurf" translated as "draft" (English)
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "draft-action-card"
- **WHEN** the learner clicks the checkbox of the row draft-action-card
- **THEN** the buttons "Delete 1" and "Complete draft cards" are shown
- **AND** no "Delete audio 1", no "Mark 1 as known" and no "Move 1 to draft" button is shown

#### Scenario: Complete button visible for draft cards outside the draft view

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two vocabulary cards from page 9: the draft draft-in-mixed, for the noun "Entwurf" translated as "draft" (English), and ready-in-mixed, for the adjective "fertig" translated as "ready" (English), ready to study
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "ready-in-mixed"
- **WHEN** the learner also chooses "DRAFT" in the "Readiness" filter
- **THEN** the table has the rows draft-in-mixed and ready-in-mixed
- **WHEN** the learner clicks the checkbox of the row draft-in-mixed
- **THEN** the "Complete draft cards" button is shown
- **AND** no "Delete audio 1" and no "Mark 1 as known" button is shown

#### Scenario: One draft in the selection limits the actions

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the draft card entwurf and the ready card hund, with "DRAFT" also chosen in the "Readiness" filter
- **WHEN** the learner clicks the checkboxes of the rows entwurf and hund
- **THEN** the buttons "Delete 2" and "Complete 2 cards" are shown
- **AND** no "Delete audio 2", no "Mark 2 as known" and no "Move 2 to draft" button is shown
- **WHEN** the learner clicks the checkbox of the row entwurf again
- **THEN** the buttons "Delete 1", "Delete audio 1", "Mark 1 as known" and "Move 1 to draft" are shown and no "Complete draft cards" button

### Requirement: Actions stay within reach

The buttons for the selected cards, completion included, SHALL stay visible on the screen wherever
the learner has scrolled in the table. On a phone-sized screen they SHALL all fit the screen width.

#### Scenario: Actions are visible at the end of a large source

- **GIVEN** a signed-in learner with the JSON source "Big Deck" (identifier big-deck) holding 250 ready cards, big-001 to big-250, where big-001 is due first and big-250 last
- **WHEN** the learner opens the Cards page of big-deck, scrolls to the end of the table and clicks the checkbox of the row big-250
- **THEN** the buttons "Delete 1", "Delete audio 1", "Mark 1 as known" and "Move 1 to draft" are visible on the screen without scrolling back

#### Scenario: Actions on a phone-sized screen

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund
- **WHEN** the learner opens the Cards page of goethe-a1 on a screen 390 pixels wide and clicks the checkbox of the row hund
- **THEN** the buttons "Delete 1", "Delete audio 1", "Mark 1 as known" and "Move 1 to draft" are all within the screen width
- **AND** the page does not scroll sideways

### Requirement: Deleting the selected cards

"Delete N" SHALL ask in a dialog titled "Confirmation": "Are you sure you want to delete N
card(s)?", with the buttons "No" and "Yes". "Yes" SHALL delete the selected cards for good, with
their learning progress, all their remembered gradings and their place in today's study session, and
show "N card(s) deleted". "No", or closing the dialog without an answer, SHALL change nothing and
keep the selection.

#### Scenario: Deletes selected cards with confirmation

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding three ready vocabulary cards from page 9: delete-card-1, for the verb "löschen" translated as "to delete" (English), delete-card-2, for the verb "entfernen" translated as "to remove" (English), and keep-card, for the verb "behalten" translated as "to keep" (English)
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the checkboxes of the rows delete-card-1 and delete-card-2 and clicks "Delete 2"
- **THEN** a dialog titled "Confirmation" is shown with the text "Are you sure you want to delete 2 card(s)?"
- **WHEN** the learner clicks "Yes"
- **THEN** the message "2 card(s) deleted" is shown
- **AND** the table has exactly one row, with ID "keep-card"
- **AND** the cards delete-card-1 and delete-card-2 no longer exist

#### Scenario: Cancels card deletion on dialog dismissal

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card cancel-delete-card from page 9, for the verb "abbrechen" translated as "to cancel" (English)
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the checkbox of the row cancel-delete-card and clicks "Delete 1"
- **THEN** a dialog titled "Confirmation" is shown with the text "Are you sure you want to delete 1 card(s)?"
- **WHEN** the learner clicks "No"
- **THEN** the dialog closes and the table still has the row cancel-delete-card, still selected
- **AND** the card cancel-delete-card still exists
- **WHEN** the learner clicks "Delete 1" again and presses Escape
- **THEN** the dialog closes and the card cancel-delete-card still exists

#### Scenario: Deleting graded cards forgets their gradings

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards in the review state: hund, graded Good by the learner yesterday and Again by the learning partner "Alice" today, and katze, graded Good once, today
- **WHEN** the learner opens the Cards page of goethe-a1, selects hund, clicks "Delete 1" and then "Yes"
- **THEN** the message "1 card(s) deleted" is shown
- **AND** the card hund no longer exists and no grading of it is remembered
- **AND** the grading of katze is still remembered

#### Scenario: Deleting drafts

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), which holds the draft simple cards ckad-pod and ckad-service
- **WHEN** the learner clicks the header checkbox "Select all 2 cards", clicks "Delete 2" and then "Yes"
- **THEN** the message "2 card(s) deleted" is shown
- **AND** the table has no rows and the source ckad-prep holds no cards

### Requirement: Marking the selected cards as known

"Mark N as known" SHALL at once, without a confirmation, make every selected card known and show "N
card(s) marked as known". It SHALL work for cards that are ready, in review, reviewed or already
known. Known cards are no longer studied or counted as due. Their content, flag, learning state,
schedule and remembered gradings SHALL stay unchanged.

#### Scenario: Marks selected cards as known

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card mark-known-card from page 9, for the verb "markieren" translated as "to mark" (English)
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the checkbox of the row mark-known-card and clicks "Mark 1 as known"
- **THEN** no confirmation is asked and the message "1 card(s) marked as known" is shown
- **AND** the table no longer has the row mark-known-card
- **WHEN** the learner also chooses "KNOWN" in the "Readiness" filter
- **THEN** the row mark-known-card shows the Readiness "KNOWN"

#### Scenario: Known cards keep their learning progress

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund in the review state with a stability of 12.4 days, 5 repetitions and 1 lapse, graded Good yesterday and Good today
- **WHEN** the learner opens the Cards page of goethe-a1, also chooses "KNOWN" in the "Readiness" filter, selects hund and clicks "Mark 1 as known"
- **THEN** the row hund shows the Readiness "KNOWN", the State "REVIEW", the Stability "12d", the Reps "5", the Lapses "1", the Streak "2", the Last review "Today" and the Score "100%"

#### Scenario: Cards that are not ready can be marked as known too

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds three cards: hund ready to study, katze waiting in review and maus reviewed
- **WHEN** the learner clicks the header checkbox "Select all 3 cards" and clicks "Mark 3 as known"
- **THEN** the message "3 card(s) marked as known" is shown and the table has no rows
- **AND** hund, katze and maus are all known

### Requirement: Moving the selected cards back to draft

"Move N to draft" SHALL ask in a dialog titled "Confirmation": "Are you sure you want to move N
card(s) back to draft?", with the buttons "No" and "Yes". "Yes" SHALL turn every selected card,
known ones included, into a draft (see "What moving back to draft resets") and show "N card(s) moved
to draft". "No", or closing the dialog without an answer, SHALL change nothing and keep the
selection.

#### Scenario: Moves selected ready cards back to draft and resets their progress

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card move-draft-card from page 9, for the adverb "zurück" translated as "back" (English), in the review state with a stability of 30.5 days, a difficulty of 4.2, 5 repetitions and 1 lapse, last graded just now, with one remembered grading, Good
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the checkbox of the row move-draft-card and clicks "Move 1 to draft"
- **THEN** a dialog titled "Confirmation" is shown with the text "Are you sure you want to move 1 card(s) back to draft?"
- **WHEN** the learner clicks "Yes"
- **THEN** the message "1 card(s) moved to draft" is shown and the table no longer has the row move-draft-card
- **AND** move-draft-card is a draft in the new state with 0 repetitions, 0 lapses, a stability of 0, a difficulty of 0 and no last review
- **AND** no grading of move-draft-card is remembered

#### Scenario: Declining keeps the card as it is

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready card hund in the review state with 5 repetitions, graded Good once, today
- **WHEN** the learner clicks the checkbox of the row hund, clicks "Move 1 to draft" and then "No"
- **THEN** the dialog closes and the row hund is still selected, with the Readiness "READY", the State "REVIEW" and the Reps "5"
- **AND** the grading of hund is still remembered

#### Scenario: A known card can be moved back to draft

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the known card vogel, with "KNOWN" also chosen in the "Readiness" filter
- **WHEN** the learner clicks the checkbox of the row vogel, clicks "Move 1 to draft" and then "Yes"
- **THEN** the message "1 card(s) moved to draft" is shown
- **AND** the draft view of the Cards page of goethe-a1 has the row vogel with the Readiness "DRAFT"

### Requirement: What moving back to draft resets

A card moved back to draft SHALL be as if it had never been studied: in the new learning state, with
no stability, difficulty, elapsed or scheduled days, at the first learning step, with 0 repetitions
and 0 lapses, no last review, and due at the moment of the move. All its remembered gradings,
learning partners' included, SHALL be forgotten. Its content and its flag SHALL stay unchanged.

#### Scenario: The draft keeps its content and can be completed again

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", flagged, in the review state with 4 repetitions, due in 20 days, graded Good by the learner 3 days ago and Good by the learning partner "Alice" yesterday
- **WHEN** the learner moves ckad-pod back to draft on the Cards page of ckad-prep, confirming with "Yes", and opens the draft view
- **THEN** the row ckad-pod shows the Readiness "DRAFT", the State "NEW", the Stability "0d", the Reps "0" and the Lapses "0", and its "Streak", "Last review" and "Score" are empty
- **AND** ckad-pod still has the front "What is a Pod?" and the back "The smallest deployable unit.", is still flagged and is due no later than now
- **WHEN** the learner clicks the checkbox of the row ckad-pod and clicks "Complete 1 cards"
- **THEN** ckad-pod is ready to study and the home page counts it as 1 "New" card of "CKAD Prep"

### Requirement: The Cards page after an action

After the selected cards or their audio were deleted, or the cards were marked as known or moved to
draft, the selection SHALL be cleared and the table and the header checkbox's count refreshed without
reloading the page, with the filters and the sorting kept.

#### Scenario: Filters and sorting stay after an action

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four ready cards: haus-1 due yesterday with 2 repetitions, haus-2 due today with 5 repetitions, haus-3 due tomorrow with 9 repetitions and baum-1 due today with 7 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1, types "haus" in the "ID" filter, clicks the header "Reps" twice, selects haus-2 and clicks "Mark 1 as known"
- **THEN** the message "1 card(s) marked as known" is shown
- **AND** the rows are, from top to bottom, "haus-3", "haus-1"
- **AND** the "ID" filter still shows "haus" and the header "Reps" is still marked as sorted descending
- **AND** the header checkbox reads "Select all 2 cards" and is unchecked, and no "Delete" button is shown

#### Scenario: Cards stay in the table after deleting their audio

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding three ready vocabulary cards with audio: haus-1 for "Haus", due yesterday with 2 repetitions, haus-2 for "Hausboot", due today with 5 repetitions, and baum-1 for "Baum", due today with 7 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1, types "haus" in the "ID" filter, clicks the header "Reps" twice, clicks the header checkbox "Select all 2 cards", clicks "Delete audio 2" and then "Yes"
- **THEN** the message "Audio deleted for 2 card(s)" is shown
- **AND** the rows are still, from top to bottom, "haus-2", "haus-1", and neither is selected
- **AND** the "ID" filter still shows "haus" and the header "Reps" is still marked as sorted descending
- **AND** no "Delete audio" button is shown
- **AND** baum-1 still has its audio

### Requirement: Cards taken out of study

Cards that were deleted, marked as known or moved to draft SHALL no longer be counted on the home
page and SHALL no longer be shown in a study session, also one already started today.

#### Scenario: The home page no longer counts the cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding four ready simple cards in the new state, due yesterday: hund, katze, maus and vogel
- **WHEN** the learner, on the Cards page of goethe-a1, deletes hund, marks katze as known and moves maus to draft, and then follows the "Learn language" link
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"

#### Scenario: A session already started passes over the cards

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding four ready simple cards in the new state: ckad-a with the front "What is a Pod?", due four hours ago, ckad-b with the front "What is a Service?", due three hours ago, ckad-c with the front "What is a Node?", due two hours ago, and ckad-d with the front "What is a Volume?", due one hour ago
- **AND** the learner has started a study session of ckad-prep today and graded no card
- **WHEN** the learner, on the Cards page of ckad-prep, deletes ckad-a, marks ckad-b as known and moves ckad-c to draft, and then opens the study page of ckad-prep and presses "Continue study session"
- **THEN** the flashcard shows "What is a Volume?"

### Requirement: Failed actions on the selected cards

Each action SHALL change all the selected cards or, when it fails, none. When it fails, the app
SHALL show its notification beginning with "An error occurred." (see `app-shell`) and no success
message, and SHALL keep the selection. A selected card that was deleted meanwhile SHALL NOT make an
action fail: the other cards are changed, and the message still counts every card that was selected.

#### Scenario: A failed action changes nothing

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund and katze, both selected
- **WHEN** the learner clicks "Delete 2" and then "Yes", and deleting fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no "card(s) deleted" message is shown
- **AND** hund and katze still exist, are still in the table and are still selected
- **WHEN** the learner clicks "Mark 2 as known" and that fails with the reason "Service unavailable"
- **THEN** no "card(s) marked as known" message is shown, and hund and katze are still ready to study and still selected
- **WHEN** the learner clicks "Move 2 to draft" and then "Yes", and that fails with the reason "Service unavailable"
- **THEN** no "card(s) moved to draft" message is shown, and hund and katze are still ready to study and still selected

#### Scenario: A card deleted meanwhile does not stop the others

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), who has selected the ready cards hund and katze, and katze is deleted in another browser tab
- **WHEN** the learner clicks "Mark 2 as known"
- **THEN** the message "2 card(s) marked as known" is shown and no "An error occurred." notification
- **AND** hund is known and katze still does not exist

#### Scenario: Deleting audio fails

- **GIVEN** a signed-in learner on the Cards page of the source "Goethe A1" (identifier goethe-a1), which holds the ready vocabulary cards haus for "Haus" and hund for "Hund", both with audio and both selected
- **WHEN** the learner clicks "Delete audio 2" and then "Yes", and deleting the audio fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no "Audio deleted for" message is shown
- **AND** haus and hund still have the same audio as before and are still selected

#### Scenario: Deleting audio when a card was deleted meanwhile

- **GIVEN** a signed-in learner on the Cards page of the source "Goethe A1" (identifier goethe-a1), who has selected the ready vocabulary cards haus for "Haus" and hund for "Hund", both with audio, and hund is deleted in another browser tab
- **WHEN** the learner clicks "Delete audio 2" and then "Yes"
- **THEN** the message "Audio deleted for 2 card(s)" is shown and no "An error occurred." notification
- **AND** haus has no audio, and hund still does not exist

### Requirement: Who may change the selected cards

Deleting cards, deleting their audio, marking them as known and moving them to draft SHALL require a
signed-in learner allowed to create decks; anyone else is refused as forbidden and the cards stay
unchanged, with their audio.

#### Scenario: Changing cards requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund in the review state with 3 repetitions, graded Good once
- **WHEN** a request from the app's own site asks to delete hund
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to mark hund as known
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to move hund to draft
- **THEN** the request is refused as forbidden
- **AND** hund is still ready to study in the review state with 3 repetitions, and its grading is still remembered

#### Scenario: Deleting audio requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card haus for "Haus" with audio
- **WHEN** a request from the app's own site asks to delete the audio of haus
- **THEN** the request is refused as forbidden
- **AND** haus still has its audio for "Haus"

### Requirement: Views of the Cards page

The Cards page SHALL have five views: the default view, the draft view, the flagged view, the
suggested known view and the unhealthy view (see `card-health`). Each SHALL have its own address, so
it can be opened directly, linked, bookmarked and reloaded and stays that view. One view is shown at
a time.

#### Scenario: Quick filter draft shows only draft cards

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two vocabulary cards from page 9: the draft draft-card, for the noun "Haus" translated as "house" (English), and ready-card, for the feminine noun "Katze" translated as "macska" (Hungarian), "cat" (English) and "Chatz" (Swiss German), ready to study
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1 by its address
- **THEN** the "Cards" table has exactly one row, with ID "draft-card" and Readiness "DRAFT"

#### Scenario: Quick filter persists on page reload

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card flagged-reload from page 9, for the masculine noun "Hund" translated as "kutya" (Hungarian), "dog" (English) and "Hund" (Swiss German), flagged, and the ready vocabulary card katze-macska, not flagged
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1 by its address and reloads the page
- **THEN** the page's address is still that of the flagged view
- **AND** the "Cards" table has exactly one row, with ID "flagged-reload"

#### Scenario: The suggested known view survives a reload

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards: hund in the review state with a stability of 50 days, 8 repetitions and 0 lapses, and katze in the new state
- **WHEN** the learner opens the suggested known view of the Cards page of goethe-a1 by its address and reloads the page
- **THEN** the page's address is still that of the suggested known view
- **AND** the "Cards" table has exactly one row, with ID "hund"

### Requirement: Flagged view

The flagged view SHALL list only the source's flagged cards. It SHALL start with nothing chosen in
the "Readiness" filter, so flagged cards of every readiness are listed, drafts and known cards
included. With no flagged card the table SHALL show its headers and no rows.

#### Scenario: Quick filter flagged shows only flagged cards

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards from page 9: flagged-card, for the masculine noun "Hund" translated as "kutya" (Hungarian), "dog" (English) and "Hund" (Swiss German), flagged, and normal-card, for the feminine noun "Katze" translated as "macska" (Hungarian), "cat" (English) and "Chatz" (Swiss German), not flagged
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1 by its address
- **THEN** the "Cards" table has exactly one row, with ID "flagged-card"

#### Scenario: Flagged cards of every readiness and of this source only

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1), holding five flagged cards, entwurf a draft, hund ready to study, katze waiting in review, maus reviewed and vogel marked as known, and "Goethe A2" (identifier goethe-a2), holding the flagged ready card baum
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1
- **THEN** nothing is chosen in the "Readiness" filter
- **AND** the table has exactly the rows entwurf, hund, katze, maus and vogel

#### Scenario: No flagged card

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding only the ready card hund, not flagged
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1
- **THEN** the "Cards" table shows its headers and no rows
- **AND** the header checkbox reads "Select all 0 cards" and is unchecked

### Requirement: The flagged view follows the flags

Each time it is shown, the flagged view SHALL list the cards that are flagged at that moment.
Marking cards as known or moving them to draft keeps their flag, so they SHALL stay in the view.

#### Scenario: Removing the flag takes a card out of the view

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card hund-kutya, for the noun "Hund", flagged
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1, clicks the row hund-kutya, clicks "Remove flag" on its Edit Card page, sees "Flag removed successfully" and goes back in the browser
- **THEN** the flagged view of goethe-a1 is shown and its table has no rows

#### Scenario: Known and draft cards stay in the flagged view

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards hund and katze, both flagged
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1, clicks the checkbox of the row hund and clicks "Mark 1 as known"
- **THEN** the message "1 card(s) marked as known" is shown
- **AND** the table still has the rows hund, with the Readiness "KNOWN", and katze
- **WHEN** the learner clicks the checkbox of the row katze, clicks "Move 1 to draft" and then "Yes"
- **THEN** the message "1 card(s) moved to draft" is shown
- **AND** the table still has the rows hund and katze, katze with the Readiness "DRAFT"

### Requirement: Cards suggested as known

A card SHALL be suggested as known when all of these hold: it is ready to study, it is in the review
state, its stability is 30 days or more, it has 5 or more repetitions, and it has at most 1 lapse.
The exact stability counts, not the rounded days the table shows. The card's type, flag, due date
and score make no difference.

#### Scenario: Quick filter suggested known shows only cards meeting criteria

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards from page 9: suggested-known-card, for the masculine noun "Hund" translated as "kutya" (Hungarian), "dog" (English) and "Hund" (Swiss German), in the review state with a stability of 50 days, 8 repetitions and 0 lapses, and not-suggested-card, for the feminine noun "Katze" translated as "macska" (Hungarian), "cat" (English) and "Chatz" (Swiss German), in the learning state with a stability of 2 days, 1 repetition and 0 lapses
- **WHEN** the learner opens the suggested known view of the Cards page of goethe-a1 by its address
- **THEN** the "Cards" table has exactly one row, with ID "suggested-known-card"

#### Scenario: Every condition has to be met

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding six ready cards: grenze in the review state with a stability of 30 days, 5 repetitions and 1 lapse; and five cards that each differ from grenze in one thing: stabil with a stability of 29.9 days, wenig with 4 repetitions, vergessen with 2 lapses, lernend in the learning state and wieder in the relearning state
- **WHEN** the learner opens the suggested known view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "grenze"
- **WHEN** the learner opens the Cards page of goethe-a1 by its plain address
- **THEN** the row stabil shows the Stability "30d", like the row grenze

#### Scenario: Only cards ready to study are suggested

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding five cards in the review state with a stability of 50 days, 8 repetitions and 0 lapses: entwurf a draft, hund ready to study, katze waiting in review, maus reviewed and vogel marked as known
- **WHEN** the learner opens the suggested known view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "hund"

### Requirement: Suggested known view

The suggested known view SHALL list only the source's cards that are suggested as known at that
moment. It SHALL start with nothing chosen in the "Readiness" filter. With no suggested card the
table SHALL show its headers and no rows.

#### Scenario: Marking suggested cards as known empties the view

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready cards hund and katze, both in the review state with a stability of 50 days, 8 repetitions and 0 lapses, and the ready card maus in the new state
- **WHEN** the learner opens the suggested known view of the Cards page of goethe-a1
- **THEN** nothing is chosen in the "Readiness" filter and the table has exactly the rows hund and katze
- **WHEN** the learner clicks the header checkbox "Select all 2 cards" and clicks "Mark 2 as known"
- **THEN** the message "2 card(s) marked as known" is shown
- **AND** the table shows its headers and no rows

### Requirement: Filters in the flagged and the suggested known view

The filters, the sorting, the selection and the actions for the selected cards SHALL work in the
flagged and the suggested known view as in the default view, but only ever within the cards of the
view. After an action the page SHALL stay in its view.

#### Scenario: Filters narrow down the flagged cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four cards: haus-1 (ready, flagged, 2 repetitions), haus-2 (known, flagged, 5 repetitions), baum-1 (ready, flagged, 9 repetitions) and haus-3 (ready, not flagged, 7 repetitions)
- **WHEN** the learner opens the flagged view of the Cards page of goethe-a1, types "haus" in the "ID" filter and clicks the header "Reps" twice
- **THEN** the rows are, from top to bottom, "haus-2", "haus-1"
- **AND** the header checkbox reads "Select all 2 cards"
- **WHEN** the learner chooses "READY" in the "Readiness" filter
- **THEN** the table has exactly one row, with ID "haus-1"

#### Scenario: Filters narrow down the suggested cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the cards hund and katze, both ready, and vogel, marked as known, all three in the review state with a stability of 50 days, 8 repetitions and 0 lapses
- **WHEN** the learner opens the suggested known view of the Cards page of goethe-a1 and types "hund" in the "ID" filter
- **THEN** the table has exactly one row, with ID "hund"
- **WHEN** the learner clears the "ID" filter and chooses "KNOWN" in the "Readiness" filter
- **THEN** the table has no rows

### Requirement: Marking suggested words as known offered after a session

When the source has cards suggested as known, the "All caught up!" page (see `card-study`) SHALL
show, below its texts and above the session statistics, a button "Mark N words as known", where N is
their number ("Mark 1 word as known" for one). Cards of every type count as words, whether or not
they were in the session. Without such cards, while a card is shown, and on the "Ready to study?"
and "Welcome back!" pages it SHALL NOT be shown.

#### Scenario: Only this source's suggested cards are counted

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding no card due today and one ready simple card, ckad-pod, in the review state with a stability of 50 days, 8 repetitions and 0 lapses, due in 2 days
- **AND** the JSON source "Goethe A1" (identifier goethe-a1) holding two ready cards with the same learning progress, also due in 2 days
- **WHEN** the learner opens the study page of ckad-prep
- **THEN** the heading "Ready to study?" is shown and no button "Mark 1 word as known"
- **WHEN** the learner presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** the button "Mark 1 word as known" is shown below "Great job keeping up with your studies! 🎉" and above the region "Session statistics"
- **WHEN** the learner reloads the page
- **THEN** the heading "Welcome back!" is shown and no button "Mark 1 word as known"

#### Scenario: No button without suggested cards

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod in the review state with a stability of 20 days, 8 repetitions and 0 lapses, due in 5 days
- **WHEN** the learner starts a study session of ckad-prep
- **THEN** the text "All caught up!" is shown
- **AND** no button to mark words as known is shown

### Requirement: The suggestions include the session just finished

The number of suggested cards SHALL take every grading of the session into account, the last one
included.

#### Scenario: Gradings of the session change the suggestions

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding two ready simple cards in the review state, both with a stability of 40 days and a difficulty of 5, last graded 40 days ago: ckad-node with the front "What is a Node?", 8 repetitions and 1 lapse, due two hours ago, and ckad-pod with the front "What is a Pod?", 4 repetitions and 0 lapses, due one hour ago
- **WHEN** the learner starts a study session of ckad-prep, reveals "What is a Node?" and presses "Incorrect", then reveals "What is a Pod?" and presses "Correct", and then reveals "What is a Node?" again and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the button "Mark 1 word as known" is shown, for ckad-pod, which now has 5 repetitions, and not for ckad-node, which now has 2 lapses

### Requirement: Marking all suggested words as known

Pressing "Mark N words as known" SHALL at once, without a confirmation, make every card of the
source that is suggested at that moment known, with the same effect as "Marking the selected cards
as known". The app SHALL then show "N words marked as known" ("1 word marked as known" for one) with
the number of cards marked, and the button SHALL disappear while the rest of the page stays. While
the marking runs the button SHALL be disabled.

#### Scenario: Celebration marks all suggested words as known

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding three ready vocabulary cards: celebration-completion-card from page 51, for the verb "lernen" translated as "tanulni" (Hungarian), "to learn" (English) and "lerne" (Swiss German), in the new state, due now; and from page 52 known-suggestion-hund, for the noun "Hund" translated as "kutya" (Hungarian), and known-suggestion-katze, for the noun "Katze" translated as "macska" (Hungarian), both in the review state with a stability of 50 days, 8 repetitions and 0 lapses, due in 2 days
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", clicks the heading "tanulni" and presses "Correct"
- **AND** the card is shown again, and the learner clicks the heading "tanulni" and presses "Correct" again
- **THEN** the button "Mark 2 words as known" is shown
- **WHEN** the learner presses "Mark 2 words as known"
- **THEN** no confirmation is asked and the message "2 words marked as known" is shown
- **AND** the button is no longer shown, and the text "All caught up!" and the region "Session statistics" still are
- **AND** known-suggestion-hund and known-suggestion-katze are known, still in the review state with a stability of 50 days, 8 repetitions and 0 lapses
- **AND** celebration-completion-card is still ready to study

#### Scenario: Cards suggested since the page was shown are marked too

- **GIVEN** a signed-in learner on the "All caught up!" page of the JSON source "CKAD Prep" (identifier ckad-prep), which shows the button "Mark 1 word as known" for the card ckad-pod
- **AND** another card of the source, ckad-node, has become suggested as known since, through a grading on another device
- **WHEN** the learner presses "Mark 1 word as known"
- **THEN** the message "2 words marked as known" is shown
- **AND** ckad-pod and ckad-node are both known

#### Scenario: Nothing is left to mark

- **GIVEN** a signed-in learner on the "All caught up!" page of the JSON source "CKAD Prep" (identifier ckad-prep), which shows the button "Mark 1 word as known" for the card ckad-pod
- **AND** ckad-pod has been marked as known in another browser tab since
- **WHEN** the learner presses "Mark 1 word as known"
- **THEN** no "marked as known" message and no "An error occurred." notification is shown
- **AND** the button is no longer shown

### Requirement: The mark as known button on every screen size

From a phone to a desktop, the button "Mark N words as known" SHALL be at least 48 pixels high, lie
entirely within the width of the screen and be reachable by scrolling, also when "Export struggled
cards" (see `struggled-cards-export`) is shown too. Marking the words SHALL leave the export button
in place and usable.

#### Scenario: Partner summary actions remain usable on every screen

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Alice" and the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds three ready vocabulary cards in the review state: summary-known-suggestion from page 98, for the noun "Hund" translated as "kutya" (Hungarian), "dog" (English) and "Hund" (Swiss German), with a stability of 50 days, 8 repetitions and 0 lapses, due in 2 days; and, each with a stability of 10 days, a difficulty of 5 and 3 repetitions and last graded earlier today with no grading remembered, the adverb "Zusammen" translated as "együtt" (Hungarian), due two hours ago, and the adverb "Allein" translated as "egyedül" (Hungarian), due one hour ago
- **WHEN** on a screen of 1024 by 768, 768 by 1024, 375 by 667 or 844 by 390 pixels, the learner starts a study session of goethe-a1, grades each of the two due cards "Incorrect" and, when they are shown again, each of them "Correct"
- **THEN** the text "All caught up!", the button "Mark 1 word as known", the region "Session statistics" and the button "Export struggled cards as PDF" are shown
- **AND** both buttons are at least 48 pixels high, and neither the left nor the right edge of either is outside the screen
- **AND** both buttons can be scrolled into view
- **WHEN** the learner presses "Mark 1 word as known"
- **THEN** that button is no longer shown
- **WHEN** the learner presses "Export struggled cards as PDF"
- **THEN** a file named "struggled-cards.pdf" is downloaded

### Requirement: Failures around suggested words

If the suggested cards cannot be counted or marking them fails, the failure SHALL be reported as
every failed request is (see "Failed requests are reported" in `app-shell`) and the "All caught up!"
page SHALL stay. Without a count the button is not shown. When marking fails, no card is changed, no
success message is shown, and the button stays, ready to be pressed again.

#### Scenario: Marking fails and is tried again

- **GIVEN** a signed-in learner on the "All caught up!" page of the JSON source "Goethe A1" (identifier goethe-a1), which shows the button "Mark 2 words as known" for the cards hund and katze
- **WHEN** the learner presses "Mark 2 words as known" and marking fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no "2 words marked as known" message is shown, and hund and katze are still ready to study
- **WHEN** the learner presses "Mark 2 words as known" again and it succeeds
- **THEN** the message "2 words marked as known" is shown and hund and katze are known

#### Scenario: The suggested cards cannot be counted

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep), whose session has one card left, in the review state, shown and revealed, and which holds another card that is suggested as known
- **WHEN** the learner presses "Correct" and finding out the suggested cards fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the text "All caught up!" is shown and no button to mark words as known

### Requirement: Who may mark suggested words as known

Marking the suggested cards as known SHALL require a signed-in learner allowed to create decks;
anyone else is refused as forbidden and the cards stay ready to study.

#### Scenario: Marking suggested words requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund in the review state with a stability of 50 days, 8 repetitions and 0 lapses
- **WHEN** a request from the app's own site asks to mark the suggested cards of goethe-a1 as known
- **THEN** the request is refused as forbidden
- **AND** hund is still ready to study

### Requirement: Deleting the audio of the selected cards

"Delete audio N" SHALL ask in a dialog titled "Confirmation": "Are you sure you want to delete audio
for N card(s)?", with the buttons "No" and "Yes". "Yes" SHALL delete for good all audio of the
selected cards, in every language and by every voice, chosen or not, and show "Audio deleted for N
card(s)", N counting every selected card, also those without audio. "No", or closing the dialog
without an answer, SHALL change nothing and keep the selection.

#### Scenario: Deletes audio for selected cards with confirmation

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards from page 9: audio-card-1, for the noun "Musik" translated as "music" (English), with one audio, "Musik" in German by Test Voice DE, and audio-card-2, for the noun "Klang" translated as "sound" (English), with two audios, "Klang" in German by Test Voice DE and "Klang" in Hungarian by Test Voice HU, all made with the model Eleven v3
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has the rows audio-card-1 and audio-card-2
- **WHEN** the learner clicks the checkboxes of the rows audio-card-1 and audio-card-2 and clicks "Delete audio 2"
- **THEN** a dialog titled "Confirmation" is shown with the text "Are you sure you want to delete audio for 2 card(s)?"
- **WHEN** the learner clicks "Yes"
- **THEN** the message "Audio deleted for 2 card(s)" is shown
- **AND** audio-card-1 and audio-card-2 still exist and have no audio
- **AND** none of the three audios exists any more

#### Scenario: Declining keeps the audio

- **GIVEN** a signed-in learner on the Cards page of the source "Goethe A1" (identifier goethe-a1), which holds the ready vocabulary card haus for "Haus" with audio
- **WHEN** the learner clicks the checkbox of the row haus, clicks "Delete audio 1" and then "No"
- **THEN** the dialog closes, the row haus is still selected and no "Audio deleted for" message is shown
- **WHEN** the learner clicks "Delete audio 1" again and presses Escape
- **THEN** the dialog closes, the row haus is still selected and haus still has its audio for "Haus"

#### Scenario: Only the selected cards lose their audio

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards: haus for "Haus", with two audios for "Haus", one by Test Voice DE that is not the chosen one and the chosen one by Multilingual Voice, and hund for "Hund", with audio by Test Voice DE
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the checkbox of the row haus, clicks "Delete audio 1" and then "Yes"
- **THEN** the message "Audio deleted for 1 card(s)" is shown
- **AND** haus has no audio, and hund still has its audio for "Hund"

#### Scenario: Cards without audio are counted too

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards: haus for "Haus" with audio, and hund for "Hund" without audio
- **WHEN** the learner opens the Cards page of goethe-a1, clicks the header checkbox "Select all 2 cards", clicks "Delete audio 2" and then "Yes"
- **THEN** the message "Audio deleted for 2 card(s)" is shown and no "An error occurred." notification
- **AND** neither haus nor hund has audio

### Requirement: What deleting audio keeps

Deleting a card's audio SHALL change nothing else about the card: its content, pictures, readiness,
flag, learning state, schedule and remembered gradings stay as they were. The AI calls that made the
audio SHALL stay in the usage log (see `ai-usage-tracking`) and still count for the daily audio limit.

#### Scenario: Cards keep their readiness and learning progress

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding three vocabulary cards with audio: haus for "Haus", ready, flagged, in the review state with a stability of 12.4 days, 5 repetitions and 1 lapse, due in 3 days, graded Good yesterday and Good today; maus for "Maus", reviewed; and vogel for "Vogel", marked as known
- **WHEN** the learner opens the Cards page of goethe-a1, also chooses "KNOWN" in the "Readiness" filter, clicks the header checkbox "Select all 3 cards", clicks "Delete audio 3" and then "Yes"
- **THEN** the message "Audio deleted for 3 card(s)" is shown
- **AND** the rows haus, maus and vogel show the Readiness "READY", "REVIEWED" and "KNOWN"
- **AND** the row haus shows the State "REVIEW", the Stability "12d", the Reps "5", the Lapses "1", the Streak "2", the Last review "Today" and the Score "100%"
- **AND** haus is still flagged and due in 3 days

#### Scenario: Deleting audio does not free the daily limit

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the daily audio limit 2, two remembered audio calls of today, and the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus for "Haus" without translations and examples, with audio
- **WHEN** the learner deletes the audio of haus on the Cards page of goethe-a1, confirming with "Yes", and opens the Cards In Review page
- **THEN** "Generate audio for 1 cards" is unavailable, and "Daily audio limit reached (2/2 used, 1 needed)" is shown
- **AND** the product still remembers exactly two audio calls of today

### Requirement: Cards after their audio was deleted

A card whose audio was deleted SHALL be treated like one that never had audio, without reloading the
app: it is studied in silence, also in a session already started today, and when it is ready or
reviewed it is counted and gets audio again as described in `card-audio`.

#### Scenario: Audio is made anew with another voice

- **GIVEN** a signed-in learner with two male German voices of the model Eleven v3, Test Voice DE, disabled, and Multilingual Voice, enabled, and the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus for "Haus" without translations, with the chosen example "Das Haus ist groß.", with audio for both texts by Test Voice DE
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown
- **WHEN** the learner deletes the audio of haus on the Cards page of goethe-a1, confirming with "Yes", and opens the Cards In Review page again without reloading the app
- **THEN** the button "Generate audio for 1 cards" is shown
- **WHEN** the learner clicks it and the card is finished
- **THEN** haus has exactly two audios, "Haus" and "Das Haus ist groß.", both by Multilingual Voice, and is still ready to study

#### Scenario: A session already started goes on in silence

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") without examples, with audio for both texts
- **AND** the learner has started a study session of goethe-a1 today, heard "ház" and graded no card
- **WHEN** the learner deletes the audio of haus-haz on the Cards page of goethe-a1, confirming with "Yes", opens the study page of goethe-a1 without reloading the app and presses "Continue study session"
- **THEN** the heading "ház" is shown and nothing is heard
- **WHEN** the learner clicks the heading "ház"
- **THEN** the heading "Haus" is shown and nothing is heard
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Source switcher on the Cards page

The Cards page, in each of its views, SHALL show in the header a source switcher that looks and lists the learner's
sources as on the page viewer (see `source-pages`), without due counts. Choosing a source SHALL open that source's Cards
page, whatever the type of the source.

#### Scenario: From the cards of one source to those of another

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) holding the card hund that is ready to study, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the card ckad-pod that is ready to study
- **WHEN** the learner opens the Cards page of goethe-a1 and presses the button "Goethe A1" in the header
- **THEN** the menu shows exactly the entries "CKAD Prep" and "Goethe A1", in this order and without counts
- **WHEN** the learner chooses "CKAD Prep"
- **THEN** the Cards page of ckad-prep is shown, with its address naming the source ckad-prep
- **AND** the "Cards" table has exactly one row, with ID "ckad-pod"
- **AND** the header shows a button named "CKAD Prep" and none named "Goethe A1"

#### Scenario: The switcher for the cards of an unknown source

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) and without a source with the identifier no-such-source
- **WHEN** the learner opens the Cards page of no-such-source by its address
- **THEN** the header shows a button named "Select source"

#### Scenario: The switcher of the Cards page on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the JSON source "CKAD Prep" (identifier ckad-prep)
- **WHEN** the learner opens the Cards page of ckad-prep
- **THEN** the button "CKAD Prep", the link "Learn language" and the button "Profile menu" are entirely within the screen width

### Requirement: Switching sources starts with the default view

The Cards page opened by the switcher SHALL start in its default view (see "Default view"), with no filter and no
selected card taken along from the source before. This SHALL hold also when the learner was in another view, such as the
draft view, and when the learner chooses there the source whose cards are shown.

#### Scenario: From the drafts of an e-book to another source

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup, holding the draft card haus-haz, and the PDF source "Goethe A1" (identifier goethe-a1) holding the draft card katze and the card hund that is ready to study
- **WHEN** the learner opens the draft view of the Cards page of level-book, selects the row haus-haz, presses the button "Level Book" in the header and chooses "Goethe A1"
- **THEN** in the "Readiness" filter exactly "READY", "IN REVIEW" and "REVIEWED" are chosen
- **AND** the "Cards" table has exactly one row, with ID "hund", which is not selected

#### Scenario: Filters are not taken along

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) holding the card hund and the JSON source "CKAD Prep" (identifier ckad-prep) holding the card ckad-pod, both ready to study
- **WHEN** the learner opens the Cards page of goethe-a1, types "hund" in the "ID" filter, presses the button "Goethe A1" in the header and chooses "CKAD Prep"
- **THEN** the "ID" filter is empty and the "Cards" table has exactly one row, with ID "ckad-pod"

#### Scenario: From a source's drafts to its other cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the draft card draft-card and the card ready-card that is ready to study
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1, presses the button "Goethe A1" in the header and chooses "Goethe A1"
- **THEN** the "Cards" table has exactly one row, with ID "ready-card"
