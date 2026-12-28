## ADDED Requirements

### Requirement: Actions for the selected cards

While at least one card is selected, the Cards page SHALL offer "Delete N", where N is the number of
selected cards. When no selected card is a draft, it SHALL also offer "Mark N as known" and "Move N
to draft". When any selected card is a draft, it SHALL offer only "Delete N" and the completion
button (see "Complete draft cards button"). With nothing selected none of them is shown.

#### Scenario: Ready cards offer delete, known and draft

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the ready cards hund and katze
- **THEN** no "Delete", "Mark as known" or "Move to draft" button is shown
- **WHEN** the learner clicks the header checkbox "Select all 2 cards"
- **THEN** the buttons "Delete 2", "Mark 2 as known" and "Move 2 to draft" are shown
- **AND** no "Complete draft cards" button is shown
- **WHEN** the learner clicks the checkbox of the row hund
- **THEN** the buttons read "Delete 1", "Mark 1 as known" and "Move 1 to draft"

#### Scenario: Draft cards hide the known and draft actions

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the draft vocabulary card draft-action-card from page 9, for the noun "Entwurf" translated as "draft" (English)
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "draft-action-card"
- **WHEN** the learner clicks the checkbox of the row draft-action-card
- **THEN** the buttons "Delete 1" and "Complete draft cards" are shown
- **AND** no "Mark 1 as known" and no "Move 1 to draft" button is shown

#### Scenario: Complete button visible for draft cards outside the draft view

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two vocabulary cards from page 9: the draft draft-in-mixed, for the noun "Entwurf" translated as "draft" (English), and ready-in-mixed, for the adjective "fertig" translated as "ready" (English), ready to study
- **WHEN** the learner opens the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "ready-in-mixed"
- **WHEN** the learner also chooses "DRAFT" in the "Readiness" filter
- **THEN** the table has the rows draft-in-mixed and ready-in-mixed
- **WHEN** the learner clicks the checkbox of the row draft-in-mixed
- **THEN** the "Complete draft cards" button is shown
- **AND** no "Mark 1 as known" button is shown

#### Scenario: One draft in the selection limits the actions

- **GIVEN** a signed-in learner on the Cards page of the JSON source "Goethe A1" (identifier goethe-a1), which holds the draft card entwurf and the ready card hund, with "DRAFT" also chosen in the "Readiness" filter
- **WHEN** the learner clicks the checkboxes of the rows entwurf and hund
- **THEN** the buttons "Delete 2" and "Complete 2 cards" are shown
- **AND** no "Mark 2 as known" and no "Move 2 to draft" button is shown
- **WHEN** the learner clicks the checkbox of the row entwurf again
- **THEN** the buttons "Delete 1", "Mark 1 as known" and "Move 1 to draft" are shown and no "Complete draft cards" button

### Requirement: Actions stay within reach

The buttons for the selected cards, completion included, SHALL stay visible on the screen wherever
the learner has scrolled in the table. On a phone-sized screen they SHALL all fit the screen width.

#### Scenario: Actions are visible at the end of a large source

- **GIVEN** a signed-in learner with the JSON source "Big Deck" (identifier big-deck) holding 250 ready cards, big-001 to big-250, where big-001 is due first and big-250 last
- **WHEN** the learner opens the Cards page of big-deck, scrolls to the end of the table and clicks the checkbox of the row big-250
- **THEN** the buttons "Delete 1", "Mark 1 as known" and "Move 1 to draft" are visible on the screen without scrolling back

#### Scenario: Actions on a phone-sized screen

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund
- **WHEN** the learner opens the Cards page of goethe-a1 on a screen 390 pixels wide and clicks the checkbox of the row hund
- **THEN** the buttons "Delete 1", "Mark 1 as known" and "Move 1 to draft" are all within the screen width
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

After the selected cards were deleted, marked as known or moved to draft, the selection SHALL be
cleared and the table and the header checkbox's count refreshed without reloading the page, with the
filters and the sorting kept.

#### Scenario: Filters and sorting stay after an action

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding four ready cards: haus-1 due yesterday with 2 repetitions, haus-2 due today with 5 repetitions, haus-3 due tomorrow with 9 repetitions and baum-1 due today with 7 repetitions
- **WHEN** the learner opens the Cards page of goethe-a1, types "haus" in the "ID" filter, clicks the header "Reps" twice, selects haus-2 and clicks "Mark 1 as known"
- **THEN** the message "1 card(s) marked as known" is shown
- **AND** the rows are, from top to bottom, "haus-3", "haus-1"
- **AND** the "ID" filter still shows "haus" and the header "Reps" is still marked as sorted descending
- **AND** the header checkbox reads "Select all 2 cards" and is unchecked, and no "Delete" button is shown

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

### Requirement: Who may change the selected cards

Deleting cards, marking them as known and moving them to draft SHALL require a signed-in learner
allowed to create decks; anyone else is refused as forbidden and the cards stay unchanged.

#### Scenario: Changing cards requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "Goethe A1" (identifier goethe-a1) holding the ready card hund in the review state with 3 repetitions, graded Good once
- **WHEN** a request from the app's own site asks to delete hund
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to mark hund as known
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to move hund to draft
- **THEN** the request is refused as forbidden
- **AND** hund is still ready to study in the review state with 3 repetitions, and its grading is still remembered
