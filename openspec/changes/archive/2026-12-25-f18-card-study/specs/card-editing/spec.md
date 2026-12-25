## ADDED Requirements

### Requirement: Remove flag button

When the card is flagged, the Edit Card page SHALL show a "Remove flag" button on the heading's
line, between "Delete card" and "Update"; for a card that is not flagged it is not shown.

#### Scenario: Remove flag button is visible for flagged card

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card flagged-card-visible from page 9, for the German verb "sehen" with the forms "sieht", "sah" and "gesehen", the translations "látni" (Hungarian), "to see" (English) and "gseh" (Swiss German) and the chosen example "Ich sehe den Hund.", flagged
- **WHEN** the learner opens the Edit Card page of flagged-card-visible by its address
- **THEN** a button named "Remove flag" is shown

#### Scenario: Remove flag button is not visible for unflagged card

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card abfahren-elindulni from page 9, for the German verb "abfahren", not flagged
- **WHEN** the learner opens the Edit Card page of abfahren-elindulni
- **THEN** no button named "Remove flag" is shown
- **AND** the buttons "Delete card" and "Update" are shown

### Requirement: Removing the flag on the Edit Card page

"Remove flag" SHALL clear the card's flag and save at the same time any changes already made on the
page (as "Update" would, keeping the learning progress), then show "Flag removed successfully" and
no longer show "Remove flag".

#### Scenario: Remove flag unflags card in database

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card flagged-card-unflag from page 9, for the German verb "laufen" with the forms "läuft", "lief" and "gelaufen", the translations "futni" (Hungarian), "to run" (English) and "laufe" (Swiss German) and the chosen example "Er läuft schnell.", flagged
- **WHEN** the learner opens the Edit Card page of flagged-card-unflag by its address and clicks "Remove flag"
- **THEN** the message "Flag removed successfully" is shown
- **AND** the button "Remove flag" is no longer shown
- **AND** the product remembers flagged-card-unflag as not flagged

#### Scenario: Remove flag also saves the changes made on the page

- **GIVEN** a signed-in learner on the Edit Card page of the flagged vocabulary card flagged-card-unflag with the Hungarian translation "futni", in the review state with 4 repetitions, due in 2 days
- **WHEN** the learner changes the Hungarian translation to "rohanni" and clicks "Remove flag"
- **THEN** the message "Flag removed successfully" is shown
- **AND** flagged-card-unflag is not flagged and has the Hungarian translation "rohanni"
- **AND** it is still in the review state with 4 repetitions, due in 2 days

### Requirement: A failed flag removal

When removing the flag fails, the failure SHALL be reported like any failed request, the message
"Failed to remove flag" SHALL be shown, and the card stays flagged with "Remove flag" still shown.

#### Scenario: Removing the flag fails

- **GIVEN** a signed-in learner on the Edit Card page of the flagged vocabulary card flagged-card-unflag
- **WHEN** the learner clicks "Remove flag" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the message "Failed to remove flag" is shown
- **AND** "Flag removed successfully" is not shown
- **AND** the button "Remove flag" is still shown and flagged-card-unflag is still flagged

### Requirement: Who may remove a flag

Removing a card's flag SHALL require a signed-in learner allowed to create decks; anyone else is
refused as forbidden and the card stays flagged.

#### Scenario: Removing a flag requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the source "Goethe A1" (identifier goethe-a1) holding the flagged vocabulary card flagged-card-unflag
- **WHEN** a request from the app's own site asks to remove the flag of flagged-card-unflag
- **THEN** the request is refused as forbidden
- **AND** flagged-card-unflag is still flagged
