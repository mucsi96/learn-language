## MODIFIED Requirements

### Requirement: Switching to a source without a PDF

Choosing an image collection in the switcher SHALL open its page viewer (see `image-sources`) at its last visited page,
or at page 1 when none has been visited yet. Choosing a JSON source SHALL open its JSON page (see `json-card-import`), a
word triage source its Import Words page (see `word-triage`), an audio collection its Stories page (see
`story-listening`), and a source added by an e-book lookup, which has no pages, the draft view of its Cards page (see
`card-management`).

#### Scenario: To a JSON source

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the JSON source "CKAD Prep" (identifier ckad-prep)
- **WHEN** the learner presses the button "Goethe A1" and chooses "CKAD Prep"
- **THEN** the browser tab title is "JSON / ckad-prep | Learn language"
- **AND** the button "Import JSON" is shown

#### Scenario: To the source of an e-book

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the source "Level Book" (identifier level-book) added by an e-book lookup, holding the draft card haus-haz and the card baum-fa that is ready to study
- **WHEN** the learner presses the button "Goethe A1" and chooses "Level Book"
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** in the "Readiness" filter only "DRAFT" is chosen, and the "Cards" table has exactly one row, with ID "haus-haz"

#### Scenario: To an image collection and back

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9, which has the text "die Abfahrt", and the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), last visited at page 2
- **WHEN** the learner opens page 9 of goethe-a1 by its address, presses the button "Goethe A1" and chooses "Arbeitsblatt"
- **THEN** the address names the source arbeitsblatt and the page 2
- **AND** the picture "zwei.png" is shown, the main heading is "Arbeitsblatt" and the header shows a button named "Arbeitsblatt"
- **WHEN** the learner presses the button "Arbeitsblatt" and chooses "Goethe A1"
- **THEN** the text "die Abfahrt" is shown and the field "Page" shows 9

#### Scenario: To an image collection that was never opened

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images, of which no page has been visited
- **WHEN** the learner presses the button "Goethe A1" and chooses "Arbeitsblatt"
- **THEN** the region "Image upload dropzone" is shown and the field "Page" shows 1

#### Scenario: To a word triage source

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner presses the button "Goethe A1" and chooses "Word Triage A1"
- **THEN** the browser tab title is "Word Triage | Learn language" and the address names the source word-triage-a1
- **AND** the name "Word Triage A1" and the heading "Drop a word list" are shown

#### Scenario: To an audio collection

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the audio collection "Other stories" (identifier other-stories), whose folder holds the story "Ein gutes Haus"
- **WHEN** the learner presses the button "Goethe A1" and chooses "Other stories"
- **THEN** the browser tab title is "Source Content | Learn language" and the address names the source other-stories
- **AND** the main heading "Other stories" and the link "Ein gutes Haus" are shown
