# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
