## ADDED Requirements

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

## MODIFIED Requirements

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
