## ADDED Requirements

### Requirement: Cards joining a session studied together

Cards that join a session studied together (see "Newly ready cards join today's session" in `card-audio`)
SHALL be shared out and ordered among themselves like the cards of a starting session, between the learner
and the partner the source has at that moment. Who takes the first of them SHALL be drawn at random anew.
The cards already in the session SHALL keep their person and order.

#### Scenario: A single joining card goes to either person

- **GIVEN** a learner signed in as "Test User", with enabled male voices for German and Hungarian, the learning partner "Alice", and the source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner, holding the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, in the new state and due yesterday
- **AND** the learner has started a study session of goethe-a1 today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** today's session of goethe-a1 holds lesen and then verstehen, which belongs to the learner or to "Alice"

#### Scenario: The source has another partner by then

- **GIVEN** a learner signed in as "Test User", with enabled male voices for German and Hungarian, the learning partners "Alice" and "Bob", and the source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner, holding the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and two reviewed vocabulary cards without examples and audio, in the new state and never graded: sprechen for "sprechen" (Hungarian "beszélni"), due yesterday, and verstehen for "verstehen" (Hungarian "érteni"), due 2 days ago
- **AND** the learner has started a study session of goethe-a1 today, holding only lesen
- **WHEN** the learner gives goethe-a1 "Bob" as its learning partner, opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** lesen still belongs to the same person as before, sprechen to the learner and verstehen to "Bob"

### Requirement: Ranking joining cards

How hard a joining card is for each person (see "How hard a card is for a person") SHALL be counted up to
the moment it joins. Joining cards that rank the same (see "Ranking cards with the same difference") SHALL
keep the order of "Place of joining cards in the session" in `card-audio`, whatever their due dates.

#### Scenario: Two joining cards are shared out

- **GIVEN** a learner signed in as "Test User", with enabled male voices for German and Hungarian, the learning partner "Alice", and the source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner, holding the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and two reviewed vocabulary cards without examples and audio, in the new state and never graded: sprechen for "sprechen" (Hungarian "beszélni"), due yesterday, and verstehen for "verstehen" (Hungarian "érteni"), due 2 days ago
- **AND** the learner has started a study session of goethe-a1 today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** today's session of goethe-a1 holds three cards, lesen first and still with the same person
- **AND** sprechen belongs to the learner and verstehen to "Alice", in either order

### Requirement: Joining cards that are all the learner's

When the source of a session studied together has no learning partner at the moment cards join, all joining
cards SHALL be the learner's and SHALL NOT change hands later. Cards joining a session the learner studies
alone SHALL be the learner's too, also when the source has a partner by then.

#### Scenario: The source has no partner any more

- **GIVEN** a learner signed in as "Test User", with enabled male voices for German and Hungarian, the learning partner "Alice", and the source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner, holding the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and two reviewed vocabulary cards without examples and audio, in the new state and never graded: sprechen for "sprechen" (Hungarian "beszélni"), due yesterday, and verstehen for "verstehen" (Hungarian "érteni"), due 2 days ago
- **AND** the learner has started a study session of goethe-a1 today, holding only lesen
- **WHEN** the learner removes the learning partner of goethe-a1, opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** the order of today's session of goethe-a1 is lesen, sprechen, verstehen, and both sprechen and verstehen belong to the learner

#### Scenario: A session studied alone stays so

- **GIVEN** a learner signed in as "Test User", with enabled male voices for German and Hungarian, the learning partner "Alice", and the source "Goethe A1" (identifier goethe-a1) without a learning partner, holding the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and two reviewed vocabulary cards without examples and audio, in the new state and never graded: sprechen for "sprechen" (Hungarian "beszélni"), due yesterday, and verstehen for "verstehen" (Hungarian "érteni"), due 2 days ago
- **AND** the learner has started a study session of goethe-a1 today, holding only lesen
- **WHEN** the learner gives goethe-a1 "Alice" as its learning partner, opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** the order of today's session of goethe-a1 is lesen, sprechen, verstehen, and all three belong to the learner
- **WHEN** the learner opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** no turn indicator "Current turn" is shown

## MODIFIED Requirements

### Requirement: A session keeps its partner for the day

Whether a session is studied together, who starts and whose card each card is SHALL be decided when
the session starts and kept for the learner's day, except for "A new card answered correctly changes
hands". Changing, removing or giving the source's partner SHALL NOT otherwise change the cards in
today's session; it counts for cards joining it later (see "Cards joining a session studied
together") and from the source's next session.

#### Scenario: Changing the source's partner does not change today's turns

- **GIVEN** a learner signed in as "Test User", with the learning partners "Alice" and "Bob" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding two ready vocabulary cards in the new state, translated as "első" due two hours ago and "második" due one hour ago
- **AND** the learner has started a study session of goethe-a1 today and sees the first card, "első" when "Test" starts or "második" when "Alice" starts, with the turn indicator showing the starter
- **WHEN** the learner gives goethe-a1 "Bob" as its learning partner, returns to the study page of goethe-a1, presses "Continue study session", reveals the same first card and presses "Correct"
- **THEN** the flashcard shows the other card
- **AND** the turn indicator shows the other of "Test" and "Alice", not "Bob"

#### Scenario: A partner given after the session started does not join it

- **GIVEN** a signed-in learner with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding the ready vocabulary card lernen-tanulni translated as "tanulni", in the new state, due now
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner gives goethe-a1 "Alice" as its learning partner, returns to the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "tanulni"
- **AND** no turn indicator "Current turn" is shown

### Requirement: A new card answered correctly changes hands

In a session studied together, the first time a card that was new when the session started, or when
the card joined it, is graded "Correct", the card SHALL change hands: a card of the partner goes to
the learner; a card of the learner goes to the source's learning partner at that moment, which can be
a partner other than the one the session started with. The grading is remembered as answered by the
person whose turn it was; when the card comes back the same day it is its new person's turn.

#### Scenario: A new card answered Correct goes to the other person

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns in the new state, due yesterday: wort1-szo1 for "wort1" translated as "szó1", and wort2-szo2 for "wort2" translated as "szó2"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **AND** notes the first card shown and the person whose turn it is ("Test" or "Partner")
- **AND** reveals that card and presses "Correct"
- **THEN** the next flashcard is shown
- **AND** today's session gives the first card to the other of "Test" and "Partner"

#### Scenario: A learner's card goes to the source's partner at the time of grading

- **GIVEN** a learner signed in as "Test User", with the learning partners "Alice" and "Bob" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds only the ready vocabulary card lernen-tanulni translated as "tanulni", in the new state, due now, at a time of day at least 10 minutes before the learner's midnight
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner gives goethe-a1 "Bob" as its learning partner, returns to the study page of goethe-a1 and presses "Continue study session"
- **AND** notes the person whose turn it is ("Test" or "Alice"), reveals the card and presses "Correct"
- **THEN** the flashcard shows "tanulni" again
- **AND** the turn indicator shows "Bob" when it showed "Test" before the grading
- **AND** the turn indicator shows "Test" when it showed "Alice" before the grading

#### Scenario: A new card that joined later changes hands

- **GIVEN** a learner signed in as "Test User", with enabled male voices for German and Hungarian, at a time of day at least 20 minutes before the learner's midnight, with the learning partner "Alice" and the source "Goethe A1" (identifier goethe-a1) with "Alice" as its learning partner, holding the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, in the new state and due yesterday
- **AND** the learner has started a study session of goethe-a1 today and graded "olvasni" Correct, so that no card is left to study
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **AND** opens the study page of goethe-a1, presses "Continue study session" and notes the person whose turn it is ("Test" or "Alice")
- **THEN** the flashcard shows "érteni"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows "érteni" again with the turn indicator showing the other of "Test" and "Alice"

### Requirement: A card changes hands at most once

A card SHALL change hands at most once per session: after that, a grading, "Correct" or
"Incorrect", leaves it with its new person. Grading "Incorrect" or skipping SHALL NOT change hands
and SHALL NOT use up the change, so a new card first graded "Incorrect" changes hands when it is
later graded "Correct". A card that was not new when the session started, or when it joined the
session, never changes hands.

#### Scenario: A new card answered Incorrect keeps its person

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds only the ready vocabulary noun wort1-szo1 for "wort1" translated as "szó1", in the new state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **AND** notes the person whose turn it is ("Test" or "Partner")
- **AND** reveals the card and presses "Incorrect"
- **THEN** wort1-szo1 has moved behind its place in today's session
- **AND** today's session still gives wort1-szo1 to the same person
- **AND** the flashcard shows "szó1" again with the turn indicator showing that same person

#### Scenario: A card that has changed hands keeps its new person

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds only the ready vocabulary noun wort1-szo1 for "wort1" translated as "szó1", in the new state, due yesterday, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **AND** notes the person whose turn it is ("Test" or "Partner")
- **AND** reveals the card and presses "Correct"
- **THEN** today's session gives wort1-szo1 to the other of "Test" and "Partner"
- **AND** the flashcard shows "szó1" again, now in the learning state, with the turn indicator showing that other person
- **WHEN** the learner reveals the card and presses "Incorrect"
- **THEN** wort1-szo1 has moved behind its place in today's session again
- **AND** today's session still gives wort1-szo1 to that other person

#### Scenario: A new card first answered Incorrect changes hands when answered Correct

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds only the ready vocabulary card lernen-tanulni translated as "tanulni", in the new state, due now, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of goethe-a1 and notes the person whose turn it is ("Test" or "Alice")
- **AND** reveals the card and presses "Incorrect"
- **THEN** the flashcard shows "tanulni" again with the turn indicator showing that same person
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows "tanulni" again with the turn indicator showing the other of "Test" and "Alice"

#### Scenario: A card that was not new when the session started keeps its person

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds only the ready vocabulary card lernen-tanulni translated as "tanulni", in the learning state at its first learning step, with a stability of 0.4, a difficulty of 5 and 1 repetition, last graded five minutes ago and due four minutes ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of goethe-a1 and notes the person whose turn it is ("Test" or "Alice")
- **AND** reveals the card and presses "Correct"
- **THEN** lernen-tanulni takes its second learning step, due 10 minutes later, and stays in today's session
- **AND** the flashcard shows "tanulni" again with the turn indicator showing that same person
