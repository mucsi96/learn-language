## MODIFIED Requirements

### Requirement: Studying starts the Pomodoro

The Pomodoro is a timer of 25 minutes. When the learner starts or continues a session and it opens,
even with no card to show, a Pomodoro SHALL start if none is running or paused: none was started yet
or the last one's time is up. A paused one stays paused. When new cards are previewed first (see
`new-card-introduction`), this happens on "Continue to study" and not before. It is shown once it is
saved. No separate control starts it, and opening a study page alone SHALL NOT start it.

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

#### Scenario: The Pomodoro starts after the preview of new cards

- **GIVEN** a signed-in learner without any Pomodoro yet, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding the ready vocabulary card lernen, translated as "tanulni", in the new state and due now
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session" and reads the table "Today's new cards (1)" for 2 minutes
- **THEN** no progress bar "Study Pomodoro" is shown
- **WHEN** the learner presses "Continue to study"
- **THEN** the flashcard shows "tanulni" and the progress bar "Study Pomodoro" is shown at 0%

#### Scenario: A running Pomodoro runs on during the preview

- **GIVEN** a signed-in learner whose Pomodoro started 5 minutes ago, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding the ready vocabulary card lernen, translated as "tanulni", in the new state and due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the table "Today's new cards (1)" and the progress bar "Study Pomodoro" at 20% are shown
- **WHEN** 5 minutes pass and the learner presses "Continue to study"
- **THEN** the flashcard shows "tanulni" and the progress bar "Study Pomodoro" is at 40%

#### Scenario: A finished Pomodoro starts afresh only after the preview

- **GIVEN** a signed-in learner whose Pomodoro ended 1 minute ago, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding the ready vocabulary card lernen, translated as "tanulni", in the new state and due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the table "Today's new cards (1)" is shown and the progress bar "Study Pomodoro" is still at 100%
- **WHEN** the learner presses "Continue to study"
- **THEN** the progress bar "Study Pomodoro" is at 0%

#### Scenario: Studying goes on after the preview when the Pomodoro cannot be saved

- **GIVEN** a signed-in learner without any Pomodoro yet, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding the ready vocabulary card lernen, translated as "tanulni", in the new state and due now, with saving the Pomodoro failing on the product's side
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session" and then "Continue to study"
- **THEN** the flashcard shows "tanulni"
- **AND** a notification shows "Could not save Pomodoro. Please retry."
- **AND** no progress bar "Study Pomodoro" is shown
