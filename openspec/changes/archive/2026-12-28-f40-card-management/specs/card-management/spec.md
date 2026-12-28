# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
