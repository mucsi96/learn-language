# Spec Delta

## ADDED Requirements

### Requirement: Confetti when all is caught up

Whenever the study page comes to show "All caught up!" (see "All caught up"), colourful confetti
SHALL fall over the whole visible page, once, and disappear by itself. The confetti is decoration
only: it SHALL NOT keep the learner from using anything on the page while it falls, and assistive
technology SHALL NOT announce it. It is not shown before a session is started or continued, nor
while a card is shown.

#### Scenario: Confetti celebration appears when all cards are caught up

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card confetti-test-card for the verb "feiern" translated as "ünnepelni" (Hungarian), "to celebrate" (English) and "fiire" (Swiss German), in the new state, due now, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "ünnepelni" and no confetti is shown
- **WHEN** the learner clicks the heading "ünnepelni" and presses "Correct"
- **AND** the card is shown again, and the learner clicks the heading "ünnepelni" and presses "Correct" again
- **THEN** the text "All caught up!" is shown
- **AND** confetti is shown over the page

#### Scenario: The page can be used while the confetti falls

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), whose session of goethe-a1 has just reached "All caught up!", the confetti still falling
- **WHEN** the learner presses the button "Goethe A1" in the header and chooses "Goethe A2"
- **THEN** the study page of goethe-a2 is shown with the button "Start study session"
- **AND** no confetti is shown

### Requirement: Session statistics

Below the texts of the "All caught up!" page, the page SHALL show the statistics of the source's
study session of the learner's current day, in a region named "Session statistics": the total time,
the average time per card, the number of good and of struggled cards, and the accuracy. They SHALL
NOT be shown before a session is started or continued, nor while a card is shown.

#### Scenario: Session statistics appear after completing all cards

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding two ready vocabulary cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered: the feminine noun "Statistik" translated as "statisztika" (Hungarian), "statistics" (English) and "Statistik" (Swiss German), due two hours ago, and the neuter noun "Ergebnis" translated as "eredmény" (Hungarian), "result" (English) and "Ergebnis" (Swiss German), due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** no region "Session statistics" is shown
- **WHEN** the learner clicks the heading "statisztika" and presses "Correct"
- **AND** clicks the heading "eredmény" and presses "Incorrect"
- **AND** clicks the heading "eredmény", shown again, and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the region "Session statistics" is shown
- **AND** "Total time" and "Average per card" each show a time in seconds, such as "3s"
- **AND** "Good reviews" shows "1"
- **AND** "Struggled reviews" shows "1"
- **AND** "Accuracy" shows "50%" and its bar is half filled

#### Scenario: The statistics are shown again when returning the same day

- **GIVEN** a signed-in learner who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) studied alone, with "Good reviews" showing "1", "Struggled reviews" showing "1" and "Accuracy" showing "50%"
- **WHEN** the learner reloads the page
- **THEN** the heading "Welcome back!" is shown and no region "Session statistics" is shown
- **WHEN** the learner presses "Continue study session"
- **THEN** the text "All caught up!" and confetti are shown
- **AND** "Good reviews" shows "1", "Struggled reviews" shows "1" and "Accuracy" shows "50%"

#### Scenario: Statistics of a session in which nothing was graded

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding only the ready simple card ckad-pod in the review state, due in 5 days
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" and confetti are shown
- **AND** "Total time" shows "0s" and "Average per card" shows "0s"
- **AND** "Good reviews" shows "0", "Struggled reviews" shows "0" and "Accuracy" shows "0%"

### Requirement: Figures of the statistics

Each figure SHALL be a group with a name, a visible label and its value: "Total time" (labelled
"Total time"), "Average per card" ("Avg per card"), "Good reviews" ("Good"), "Struggled reviews"
("Struggled") and "Accuracy" ("Accuracy"). The accuracy is shown as a percentage and as a bar filled
to that percentage.

#### Scenario: Each figure has its label

- **GIVEN** a signed-in learner whose session of today of the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple), studied alone, held four cards, each graded once today, three Correct and one Incorrect, each after 5000 milliseconds to reveal the answer, and has no card left
- **WHEN** the learner opens the study page of ckad-prep and presses "Continue study session"
- **THEN** the group "Total time" shows "20s" labelled "Total time"
- **AND** the group "Average per card" shows "5s" labelled "Avg per card"
- **AND** the group "Good reviews" shows "3" labelled "Good"
- **AND** the group "Struggled reviews" shows "1" labelled "Struggled"
- **AND** the group "Accuracy" shows "75%" labelled "Accuracy", with a bar filled to 75%

### Requirement: Gradings the statistics count

The statistics SHALL be made from the gradings, since the start of the learner's current day in
their time zone, of the cards of the source's session of that day. All the gradings of one card by
one person SHALL count together as one result, however often the card came back. Gradings of other
days and of cards outside the session SHALL NOT count, and a skipped card counts only once it is
graded.

#### Scenario: Only today's gradings of the session's cards count

- **GIVEN** a signed-in learner with the JSON sources "CKAD Prep" (identifier ckad-prep, card type Simple) and "Goethe A1" (identifier goethe-a1, card type Simple), neither with a learning partner
- **AND** ckad-prep holds only the ready simple card ckad-pod with the front "What is a Pod?", in the relearning state at its first relearning step with a stability of 10, a difficulty of 5 and 3 repetitions, due now, whose last grading, Incorrect after 20 seconds, was yesterday at 23:59 in the learner's time zone
- **AND** the learner has today graded one card in a session of goethe-a1 Incorrect
- **WHEN** the learner starts a study session of ckad-prep, reveals "What is a Pod?" 4 seconds after it is shown and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "Total time" shows "4s"
- **AND** "Good reviews" shows "1", "Struggled reviews" shows "0" and "Accuracy" shows "100%"

#### Scenario: A card graded several times counts once

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep and grades "What is a Pod?" Correct both times it is shown
- **THEN** the text "All caught up!" is shown
- **AND** "Good reviews" shows "1", "Struggled reviews" shows "0" and "Accuracy" shows "100%"

### Requirement: Good, struggled and accuracy

A result SHALL count as struggled when at least one of its gradings has a grade below Good (Again,
which "Incorrect" gives, or Hard), even if the card was answered correctly before or afterwards, and
as good otherwise. The accuracy SHALL be the share of good results among all results, rounded to a
whole percent, and 0% when there is no result.

#### Scenario: One wrong answer makes a card struggled

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep and grades "What is a Pod?", each time it is shown, first Correct, then Incorrect, then Correct and then Correct
- **THEN** the text "All caught up!" is shown
- **AND** "Good reviews" shows "0", "Struggled reviews" shows "1" and "Accuracy" shows "0%"

#### Scenario: Accuracy is rounded to a whole percent

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding three ready simple cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, with the fronts "What is a Pod?" due three hours ago, "What is a Service?" due two hours ago and "What is a Job?" due one hour ago
- **WHEN** the learner starts a study session of ckad-prep, grades "What is a Pod?" and "What is a Service?" Correct, "What is a Job?" Incorrect and, when it is shown again, Correct
- **THEN** "Good reviews" shows "2", "Struggled reviews" shows "1" and "Accuracy" shows "67%"

### Requirement: Total and average time

The total time SHALL be the sum, over all results, of the time to reveal (see "Time to reveal") of
the result's first grading of the day; the times of its later gradings are left out, and a grading
without a remembered time counts as no time. The average per card SHALL be the total time divided by
the number of results, or no time when there is none.

#### Scenario: Only the first time a card is answered counts

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding two ready simple cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, with the fronts "What is a Pod?" due two hours ago and "What is a Service?" due one hour ago
- **WHEN** the learner starts a study session of ckad-prep, reveals "What is a Pod?" 4 seconds after it is shown and presses "Correct"
- **AND** reveals "What is a Service?" 8 seconds after it is shown and presses "Incorrect"
- **AND** reveals "What is a Service?", shown again, 30 seconds after it is shown and presses "Correct"
- **THEN** "Total time" shows "12s"
- **AND** "Average per card" shows "6s"

### Requirement: How times are written

Times in the statistics SHALL be rounded to whole seconds, half a second upwards. A time below one
minute is written as its seconds, such as "45s"; a time of a minute or more as minutes and seconds,
such as "2m 5s" or "1m 0s". An hour or more is still written in minutes, such as "61m 5s".

#### Scenario: Times of a minute or more show minutes and seconds

- **GIVEN** a signed-in learner whose session of today of the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple), studied alone, held two cards, each graded once today, Correct, one after 95000 and the other after 30000 milliseconds to reveal the answer, and has no card left
- **WHEN** the learner opens the study page of ckad-prep and presses "Continue study session"
- **THEN** "Total time" shows "2m 5s"
- **AND** "Average per card" shows "1m 3s"

#### Scenario: Full minutes and more than an hour

- **GIVEN** a signed-in learner whose sessions of today of the JSON sources "CKAD Prep" (identifier ckad-prep) and "Goethe A1" (identifier goethe-a1), both studied alone, each held one card, graded once today, Correct, the one of ckad-prep after 59600 and the one of goethe-a1 after 3665000 milliseconds to reveal the answer, and have no card left
- **WHEN** the learner opens the study page of ckad-prep and presses "Continue study session"
- **THEN** "Total time" shows "1m 0s"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** "Total time" shows "61m 5s"

### Requirement: Statistics per person when studying together

After a session studied together with a learning partner, the region "Session statistics" SHALL show,
in place of the figures for the whole session, the same five figures for each person who graded at
least one card of it, made only from that person's results, the learner's first. When nobody graded
a card, the figures for the whole session are shown as for a session studied alone.

#### Scenario: Session statistics show each person when studying with a partner

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered for either person: the masculine noun "Partner" translated as "partner" (Hungarian), "partner" (English) and "Partner" (Swiss German), due two hours ago, and the masculine noun "Freund" translated as "barát" (Hungarian), "friend" (English) and "Fründ" (Swiss German), due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the turn indicator shows the starter, "Test" or "Alice"
- **WHEN** the card is graded "Correct" on the turn of "Test" (the card "partner") and "Incorrect" on the turn of "Alice" (the card "barát"), in the order of their turns
- **AND** the card "barát" is shown again, on the turn of "Alice", and graded "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the region "Session statistics" shows the group "Test statistics", in which "Total time" and "Average per card" each show a time in seconds, "Good reviews" shows "1", "Struggled reviews" shows "0" and "Accuracy" shows "100%"
- **AND** after it the group "Alice statistics", in which "Total time" and "Average per card" each show a time in seconds, "Good reviews" shows "0", "Struggled reviews" shows "1" and "Accuracy" shows "0%"
- **AND** no figures for the whole session are shown

#### Scenario: A card that changed hands counts for both people

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding only the ready vocabulary card lernen-tanulni translated as "tanulni", in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals "tanulni" 4 seconds after it is shown and presses "Correct"
- **AND** the card is shown again on the other person's turn, is revealed 2 seconds after it is shown and graded "Correct"
- **THEN** the starter's group shows "Total time" as "4s", "Good reviews" as "1" and "Accuracy" as "100%"
- **AND** the other person's group shows "Total time" as "2s", "Good reviews" as "1" and "Accuracy" as "100%"

#### Scenario: A person who graded nothing has no figures

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding only the ready vocabulary card lernen-tanulni translated as "tanulni", in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 10 days ago, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals the card and presses "Correct"
- **THEN** the region "Session statistics" shows only the group of the starter, "Test statistics" or "Alice statistics"

#### Scenario: Nobody graded a card in a session studied together

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner and no card due today
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the region "Session statistics" shows "Total time" as "0s", "Average per card" as "0s", "Good reviews" as "0", "Struggled reviews" as "0" and "Accuracy" as "0%"
- **AND** neither "Test statistics" nor "Alice statistics" is shown

#### Scenario: A deleted partner's results count for the learner

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", "Test statistics" showing "Good reviews" as "1" and "Struggled reviews" as "0", and "Alice statistics", for another card, showing "Good reviews" as "0" and "Struggled reviews" as "1"
- **WHEN** the learner deletes "Alice" on the Learning Partners page, returns to the study page of goethe-a1 and presses "Continue study session"
- **THEN** the region "Session statistics" shows only the group "Test statistics", with "Good reviews" as "1", "Struggled reviews" as "1" and "Accuracy" as "50%"

### Requirement: Names in the statistics

Each person's figures SHALL be a group named with the person's name followed by "statistics", such as
"Alice statistics", under a heading with the name: the partner's name, or the learner's first name
as the turn indicator shows it (see "Name shown for the learner's turn" in `learning-partners`).

#### Scenario: Each person's figures carry their name

- **GIVEN** a learner whose sign-in provides the first name "Anna" and the full name "Anna Maria Schmidt", who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", each having graded at least one card
- **WHEN** the learner opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the group "Anna statistics" is shown with the heading "Anna"
- **AND** the group "Alice statistics" is shown with the heading "Alice"

### Requirement: Place of each person's statistics

The figures of two people SHALL be side by side where the screen has room for both, and one below
the other on a phone. The "All caught up!" page SHALL never need sideways scrolling to read them.

#### Scenario: Two people's statistics on a desktop and on a phone

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", each having graded at least one card
- **WHEN** the learner continues the session on a screen 1400 pixels wide and 900 pixels high
- **THEN** the groups "Test statistics" and "Alice statistics" are side by side
- **WHEN** the learner continues the session on a screen 390 pixels wide and 844 pixels high
- **THEN** the group "Alice statistics" is below the group "Test statistics"
- **AND** the page does not scroll sideways

### Requirement: When the statistics cannot be loaded

If the statistics cannot be loaded, the failure SHALL be reported as every failed request is (see
"Failed requests are reported" in `app-shell`), and the "All caught up!" page SHALL stay, with its
texts and confetti, without the statistics.

#### Scenario: Failed statistics leave the celebration in place

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep) whose session has one card left, in the review state, shown and revealed
- **WHEN** the learner presses "Correct" and loading the statistics fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the text "All caught up!" and confetti are shown
- **AND** no region "Session statistics" is shown

### Requirement: Who may see session statistics

Seeing the statistics of a study session SHALL require a signed-in learner allowed to read their
decks; anyone else is refused as forbidden.

#### Scenario: Session statistics require permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "CKAD Prep" (identifier ckad-prep) with a study session of today
- **WHEN** the learner's request asks for the statistics of today's study session of ckad-prep
- **THEN** the request is refused as forbidden
