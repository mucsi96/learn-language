# Spec Delta

## MODIFIED Requirements

### Requirement: Simple card faces

A simple card SHALL be shown as a flashcard. Its front shows, above the question, the card's
category (labelled "Category") and topic (labelled "Topic") when the card has them, and then the
front text. Once revealed, the back text is shown below the front, separated from it by a line;
before that the back text is not shown. A simple card SHALL offer an answer field only
when its source has typing practice turned on (see `typing-practice`).

#### Scenario: A card without category and topic shows only its front

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", without topic or category, due now
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the flashcard shows "What is a Pod?"
- **AND** nothing labelled "Topic" or "Category" is shown

### Requirement: Study keys leave typing and shortcuts alone

The study keys (Enter, h, l, j, k and the Red and Green remote keys) SHALL do nothing while the
focus is in a text field or the learner is composing text, so typing never turns or grades a card,
and when pressed together with Ctrl, Alt or the Command/Windows key, so the browser's and the
system's shortcuts keep working. The one exception is Enter in the field "Your answer" of a
simple card, which reveals the card's answer (see `typing-practice`).

#### Scenario: Keys with Ctrl, Alt or Command do nothing

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner presses Ctrl and h together, Alt and l together, and Command and Enter together
- **THEN** the answer is still hidden and the button "Correct" is not shown
- **WHEN** the learner reveals the card and presses Ctrl and k together
- **THEN** the flashcard still shows "piros" with its answer revealed
- **AND** no grading is remembered

#### Scenario: Typing in a text field does not turn or grade the card

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" revealed, and the focus in a text field on the study page
- **WHEN** the learner types "hjkl" and presses Enter
- **THEN** the flashcard still shows "piros" with its answer revealed
- **AND** no grading is remembered
