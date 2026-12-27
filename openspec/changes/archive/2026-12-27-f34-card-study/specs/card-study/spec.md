## ADDED Requirements

### Requirement: Daily Sessions page

The Settings area (see `app-shell`) SHALL offer the page "Daily Sessions", last in its navigation,
with the heading "Daily Sessions", the browser tab title "Daily Sessions | Learn language", the text
"Remove every stored daily study session. Useful when you want to start the day over from scratch."
and a button named "Cleanup daily sessions". The button is offered whether or not there are
sessions today. The page SHALL be reachable directly by its address and SHALL survive a reload.

#### Scenario: Opening Daily Sessions from the settings

- **GIVEN** a signed-in learner without study sessions
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" holds a link "Daily Sessions", below "Learning Partners"
- **WHEN** the learner clicks "Daily Sessions"
- **THEN** the heading "Daily Sessions" is shown
- **AND** the text "Remove every stored daily study session. Useful when you want to start the day over from scratch." is shown
- **AND** the button "Cleanup daily sessions" is shown and can be pressed
- **AND** the link "Daily Sessions" is marked as the current page
- **AND** the browser tab title is "Daily Sessions | Learn language"
- **WHEN** the learner reloads the page
- **THEN** the heading "Daily Sessions" and the button "Cleanup daily sessions" are shown again

#### Scenario: Daily Sessions fits a phone screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Daily Sessions page
- **THEN** the navigation "Settings navigation", the heading "Daily Sessions" and the button "Cleanup daily sessions" are all within the screen width
- **AND** the page does not scroll sideways
- **WHEN** the learner presses "Cleanup daily sessions"
- **THEN** the dialog "Confirmation" with its buttons "No" and "Yes" is entirely visible

### Requirement: Confirming the cleanup

"Cleanup daily sessions" SHALL ask in a dialog titled "Confirmation": "Delete all daily study
sessions? This cannot be undone." The dialog offers "No" and "Yes". "Yes" closes it and discards the
sessions (see "Discarding all study sessions"). "No", or closing the dialog in any other way, such as
with Escape, SHALL keep every session as it is.

#### Scenario: Answering No keeps the sessions

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card baum-fa for the noun "Baum" translated as "fa" (Hungarian), "tree" (English) and "Baum" (Swiss German), in the new state, due now
- **AND** a study session of goethe-a1 started today, holding baum-fa
- **WHEN** the learner opens the Daily Sessions page and presses "Cleanup daily sessions"
- **THEN** a dialog titled "Confirmation" is shown with the text "Delete all daily study sessions? This cannot be undone."
- **WHEN** the learner presses "No"
- **THEN** the dialog closes
- **AND** today's session of goethe-a1 still holds exactly one card, baum-fa
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the heading "Welcome back!" and the button "Continue study session" are shown

#### Scenario: Escape keeps the sessions

- **GIVEN** a signed-in learner with a study session of the JSON source "Goethe A1" (identifier goethe-a1) started today, on the Daily Sessions page with the dialog "Confirmation" open
- **WHEN** the learner presses Escape
- **THEN** the dialog closes
- **AND** the study page of goethe-a1 still shows "Welcome back!" and the button "Continue study session"

### Requirement: Discarding all study sessions

Confirming with "Yes" SHALL discard every study session the product remembers, of every source and
whoever started it, all at once. The learner stays on the Daily Sessions page. From then on, without
reloading the app, each source's study page SHALL show "Ready to study?" with "Start study session",
and its due counts on the home page and in the source switcher SHALL be those of a source whose
session of the day has not started. Without any session, confirming SHALL succeed and change nothing.

#### Scenario: Cleanup removes all study sessions

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card haus-haz for the noun "Haus" translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), in the new state, due now
- **AND** a study session of goethe-a1 started today, holding exactly one card, haus-haz
- **WHEN** the learner opens the Daily Sessions page and presses "Cleanup daily sessions"
- **THEN** a dialog is shown with the text "Delete all daily study sessions? This cannot be undone."
- **WHEN** the learner presses "Yes"
- **THEN** the dialog closes and the heading "Daily Sessions" is still shown
- **AND** the product remembers no study session of goethe-a1
- **AND** goethe-a1 still holds the card haus-haz

#### Scenario: Every source can be started again

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "CKAD Prep" (identifier ckad-prep), each holding one ready simple card in the new state, due now
- **AND** the learner has started a study session of both sources today
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes" and goes to the study page of goethe-a1 through the home page, without reloading
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown
- **AND** no heading "Welcome back!" is shown
- **AND** the same is true for the study page of ckad-prep

#### Scenario: The home page counts as before the session

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni in the new state, due yesterday, and the draft simple card warten-varni in the new state, due yesterday
- **AND** the learner has started a study session of goethe-a1 today, warten-varni was made ready afterwards, and the "Goethe A1" tile on the home page shows a count of 1 labelled "New"
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes" and clicks "Learn language" in the header
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New"

#### Scenario: Cleanup without any session

- **GIVEN** a signed-in learner without study sessions, on the Daily Sessions page
- **WHEN** the learner presses "Cleanup daily sessions" and confirms with "Yes"
- **THEN** the dialog closes and no error is shown
- **AND** the button "Cleanup daily sessions" can be pressed again

### Requirement: Progress survives the cleanup

Discarding the sessions SHALL NOT change any card, its readiness, learning state or schedule, nor
any remembered grading, and SHALL leave the Pomodoro as it is.

#### Scenario: Gradings and schedules are kept

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **AND** the learner has started a study session of ckad-prep today, which started a Pomodoro, and graded "What is a Pod?" Correct once
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page and confirms with "Yes"
- **THEN** the product remembers ckad-pod ready to study, in the learning state with 1 repetition, still due 10 minutes after it was graded
- **AND** exactly one grading of ckad-pod, with the grade Correct
- **WHEN** the learner opens the study page of ckad-prep
- **THEN** the progress bar "Study Pomodoro" is shown, and the remembered end of the Pomodoro is still 25 minutes after its start

### Requirement: Starting again after the cleanup

After the sessions were discarded, "Start study session" SHALL build a source's new session as the
first start of a day does (see "Starting a study session"): from the cards due at that moment, with
the source's card limit, new-card limit and learning partner of that moment. Both limits apply in
full again, whatever was studied earlier that day.

#### Scenario: A changed card limit applies on the same day

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 1, new-card limit 50) holding two ready simple cards in the review state: erst-elso with the front "első", due two days ago, and zweit-masodik with the front "második", due yesterday
- **AND** the learner has started a study session of goethe-a1 today, holding only erst-elso, and has graded no card
- **WHEN** the learner sets the "Card Limit" of goethe-a1 to 2, presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "első"
- **AND** today's session of goethe-a1 holds exactly two cards, erst-elso and zweit-masodik

#### Scenario: The new-card limit counts afresh

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 1) holding two ready simple cards in the new state: erst-elso with the front "első", due two days ago, and zweit-masodik with the front "második", due yesterday
- **AND** the learner has started a study session of goethe-a1 today, holding only erst-elso, and graded it Correct once, so that it is in the learning state
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "első"
- **AND** today's session of goethe-a1 holds exactly two cards, erst-elso and then zweit-masodik

#### Scenario: A partner chosen today joins after the cleanup

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) without a learning partner, holding two ready simple cards in the new state, due yesterday
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner gives goethe-a1 "Alice" as its learning partner, presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the turn indicator shows "Test" or "Alice"
- **AND** today's session of goethe-a1 gives one of its cards to the learner and one to "Alice"

### Requirement: Results of today after starting again

A card already graded today SHALL take part in the new session only if it is due again before the
end of the learner's day. The statistics and the export of struggled cards SHALL cover the new
session's cards, counting all of today's gradings of those cards, also the ones made before the
sessions were discarded.

#### Scenario: Statistics after starting again

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding two ready simple cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **AND** the learner has started a study session of ckad-prep today and graded "What is a Pod?" Correct and then "What is a Service?" Incorrect
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of ckad-prep and presses "Start study session"
- **THEN** the flashcard shows "What is a Service?"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the text "All caught up!" is shown, and "What is a Pod?" has not been shown since the cleanup
- **AND** "Good reviews" shows "0", "Struggled reviews" shows "1" and "Accuracy" shows "0%"
- **AND** the button "Export struggled cards as PDF" is shown

### Requirement: Cleanup while a card is being studied elsewhere

When the sessions are discarded while a study page is open in another tab or on another device, a
grading made there afterwards SHALL still be saved and schedule its card. That page SHALL then show
"All caught up!" without statistics and without the export of struggled cards, because its session no
longer exists. Opening the study page again offers "Start study session".

#### Scenario: Grading the shown card after the cleanup in another tab

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **AND** a study session of ckad-prep started today, with "What is a Pod?" shown and revealed in one browser tab
- **WHEN** the learner discards the sessions on the Daily Sessions page in a second tab and then presses "Incorrect" in the first tab
- **THEN** the first tab shows the text "All caught up!" and no error
- **AND** no region "Session statistics" and no button "Export struggled cards as PDF" is shown
- **AND** the product remembers exactly one grading of ckad-pod, with the grade Incorrect, and ckad-pod in the learning state
- **WHEN** the learner reloads the first tab
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown

### Requirement: Cleanup in progress or failed

While the sessions are being discarded, "Cleanup daily sessions" SHALL be disabled. If discarding
fails, the failure SHALL be reported as every failed request is (see "Failed requests are reported"
in `app-shell`), every session SHALL be kept, and the button SHALL be enabled again.

#### Scenario: The button is disabled while discarding

- **GIVEN** a signed-in learner with a study session of the JSON source "Goethe A1" (identifier goethe-a1) started today, on the Daily Sessions page, the product answering slowly
- **WHEN** the learner presses "Cleanup daily sessions" and confirms with "Yes"
- **THEN** the button "Cleanup daily sessions" is disabled until the sessions are discarded
- **AND** it is enabled afterwards

#### Scenario: A failed cleanup keeps the sessions

- **GIVEN** a signed-in learner with a study session of the JSON source "Goethe A1" (identifier goethe-a1) started today, on the Daily Sessions page
- **WHEN** the learner presses "Cleanup daily sessions", confirms with "Yes" and discarding fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the button "Cleanup daily sessions" is enabled
- **AND** the study page of goethe-a1 still shows "Welcome back!" and the button "Continue study session"

### Requirement: Who may discard study sessions

Discarding the study sessions SHALL require a signed-in learner allowed to create decks; anyone else
is refused as forbidden and every session is kept.

#### Scenario: Discarding requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "Goethe A1" (identifier goethe-a1) with a study session of today holding one card
- **WHEN** a request from the app's own site asks to discard all study sessions
- **THEN** the request is refused as forbidden
- **AND** today's session of goethe-a1 still holds its card

## MODIFIED Requirements

### Requirement: One session per source per day

A study session SHALL belong to one source and to one day of the learner, counted in the learner's
time zone from midnight to midnight. A source SHALL have at most one study session per day at a
time, and sessions of different sources are independent of each other. Until the learner discards
it (see "Discarding all study sessions"), continuing on the same day SHALL resume that same session,
with the cards it took in when it started and in the order it has reached, instead of building a new
one.

#### Scenario: Continuing resumes the session where it was left

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: wiederkommen-visszajonni with the front "visszajönni", due yesterday at 08:00, and warten-varni with the front "várni", due yesterday at 09:00
- **AND** the learner has started a study session of goethe-a1 today, revealed "visszajönni" and pressed "Incorrect"
- **WHEN** the learner reloads the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "várni" with its answer hidden
- **AND** "visszajönni" is not shown

#### Scenario: Sessions of different sources are independent

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "CKAD Prep" (identifier ckad-prep), each holding one ready simple card due now
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner opens the study page of ckad-prep
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown

#### Scenario: A card made ready after the session started does not join it

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now, and the draft simple card ckad-draft with the front "What is a Deployment?", due yesterday
- **AND** the learner has started a study session of ckad-prep today
- **WHEN** ckad-draft is made ready to study, and the learner then reveals "What is a Pod?" and presses "Correct" twice, once each time it is shown
- **THEN** the text "All caught up!" is shown
- **AND** "What is a Deployment?" has not been shown at any time during the session
