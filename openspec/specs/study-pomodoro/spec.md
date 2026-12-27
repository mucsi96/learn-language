# study-pomodoro Specification

## Purpose

The Pomodoro, a 25-minute focus timer that starts by itself when the learner studies: when it starts and what leaves it running, the progress bar that shows it on study pages, and the sign for a break when its time is up.

## Requirements

### Requirement: Studying starts the Pomodoro

The Pomodoro is a timer of 25 minutes. When the learner presses "Start study session" or "Continue
study session" and the session opens, a Pomodoro SHALL start at that moment if none is running,
whether none was started yet or the last one's time is up. This SHALL happen also when the session
has no card to show. There is no separate control to start it, and opening a study page alone SHALL
NOT start it.

#### Scenario: Starting a study session starts the Pomodoro

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, and no Pomodoro started yet
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** no progress bar named "Study Pomodoro" is shown
- **AND** no button named "Start Pomodoro" is shown, and the profile menu has no entry that mentions the Pomodoro
- **WHEN** the learner presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** the progress bar "Study Pomodoro" is shown at 0%
- **WHEN** 25 minutes pass
- **THEN** the progress bar "Study Pomodoro" is at 100%

#### Scenario: Continuing a study session starts the Pomodoro when none is running

- **GIVEN** a signed-in learner whose source "Goethe A1" (identifier goethe-a1) already has a study session of today, and no Pomodoro running or finished
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the button "Continue study session" is shown and no progress bar "Study Pomodoro" is shown
- **WHEN** the learner presses "Continue study session"
- **THEN** the progress bar "Study Pomodoro" is shown at 0%

#### Scenario: Studying again after the time is up starts a fresh Pomodoro

- **GIVEN** a signed-in learner who started a study session of "Goethe A1" (identifier goethe-a1) 30 minutes ago, which started a Pomodoro, and then went to the home page
- **WHEN** the learner goes to the study page of goethe-a1 from the home page or the source switcher, without reloading the app
- **THEN** the progress bar "Study Pomodoro" is at 100% and "Time for a break!" is announced
- **WHEN** the learner presses "Continue study session"
- **THEN** the progress bar "Study Pomodoro" is at 0% and does not blink
- **AND** "Time for a break!" is no longer announced
- **WHEN** 1 minute passes
- **THEN** the progress bar "Study Pomodoro" is at 4%

### Requirement: A failed start leaves the Pomodoro alone

When a study session cannot be started or continued, the Pomodoro SHALL stay exactly as it was: none
is started, and one that is running or finished is not restarted. The learner can try again.

#### Scenario: A failed study session start does not start the Pomodoro

- **GIVEN** a signed-in learner on the study page of the source "Goethe A1" (identifier goethe-a1), no Pomodoro started yet, and starting a session failing on the product's side
- **WHEN** the learner presses "Start study session"
- **THEN** the button "Start study session" is shown and can be pressed again
- **AND** no button named "Start Pomodoro" is shown
- **AND** no progress bar "Study Pomodoro" is shown
- **WHEN** starting works again and the learner presses "Start study session"
- **THEN** the progress bar "Study Pomodoro" is shown at 0%

### Requirement: A running Pomodoro keeps its end

A running Pomodoro SHALL end 25 minutes after it started, whatever the learner does in the app
meanwhile: starting or continuing a session of any source, switching sources, grading, finishing a
session or visiting other pages SHALL neither stop, extend nor restart it. The time SHALL be measured
by the clock, so it also passes on other pages, while the app is in the background and while the
device sleeps, and past midnight.

#### Scenario: Pomodoro runs independently of sources, sessions and navigation

- **GIVEN** a signed-in learner with two sources of card type Vocabulary: "Goethe A1" (identifier goethe-a1) holding the ready card lernen, translated as "tanulni", in the new state and due now, and "Other" (identifier other) without cards
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session" and 1 minute passes
- **THEN** the progress bar "Study Pomodoro" is at 4%
- **WHEN** the learner goes to the home page, back to the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "tanulni" and the progress bar is still at 4%
- **AND** no button named "Start new study session" is shown
- **WHEN** the learner chooses "Other" in the source switcher
- **THEN** the button "Start study session" is shown and the progress bar is still at 4%
- **WHEN** the learner presses "Start study session"
- **THEN** the text "All caught up!" is shown and the progress bar is still at 4%
- **WHEN** the learner goes to the "Sources" page, 1 more minute passes, and the learner returns to the study page of goethe-a1
- **THEN** the progress bar is at 8%
- **WHEN** the learner presses "Continue study session"
- **THEN** the flashcard shows "tanulni" and the progress bar is still at 8%

#### Scenario: Time passes while the device sleeps

- **GIVEN** a signed-in learner studying "Goethe A1" (identifier goethe-a1) with a Pomodoro that has just started
- **WHEN** the device sleeps for 10 minutes and the learner wakes it
- **THEN** within a second or two the progress bar "Study Pomodoro" is at 40%

#### Scenario: A Pomodoro runs past midnight

- **GIVEN** a signed-in learner who started a study session of "Goethe A1" (identifier goethe-a1) at 23:50 in their time zone, which started a Pomodoro
- **WHEN** the learner, without reloading the app, opens the home page, returns to the study page of goethe-a1 at 00:05 and presses "Start study session"
- **THEN** the progress bar "Study Pomodoro" is at 60%

### Requirement: Progress bar

The Pomodoro SHALL be shown as a progress bar named "Study Pomodoro", 6 pixels high, along the very bottom edge
of the screen, over its full width. It SHALL fill evenly from 0% at the start to 100% after 25
minutes, moving on every second, and show its share as a percentage to assistive technology. The
elapsed or remaining time SHALL NOT be written out anywhere.

#### Scenario: The bar fills evenly over 25 minutes

- **GIVEN** a signed-in learner studying "Goethe A1" (identifier goethe-a1) with a Pomodoro that has just started
- **THEN** the progress bar "Study Pomodoro" is at 0%
- **AND** after 1 minute it is at 4%, after 12 minutes and 30 seconds at 50%, and after 24 minutes at 96%
- **AND** no countdown and no remaining time is shown

### Requirement: Shown only on study pages

The progress bar and the announcement of the break SHALL appear on every source's study page and on
no other page. On a study page they SHALL be shown in every state once a Pomodoro has started: before
the session is started or continued, while studying, and when all is caught up. A Pomodoro whose time
runs out on another page SHALL NOT be announced there; it is shown as finished when the learner next
comes to a study page. Extra parts in the study page's address SHALL make no difference.

#### Scenario: The Pomodoro is out of sight on other pages

- **GIVEN** a signed-in learner studying "Goethe A1" (identifier goethe-a1) with a Pomodoro that has just started
- **WHEN** the learner presses the header link "Learn language"
- **THEN** the home page shows no progress bar "Study Pomodoro"
- **WHEN** the learner returns to the study page of goethe-a1
- **THEN** the progress bar "Study Pomodoro" is shown, before "Continue study session" is pressed
- **WHEN** the learner chooses "Sources" in the profile menu and 25 minutes pass
- **THEN** the "Sources" page shows no progress bar "Study Pomodoro" and "Time for a break!" is not announced
- **WHEN** the learner chooses "Settings" in the profile menu
- **THEN** the settings show no progress bar "Study Pomodoro" and "Time for a break!" is not announced
- **WHEN** the learner goes back with the browser until the study page of goethe-a1 is shown
- **THEN** the progress bar "Study Pomodoro" is at 100% and "Time for a break!" is announced

#### Scenario: A study page address with extra parts

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) and no Pomodoro started yet
- **WHEN** the learner opens the study page address of goethe-a1 with "?view=cards#study" added at its end and presses "Start study session"
- **THEN** the progress bar "Study Pomodoro" is shown at 0%

### Requirement: Time for a break

When the 25 minutes are over, the bar SHALL stay full and blink about once a second, and assistive
technology SHALL announce "Time for a break!". On the screen the blinking bar alone is the sign; the
text takes no room there. Both SHALL last until a new Pomodoro starts. When the learner's device asks
for reduced motion, the full bar SHALL stay still.

#### Scenario: The bar blinks when the time is up

- **GIVEN** a signed-in learner studying "Goethe A1" (identifier goethe-a1) with a Pomodoro that started 24 minutes ago
- **THEN** the progress bar "Study Pomodoro" does not blink and "Time for a break!" is not announced
- **WHEN** 1 more minute passes
- **THEN** the progress bar "Study Pomodoro" is at 100% and blinks
- **AND** "Time for a break!" is announced
- **WHEN** 1 more minute passes
- **THEN** the progress bar is still at 100% and still blinks

#### Scenario: No blinking with reduced motion

- **GIVEN** a signed-in learner whose device asks for reduced motion, studying "Goethe A1" (identifier goethe-a1) with a Pomodoro that started 25 minutes ago
- **THEN** the progress bar "Study Pomodoro" is at 100% and does not blink
- **AND** "Time for a break!" is announced

### Requirement: Studying goes on after the time is up

The end of a Pomodoro SHALL NOT interrupt studying: the card, a revealed answer, the session and its
order stay as they are, and the learner can go on revealing, grading and skipping. Going on to the
next card SHALL NOT start a new Pomodoro.

#### Scenario: Grading after the time is up

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready cards in the review state, with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 10 days ago: lernen, translated as "tanulni", due two days ago, and schreiben, translated as "írni", due yesterday
- **AND** the learner has started a study session of goethe-a1, which started a Pomodoro, and revealed "tanulni"
- **WHEN** 25 minutes have passed since the start
- **THEN** the flashcard still shows "lernen" with the buttons "Incorrect" and "Correct"
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the flashcard shows "írni"
- **AND** the progress bar "Study Pomodoro" is still at 100% and "Time for a break!" is still announced

### Requirement: The bar leaves the study page's layout alone

The progress bar SHALL lie over the bottom edge of the screen without taking room from the page or
covering a grading control, and SHALL NOT catch clicks or taps. The header's controls SHALL stay visible and
clear of the area the device keeps for itself while it is shown.

#### Scenario: Header controls stay inside the safe area

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding 30 ready cards in the new state, all due yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session", on screens of 1024 by 768 and 768 by 1024 pixels with the device keeping 24 pixels at the top for itself, and of 390 by 844 pixels with the device keeping 47 pixels at the top
- **THEN** the progress bar "Study Pomodoro" starts at the left edge of the screen, is exactly as wide as the screen and ends exactly at the bottom of the screen
- **AND** no countdown is shown
- **AND** the link "Learn language" and the button "Profile menu" in the header are visible, start below the area the device keeps at the top, and lie entirely between the left and right edges of the screen
- **AND** the page is exactly as wide as the screen
- **AND** 30 dots labelled "State: New" are shown below the flashcard, their area entirely visible, and none in the header
- **WHEN** the learner presses "Profile menu"
- **THEN** the menu opens and offers "Settings"

#### Scenario: The bar reaches the bottom edge below the grading controls

- **GIVEN** a signed-in learner studying "Goethe A1" (identifier goethe-a1) with a revealed card and a running Pomodoro, on a screen of 390 by 844 pixels with the device keeping 20 pixels at the bottom for itself
- **THEN** the progress bar "Study Pomodoro" ends exactly at the bottom of the screen
- **AND** it covers no part of "Incorrect", "Correct", "Card actions" or the area of the dots
- **AND** the flashcard and these controls are exactly where they are without a Pomodoro
