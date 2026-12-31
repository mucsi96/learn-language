## ADDED Requirements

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

## MODIFIED Requirements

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
