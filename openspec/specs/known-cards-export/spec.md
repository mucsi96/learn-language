# known-cards-export Specification

## Purpose

The download of the German words the learner has a card for or already knows, for tools outside the app that hold a known cards export token: which cards and known words count, limiting the export to source groups, the form, uniqueness and order of the words, and the interface the tools call, with its request, its answer and who is refused.

## Requirements

### Requirement: Words in the export

The export SHALL hold the German word of every card, whatever the card's readiness and learning
state, and every known word (see `known-words`). Without a requested source group the cards of all
sources count, also of sources that belong to no group. Only vocabulary cards have a German word;
cards that hold sentences or front and back texts add nothing. The export SHALL be made from the
cards and known words as they are at that moment, and exporting SHALL change none of them.

#### Scenario: Without a group, words from all sources and the known words

- **GIVEN** the known word "apfel" translated as "alma", the source goethe-a1 in the group "Export Group" (identifier export-group) with a vocabulary card for "Haus", and the source goethe-b1, which belongs to no group, with a vocabulary card for "Zebra"
- **WHEN** a tool with an export token asks for the export without naming a group
- **THEN** the words are exactly "apfel", "haus" and "zebra", in this order

#### Scenario: Every readiness counts

- **GIVEN** no known words and the source goethe-a1 holding five vocabulary cards: "Hund" as a draft, "Katze" waiting in review, "Maus" reviewed, "Vogel" ready to study and "Fisch" marked as known
- **WHEN** a tool with an export token asks for the export without naming a group
- **THEN** the words are exactly "fisch", "hund", "katze", "maus" and "vogel", in this order

#### Scenario: Cards without a German word add nothing

- **GIVEN** no known words and the source goethe-a1 holding a vocabulary card for "Haus", a speech card with the sentence "Guten Abend!", a grammar card with the sentence "Ich [gehe] nach Hause." and a simple card with the front text "Pod"
- **WHEN** a tool with an export token asks for the export without naming a group
- **THEN** the words are exactly "haus"

#### Scenario: The export follows later changes

- **GIVEN** the known words "apfel" and "wasser", no cards, and a tool with an export token that has already downloaded the export with "apfel" and "wasser"
- **WHEN** the learner deletes "wasser" on the Known Words page and the tool asks for the export again
- **THEN** the words are exactly "apfel"
- **AND** the product still remembers exactly one known word, "apfel"

### Requirement: Choosing source groups

When the tool names one or more source groups (see `source-groups`), only cards whose source belongs
to one of them SHALL count. Cards of other groups and of sources without a group SHALL NOT. Known
words belong to no group and SHALL always count. A named group that does not exist or has no cards
adds no words and is not an error.

#### Scenario: The words of one group plus the known words

- **GIVEN** the known words "apfel" translated as "alma" and "wasser" translated as "víz"
- **AND** the sources goethe-a1, with a vocabulary card for "Haus", and goethe-a2, with a vocabulary card for "Baum", both in the group "Export Group" (identifier export-group)
- **AND** the source goethe-b1, which belongs to no group, with a vocabulary card for "Zebra"
- **WHEN** a tool with an export token asks for the export of the group export-group
- **THEN** the words are exactly "apfel", "baum", "haus" and "wasser", in this order

#### Scenario: Several groups

- **GIVEN** no known words, the source goethe-a1 in the group "Group A" (identifier group-a) with a vocabulary card for "Haus", the source goethe-a2 in the group "Group B" (identifier group-b) with a vocabulary card for "Baum", and the source goethe-b1, which belongs to no group, with a vocabulary card for "Zebra"
- **WHEN** a tool with an export token asks for the export of the groups group-a and group-b
- **THEN** the words are exactly "baum" and "haus", in this order

#### Scenario: Cards of another group are left out

- **GIVEN** no known words, the source goethe-a1 in the group "Goethe" (identifier goethe) with a vocabulary card for "Haus", and the source menschen-a1 in the group "Menschen" (identifier menschen) with a vocabulary card for "Affe"
- **WHEN** a tool with an export token asks for the export of the group goethe
- **THEN** the words are exactly "haus"

#### Scenario: An unknown group gives only the known words

- **GIVEN** the known word "apfel" translated as "alma", the source goethe-a1 with a vocabulary card for "Haus", and no source group with the identifier no-such-group
- **WHEN** a tool with an export token asks for the export of the group no-such-group
- **THEN** the words are exactly "apfel"

#### Scenario: An unknown group beside an existing one

- **GIVEN** no known words, the source goethe-a1 in the group "Goethe" (identifier goethe) with a vocabulary card for "Haus", and no source group with the identifier no-such-group
- **WHEN** a tool with an export token asks for the export of the groups goethe and no-such-group
- **THEN** the words are exactly "haus"

### Requirement: Form of an exported word

Every word SHALL be in lowercase, umlauts included, and without surrounding whitespace. It is
otherwise given as it is kept: an article, "sich", brackets and hyphens stay. A card whose word is
empty or only whitespace adds nothing.

#### Scenario: Lowercase without surrounding spaces, with the article

- **GIVEN** the known word "der hund" and the source goethe-a1 with vocabulary cards for "die Ärztin", "  Tisch  ", "(sich) freuen", "all-" and "   "
- **WHEN** a tool with an export token asks for the export without naming a group
- **THEN** the words are exactly "(sich) freuen", "all-", "der hund", "die ärztin" and "tisch", in this order

### Requirement: Each word is exported once and in order

Each word SHALL be listed once, however many cards and known words give it, compared in the form in
which it is exported. The words SHALL be in alphabetical order character by character: a bracket
comes before the letters, and letters with umlauts and ß come after z.

#### Scenario: A word that is both known and on a card

- **GIVEN** the known word "haus" translated as "ház" and the source goethe-a1 in the group "Export Group" (identifier export-group) with a vocabulary card for "Haus"
- **WHEN** a tool with an export token asks for the export of the group export-group
- **THEN** the words are exactly "haus", once

#### Scenario: The same word on cards of two sources

- **GIVEN** no known words, the source goethe-a1 with a vocabulary card for "Haus" and the source goethe-b1 with vocabulary cards for "haus" and "das Haus"
- **WHEN** a tool with an export token asks for the export without naming a group
- **THEN** the words are exactly "das haus" and "haus", in this order

#### Scenario: Umlauts come after z

- **GIVEN** the known words "zug", "übung", "apfel" and "ärztin", and no cards
- **WHEN** a tool with an export token asks for the export without naming a group
- **THEN** the words are exactly "apfel", "zug", "ärztin" and "übung", in this order

### Requirement: External interface - known-cards export (request and answer)

The product SHALL answer `GET /api/known-cards`, sent with the header `Authorization: Bearer <token>`
holding a token for the known cards export, with the status 200, the content type `application/json`
and a JSON object whose field `words` is the list of words as strings. The answer SHALL hold the
whole list, however long, and an empty list when there are no words.

#### Scenario: Nothing to export yet

- **GIVEN** no known words, no cards and the known cards export token "Export"
- **WHEN** a tool requests `GET /api/known-cards` with the token "Export"
- **THEN** the status is 200 and the answer is the JSON `{"words":[]}`

#### Scenario: A long list comes in one answer

- **GIVEN** the 1500 known words "wort0001" to "wort1500", no cards and the known cards export token "Export"
- **WHEN** a tool requests `GET /api/known-cards` with the token "Export"
- **THEN** the status is 200 and `words` holds exactly 1500 words, from "wort0001" to "wort1500", in this order

### Requirement: External interface - known-cards export (source groups)

The request MAY name source groups with the query parameter `groupId`, the identifier of a source
group, repeated once for each further group. An empty `groupId` SHALL count as not given.

#### Scenario: The export of two groups

- **GIVEN** the known word "apfel", the source goethe-a1 in the group "Group A" (identifier group-a) with a vocabulary card for "Haus", the source goethe-a2 in the group "Group B" (identifier group-b) with a vocabulary card for "Baum", and the known cards export token "Export"
- **WHEN** a tool requests `GET /api/known-cards?groupId=group-a&groupId=group-b` with the header `Authorization: Bearer <the token "Export">`
- **THEN** the status is 200 and the content type is `application/json`
- **AND** the answer is the JSON `{"words":["apfel","baum","haus"]}`

#### Scenario: An empty group counts as none

- **GIVEN** no known words, the source goethe-b1, which belongs to no group, with a vocabulary card for "Zebra", and the known cards export token "Export"
- **WHEN** a tool requests `GET /api/known-cards?groupId=` with the token "Export"
- **THEN** the status is 200 and the answer is the JSON `{"words":["zebra"]}`

### Requirement: External interface - known-cards export (access)

The token SHALL be the only thing a tool needs: the export is answered from outside the cluster
without the learner's sign-in and without anything that only a browser sends. A request without a
token, with an unknown or deleted token, or with credentials of any other kind, a learner's sign-in
included, SHALL be refused with the status 401. A request with a token of another purpose SHALL be
refused with the status 403. A refused request SHALL give out no words.

#### Scenario: A missing token is refused

- **GIVEN** the known word "apfel" and the known cards export token "Export"
- **WHEN** a tool requests `GET /api/known-cards` without an `Authorization` header
- **THEN** the status is 401
- **AND** the answer does not contain "apfel"

#### Scenario: A dictionary token is forbidden

- **GIVEN** the known word "apfel" and the dictionary token "Dict"
- **WHEN** a tool requests `GET /api/known-cards` with the header `Authorization: Bearer <the token "Dict">`
- **THEN** the status is 403
- **AND** the answer does not contain "apfel"

#### Scenario: Unknown tokens and other credentials are refused

- **GIVEN** the known word "apfel" and the known cards export token "Export"
- **WHEN** a tool requests `GET /api/known-cards` with the header `Authorization: Bearer invalid-token-that-does-not-exist`, then with `Authorization: Bearer ` and nothing after it, then with `Authorization: Basic <the token "Export">`
- **THEN** each request is refused with the status 401

#### Scenario: A learner's sign-in does not replace the token

- **GIVEN** a signed-in learner allowed to read and create decks, and the known word "apfel"
- **WHEN** `GET /api/known-cards` is requested with the learner's sign-in instead of an export token
- **THEN** the status is 401
