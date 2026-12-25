## ADDED Requirements

### Requirement: Gaps in a grammar sentence

The German sentence of a grammar card SHALL mark each word or group of words to practise by
enclosing it in square brackets, for example "Ich gehe [jeden] Tag in die Schule.". Each such
bracketed part is a gap; a sentence may have any number of gaps, including none. The brackets are
never shown to the learner: wherever the sentence is shown, a gap stands in place of its bracketed
words. A pair of brackets with nothing between them is not a gap and is shown as written.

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

### Requirement: Grammar card front

Before a grammar card is revealed, the flashcard SHALL show the German sentence of the card's chosen
sentence with each gap shown as a blank: a visibly marked space roughly as wide as the missing
words, whose words cannot be read, neither on the screen nor by assistive technology, which names
each blank "Gap". The rest of the sentence is shown as written. The grading buttons are not shown.

#### Scenario: Grammar card study shows sentence with gaps on front, full sentence on reveal

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-test-card from page 1, in the new state and due now, whose chosen sentence is the German "Ich gehe [jeden] Tag in die Schule." translated as "Minden nap iskolába megyek." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Ich gehe" and "Tag in die Schule." with one gap between them
- **AND** "jeden" cannot be read on the flashcard
- **AND** the flashcard's "Hungarian translation" reads "Minden nap iskolába megyek."
- **AND** the buttons "Incorrect" and "Correct" are not shown
- **WHEN** the learner clicks "Ich gehe" on the flashcard
- **THEN** the flashcard shows no gap
- **AND** "jeden" is shown highlighted, between "Ich gehe" and "Tag in die Schule."
- **AND** the flashcard's "Hungarian translation" still reads "Minden nap iskolába megyek."
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Grammar card back

A revealed grammar card SHALL show the whole German sentence, with the words of every gap filled in
at their place and highlighted, so the learner sees which words were missing; assistive technology
announces them as highlighted text. Everything else on the card stays as on the front. Hiding the
answer shows the gaps again.

#### Scenario: Hiding the answer shows the gaps again

- **GIVEN** a signed-in learner studying the source "Grammar A1" (identifier grammar-a1) with the revealed grammar card whose chosen sentence is the German "Ich gehe [jeden] Tag in die Schule." translated as "Minden nap iskolába megyek." in Hungarian
- **WHEN** the learner clicks the flashcard
- **THEN** the flashcard shows "Ich gehe" and "Tag in die Schule." with one gap between them
- **AND** "jeden" cannot be read on the flashcard
- **AND** the flashcard's "Hungarian translation" reads "Minden nap iskolába megyek."
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Hungarian translation on grammar cards

When the chosen sentence of a grammar card has a Hungarian translation, the flashcard SHALL show it
on both faces, as plain text exactly as written, above the German sentence, named "Hungarian
translation" for assistive technology.

#### Scenario: Grammar card shows Hungarian translation above the sentence on both sides

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-translation-order-card from page 9, in the new state and due now, whose chosen sentence is the German "Wir [fahren] nach Hause." translated as "Hazamegyünk." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Hungarian translation" reads "Hazamegyünk."
- **AND** it is shown above the gap of the sentence
- **WHEN** the learner clicks "Wir" on the flashcard
- **THEN** the flashcard's "Hungarian translation" still reads "Hazamegyünk."
- **AND** it is shown above the highlighted "fahren"

### Requirement: Hint on grammar cards

When a grammar card has a hint, the flashcard SHALL show it on both faces, as plain text exactly as
written, above the Hungarian translation and the German sentence, named "Hint" for assistive
technology. A card without a hint shows nothing named "Hint".

#### Scenario: Grammar card study shows German hint on front when present

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-hint-card from page 5, in the new state and due now, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Hint" reads "sein"
- **WHEN** the learner clicks "Heute" on the flashcard
- **THEN** the flashcard's "Hint" still reads "sein"

#### Scenario: Grammar card study omits hint element when card has no hint

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-no-hint-card from page 6, in the new state and due now, without a hint, whose chosen sentence is the German "Der Hund läuft durch den [Park]." translated as "A kutya átfut a parkon." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Der Hund läuft durch den" followed by one gap
- **AND** "Park" cannot be read on the flashcard
- **AND** nothing named "Hint" is shown on the flashcard

#### Scenario: Grammar card shows hint above the sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-hint-order-card from page 7, in the new state and due now, with the hint "Perfekt", whose chosen sentence is the German "Ich [habe] gegessen." translated as "Ettem." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Hint" reads "Perfekt"
- **AND** it is shown above the gap of the sentence

### Requirement: Grammar topic on grammar cards

When a grammar card has a grammar topic, the flashcard SHALL show the topic's name on both faces, as
a label at the top of the card above everything else, named "Grammar topic" for assistive
technology. A long topic name is cut short on one line rather than wrapping. A card without a
grammar topic shows nothing named "Grammar topic".

#### Scenario: Grammar card shows grammar topic name on both sides

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-topic-card from page 9, in the new state and due now, with the grammar topic "Präsens", whose chosen sentence is the German "Ich [gehe] nach Hause." translated as "Hazamegyek." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Grammar topic" reads "Präsens"
- **WHEN** the learner clicks "Ich" on the flashcard
- **THEN** the flashcard's "Grammar topic" still reads "Präsens"

#### Scenario: Grammar card without grammar topic shows no topic

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card no-topic-card from page 10, in the new state and due now, without a grammar topic, whose chosen sentence is the German "Wir [lernen] Deutsch." translated as "Németül tanulunk." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** a flashcard is shown
- **AND** nothing named "Grammar topic" is shown on the flashcard

### Requirement: Missing parts of a grammar card

Parts a grammar card does not have SHALL be left out of the flashcard. Without a Hungarian
translation, nothing named "Hungarian translation" is shown. A card whose sentence is not chosen
(such as a card imported from JSON) shows no sentence and no Hungarian translation on either face,
but still its hint and grammar topic. Such a card can still be revealed and graded.

#### Scenario: A sentence without a Hungarian translation shows only the sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card ohne-ungarisch, due now, whose chosen sentence is the German "Sie [kauft] Brot." without a Hungarian translation
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard shows "Sie" and "Brot." with one gap between them
- **AND** nothing named "Hungarian translation" is shown
- **WHEN** the learner reveals the card
- **THEN** "kauft" is shown highlighted
- **AND** nothing named "Hungarian translation" is shown

#### Scenario: A card whose sentence is not chosen shows no sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card json-grammar-1, due now, with the grammar topic "Perfekt" and the hint "Use sein with movement verbs.", whose German sentence "Ich [bin] gestern nach Hause gegangen." translated as "Tegnap hazamentem." in Hungarian is not chosen
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard's "Grammar topic" reads "Perfekt" and its "Hint" reads "Use sein with movement verbs."
- **AND** "Tegnap hazamentem." and "gestern nach Hause gegangen." are not shown
- **WHEN** the learner reveals the card
- **THEN** "Ich bin gestern nach Hause gegangen." and "Tegnap hazamentem." are not shown
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Flashcard size

The flashcard SHALL take the same size on a given screen whatever card it shows, its type, its face
and whether it has pictures or not, so the card does not jump in size from one card to the next;
content too long for the card scrolls inside the card.

#### Scenario: Grammar card without image keeps the same size as image cards

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-size-card from page 8, due now, without pictures, whose chosen sentence is the German "Ich [lese] ein Buch." translated as "Könyvet olvasok." in Hungarian
- **AND** the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card speech-size-card, due now, whose chosen sentence is the German "Ich lese ein Buch." translated as "Könyvet olvasok." in Hungarian, with a favourite yellow picture
- **WHEN** the learner opens the study page of grammar-a1, presses "Start study session" and sees the "Hungarian translation" "Könyvet olvasok."
- **AND** then, on the same screen, opens the study page of speech-a1, presses "Start study session" and sees the yellow picture on the flashcard
- **THEN** the sentence card's flashcard has exactly the same position, width and height as the grammar card's flashcard had

### Requirement: Studying grammar cards

Grammar cards SHALL be studied like simple cards: they take part in the study session and its
order, are revealed and hidden by clicking anywhere on the flashcard or with the study keys, and are
graded, scheduled, recorded and skipped in the same way.

#### Scenario: Grammar card grading functionality

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-grade-card from page 2, in the new state and due now, whose chosen sentence is the German "Er [trinkt] jeden Morgen Kaffee." translated as "Minden reggel kávét iszik." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Er" and "jeden Morgen Kaffee." with one gap between them, and "trinkt" cannot be read
- **WHEN** the learner clicks "Er" on the flashcard and presses "Correct"
- **THEN** the flashcard shows the same card again, with its gap hidden
- **AND** the product remembers grammar-grade-card in the learning state with 1 repetition and one grading with the grade Correct
- **WHEN** the learner clicks "Er" on the flashcard and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the product remembers grammar-grade-card in the review state with 2 repetitions

#### Scenario: A grammar card is revealed and graded with the keyboard

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding two ready grammar cards in the new state: lesen-buch with the German "Ich [lese] ein Buch." translated as "Könyvet olvasok.", due two hours ago, and lernen-deutsch with the German "Wir [lernen] Deutsch." translated as "Németül tanulunk.", due one hour ago
- **WHEN** the learner starts a study session of grammar-a1, sees "Könyvet olvasok." and presses Enter
- **THEN** "lese" is shown highlighted and the button "Incorrect" is shown
- **WHEN** the learner presses j
- **THEN** the flashcard shows "Németül tanulunk." with its gap hidden
- **AND** the product remembers exactly one grading of lesen-buch, with the grade Incorrect
