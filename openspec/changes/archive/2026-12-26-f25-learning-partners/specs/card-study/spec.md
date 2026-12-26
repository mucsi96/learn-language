## MODIFIED Requirements

### Requirement: Order of the session

A starting session SHALL order its cards earliest due first; with a new-card limit, the cards that
are not new come first and the new cards after them, each group earliest due first. A session
studied together SHALL instead start in the order of "Each person's hardest cards come first" in
`learning-partners`. In every session a graded or skipped card SHALL move behind all other cards, so
a card graded Incorrect comes back only after every card that was ahead of it.

#### Scenario: Most recently reviewed card moves to back of queue

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding three ready simple cards in the learning state at their second learning step, each with a stability of 0.4 and a difficulty of 5: erste-elso2 with the front "első", due and last graded three days ago; zweite-masodik3 with the front "második", due and last graded two days ago; and dritte-harmadik2 with the front "harmadik", due and last graded yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "első"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "második"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "harmadik"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "első"

#### Scenario: Card graded with Incorrect reappears after other due cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: wiederkommen-visszajonni with the front "visszajönni", due yesterday at 08:00, and warten-varni with the front "várni", due yesterday at 09:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "visszajönni"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "várni"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "visszajönni"

#### Scenario: Cards that are not new come before new cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding three ready simple cards: neu-uj with the front "új", in the new state, due three days ago; alt-regi with the front "régi", in the review state with 3 repetitions, due yesterday; and lern-tanul with the front "tanul", in the learning state, due two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanul"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "régi"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "új"
