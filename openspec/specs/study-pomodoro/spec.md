# study-pomodoro Specification

## Purpose

The Pomodoro, a 25-minute focus timer that starts by itself when the learner studies: when it starts and what leaves it running, the progress bar that shows it on study pages, and the sign for a break when its time is up.

## Requirements

### Requirement: Studying starts the Pomodoro

The Pomodoro is a timer of 25 minutes. When the learner presses "Start study session" or "Continue
study session" and the session opens, even with no card to show, a Pomodoro SHALL start at that
moment if the learner has none running: none was started yet or the last one's time is up. It is
shown once it is saved. There is no separate control to start it, and opening a study page alone
SHALL NOT start it.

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
session, visiting other pages, reloading the page or closing the app SHALL neither stop, extend nor
restart it. The time SHALL be measured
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
- **WHEN** the learner reloads the page
- **THEN** the progress bar is at 8% before "Continue study session" is pressed
- **WHEN** the learner presses "Continue study session"
- **THEN** the same session goes on: the flashcard shows "tanulni", and the progress bar is still at 8%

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

### Requirement: Studying goes by the remembered Pomodoro

Whether a Pomodoro is running when a session is started or continued SHALL be decided by the one the
product remembers at that moment, not by the one the window shows. One that was started in another
window or on another device SHALL run on, and the window SHALL then show it.

#### Scenario: A Pomodoro started in another window runs on

- **GIVEN** a signed-in learner with the sources "Goethe A1" (identifier goethe-a1) and "Other" (identifier other), both without cards, no Pomodoro started yet, and the study page of goethe-a1 open in a first window and that of other in a second window
- **WHEN** the learner presses "Start study session" in the first window, and 10 minutes later presses "Start study session" in the second window, which has shown no progress bar "Study Pomodoro" until then
- **THEN** the progress bar "Study Pomodoro" in the second window is at 40%
- **AND** the one in the first window is still at 40%
- **WHEN** the learner reloads both windows
- **THEN** both show the progress bar "Study Pomodoro" at 40%

### Requirement: The Pomodoro is remembered for the learner

The product SHALL remember each learner's latest Pomodoro and the moment it ends. Whenever the
learner opens the app, in any tab, browser or device, also after the product was restarted, study
pages SHALL show it with its end unchanged, before a session is started or continued. The browser
SHALL keep nothing about it: it is asked for anew each time the app is opened, never taken from a
stored copy.

#### Scenario: A running Pomodoro survives closing the tab and a restart of the product

- **GIVEN** a signed-in learner who pressed "Start study session" on the study page of the source "Goethe A1" (identifier goethe-a1) 1 minute ago, so that the progress bar "Study Pomodoro" is at 4%
- **WHEN** the learner closes the tab, the product is restarted, and 1 minute after closing it the learner opens the study page of goethe-a1 in a new tab
- **THEN** the progress bar "Study Pomodoro" is at 8%
- **AND** nothing the browser has stored for the app is about the Pomodoro
- **WHEN** the learner presses "Continue study session"
- **THEN** the progress bar is still at 8%
- **AND** the remembered end of the Pomodoro is still 25 minutes after its start

#### Scenario: The Pomodoro is there in another browser

- **GIVEN** a signed-in learner who started a Pomodoro 10 minutes ago by starting a session of "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner signs in with another browser, which has never opened the app, and opens the study page of goethe-a1
- **THEN** the progress bar "Study Pomodoro" is at 40%

### Requirement: Restoring does not hold up studying

Until the remembered Pomodoro is restored, study pages SHALL show no progress bar and no error, and
the learner can already start or continue a session. A restoring that finishes late SHALL NOT replace
what starting or continuing has shown since.

#### Scenario: Studying starts before the Pomodoro is restored

- **GIVEN** a signed-in learner whose Pomodoro started 10 minutes ago, with the source "Goethe A1" (identifier goethe-a1) without a session of today, and restoring the Pomodoro taking long
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the button "Start study session" is shown, and no progress bar "Study Pomodoro" and no error yet
- **WHEN** the learner presses "Start study session" and the product answers
- **THEN** the progress bar "Study Pomodoro" is at 40%
- **AND** it is still at 40% after the delayed restoring is done, and the remembered Pomodoro is unchanged

### Requirement: A finished Pomodoro stays finished

A remembered Pomodoro whose time is up, however long ago, SHALL be shown as finished on study pages
when the app is opened. Opening the app or a study page SHALL NOT start a new one; only starting or
continuing a session does.

#### Scenario: Restoring a finished Pomodoro does not restart it until study is started

- **GIVEN** a signed-in learner whose Pomodoro ended 1 minute ago, and the source "Goethe A1" (identifier goethe-a1) without cards and without a session of today
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the progress bar "Study Pomodoro" is at 100% and "Time for a break!" is announced
- **AND** the remembered Pomodoro is still the one that ended 1 minute ago
- **WHEN** the learner presses "Start study session"
- **THEN** the progress bar "Study Pomodoro" is at 0% and "Time for a break!" is no longer announced
- **WHEN** the learner reloads the page
- **THEN** the progress bar "Study Pomodoro" is still at 0%

#### Scenario: A Pomodoro finished yesterday

- **GIVEN** a signed-in learner whose Pomodoro ended yesterday at 18:00
- **WHEN** the learner opens the study page of the source "Goethe A1" (identifier goethe-a1) today
- **THEN** the progress bar "Study Pomodoro" is at 100% and "Time for a break!" is announced

### Requirement: Failed saving keeps the shown Pomodoro

When a session is started or continued and the Pomodoro cannot be looked up or saved, the session
SHALL open all the same. The remembered Pomodoro and the one the window shows, if any, SHALL stay as
they were, a running one running on. Starting or continuing a session again tries again. In addition
to the app's general notification about failed requests, one SHALL say "Could not save Pomodoro.
Please retry."; it can be dismissed and goes away after about 5 seconds.

#### Scenario: A running Pomodoro runs on when saving fails

- **GIVEN** a signed-in learner who has just started a session of "Goethe A1" (identifier goethe-a1, one ready card lernen, translated as "tanulni", due now), so that the progress bar "Study Pomodoro" is at 0%
- **WHEN** looking up and saving the Pomodoro begin to fail on the product's side, and the learner goes to the home page, back to the study page of goethe-a1 and presses "Continue study session"
- **THEN** a notification shows "Could not save Pomodoro. Please retry.", which can be dismissed and otherwise goes away after about 5 seconds
- **AND** the flashcard shows "tanulni"
- **AND** the remembered Pomodoro is unchanged
- **WHEN** 1 minute passes
- **THEN** the progress bar "Study Pomodoro" is at 4%
- **WHEN** looking up and saving work again and the learner goes to the home page, back to the study page of goethe-a1 and presses "Continue study session"
- **THEN** no new notification "Could not save Pomodoro. Please retry." is shown and the progress bar is at 4%
- **WHEN** the learner reloads the page
- **THEN** the progress bar "Study Pomodoro" is at 4%

#### Scenario: A finished Pomodoro stays finished when saving fails

- **GIVEN** a signed-in learner whose Pomodoro ended 1 minute ago, on the study page of "Goethe A1" (identifier goethe-a1) without cards, with saving the Pomodoro failing on the product's side
- **WHEN** the learner presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** a notification shows "Could not save Pomodoro. Please retry."
- **AND** the progress bar "Study Pomodoro" is still at 100% and "Time for a break!" is still announced
- **WHEN** saving works again and the learner goes to the home page, back to the study page of goethe-a1 and presses "Continue study session"
- **THEN** the progress bar "Study Pomodoro" is at 0%

#### Scenario: The first Pomodoro cannot be saved

- **GIVEN** a signed-in learner without any Pomodoro yet, on the study page of "Goethe A1" (identifier goethe-a1) without cards, with saving the Pomodoro failing on the product's side
- **WHEN** the learner presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** a notification shows "Could not save Pomodoro. Please retry."
- **AND** no progress bar "Study Pomodoro" is shown, also after the page is reloaded

### Requirement: Failed loading offers a retry

When the Pomodoro cannot be loaded as the app is opened, study pages SHALL show the alert "Could not
load Pomodoro." with a button "Retry Pomodoro", and no progress bar. The button loads it again: on
success the alert SHALL disappear and the Pomodoro, if any, be shown; on failure the alert SHALL be
shown again. The learner can study meanwhile, and a session start or continuation that reaches the
remembered Pomodoro SHALL also remove the alert.

#### Scenario: Failed restoration offers a retry without replacing the saved Pomodoro

- **GIVEN** a signed-in learner whose Pomodoro started 10 minutes ago, with the source "Goethe A1" (identifier goethe-a1) without cards and without a session of today, and loading and saving the Pomodoro failing on the product's side
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** an alert shows "Could not load Pomodoro." with the button "Retry Pomodoro", and no progress bar "Study Pomodoro" is shown
- **WHEN** the learner presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** a notification shows "Could not save Pomodoro. Please retry."
- **AND** the remembered Pomodoro is unchanged and the alert is still shown
- **WHEN** the learner presses "Retry Pomodoro" while loading still fails
- **THEN** the alert "Could not load Pomodoro." is shown with the button "Retry Pomodoro"
- **WHEN** loading works again and the learner presses "Retry Pomodoro"
- **THEN** the progress bar "Study Pomodoro" is at 40%
- **AND** the alert is gone

#### Scenario: Starting to study recovers from a failed loading

- **GIVEN** a signed-in learner whose Pomodoro started 10 minutes ago, on the study page of "Goethe A1" (identifier goethe-a1) without a session of today, showing the alert "Could not load Pomodoro."
- **WHEN** loading and saving work again and the learner presses "Start study session"
- **THEN** the progress bar "Study Pomodoro" is at 40%
- **AND** the alert is gone

### Requirement: The loading alert appears only on study pages

The alert about a Pomodoro that could not be loaded SHALL be shown on study pages only, leaving the
header's controls visible and usable. A learner who has no Pomodoro yet SHALL see no alert.

#### Scenario: The alert is shown only on study pages

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1), and loading the Pomodoro failing on the product's side
- **WHEN** the learner opens the home page
- **THEN** "Could not load Pomodoro." and "Retry Pomodoro" are not shown
- **WHEN** the learner goes from there to the study page of goethe-a1, on a screen of 390 by 844 pixels
- **THEN** the alert "Could not load Pomodoro." with the button "Retry Pomodoro" is shown
- **AND** the link "Learn language" and the button "Profile menu" are entirely visible, and the page is exactly as wide as the screen

### Requirement: A newer Pomodoro is never overwritten

A change to the Pomodoro SHALL be accepted only if the Pomodoro it was based on is still the
remembered one. If it has changed meanwhile, in another window or on another device, the change SHALL
be refused, the newer Pomodoro stays, and the window whose change was refused treats it as failed
saving. Of several changes made at the same time from the same starting point, exactly one SHALL be
accepted.

#### Scenario: Two windows start a Pomodoro at the same time

- **GIVEN** a signed-in learner without any Pomodoro yet, with the sources "Goethe A1" (identifier goethe-a1) and "Other" (identifier other), both without cards and each open on its study page in its own window
- **WHEN** both windows have found that no Pomodoro is running, and then both save a new one, with ends 1 second apart
- **THEN** exactly one of the two is accepted and remembered
- **AND** the window whose Pomodoro was refused shows the notification "Could not save Pomodoro. Please retry." and no progress bar "Study Pomodoro", while its session is open with "All caught up!"
- **WHEN** the learner reloads both windows
- **THEN** both show the progress bar "Study Pomodoro" of the accepted one

#### Scenario: A change based on an outdated Pomodoro is refused

- **GIVEN** a signed-in learner whose Pomodoro ended 30 minutes ago, and a first window that has looked it up in order to start a new one but has not saved yet
- **WHEN** a second window starts a new Pomodoro, and then the first window saves its own
- **THEN** the save of the first window is refused
- **AND** the remembered Pomodoro is the one started by the second window, with its end unchanged

### Requirement: Only a possible Pomodoro is remembered

The product SHALL refuse as invalid, without changing what it remembers, a running Pomodoro that has
no end or whose end is not a possible moment, and a change that does not say which remembered
Pomodoro, or that none, it is based on. A possible end is any moment after the start of 1 January
1970 (UTC), including one already past; that moment itself and anything before it is not.

#### Scenario: Impossible Pomodoros are refused

- **GIVEN** a signed-in learner without any Pomodoro yet
- **WHEN** each of these is sent to be remembered: a Pomodoro without an end, one ending exactly at the start of 1 January 1970 (UTC), one ending 1 second before that, one ending in 25 minutes that does not say what it is based on, and one ending in 25 minutes that says it is based on something that can never have been remembered
- **THEN** each of the five is refused as invalid
- **AND** the learner still has no Pomodoro

#### Scenario: An end already past is possible

- **GIVEN** a signed-in learner without any Pomodoro yet
- **WHEN** a Pomodoro that ended 1 minute ago, based on there being none, is sent to be remembered
- **THEN** it is accepted
- **AND** the remembered Pomodoro is the one that ended 1 minute ago

### Requirement: Each learner has their own Pomodoro

A learner SHALL see and change only their own Pomodoro. Whose it is SHALL be decided by the sign-in
alone; naming another learner in a request SHALL make no difference. The app's rules for signed-in
learners and for changes only from the app's own site apply to the Pomodoro as to all data.

#### Scenario: Two learners do not share a Pomodoro

- **GIVEN** the learners Anna and Ben, the sources "Goethe A1" (identifier goethe-a1) and "Other" (identifier other), both without cards, and a Pomodoro that Anna started 10 minutes ago, while Ben has none
- **WHEN** Ben, signed in, opens the study page of other
- **THEN** no progress bar "Study Pomodoro" is shown
- **WHEN** Ben presses "Start study session"
- **THEN** Ben sees the progress bar "Study Pomodoro" at 0%
- **WHEN** Anna, signed in, opens the study page of goethe-a1
- **THEN** Anna sees the progress bar "Study Pomodoro" at 40%

#### Scenario: The Pomodoro of another learner cannot be reached

- **GIVEN** the learner Anna with a Pomodoro started 10 minutes ago, and the learner Ben without one
- **WHEN** the Pomodoro is asked for with Ben's sign-in while the request names Anna as the learner
- **THEN** the answer is that there is no Pomodoro
- **WHEN** the Pomodoro is asked for without any sign-in
- **THEN** the request is refused as not signed in
- **WHEN** a new Pomodoro is sent with Ben's sign-in, once without an origin and once with the origin "https://attacker.example"
- **THEN** both are refused as forbidden
- **AND** Ben still has no Pomodoro, and Anna's is unchanged

### Requirement: Who may see and save the Pomodoro

Seeing the Pomodoro and saving it SHALL both require a signed-in learner allowed to read their
decks. The permission to create decks is not needed for either, so whoever may start a study session
also gets a Pomodoro. Anyone else is refused as forbidden and nothing that is remembered changes.

#### Scenario: Permission to read decks is enough for the Pomodoro

- **GIVEN** a signed-in learner who may read decks but not create them, without any Pomodoro yet, and the source "Goethe A1" (identifier goethe-a1) without cards
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** the progress bar "Study Pomodoro" is shown at 0%
- **AND** no notification "Could not save Pomodoro. Please retry." is shown
- **WHEN** the learner reloads the page
- **THEN** the progress bar "Study Pomodoro" is still at 0%

#### Scenario: The Pomodoro requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and for whom no Pomodoro is remembered
- **WHEN** a request of the learner from the app's own site asks for the Pomodoro
- **THEN** the request is refused as forbidden
- **WHEN** a request of the learner from the app's own site sends a new Pomodoro ending in 25 minutes, based on there being none
- **THEN** the request is refused as forbidden
- **AND** still no Pomodoro is remembered for the learner
