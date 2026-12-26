## ADDED Requirements

### Requirement: How hard a card is for a person

When a session studied together starts, how hard each card is for a person SHALL be the weight of
the grade that counts (see "The grading that counts for a person") multiplied by the number of
days from that grading to the start of the session. Parts of a day count (a day and a half is 1.5),
and less than one day counts as 1. The FSRS grade Again
("Incorrect") weighs 3, Hard 2, Good ("Correct") 1 and Easy 0. A card the person never graded SHALL
count as 120. There is no upper limit.

#### Scenario: The card one person finds harder goes to that person

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary adjectives, due yesterday: schwierig-nehez ("schwierig", translated as "nehéz") and leicht-konnyu ("leicht", "könnyű")
- **AND** two days ago schwierig-nehez was graded Again by the learner and Easy by "Partner", and leicht-konnyu Easy by the learner and Again by "Partner"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives schwierig-nehez to the learner
- **AND** leicht-konnyu to "Partner"

#### Scenario: A card only one person has graded goes to the other

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary adjectives, due yesterday: bekannt-ismert ("bekannt", translated as "ismert") and unbekannt-ismeretlen ("unbekannt", "ismeretlen")
- **AND** the only gradings are of two days ago: bekannt-ismert was graded Good by the learner, and unbekannt-ismeretlen Good by "Partner"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives bekannt-ismert to "Partner"
- **AND** unbekannt-ismeretlen to the learner

#### Scenario: The longer ago the grading, the harder the card

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary adjectives, due yesterday: alt-regi ("alt", translated as "régi") and neu-uj ("neu", "új")
- **AND** alt-regi was graded Hard by the learner five days ago and Hard by "Partner" two days ago
- **AND** neu-uj was graded Hard by the learner two days ago and Hard by "Partner" five days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives alt-regi to the learner
- **AND** neu-uj to "Partner"

#### Scenario: The grade and the days since count together

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary adjectives, due yesterday: komplex-osszetett ("komplex", translated as "összetett") and einfach-egyszeru ("einfach", "egyszerű")
- **AND** komplex-osszetett was graded Again by the learner ten days ago and Easy by "Partner" two days ago
- **AND** einfach-egyszeru was graded Easy by the learner two days ago and Again by "Partner" ten days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives komplex-osszetett to the learner
- **AND** einfach-egyszeru to "Partner"

#### Scenario: A grading less than a day ago counts as one day

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due one hour ago, and zwei-ketto ("zwei", "kettő"), due yesterday
- **AND** eins-egy was graded Again by the learner two hours ago and Good by "Partner" two days ago
- **AND** zwei-ketto was graded Good by the learner and Good by "Partner", both at the same moment two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives eins-egy, which counts 3 for the learner and 2 for "Partner", to the learner
- **AND** zwei-ketto to "Partner"

#### Scenario: A card graded Incorrect long ago is harder than one never graded

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns: neuheit-ujdonsag ("Neuheit", translated as "újdonság"), due two days ago and never graded, and altertum-okor ("Altertum", "ókor"), due yesterday
- **AND** altertum-okor was graded Again by the learner 50 days ago and never by "Partner"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives altertum-okor, which counts 150 for the learner and 120 for "Partner", to the learner
- **AND** neuheit-ujdonsag to "Partner"

### Requirement: The grading that counts for a person

For how hard a card is for a person, only the first grading of the latest day on which that person
graded the card SHALL count, days being calendar days counted in UTC, whatever the learner's time
zone. Later gradings of that day and gradings of earlier days are ignored.

#### Scenario: The first grading of the day counts, not a later corrected one

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards, due yesterday: corrected-javitott for the verb "korrigiert" translated as "javított", and easy-konnyu for the adjective "leicht" translated as "könnyű"
- **AND** two days ago the learner graded corrected-javitott Again at 9:00 and Easy at 9:10, and easy-konnyu Easy at 9:00
- **AND** two days ago at 9:00 "Partner" graded both cards Easy
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives corrected-javitott to the learner
- **AND** easy-konnyu to "Partner"

#### Scenario: Only the latest day counts

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due two days ago, and zwei-ketto ("zwei", "kettő"), due yesterday
- **AND** eins-egy was graded Again by the learner ten days ago and Good by the learner two days ago, and Good by "Partner" four days ago
- **AND** zwei-ketto was graded Good by the learner and Good by "Partner", both at the same moment two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives eins-egy, which counts 2 for the learner and 4 for "Partner", to "Partner"
- **AND** zwei-ketto to the learner

#### Scenario: Gradings around the learner's midnight can be of the same day

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner, the learner's time zone being Europe/Budapest
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due yesterday, and zwei-ketto ("zwei", "kettő"), due two days ago
- **AND** in Budapest time, eins-egy was graded Again by the learner three days ago at 23:30 and Good by the learner two days ago at 00:30, one hour later and on the same UTC day, and Good by "Partner" two days ago at 00:30
- **AND** zwei-ketto was graded Good by the learner five days ago and Good by "Partner" two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives eins-egy, whose Again is what counts for the learner, to the learner
- **AND** zwei-ketto to "Partner"

#### Scenario: A new day starts at midnight UTC

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner, the learner's time zone being Europe/Budapest
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due two days ago, and zwei-ketto ("zwei", "kettő"), due yesterday
- **AND** in UTC, eins-egy was graded Again by the learner three days ago at 23:30 and Good by the learner two days ago at 00:30, one hour later and on the same day in Budapest, and Good by "Partner" two days ago at 00:30
- **AND** zwei-ketto was graded Good by the learner five days ago and Good by "Partner" two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives eins-egy, whose Good after midnight UTC is what counts for the learner, to "Partner"
- **AND** zwei-ketto to the learner

### Requirement: Whose gradings count

For how hard a card is, the learner's gradings SHALL be those remembered without a partner, also
from sessions studied alone, and the partner's those remembered with that partner (see "Who answered
each grading"). Gradings answered by any other partner SHALL count for neither.

#### Scenario: Another partner's gradings do not count

- **GIVEN** a learner signed in as "Test User", with the learning partners "Alice" and "Bob" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due two days ago, and zwei-ketto ("zwei", "kettő"), due yesterday
- **AND** eins-egy was graded Good by the learner and Good by "Alice", both at the same moment five days ago, and Again by "Bob" four days ago
- **AND** zwei-ketto was graded Good by the learner five days ago and Good by "Alice" two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives zwei-ketto to the learner
- **AND** eins-egy to "Alice"

#### Scenario: Another partner's gradings do not count for the source's partner

- **GIVEN** a learner signed in as "Test User", with the learning partners "Alice" and "Bob" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due yesterday, and zwei-ketto ("zwei", "kettő"), due two days ago
- **AND** eins-egy was graded Good by the learner seven days ago, Good by "Alice" five days ago and Again by "Bob" four days ago
- **AND** zwei-ketto was graded Good by the learner and Good by "Alice", both at the same moment two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives eins-egy, which counts 7 for the learner and 5 for "Alice", to the learner
- **AND** zwei-ketto to "Alice"

#### Scenario: Gradings from studying alone count for the learner

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due two days ago, and zwei-ketto ("zwei", "kettő"), due yesterday
- **AND** the learner, studying alone, graded eins-egy Good two days ago; zwei-ketto was never graded
- **WHEN** the learner gives goethe-a1 "Alice" as its learning partner, opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives eins-egy to "Alice"
- **AND** zwei-ketto to the learner

### Requirement: Each card goes to the person who finds it harder

When a session studied together starts, its cards SHALL be ranked by how hard each is for the
learner minus how hard it is for the partner (see "How hard a card is for a person"), the greatest
difference first. The learner SHALL get the cards from the top of the ranking, as many as the even
split gives them (see "Studying together with the source's partner"), and the partner all the
others, so a person can get a card that is harder for the other.

#### Scenario: The even split comes before the preference

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds four ready vocabulary nouns, due yesterday: eins-egy ("eins", translated as "egy"), zwei-ketto ("zwei", "kettő"), drei-harom ("drei", "három") and vier-negy ("vier", "négy")
- **AND** two days ago each of the four was graded Again by the learner and Easy by "Partner"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives two of its cards to the learner and two to "Partner"

### Requirement: Ranking cards with the same difference

Of cards with the same difference in the ranking (see "Each card goes to the person who finds it
harder"), the one with the greater of its two values SHALL come first. When these are the same too,
the cards SHALL keep the order they would have in a session studied alone (see "Order of the
session" in `card-study`).

#### Scenario: Of equal differences the harder card ranks first

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns: eins-egy ("eins", translated as "egy"), due two days ago, and zwei-ketto ("zwei", "kettő"), due yesterday
- **AND** eins-egy was graded Again by the learner and Again by "Partner", both at the same moment two days ago, and zwei-ketto was never graded
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives zwei-ketto, which counts 120 for both, to the learner
- **AND** eins-egy, which counts 6 for both, to "Partner"

### Requirement: Each person's hardest cards come first

In a starting session studied together, the learner's turns SHALL take the learner's cards from the
top of the ranking downwards, and the partner's turns the partner's cards from the bottom upwards
(see "Each card goes to the person who finds it harder"). So each person starts with the card that
is hardest for them compared with the other person.

#### Scenario: Each person starts with the hardest of their cards

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds four ready vocabulary adjectives, due yesterday: schwerste-legnehezebb ("schwerste", translated as "legnehezebb"), mittel-kozepes ("mittel", "közepes"), schwerste_p-legnehezebb_p ("schwerste_p", "legnehezebb_p") and mittel_p-kozepes_p ("mittel_p", "közepes_p")
- **AND** schwerste-legnehezebb was graded Again by the learner ten days ago and Easy by "Partner" two days ago
- **AND** mittel-kozepes was graded Hard by the learner five days ago and Good by "Partner" two days ago
- **AND** schwerste_p-legnehezebb_p was graded Easy by the learner two days ago and Again by "Partner" ten days ago
- **AND** mittel_p-kozepes_p was graded Good by the learner two days ago and Hard by "Partner" five days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** in the order of today's session, the learner's cards are schwerste-legnehezebb, then mittel-kozepes
- **AND** the partner's cards are schwerste_p-legnehezebb_p, then mittel_p-kozepes_p

#### Scenario: Cards equally hard for both are shared out by due time

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds four ready vocabulary nouns in the new state that were never graded: eins-egy ("eins", translated as "egy"), due four days ago, zwei-ketto ("zwei", "kettő"), due three days ago, drei-harom ("drei", "három"), due two days ago, and vier-negy ("vier", "négy"), due yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives eins-egy and zwei-ketto to the learner, and drei-harom and vier-negy to "Partner"
- **AND** its order is eins-egy, vier-negy, zwei-ketto, drei-harom when the learner starts
- **AND** vier-negy, eins-egy, drei-harom, zwei-ketto when "Partner" starts

## MODIFIED Requirements

### Requirement: Studying together with the source's partner

A study session that starts while its source has a learning partner (see `source-management`)
SHALL be studied together with that partner. The turns SHALL alternate between the two people, the
starter (see "Who starts a session studied together") taking the first, so the cards are split
evenly and the starter gets the extra card of an odd number. A session whose source has no partner
is studied by the learner alone, and all its cards are the learner's.

#### Scenario: Turns alternate between the learner and the partner

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards in the new state: card1 for the noun "erste" translated as "első", due two hours ago, and card2 for the noun "zweite" translated as "második", due one hour ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the turn indicator shows the starter, "Test" or "Alice"
- **AND** the flashcard shows the heading "első" when "Test" starts, and "második" when "Alice" starts
- **WHEN** the learner reloads the page and presses "Continue study session"
- **THEN** the flashcard shows the same heading as before
- **AND** the turn indicator shows the same person as before
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows the heading of the other card
- **AND** the turn indicator shows the other of "Test" and "Alice"

#### Scenario: Four cards are split two and two

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds four ready vocabulary nouns in the new state, due yesterday: eins-egy ("eins", translated as "egy"), zwei-ketto ("zwei", "kettő"), drei-harom ("drei", "három") and vier-negy ("vier", "négy")
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session of goethe-a1 gives two of its cards to the learner and two to "Partner"

#### Scenario: With an odd number of cards the starter gets the extra card

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds three ready vocabulary nouns in the new state, due yesterday: eins-egy ("eins", translated as "egy"), zwei-ketto ("zwei", "kettő") and drei-harom ("drei", "három")
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** in the order of today's session, the cards belong to the learner, "Partner", the learner when the learner starts
- **AND** to "Partner", the learner, "Partner" when "Partner" starts
- **AND** so the starter has two cards and the other person one

#### Scenario: Six never-graded new cards alternate three and three

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Partner" as its learning partner
- **AND** goethe-a1 holds six ready vocabulary nouns in the new state that were never graded, due yesterday: wort1-szo1 to wort6-szo6 for "wort1" to "wort6", translated as "szó1" to "szó6"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session gives three of its cards to the learner and three to "Partner"
- **AND** in the session's order the cards alternate between the two, the first, third and fifth belonging to the starter and the second, fourth and sixth to the other person

#### Scenario: A source without a partner is studied alone

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner
- **AND** goethe-a1 holds two ready vocabulary nouns in the new state, due yesterday: eins-egy ("eins", translated as "egy") and zwei-ketto ("zwei", "kettő")
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** every card of today's session belongs to the learner
- **AND** no turn indicator "Current turn" is shown

### Requirement: A card keeps its person

In a session studied together, a card SHALL keep its person when it is skipped, when the session is
continued later the same day, when it is graded Incorrect, and when it is graded and was not new when
the session started. The only change of person is the one described in "A new card answered
correctly changes hands". It is always the turn of the person whose card is shown, so the same
person can have two turns in a row.

#### Scenario: A card keeps its person, so a person can have two turns in a row

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds three ready vocabulary cards in the new state, translated as "eins-hu" due three hours ago, "zwei-hu" due two hours ago and "drei-hu" due one hour ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the turn indicator shows the starter, "Test" or "Alice"
- **AND** the flashcard shows "eins-hu" when "Test" starts, and "drei-hu" when "Alice" starts
- **WHEN** the learner reveals the card and presses "Incorrect"
- **THEN** the turn indicator shows the other person
- **AND** the flashcard shows "drei-hu" when "Test" started, and "eins-hu" when "Alice" started
- **WHEN** the learner reveals the card, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "zwei-hu" and the turn indicator shows the starter
- **WHEN** the learner reveals the card and presses "Incorrect"
- **THEN** the flashcard shows the first card again and the turn indicator shows the starter
- **WHEN** the learner reveals the card and presses "Incorrect"
- **THEN** the flashcard shows the second card again and the turn indicator shows the other person

### Requirement: Who answered each grading

Every grading SHALL remember who answered it: on the partner's turn, that partner; on the learner's
turn, no partner. A grading in a session studied alone SHALL be remembered without a partner (see
"Record of every grading" in `card-study`).

#### Scenario: Review log records learning partner when grading

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards in the new state: card1 for the noun "erste" translated as "első", due two hours ago, and card2 for the noun "zweite" translated as "második", due one hour ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the turn indicator shows the starter, "Test" or "Alice"
- **AND** the flashcard shows "első" when "Test" starts, and "második" when "Alice" starts
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows the other card and the turn indicator shows the other person
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** both cards are in the learning state
- **AND** the product remembers exactly two gradings
- **AND** when the learner started, the first grading, of card1, has no partner and the second, of card2, has "Alice" as the partner who answered
- **AND** when "Alice" started, the first grading, of card2, has "Alice" as the partner who answered and the second, of card1, has no partner

#### Scenario: Review log has null learning partner when source has no partner

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding the ready vocabulary card test-card for the verb "lernen" translated as "tanulni", in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals the card and presses "Correct"
- **THEN** the product remembers exactly one grading, of test-card
- **AND** that grading has no partner

### Requirement: A session keeps its partner for the day

Whether a session is studied together, with which partner, who starts and whose card each card is
SHALL be decided when the session starts and kept for the rest of the learner's day, except for the
change of hands of a new card answered correctly (see "A new card answered correctly changes
hands"). Changing, removing or giving the source's partner SHALL NOT otherwise change today's
session; the change applies from the source's next session.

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

### Requirement: Deleting a partner who took turns

Deleting a learning partner (see "Deleting a learning partner") SHALL turn that partner's cards in
today's sessions into the learner's, the turn indicator still being shown, and every grading that
partner answered SHALL from then on be remembered without a partner; the gradings themselves are
kept.

#### Scenario: Deleting the partner hands their turns to the learner

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding two ready vocabulary cards in the new state: card1 translated as "első", due three hours ago, and card2 translated as "második", due two hours ago, at a time of day at least 10 minutes before the learner's midnight
- **AND** the learner has started a study session of goethe-a1 today and graded both cards Correct, first the starter's ("első" when "Test" started, "második" when "Alice" started) and then the other, one of the two gradings remembered with "Alice" as the partner who answered
- **WHEN** the learner deletes "Alice" on the Learning Partners page, confirming with "Yes"
- **THEN** the product remembers both gradings, each without a partner
- **WHEN** the learner returns to the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows the card that was graded first and the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows the other card
- **AND** the turn indicator shows "Test"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the latest grading, of that other card, is remembered without a partner

### Requirement: Card limits when studying together

A session studied together SHALL take its cards with the source's card limit and new-card limit
exactly as a session studied alone does (see "Card limit of a session" and "New-card limit of a
session" in `card-study`): the earliest due ones, however hard they are for either person. The even
split and the choice of who gets which card apply to the cards the session takes.

#### Scenario: The card limit applies when studying together

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary, card limit 50, new-card limit 50) with "Partner" as its learning partner
- **AND** goethe-a1 holds 60 ready vocabulary nouns in the new state, wort1 to wort60 translated as "szó1" to "szó60", where wortN is due 60 − N days ago (wort1 59 days ago, wort60 today)
- **AND** each of wort1 to wort50 was graded Incorrect by the learner ten days ago, and each of wort51 to wort60 was graded Correct by the learner and by "Partner" two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session of goethe-a1 holds exactly 50 cards, wort1 to wort50
- **AND** none of wort51 to wort60 is in the session
- **AND** 25 of its cards are the learner's and 25 are the partner's

#### Scenario: A harder card that is due later is left out

- **GIVEN** a learner signed in as "Test User", with the learning partner "Partner" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary, card limit 2, new-card limit 50) with "Partner" as its learning partner
- **AND** goethe-a1 holds three ready vocabulary nouns in the review state with 3 repetitions: eins-egy ("eins", translated as "egy"), due three days ago, zwei-ketto ("zwei", "kettő"), due two days ago, and drei-harom ("drei", "három"), due yesterday
- **AND** eins-egy and zwei-ketto were each graded Good by the learner and by "Partner" five days ago, and drei-harom Again by both ten days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** today's session of goethe-a1 holds exactly two cards, eins-egy and zwei-ketto
- **AND** one of them is the learner's and the other the partner's
