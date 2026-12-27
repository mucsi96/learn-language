## MODIFIED Requirements

### Requirement: Starting a study session

Pressing "Start study session" SHALL start the source's study session of the learner's day. Within
the source's limits, it takes in the source's cards ready to study that are due before the end of
the learner's day in their time zone; drafts, cards waiting in review and later cards are left out.
After the preview of new cards, if one is shown (see `new-card-introduction`), it shows one card at
a time, answer hidden, in the session's order, or "All caught up" when no card is due.

#### Scenario: The earliest due card is shown first

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two days ago, and ckad-service with the front "What is a Service?", due yesterday
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** a flashcard showing "What is a Pod?" is shown
- **AND** "What is a Service?" is not shown

#### Scenario: Draft cards are not studied

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the draft simple card ckad-draft with the front "What is a Deployment?", due yesterday
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** "What is a Deployment?" is not shown

#### Scenario: Cards with in review readiness not shown on study page

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two simple cards due yesterday: verstehen with the front "érteni", in the new state and still waiting in review (not ready to study), and lernen with the front "tanulni", ready to study and in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanulni"
- **AND** "érteni" is not shown
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "érteni" has not been shown at any time during the session

#### Scenario: Cards due later today are included but cards due tomorrow are not

- **GIVEN** a signed-in learner at 10:00 in their time zone, with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding three ready simple cards in the new state: jetzt-most with the front "most", due yesterday; spater-kesobb with the front "később", due today at 23:59 in the learner's time zone; and morgen-holnap with the front "holnap", due tomorrow at 10:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "most"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "később"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "most"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "később"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "holnap" has not been shown at any time during the session

#### Scenario: Starting with nothing due shows the empty state

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod in the review state, due in 5 days
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** no flashcard is shown

### Requirement: Gaps in a grammar sentence

The German sentence of a grammar card SHALL mark each word or group of words to practise by
enclosing it in square brackets, for example "Ich gehe [jeden] Tag in die Schule.". Each such
bracketed part is a gap; a sentence may have any number of gaps, including none. The flashcard never
shows the brackets: on it, a gap stands in place of its bracketed words. A pair of brackets with
nothing between them is not a gap and is shown as written.

#### Scenario: Several gaps in one sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card perfekt-zwei, in the new state and due now, whose chosen sentence is the German "Ich [habe] gestern Pizza [gegessen]." translated as "Tegnap pizzát ettem." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Ich", "gestern Pizza" and two gaps
- **AND** "habe" and "gegessen" cannot be read on the flashcard
- **AND** no "[" or "]" is shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows the sentence "Ich habe gestern Pizza gegessen." with "habe" and "gegessen" highlighted
- **AND** no "[" or "]" is shown

#### Scenario: A sentence without gaps is shown whole on both faces

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card ohne-luecke, due now, whose chosen sentence is the German "Ich wohne in Berlin." translated as "Berlinben lakom." in Hungarian
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard shows "Ich wohne in Berlin." and no gap
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "Ich wohne in Berlin." with no highlighted words
