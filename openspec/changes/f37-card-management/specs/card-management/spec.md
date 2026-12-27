# card-management Specification Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
