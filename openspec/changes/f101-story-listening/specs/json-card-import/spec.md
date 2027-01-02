## MODIFIED Requirements

### Requirement: Source switcher on the JSON page

The JSON page SHALL show in the header the same source switcher as the page viewer (see `source-pages`): named after the
source shown, or "Select source" for an unknown source, with the same entries, each opening that source's own page.
Choosing the source shown SHALL keep the learner on its JSON page.

#### Scenario: From a JSON source to a PDF source

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) and the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9, which has the text "die Abfahrt"
- **WHEN** the learner opens the JSON page of ckad-prep and presses the button "CKAD Prep" in the header
- **THEN** the menu shows exactly the entries "CKAD Prep" and "Goethe A1", in this order and without counts
- **WHEN** the learner chooses "Goethe A1"
- **THEN** the text "die Abfahrt" is shown and the field "Page" shows 9

#### Scenario: From one JSON source to another

- **GIVEN** a signed-in learner with the JSON sources "CKAD Prep" (identifier ckad-prep) without cards and "CKAD Count" (identifier ckad-count) holding 3 cards that are ready to study
- **WHEN** the learner opens the JSON page of ckad-prep, presses the button "CKAD Prep" in the header and chooses "CKAD Count"
- **THEN** the main heading is "CKAD Count" and the page shows "3 cards in this source"
- **AND** the browser tab title is "JSON / ckad-count | Learn language"

#### Scenario: Choosing the JSON source shown

- **GIVEN** a signed-in learner on the JSON page of the JSON source "CKAD Prep" (identifier ckad-prep)
- **WHEN** the learner presses the button "CKAD Prep" in the header and chooses "CKAD Prep"
- **THEN** the main heading is still "CKAD Prep" and the button "Import JSON" is shown

#### Scenario: The switcher for an unknown JSON source

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) and without a source with the identifier no-such-source
- **WHEN** the learner opens the JSON page of no-such-source by its address
- **THEN** the header shows a button named "Select source"

#### Scenario: From a JSON source to an image collection

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) and the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), last visited at page 2
- **WHEN** the learner opens the JSON page of ckad-prep, presses the button "CKAD Prep" in the header and chooses "Arbeitsblatt"
- **THEN** the picture "zwei.png" is shown and the field "Page" shows 2

#### Scenario: From a JSON source to a word triage source

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) and the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner opens the JSON page of ckad-prep, presses the button "CKAD Prep" in the header and chooses "Word Triage A1"
- **THEN** the name "Word Triage A1" and the heading "Drop a word list" are shown

#### Scenario: From a JSON source to an audio collection

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) and the audio collection "Other stories" (identifier other-stories), whose folder holds the story "Ein gutes Haus"
- **WHEN** the learner opens the JSON page of ckad-prep, presses the button "CKAD Prep" in the header and chooses "Other stories"
- **THEN** the main heading "Other stories" and the link "Ein gutes Haus" are shown
