# Spec Delta

## MODIFIED Requirements

### Requirement: Closing the progress dialog

While cards are being completed the dialog SHALL NOT be closable, neither with Escape nor by clicking
beside it. When all are finished, completed or failed, it SHALL offer the link "Review cards", which
closes it and opens the Cards In Review page (see `card-approval`), next to the button "Close", and
stay open until the learner uses one of them. The message "N card(s) completed" SHALL appear without waiting for that.

#### Scenario: The dialog stays until all cards are finished

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **WHEN** the learner completes gehen and presses Escape and clicks beside the dialog before "gpt-5.6-sol" answers
- **THEN** the dialog is still shown, without a button "Close" and without a link "Review cards"
- **WHEN** "gpt-5.6-sol" answers "Megyek."
- **THEN** the message "1 card(s) completed", the link "Review cards" and the button "Close" are shown in addition to the dialog
- **WHEN** the learner clicks "Close"
- **THEN** the dialog is gone, and the draft view has no rows and no card is selected

#### Scenario: Going on to review the completed cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card laufen for "laufen" with all three translations and no examples
- **WHEN** the learner completes laufen, and "gpt-5.6-sol" answers that it is a verb
- **THEN** the dialog offers the link "Review cards" next to "Close"
- **WHEN** the learner clicks "Review cards"
- **THEN** the dialog is gone, the heading "Cards In Review" is shown, and the field "German translation" shows "laufen"

### Requirement: Progress dialog on a phone

On a phone-sized screen the dialog SHALL fit the screen, however many cards are completed: a longer
content scrolls inside the dialog, long reasons wrap, and "Review cards" and "Close" can always be reached.

#### Scenario: Many failures on a phone-sized screen

- **GIVEN** a signed-in learner without enabled models, on a screen 390 pixels wide and 844 pixels high, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding 60 draft grammar cards, satz-01 to satz-60, without translations
- **WHEN** the learner completes all 60
- **THEN** the dialog shows "0 / 60" and lists 60 failures, the last of which can be reached by scrolling
- **AND** neither the page nor the dialog scrolls sideways, and "Review cards" and "Close" are within the screen
- **WHEN** the learner taps "Close"
- **THEN** the dialog is gone
