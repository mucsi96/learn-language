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
"Score", with one row per card of the current view that matches the state filter. "Readiness" shows
"DRAFT" or "READY", "State" "NEW", "LEARNING", "REVIEW" or "RELEARNING", and "Reps" how many times
the card has been graded ("0" when never). With no cards the table SHALL show its headers and no
rows.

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

Opened by its plain address (not the draft view's address), the Cards page SHALL show only the
source's cards that are ready to study, and SHALL NOT show draft cards.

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
- **WHEN** the learner opens the Cards page of ckad-prep by its plain address
- **THEN** the "Cards" table has no rows

#### Scenario: The draft view survives a reload

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the draft card draft-card and the ready card ready-card
- **WHEN** the learner reloads the page
- **THEN** the "Cards" table still has exactly one row, with ID "draft-card"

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
