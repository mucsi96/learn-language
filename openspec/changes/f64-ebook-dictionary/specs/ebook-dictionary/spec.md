# Spec Delta

## ADDED Requirements

### Requirement: A source per book

Every book SHALL have a source, found by its title alone. When a valid lookup names a book without one, the
product SHALL add it, named like the title without surrounding spaces, with the type e-book dictionary, the card
type Vocabulary and the level A2. It SHALL be there also when that lookup then fails. A refused request SHALL add
no source.

#### Scenario: The first lookup adds the book's source

- **GIVEN** a signed-in learner without a source with the identifier level-book, the dictionary token "Configurable level", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and the model answers for "das Haus" with "a ház", "Das Haus ist klein." and "A ház kicsi." with the form "die Häuser"
- **THEN** the reader gets the explanation with "Das Haus ist klein."
- **AND** the product remembers the source level-book with the name "Level Book", the type e-book dictionary, the card type Vocabulary only and the level A2
- **WHEN** the learner opens the Sources page
- **THEN** the row "Level Book" shows the level "A2", "0" under "Cards" and "1 draft" under "Attention"

#### Scenario: A failed lookup leaves the source without cards

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and "gpt-5.5" refuses
- **THEN** the lookup fails, and the source level-book exists with the level A2 and no cards

#### Scenario: A refused request adds no source

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", first with an unknown token into Hungarian, then with the token "Kindle" into German
- **THEN** both requests are refused and there is still no source

### Requirement: Identifier of a book's source

The identifier of a book's source SHALL be made from the title: letters become lower case, every run of characters
other than a-z and 0-9 becomes one "-", and leading and trailing "-" are removed. Accented letters, umlauts and "ß"
count as other characters, and the identifier is not shortened (unlike "Readable source identifier" in
`source-management`). Titles that give the same identifier SHALL share one source.

#### Scenario: Identifiers from titles

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation, which answers every lookup
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." into Hungarian in the books "Mein erstes Buch", "Größe zählt!" and "Deutsch lernen mit viel Freude im Alltag und im Beruf Teil 1"
- **THEN** there are exactly three sources, with the identifiers mein-erstes-buch, gr-e-z-hlt and deutsch-lernen-mit-viel-freude-im-alltag-und-im-beruf-teil-1

#### Scenario: Titles that differ in case and punctuation

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation, which answers every lookup
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book" by "Anna Muster" and then "Bank" from "Er sitzt auf der Bank." in the book "LEVEL BOOK!" by "Max Muster", both into Hungarian
- **THEN** there is exactly one source, level-book, named "Level Book", and it holds both words as drafts

### Requirement: A book uses the source that has its identifier

When a source with the book's identifier exists, whatever its type, name or card types, lookups SHALL use it and
change none of its settings. A source the learner renamed therefore stays the book's source. After the learner
deleted it, the next lookup SHALL add a new one as for a new book.

#### Scenario: A source the learner added

- **GIVEN** the JSON source "Goethe A1" (identifier goethe-a1, level B1, card type Simple, card limit 30) without cards, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Goethe A1", into Hungarian, and the model answers for "das Haus" with "a ház", "Das Haus ist klein." and "A ház kicsi."
- **THEN** the request to the model asked for an example for the CEFR level B1
- **AND** goethe-a1 holds one card, a draft vocabulary card for "das Haus"
- **AND** goethe-a1 is still a JSON source with the level B1, the card type Simple only and a card limit of 30

#### Scenario: A renamed source

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by a lookup, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation, which answers every lookup
- **WHEN** the learner opens "Edit" for "Level Book", changes the name to "Mein Roman" and clicks "Update", and the e-reader then looks up "Bank" from "Er sitzt auf der Bank." in the book "Level Book", into Hungarian
- **THEN** level-book is still the only source, is named "Mein Roman" and holds the draft for "Bank"

#### Scenario: A deleted source

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by a lookup, whose level the learner set to B1, holding only the draft haus-haz, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the learner deletes "Level Book", and the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book" again, into Hungarian, and the model answers for "das Haus" with "a ház", "Das Haus ist klein." and "A ház kicsi."
- **THEN** level-book exists again, with the level A2 and the draft haus-haz

### Requirement: Level of a book

A lookup SHALL have its example written for the level the book's source has at that moment, which is A2 until the
learner sets another one. A lookup SHALL never set or change the level. While the source has no level, its lookups
SHALL be refused; the product never assumes one.

#### Scenario: The learner sets the level of a book

- **GIVEN** a signed-in learner without a source with the identifier level-book, the dictionary token "Configurable level", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and the model answers for "das Haus" with "a ház", "Das Haus ist klein." and "A ház kicsi." with the form "die Häuser"
- **AND** the learner opens the Sources page, clicks "Actions for Level Book" and chooses "Edit"
- **THEN** "Language Level" shows "A2 - Elementary"
- **WHEN** the learner chooses "B1 - Intermediate" and clicks "Update"
- **THEN** the "Edit Source" dialog closes
- **WHEN** the e-reader looks up "Bank" from "Nach dem langen Spaziergang setzt sie sich auf eine Bank im Park." in the book "Level Book", into Hungarian, and the model answers for "die Bank" with "a pad", "Nach dem Spaziergang ruhe ich mich auf einer Bank aus." and "A séta után megpihenek egy padon." with the form "die Bänke"
- **THEN** the reader gets "Nach dem Spaziergang ruhe ich mich auf einer Bank aus."
- **AND** exactly two requests were sent to the model, the first for an example for the CEFR level A2 and the second for the level B1
- **AND** level-book has the level B1 and holds exactly the drafts bank-pad and haus-haz

#### Scenario: A source without a level refuses lookups until it has one

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) without a language level, the dictionary token "Missing level", and "gpt-5.5" as the only enabled and primary model of Translation, which answers every lookup
- **WHEN** the e-reader looks up "fahren" from "Wir fahren um zwölf Uhr ab." in the book "Goethe A1", into Hungarian
- **THEN** the lookup is refused, no model was asked, and goethe-a1 still has no level
- **WHEN** the learner sets the level of "Goethe A1" to "A1 - Beginner" and the e-reader sends the same lookup again
- **THEN** the reader gets the explanation, and the request to the model asked for an example for the CEFR level A1

### Requirement: Settings of a new book's source

A source added by a lookup SHALL have neither a card limit nor a new-card limit, study new cards immediately, use
Hungarian as the AI interaction language, have typing practice turned off, and belong to no source group and no
learning partner. The learner can change these like those of any source.

#### Scenario: A new book's settings

- **GIVEN** a signed-in learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation, which answers every lookup
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into English
- **THEN** level-book has no card limit, no new-card limit, no learning partner and no source group
- **AND** it studies new cards immediately, with Hungarian as the AI interaction language and typing practice turned off

#### Scenario: Setting the limits

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by a lookup and never edited
- **WHEN** the learner clicks "Actions for Level Book" and chooses "Edit"
- **THEN** "Card Limit" holds 50 and "New Card Limit" holds 50
- **WHEN** the learner clicks "Cancel"
- **THEN** level-book still has neither limit
- **WHEN** the learner opens "Edit" for "Level Book" again and clicks "Update"
- **THEN** the product remembers level-book with a card limit of 50 and a new-card limit of 50

### Requirement: Sessions of a source without limits

A day's session of a source without a card limit SHALL take every card that qualifies (see "Starting a study
session" in `card-study`). Without a new-card limit it SHALL take every new card among them and, when the learner
studies alone, order all cards earliest due first, new cards mixed with the others. For cards joining the session
later that day (see "Limits for cards joining today's session" in `card-audio`), a limit the source does not have
SHALL keep none out.

#### Scenario: Every due card is taken

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by a lookup, without limits, holding 60 ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the study page of level-book, presses "Start study session" and then opens the home page
- **THEN** the "Level Book" tile shows a count of 60 labelled "New"

#### Scenario: New cards are mixed with the others

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the source "Level Book" (identifier level-book) added by a lookup, without limits and without a learning partner, holding three ready vocabulary cards: haus-haz translated as "ház", in the new state, due three days ago; bank-pad translated as "pad", in the review state with 3 repetitions, a stability of 10 and a difficulty of 5, due two days ago; and hund-kutya translated as "kutya", in the new state, due yesterday
- **WHEN** the learner opens the study page of level-book and presses "Start study session"
- **THEN** the flashcard shows "ház"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "pad"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "kutya"

#### Scenario: Cards that become ready later that day all join

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Level Book" (identifier level-book) added by a lookup, without limits, holding 50 ready vocabulary cards, "wort0" to "wort49", with all their audio, in the new state and due 3 days ago, and two reviewed vocabulary cards in the new state without examples and audio: haus-haz for "Haus" (Hungarian "ház") and hund-kutya for "Hund" (Hungarian "kutya"), both due yesterday
- **AND** a study session of level-book started today, holding the 50 ready cards
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** today's session of level-book holds exactly 52 cards, the last two being haus-haz and then hund-kutya

### Requirement: Looked-up words become draft cards

A successful lookup SHALL add a draft vocabulary card, in the new state and due at once, to the book's source,
whatever card types that source holds. The card SHALL have the base form as its German word (a noun with its
article), the translation in the requested language, the forms in the order given, and the new German example. It
SHALL have no other translation, also none of the example, and no word type, gender, chosen example or picture.

#### Scenario: A looked-up word is on the Cards page

- **GIVEN** a signed-in learner without sources, the dictionary token "Test Token", and "gemini-3.1-pro-preview" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "fahren" from "Wir fahren um zwölf Uhr ab." in the book "Mein erstes Buch" by "Test Author", into Hungarian, and the model answers for "abfahren" with "elindulni, elhagyni", "Wir fahren ab." and "Elindulunk." with the forms "fährt ab", "fuhr ab" and "ist abgefahren"
- **AND** the learner opens the draft view of the Cards page of mein-erstes-buch
- **THEN** the "Cards" table has exactly one row, with ID "abfahren-elindulni", Readiness "DRAFT", State "NEW" and Reps "0"
- **AND** the card has the German word "abfahren", the Hungarian translation "elindulni, elhagyni", the forms "fährt ab", "fuhr ab" and "ist abgefahren", and the only example "Wir fahren ab." without a translation
- **AND** it has no English or Swiss German translation, no word type and no gender

#### Scenario: The degrees of an adjective are on the card

- **GIVEN** a learner without sources, the dictionary token "Adjective degrees", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "gut" from "Das Essen ist gut." in the book "Adjective Book" without an author, into Hungarian, and the model answers for "gut" with "jó", "Das Essen schmeckt gut." and "Az étel finom." with the forms "besser" and "am besten"
- **THEN** the reader gets "besser, am besten"
- **AND** adjective-book holds exactly one card, a draft with the forms "besser" and "am besten", in this order

#### Scenario: A phrase without forms, looked up without a sentence, in English

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "auf jeden Fall" in the book "Level Book" without a sentence, into English, and the model answers for "auf jeden Fall" with "definitely", "Wir helfen dir auf jeden Fall." and "We will definitely help you." without forms
- **THEN** level-book holds exactly one card, auf-jeden-fall-definitely, with the English translation "definitely", no Hungarian one, the example "Wir helfen dir auf jeden Fall." and no forms

### Requirement: Identifier of a looked-up word's card

The card's identifier SHALL be the German word and the translation joined by "-". Of each, one leading article is
dropped (der, die, das and the forms of ein; a, az, egy), then all from the first comma, slash, "(" or "-" on,
then accents. Letters become lower case, characters other than a-z and spaces, "ß" included, are dropped, and
spaces become "-". The translation is treated alike in both languages.

#### Scenario: Identifiers from words and translations

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up five words in the book "Level Book" into Hungarian, and the model answers for "die Bank" with "a pad", for "abfahren" with "elindulni, elhagyni", for "groß" with "nagy", for "sich freuen (auf)" with "örülni" and for "die Tür" with "az ajtó"
- **AND** the e-reader looks up "Haus" into English, and the model answers for "das Haus" with "a house"
- **THEN** level-book holds exactly the cards bank-pad, abfahren-elindulni, gro-nagy, sich-freuen-orulni, tur-ajto and haus-house

### Requirement: No second card for the same word

When a card with the identifier of the looked-up word exists, in any source and of any readiness, a lookup SHALL
add no card and leave that card unchanged. The reader still gets the whole explanation. The same word with
another meaning or in the other language has another identifier and SHALL get its own card. A word whose card was
deleted SHALL get a new one.

#### Scenario: The same lookup twice

- **GIVEN** a learner without sources, the dictionary token "Test Token", and "gemini-3.1-pro-preview" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "fahren" from "Wir fahren um zwölf Uhr ab." in the book "Mein erstes Buch" by "Test Author", into Hungarian, twice in a row, and the model answers both times for "abfahren" with "elindulni, elhagyni", the first time with the example "Wir fahren ab." and the second time with "Der Zug fährt ab."
- **THEN** the reader gets an explanation both times, the second with "Der Zug fährt ab."
- **AND** mein-erstes-buch holds exactly one card, abfahren-elindulni, with the only example "Wir fahren ab."

#### Scenario: The word is on a card of another source

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card haus-haz for "Haus" translated as "ház", marked as known, no source with the identifier level-book, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and the model answers for "das Haus" with "a ház", "Das Haus ist klein." and "A ház kicsi."
- **THEN** the reader gets the explanation, and the source level-book exists without cards
- **AND** haus-haz still belongs to goethe-a1, is marked as known and has the German word "Haus"

#### Scenario: Another meaning and another language

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Bank" in the book "Level Book" three times: from "Er sitzt auf der Bank." into Hungarian, from "Die Bank gibt ihm Geld." into Hungarian and from "Er sitzt auf der Bank." into English, and the model answers for "die Bank" with "a pad", "a bank" and "bench"
- **THEN** level-book holds exactly the cards bank-pad, bank-bank and bank-bench

#### Scenario: A deleted card

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) holding only the draft haus-haz, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the learner deletes haus-haz on the Cards page, and the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and the model answers for "das Haus" with "a ház", "Das Haus ist klein." and "A ház kicsi."
- **THEN** level-book holds the draft haus-haz again

### Requirement: Lookups at the same time

Lookups that arrive at the same time SHALL together add at most one source for a book and at most one card for a
word, and each of them SHALL be answered as if it had come alone.

#### Scenario: Two first lookups at once

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation, which answers for "das Haus" with "a ház", "Das Haus ist klein." and "A ház kicsi."
- **WHEN** two e-readers look up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, at the same time
- **THEN** both readers get the explanation
- **AND** there is exactly one source, level-book, and it holds exactly one card, haus-haz

### Requirement: The explanation does not depend on the card

A word whose card cannot be kept SHALL still be explained to the reader as usual. An answer of the model without
the base form, or with a blank one, SHALL give an explanation but no card. A failed lookup SHALL add no card.

#### Scenario: The model leaves out the base form

- **GIVEN** a learner without sources, the dictionary token "Kindle", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and the model answers "a ház", "Das Haus ist klein." and "A ház kicsi." with a blank base form
- **THEN** the reader gets "a ház" in bold, "Das Haus ist klein." and "A ház kicsi."
- **AND** level-book holds no card

### Requirement: Completing looked-up words

The drafts of looked-up words SHALL be completed from the Cards page like every vocabulary draft (see
`draft-completion`): the translation, the forms and the German example from the lookup stay, and what is missing
is filled in.

#### Scenario: Two looked-up words are completed

- **GIVEN** a signed-in learner without sources and without image counts, the dictionary token "Test Token", and "gemini-3.1-pro-preview" as the only enabled and primary model of Translation and of Classification
- **WHEN** the e-reader looks up "Hund" from "Der Hund läuft schnell." in the book "Test Buch" by "Test Author", into Hungarian, and the model answers for "der Hund" with "kutya", "Der Hund rennt im Park." and "A kutya a parkban szalad." with the form "die Hunde"
- **AND** the learner opens the draft view of the Cards page of test-buch
- **THEN** the header checkbox reads "Select all 1 cards"
- **WHEN** the e-reader looks up "Katze" from "Die Katze schläft gern." in the same book, into Hungarian, and the model answers for "die Katze" with "macska", "Die Katze liegt im Bett." and "A macska az ágyban fekszik." with the form "die Katzen"
- **AND** the learner reloads the draft view, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **AND** the model answers that both words are nouns, "der Hund" masculine and "die Katze" feminine, and gives every translation it is asked for
- **THEN** the message "2 card(s) completed" is shown
- **AND** test-buch holds exactly two cards, hund-kutya and katze-macska, both waiting in review
- **AND** hund-kutya has the Hungarian translation "kutya", the form "die Hunde" and the example "Der Hund rennt im Park.", and katze-macska has "macska", "die Katzen" and "Die Katze liegt im Bett."
- **AND** both have an English and a Swiss German translation, and their examples all three translations

## MODIFIED Requirements

### Requirement: A new example at the reader's level

A lookup SHALL give one new, short German example with its translation into the requested language. The example
SHALL suit the CEFR level of the book's source (see "Level of a book"), be understandable without knowing the
book, not repeat the given sentence, and use the word in the same meaning and the same way: with its separable or
reflexive construction, its preposition and its figurative or idiomatic sense.

#### Scenario: What is asked of the example

- **GIVEN** no source with the identifier level-book, the dictionary token "Kindle" and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from the sentence "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and the model answers "a ház", "Das Haus ist klein." and "A ház kicsi." with the form "die Häuser"
- **THEN** the request to the model asked for a new example for the CEFR level A2 that does not copy the sentence and keeps the word's meaning and usage, and for its translation into Hungarian
- **AND** the reader gets "Das Haus ist klein." followed by "A ház kicsi."

### Requirement: External interface - KOReader dictionary plugin (invalid requests)

A request with a valid token SHALL be refused with the status 400, and no model asked, when its body is not such a
JSON object, when the book title or the highlighted word is missing or blank, when the target language is missing
or neither `en` nor `hu`, when the title cannot name a source, or when the book's source has no level. The answer
SHALL hold the reason as readable text, because the plugin shows it to the reader as "Lookup failed: HTTP 400:
<answer>".

#### Scenario: Invalid requests are refused with a reason

- **GIVEN** the dictionary token "Kindle", "gpt-5.5" as the only enabled and primary model of Translation, and no remembered AI calls
- **WHEN** the plugin looks up "Haus" from "Wir sehen ein Haus." with the token "Kindle", first in the book "Level Book" into the target language `de`, then in a book with the title "   " into `hu`
- **THEN** both requests are refused with the status 400
- **AND** the first answer contains "Unsupported target language: de" and the second "Book title is required"
- **WHEN** the plugin sends a request for the book "Level Book" into `hu` whose highlighted word is empty
- **THEN** the status is 400 and the answer contains "Highlighted word is required"
- **AND** no model was asked

#### Scenario: Missing fields and unreadable bodies

- **GIVEN** the dictionary token "Kindle"
- **WHEN** `POST /api/dictionary` is sent with the token "Kindle" and in turn the bodies `not json`, `{}`, and `{"bookTitle":"Level Book","highlightedWord":"Haus","sentence":"Wir sehen ein Haus."}`
- **THEN** each request is refused with the status 400

#### Scenario: Titles that cannot name a source

- **GIVEN** a learner without sources, the dictionary token "Kindle", "gpt-5.5" as the only enabled and primary model of Translation, and no remembered AI calls
- **WHEN** the plugin looks up "Haus" from "Wir sehen ein Haus." into `hu`, first in a book with the title "???", then in a book whose title is the letter "a" 256 times
- **THEN** both requests are refused with the status 400
- **AND** the first answer contains "Book title must contain a letter from a to z or a digit" and the second "Book title is longer than 255 characters"
- **AND** no model was asked and there is still no source

#### Scenario: The book's source has no level

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) without a language level and without cards, the dictionary token "Missing level", "gpt-5.5" as the only enabled and primary model of Translation, and no remembered AI calls
- **WHEN** the plugin looks up "fahren" from "Wir fahren um zwölf Uhr ab." in "Goethe A1" by "Goethe Institut" into `hu`
- **THEN** the status is 400 and the answer contains "Select a language level in the source settings before looking up words"
- **AND** no model was asked, and goethe-a1 still has no level and no cards
