## ADDED Requirements

### Requirement: Studying together with the source's partner

A study session that starts while its source has a learning partner (see `source-management`)
SHALL be studied together with that partner. When such a session starts, each of its cards SHALL be
given to one of the two people, alternating in the session's order (see `card-study`): the first
card to the learner, the second to the partner, the third to the learner, and so on. A session that
starts while its source has no partner is studied by the learner alone, and all its cards are the
learner's.

#### Scenario: Turns alternate between the learner and the partner

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards in the new state: erste-elso for the noun "erste" translated as "első", due two hours ago, and zweite-masodik for the noun "zweite" translated as "második", due one hour ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "első"
- **AND** the turn indicator shows "Test"
- **WHEN** the learner reloads the page and presses "Continue study session"
- **THEN** the flashcard shows the heading "első"
- **AND** the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows the heading "második"
- **AND** the turn indicator shows "Alice"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows the heading "első" again
- **AND** the turn indicator shows "Test"

### Requirement: A card keeps its person

In a session studied together, a card SHALL keep its person for the whole session: grading it,
skipping it or continuing the session later the same day does not change whose card it is. It is
always the turn of the person whose card is shown, so the same person can have two turns in a row.

#### Scenario: A card keeps its person, so a person can have two turns in a row

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds three ready vocabulary cards in the new state, translated as "eins-hu" due three hours ago, "zwei-hu" due two hours ago and "drei-hu" due one hour ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard shows "eins-hu" and the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Incorrect"
- **THEN** the flashcard shows "zwei-hu" and the turn indicator shows "Alice"
- **WHEN** the learner reveals the card, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "drei-hu" and the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Incorrect"
- **THEN** the flashcard shows "eins-hu" and the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Incorrect"
- **THEN** the flashcard shows "zwei-hu" and the turn indicator shows "Alice"

### Requirement: Turn indicator on the study page

While a card of a session studied together is shown, the study page's header navigation SHALL
show, directly before the source switcher, a status named "Current turn" with the name of the person
whose turn it is, announced politely by assistive technology. It SHALL stay visible while the answer
is revealed and SHALL show the next person's name as soon as the next card is shown.

#### Scenario: Study page shows turn indicator when source has learning partner

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding the ready vocabulary card test-card for the verb "lernen" translated as "tanulni", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** a turn indicator named "Current turn" is shown
- **AND** it is inside the header's navigation, next to the button "Goethe A1"

#### Scenario: Study page keeps turn indicator visible when card is revealed

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding the ready vocabulary card test-card for the verb "lernen" translated as "tanulni", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the turn indicator "Current turn" is shown
- **WHEN** the learner clicks the flashcard heading "tanulni" to reveal the answer
- **THEN** the turn indicator "Current turn" is still shown

### Requirement: When the turn indicator is hidden

The turn indicator SHALL NOT be shown before a session is started or continued, while the source
switcher's placeholder is shown, or when the session has no card left ("All caught up!").

#### Scenario: No turn indicator before the session starts

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding the ready vocabulary card test-card for the verb "lernen" translated as "tanulni", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the button "Start study session" is shown
- **AND** no turn indicator "Current turn" is shown

#### Scenario: The turn indicator disappears when everything is caught up

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding only the ready vocabulary card lernen-tanulni translated as "tanulni", in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 10 days ago, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals the card and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** no turn indicator "Current turn" is shown
- **AND** the header still shows the button "Goethe A1"

### Requirement: No turn indicator when studying alone

A session studied by the learner alone SHALL show no turn indicator, before, during or after
studying.

#### Scenario: Study page does not show turn indicator when source has no partner

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding the ready vocabulary card test-card for the verb "lernen" translated as "tanulni", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "tanulni"
- **AND** no turn indicator "Current turn" is shown

### Requirement: Name shown for the learner's turn

On the partner's turn the turn indicator SHALL show the partner's name as it was added. On the
learner's turn it SHALL show the learner's first name: the first name provided by the learner's
sign-in; when none is provided (or it is blank), the first word of the learner's full name; when
neither is available, "Me".

#### Scenario: The partner's turn shows the partner's name

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding two ready vocabulary cards in the new state, translated as "első" due two hours ago and "második" due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, reveals "első" and presses "Correct"
- **THEN** the flashcard shows "második"
- **AND** the turn indicator shows exactly "Alice"

#### Scenario: The learner's turn shows their first name

- **GIVEN** the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding the ready vocabulary card lernen-tanulni translated as "tanulni", in the new state, due now
- **WHEN** a learner whose sign-in provides the first name "Anna" and the full name "Anna Maria Schmidt" starts a study session of goethe-a1
- **THEN** the turn indicator shows exactly "Anna"
- **AND** for a learner whose sign-in provides no first name and the full name "Lena Krause", it shows exactly "Lena"
- **AND** for a learner whose sign-in provides neither a first name nor a full name, it shows exactly "Me"

### Requirement: Who answered each grading

Every grading SHALL remember who answered it: on the partner's turn, that partner; on the learner's
turn, no partner. A grading in a session studied alone SHALL be remembered without a partner (see
"Record of every grading" in `card-study`).

#### Scenario: Review log records learning partner when grading

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards in the new state: card1 for the noun "erste" translated as "első", due two hours ago, and card2 for the noun "zweite" translated as "második", due one hour ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard shows "első" and the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the turn indicator shows "Alice" and the flashcard shows "második"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the product remembers exactly two gradings
- **AND** the first, of card1, without a partner
- **AND** the second, of card2, with "Alice" as the partner who answered

#### Scenario: Review log has null learning partner when source has no partner

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding the ready vocabulary card test-card for the verb "lernen" translated as "tanulni", in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals the card and presses "Correct"
- **THEN** the product remembers exactly one grading, of test-card
- **AND** that grading has no partner

### Requirement: A session keeps its partner for the day

Whether a session is studied together, with which partner, and whose card each card is SHALL be
decided when the session starts and kept for the rest of the learner's day. Giving the source
another partner, removing its partner or giving a partner to a source without one SHALL NOT change
today's session; the change applies from the source's next session.

#### Scenario: Changing the source's partner does not change today's turns

- **GIVEN** a learner signed in as "Test User", with the learning partners "Alice" and "Bob" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding two ready vocabulary cards in the new state, translated as "első" due two hours ago and "második" due one hour ago
- **AND** the learner has started a study session of goethe-a1 today and sees "első"
- **WHEN** the learner gives goethe-a1 "Bob" as its learning partner, returns to the study page of goethe-a1, presses "Continue study session", reveals "első" and presses "Correct"
- **THEN** the flashcard shows "második"
- **AND** the turn indicator shows "Alice"

#### Scenario: A partner given after the session started does not join it

- **GIVEN** a signed-in learner with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding the ready vocabulary card lernen-tanulni translated as "tanulni", in the new state, due now
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner gives goethe-a1 "Alice" as its learning partner, returns to the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "tanulni"
- **AND** no turn indicator "Current turn" is shown

### Requirement: Deleting a partner who took turns

Deleting a learning partner (see "Deleting a learning partner") SHALL turn that partner's cards in
today's sessions into the learner's, the turn indicator still being shown, and every grading that
partner answered SHALL from then on be remembered without a partner; the gradings themselves are
kept.

#### Scenario: Deleting the partner hands their turns to the learner

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding two ready vocabulary cards in the new state: card1 translated as "első", due three hours ago, and card2 translated as "második", due two hours ago, at a time of day at least 10 minutes before the learner's midnight
- **AND** the learner has started a study session of goethe-a1 today and graded "első" Correct and then "második" Correct, the second grading remembered with "Alice" as the partner who answered
- **WHEN** the learner deletes "Alice" on the Learning Partners page, confirming with "Yes"
- **THEN** the product remembers both gradings, each without a partner
- **WHEN** the learner returns to the study page of goethe-a1, presses "Continue study session", reveals "első" and presses "Correct"
- **THEN** the flashcard shows "második"
- **AND** the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the latest grading, of card2, is remembered without a partner
