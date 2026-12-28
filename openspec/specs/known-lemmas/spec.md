# known-lemmas Specification

## Purpose

The German words the learner knows, for other apps in the same cluster such as Film Tracker: which known words and cards count, the form in which each word is given for comparing it with other texts, the list without repetitions and its order, the source groups and card types an app can ask by, and the exact interface, which needs no sign-in and is never offered outside the cluster.

## Requirements

### Requirement: Words that count as known

The known lemmas SHALL be made from every known word (see `known-words`) and from the German word of
every card of the requested card type whose source belongs to one of the requested source groups. A
card counts whatever its readiness and learning state. Cards of other types, of other groups and of
sources without a group SHALL NOT count.

#### Scenario: Lists known words and the group's cards of the type in any state

- **GIVEN** the known word "gehen" and the source group "German" (identifier german) with the sources goethe-a1 and goethe-a2
- **AND** goethe-a1 holds the draft vocabulary card for "das Haus" and goethe-a2 the vocabulary card for "(sich) freuen", ready to study
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "(sich) freuen", "freuen", "gehen", "haus" and "sich freuen", in this order

#### Scenario: Every readiness counts

- **GIVEN** no known words and the source goethe-a1 in the group "German" (identifier german), holding five vocabulary cards: "der Hund" as a draft, "die Katze" waiting in review, "die Maus" reviewed, "der Vogel" ready to study and "der Fisch" marked as known
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "fisch", "hund", "katze", "maus" and "vogel"

#### Scenario: Ignores cards outside the groups and cards of other types

- **GIVEN** no known words and the source goethe-a1 in the group "German" (identifier german), holding a vocabulary card for "das Haus" and a grammar card with the sentence "Ich gehe nach Hause."
- **AND** the source goethe-b1, which belongs to no group, holds a vocabulary card for "das Zebra"
- **AND** the source menschen-a1 in the group "Menschen" (identifier menschen) holds a vocabulary card for "der Affe"
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "haus"

#### Scenario: Combines several groups

- **GIVEN** no known words, the source goethe-a1 in the group "Group A" (identifier group-a) with a vocabulary card for "das Haus", and the source goethe-a2 in the group "Group B" (identifier group-b) with a vocabulary card for "der Baum"
- **WHEN** Film Tracker asks for the known lemmas of the groups group-a and group-b and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "baum" and "haus", in this order

### Requirement: Known words always count

Known words belong to no group and SHALL always count, also when a requested group does not exist or
has no cards. Only vocabulary cards have a German word: speech and grammar cards hold sentences and
simple cards hold texts, so asking for one of those types SHALL give the known words alone.

#### Scenario: A card type without German words gives only the known words

- **GIVEN** the known word "gehen" and the source goethe-a1 in the group "German" (identifier german), holding a vocabulary card for "das Haus", a speech card with the sentence "Guten Abend!", a grammar card with the sentence "Ich gehe nach Hause." and a simple card with the front text "Pod"
- **WHEN** Film Tracker asks for the known lemmas of the group german, once for each of the card types `SPEECH`, `GRAMMAR` and `SIMPLE`
- **THEN** each time the lemmas are exactly "gehen"

#### Scenario: An unknown group gives only the known words

- **GIVEN** the known word "gehen" and no source group with the identifier spanish
- **WHEN** Film Tracker asks for the known lemmas of the group spanish and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "gehen"

#### Scenario: Nothing known yet

- **GIVEN** no known words and the source group "German" (identifier german) without sources
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the request succeeds with an empty list of lemmas

### Requirement: Form of a known lemma

Known words and card words SHALL become lemmas by the same rules. A lemma is in lowercase, umlauts
included, without surrounding whitespace and with a single space where the word has several in a row.
One definite article "der", "die" or "das" at the beginning, followed by another word, is left out;
any other article stays.

#### Scenario: Articles, upper case and spaces

- **GIVEN** the known words "der hund" and "ein paar"
- **AND** the source goethe-a1 in the group "German" (identifier german) holds vocabulary cards for "die  Ärztin", "DAS Rote   Kreuz" and "dasselbe"
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "dasselbe", "ein paar", "hund", "rote kreuz" and "ärztin", in this order

### Requirement: Same letters give the same lemma

Different ways of encoding the same letters SHALL give the same lemma: compatibility forms count as
the plain letters and combined accents as one letter (Unicode normalization form NFKC).

#### Scenario: An umlaut typed as a letter and a separate accent

- **GIVEN** the known word "übung", its "ü" a single character, and the source goethe-a1 in the group "German" (identifier german) with a vocabulary card for "die Übung", its "Ü" typed as "U" followed by a combining diaeresis
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "übung", once, with "ü" as a single character

### Requirement: Words with several lemmas

A reflexive verb written with "(sich)" at the beginning SHALL give three lemmas: as written, with
"sich" instead of "(sich)", and without it. A verb written with a plain "sich" gives only that form.
The word "all-" SHALL give the lemmas "all-", "all", "alle", "allem", "allen", "aller" and "alles".
No other word ending in a hyphen gets additional forms.

#### Scenario: Reflexive verbs

- **GIVEN** the known word "(sich) waschen" and the source goethe-a1 in the group "German" (identifier german) with a vocabulary card for "sich beeilen"
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "(sich) waschen", "sich beeilen", "sich waschen" and "waschen", in this order

#### Scenario: The forms of all-

- **GIVEN** no known words and the source goethe-a1 in the group "German" (identifier german) with vocabulary cards for "all-" and "jed-"
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "all", "all-", "alle", "allem", "allen", "aller", "alles" and "jed-", in this order

### Requirement: Each lemma is listed once and in order

Each lemma SHALL be listed once, however many known words and cards give it. The lemmas SHALL be in
alphabetical order character by character: a bracket comes before the letters, and letters with
umlauts and ß come after z.

#### Scenario: Lists a word that is both known and on a card once

- **GIVEN** the known word "haus" and the source goethe-a1 in the group "German" (identifier german) with a vocabulary card for "das Haus"
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "haus", once

#### Scenario: Umlauts come after z

- **GIVEN** the known words "zug", "übung", "apfel" and "ärztin", and the source group "German" (identifier german) without sources
- **WHEN** Film Tracker asks for the known lemmas of the group german and the card type `VOCABULARY`
- **THEN** the lemmas are exactly "apfel", "zug", "ärztin" and "übung", in this order

### Requirement: External interface - Film Tracker (known lemmas)

The product SHALL answer `GET /internal/known-lemmas` with the status 200 and a JSON object whose
field `lemmas` is the list of known lemmas as strings, empty when there are none. The query
parameter `groupId` is the identifier of a source group, repeated once for each further group;
`cardType` is one of `VOCABULARY`, `SPEECH`, `GRAMMAR` and `SIMPLE`, written exactly so.

#### Scenario: The known lemmas of two groups

- **GIVEN** the known word "gehen", the source goethe-a1 in the group "German" (identifier german) with a vocabulary card for "das Haus", and the source zueri-1 in the group "Swiss German" (identifier swiss) with a vocabulary card for "der Baum"
- **WHEN** Film Tracker requests `GET /internal/known-lemmas?groupId=german&groupId=swiss&cardType=VOCABULARY`
- **THEN** the status is 200 and the answer is the JSON `{"lemmas":["baum","gehen","haus"]}`

### Requirement: External interface - Film Tracker (refused requests)

A request for the known lemmas without a `groupId`, with only an empty one, without a `cardType` or
with any other `cardType` than the four accepted ones SHALL be refused as a bad request with the
status 400.

#### Scenario: Rejects a request without a group or a card type

- **WHEN** Film Tracker requests `GET /internal/known-lemmas` with the query `cardType=VOCABULARY`, then with `groupId=&cardType=VOCABULARY`, then with `groupId=german`
- **THEN** each request is refused with the status 400

#### Scenario: Rejects an unknown card type

- **WHEN** Film Tracker requests `GET /internal/known-lemmas` with the query `groupId=german&cardType=WORDS`, then with `groupId=german&cardType=vocabulary`
- **THEN** each request is refused with the status 400

### Requirement: External interface - Film Tracker (word sources)

The product SHALL answer `GET /internal/word-sources` with the status 200 and a JSON object.
`sourceGroups` lists every source group, also one without sources, as an object with its identifier
in `id` and its name in `name`, in the order of the Source Groups page (see `source-groups`).
`cardTypes` lists the accepted values of `cardType`, always `VOCABULARY`, `SPEECH`, `GRAMMAR` and
`SIMPLE`, in this order.

#### Scenario: Lists the source groups by name and the card types

- **GIVEN** the source groups "Swiss German" (identifier swiss) and "German" (identifier german), added in that order
- **WHEN** Film Tracker requests `GET /internal/word-sources`
- **THEN** the status is 200 and the answer is the JSON `{"sourceGroups":[{"id":"german","name":"German"},{"id":"swiss","name":"Swiss German"}],"cardTypes":["VOCABULARY","SPEECH","GRAMMAR","SIMPLE"]}`

#### Scenario: No source groups yet

- **GIVEN** no source groups
- **WHEN** Film Tracker requests `GET /internal/word-sources`
- **THEN** the status is 200 and the answer is the JSON `{"sourceGroups":[],"cardTypes":["VOCABULARY","SPEECH","GRAMMAR","SIMPLE"]}`

### Requirement: External interface - Film Tracker (access)

Film Tracker reaches the product inside the cluster at
`http://learn-language-server.learn-language.svc.cluster.local:8080/`. The known lemmas and the word
sources SHALL be answered there without any sign-in. They SHALL NOT be offered under `/api`, the only
path to the product's data from outside the cluster: there, even a signed-in learner's request for
them is answered as not found, with the status 404.

#### Scenario: No sign-in inside the cluster

- **GIVEN** the known word "gehen" and the source group "German" (identifier german)
- **WHEN** an app in the cluster requests `GET /internal/known-lemmas?groupId=german&cardType=VOCABULARY` and `GET /internal/word-sources`, both without any credentials
- **THEN** both requests are answered with the status 200, the first with the lemma "gehen" and the second with the group "German"

#### Scenario: Known lemmas are not served under the public path

- **GIVEN** a signed-in learner
- **WHEN** the learner's request asks for `GET /api/internal/known-lemmas?groupId=german&cardType=VOCABULARY`
- **THEN** it is answered with the status 404

#### Scenario: Word sources are not served under the public path

- **GIVEN** a signed-in learner
- **WHEN** the learner's request asks for `GET /api/internal/word-sources`
- **THEN** it is answered with the status 404
