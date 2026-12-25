## ADDED Requirements

### Requirement: Card actions menu

While a card's answer is revealed, the "Card actions" menu next to the grading buttons SHALL offer,
in this order: "Skip Card", "Flag Card" (or, when the card is flagged, "Remove Flag" instead) and
"Edit Card". The menu is not shown while the answer is hidden (see "Skipping a card").

#### Scenario: Flag card menu item visible in context menu

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card testen-tesztelni from page 15, for the German verb "testen" with the forms "testet", "testete" and "getestet", the translations "tesztelni" (Hungarian), "to test" (English) and "teste" (Swiss German) and the chosen example "Wir testen das System.", not flagged, in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", clicks the flashcard showing "tesztelni" and opens "Card actions"
- **THEN** the menu offers "Flag Card"

#### Scenario: Edit card menu item visible in context menu

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card bearbeiten-szerkeszteni from page 20, for the German verb "bearbeiten" with the forms "bearbeitet", "bearbeitete" and "bearbeitet", the translations "szerkeszteni" (Hungarian), "to edit" (English) and "bearbeite" (Swiss German) and the chosen example "Ich bearbeite das Dokument.", in the learning state, due now
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", clicks the flashcard showing "szerkeszteni" and opens "Card actions"
- **THEN** the menu offers "Edit Card"

#### Scenario: The menu lists its actions in order

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the vocabulary card testen-tesztelni, not flagged, shown and its answer revealed
- **WHEN** the learner opens "Card actions"
- **THEN** the menu offers, in this order, "Skip Card", "Flag Card" and "Edit Card"
- **AND** it does not offer "Remove Flag"

### Requirement: Flagging a card while studying

"Flag Card" SHALL mark the current card as flagged, and "Remove Flag" SHALL clear that mark. The
product remembers for every card whether it is flagged; a new card is not flagged. After flagging,
the "Card actions" menu of that card offers "Remove Flag"; after removing the flag it offers "Flag
Card" again. A flagged card is studied like any other card.

#### Scenario: Flag card sets flagged in database

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card markieren-megjelolni from page 25, for the German verb "markieren" with the forms "markiert", "markierte" and "markiert", the translations "megjelölni" (Hungarian), "to mark" (English) and "markiere" (Swiss German) and the chosen example "Ich markiere die wichtigen Stellen.", not flagged, in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", clicks the flashcard showing "megjelölni", opens "Card actions" and chooses "Flag Card"
- **THEN** the product remembers markieren-megjelolni as flagged
- **AND** markieren-megjelolni is still ready to study

#### Scenario: Unflag card via context menu

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card erste-elso from page 30, for the German adjective "erste" with the translations "első" (Hungarian), "first" (English) and "erschti" (Swiss German) and the chosen example "Das ist meine erste Karte.", flagged, in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", clicks the flashcard showing "első" and opens "Card actions"
- **THEN** the menu offers "Remove Flag"
- **WHEN** the learner chooses "Remove Flag"
- **THEN** the product remembers erste-elso as not flagged

### Requirement: Flagging is not a grading

Flagging a card or removing its flag SHALL NOT grade it: the same card stays shown with its answer
revealed, it keeps its place in the session, and its readiness, learning state, schedule,
repetitions and lapses stay unchanged, with no grading remembered for it.

#### Scenario: Flagging keeps the card shown and ungraded

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the new state with 0 repetitions and 0 lapses, not flagged: markieren-megjelolni translated as "megjelölni", due two hours ago, and erste-elso translated as "első", due one hour ago
- **AND** the learner has started a study session of goethe-a1 and revealed the flashcard showing "megjelölni"
- **WHEN** the learner opens "Card actions" and chooses "Flag Card"
- **THEN** the flashcard still shows "megjelölni" with its answer revealed and the button "Correct" shown
- **AND** markieren-megjelolni is still in the new state with 0 repetitions and 0 lapses, due two hours ago, and no grading is remembered for it
- **WHEN** the learner opens "Card actions" again
- **THEN** the menu offers "Remove Flag" and not "Flag Card"
- **WHEN** the learner presses "Correct"
- **THEN** the flashcard shows "első"

### Requirement: A failed flagging

When flagging a card or removing its flag fails, the failure SHALL be reported like any failed
request, the card SHALL keep its previous mark and stay shown.

#### Scenario: A failed flagging keeps the card unflagged

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the vocabulary card markieren-megjelolni, not flagged, shown and its answer revealed
- **WHEN** the learner opens "Card actions", chooses "Flag Card" and saving the flag fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** markieren-megjelolni is still not flagged
- **AND** the flashcard still shows "megjelölni"

### Requirement: Who may flag a card

Flagging a card and removing its flag SHALL require a signed-in learner allowed to create decks;
anyone else is refused as forbidden and the card's mark stays unchanged.

#### Scenario: Flagging requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card markieren-megjelolni, not flagged
- **WHEN** a request from the app's own site asks to flag markieren-megjelolni
- **THEN** the request is refused as forbidden
- **AND** markieren-megjelolni is still not flagged

### Requirement: Editing a card while studying

"Edit Card" SHALL open the Edit Card page of the current card (see the card-editing capability),
showing that card's content ready to change.

#### Scenario: Edit card button navigation

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card navigieren-navigalni from page 35, for the German verb "navigieren" with the forms "navigiert", "navigierte" and "navigiert", the translations "navigálni" (Hungarian), "to navigate" (English) and "navigiere" (Swiss German) and the chosen example "Ich navigiere durch die Seiten.", in the learning state at learning step 1, due now
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", clicks the flashcard showing "navigálni", opens "Card actions" and chooses "Edit Card"
- **THEN** the Edit Card page of navigieren-navigalni is shown with the browser tab title "Edit Card | Learn language"
- **AND** its field "German translation" shows "navigieren"
