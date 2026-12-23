# card-study Specification

## Purpose

Studying a source's due cards in Learn Language: the study session of the day, the vocabulary
flashcard and its reveal, FSRS-6 grading that stores the card and a review log, the empty state,
and the study, card update and image APIs behind them, in the legacy formats.

## Requirements

### Requirement: Study page start state

The page `/sources/{sourceId}/study` SHALL set the document title to "Study | Learn language". When
the source has no study session of the caller's day, it SHALL show a heading "Ready to study?", the
text "Click start to begin your study session." and a button named "Start study session" (visible
text "Start"). No flashcard is shown before the button is used.

#### Scenario: study page shows start button initially
- **GIVEN** the default sources
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** a heading named "Ready to study?" is visible
- **AND** the text "Click start to begin your study session." is visible
- **AND** a button named "Start study session" is visible

#### Scenario: Study page title
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** the document title is "Study | Learn language"

### Requirement: Starting a study session

Activating "Start study session" SHALL create the source's study session of the day, or reuse it
when one was already created today, and then show the session's current card, or the empty state
when it has none. While the session starts and while a card loads, a card placeholder is shown.

#### Scenario: Start shows the first due card
- **GIVEN** a ready vocabulary card "bleiben" with Hungarian translation "maradni" in goethe-a1,
  due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the article "Flashcard" shows a heading "maradni"

#### Scenario: Start with nothing due
- **GIVEN** goethe-a1 has no cards
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the text "All caught up!" is visible

### Requirement: Session cards of the day

A new session SHALL hold the source's cards with readiness `READY` that are due before the start of
the next day in the caller's time zone, ordered by due time ascending, at positions 0, 1, 2, ....
Cards of other readiness (for example `IN_REVIEW`, `DRAFT`) and cards due later SHALL be left out.
A source's card limit SHALL cap how many of them the session holds (see "Session card limit").

#### Scenario: Due today and ready only
- **GIVEN** in goethe-a1 a ready card due yesterday, a ready card due later today, a ready card due
  tomorrow, an `IN_REVIEW` card due yesterday and a `DRAFT` card due yesterday
- **WHEN** a client creates the goethe-a1 session with the header `X-Timezone: Europe/Zurich`
- **THEN** the session holds exactly the two ready cards due yesterday and later today, the one due
  yesterday at position 0 and the other at position 1

#### Scenario: cards due later today are included but cards due tomorrow are not
- **GIVEN** the browser and the test data share one time zone, and NEW ready ADVERB cards in
  goethe-a1: `jetzt-most` (page 60, word "jetzt", translation en "now", hu "most", ch "jetzt") due
  yesterday, `spater-kesobb` (page 61, word "später", en "later", hu "később", ch "spöter") due
  today at 23:59 local time, and `morgen-holnap` (page 62, word "morgen", en "tomorrow", hu
  "holnap", ch "morn") due tomorrow at this time
- **AND** the browser clock is held at least 30 minutes before the end of the day, so the 10-minute
  learning step of a Correct grade stays within today
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "most"
- **WHEN** the user clicks the heading "most" and activates "Correct"
- **THEN** the flashcard shows the heading "később"
- **WHEN** the user clicks the heading "később" and activates "Correct"
- **THEN** the flashcard shows the heading "most"
- **WHEN** the user clicks the heading "most" and activates "Correct"
- **THEN** the flashcard shows the heading "később"
- **WHEN** the user clicks the heading "később" and activates "Correct"
- **THEN** the text "All caught up!" is visible
- **AND** no heading "holnap" is visible in the flashcard

#### Scenario: cards with in review readiness not shown on study page
- **GIVEN** in goethe-a1 a NEW card "verstehen" (hu "érteni") with readiness `IN_REVIEW` and a
  REVIEW card "lernen" (hu "tanulni") with readiness `READY`, both due yesterday, with random ids
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the group "Due cards" contains exactly one image named "State: Review" and no image named
  "State: New"
- **AND** the first list item of the page contains an element labelled "State: Review"

### Requirement: One session per source and day

Creating a session when the source already has one created since the start of the caller's day
SHALL return that session unchanged. Creating any session SHALL first delete every study session
(of any source) created before the start of the caller's day, with its cards.

#### Scenario: Same day reuses the session
- **GIVEN** goethe-a1 has a session created today
- **WHEN** a client creates the goethe-a1 session again
- **THEN** the response has the same `sessionId` and the session's cards and positions are unchanged

#### Scenario: Older sessions are removed
- **GIVEN** goethe-a2 has a session created yesterday
- **WHEN** a client creates the goethe-a1 session
- **THEN** the goethe-a2 session of yesterday and its session cards no longer exist

### Requirement: Study session API

`POST /api/source/{sourceId}/study-session` SHALL answer `200` with `{"sessionId": "<uuid>"}`, the
id of the source's session of the day. The session is stored with `created_at` the current UTC
time and `study_mode` `SOLO`; its cards with `version` 0, `swap_applies` false and no learning
partner. An unknown source SHALL answer `404`.

#### Scenario: Session created
- **GIVEN** goethe-a1 has one ready card `bleiben-maradni` due yesterday
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` with `X-Timezone: UTC`
- **THEN** the status is `200` and the body is an object whose `sessionId` is a UUID
- **AND** `study_sessions` has that id with source `goethe-a1` and study mode `SOLO`
- **AND** `study_session_cards` has one row for `bleiben-maradni` at position 0, version 0,
  `swap_applies` false and no learning partner

#### Scenario: Unknown source
- **WHEN** a client calls `POST /api/source/nope/study-session` with `X-Timezone: UTC`
- **THEN** the status is `404`

### Requirement: Current card API

`GET /api/source/{sourceId}/study-session/current-card` SHALL answer `200` with
`{"card": <card>, "learningPartnerId": null, "studyMode": "SOLO", "queue": [{"id", "state"}]}`, where
`queue` lists, by position, the session's cards that are still `READY` and due before the start of
the caller's next day, and `card` is the first of them. Without a session today or such a card it
SHALL answer `204` with no body.

#### Scenario: Current card and queue
- **GIVEN** a goethe-a1 session of today with `gut-jo` (NEW) at position 0 and
  `dritte-harmadik` (NEW) at position 1, both due yesterday
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/current-card` with `X-Timezone: UTC`
- **THEN** the status is `200`, `card.id` is `gut-jo`, `learningPartnerId` is `null`, `studyMode` is
  `"SOLO"` and `queue` is `[{"id":"gut-jo","state":"NEW"},{"id":"dritte-harmadik","state":"NEW"}]`

#### Scenario: No session today
- **GIVEN** goethe-a1 has no session today
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/current-card` with `X-Timezone: UTC`
- **THEN** the status is `204`

#### Scenario: Card no longer due or ready
- **GIVEN** a goethe-a1 session of today whose only card is now due tomorrow
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/current-card` with `X-Timezone: UTC`
- **THEN** the status is `204`

### Requirement: Card JSON format

A card SHALL be written as `id`, `source` (`id`, `name`, `sourceType`, `startPage`, `bookmarkedPage`,
`languageLevel`, `cardTypes`, `formatType`, `typingPractice`, `aiLanguage`), `sourcePageNumber`,
`type` (`"vocabulary"`), `data`, `readiness`, `due`, `stability`, `difficulty`, `elapsedDays`,
`scheduledDays`, `learningSteps`, `reps`, `lapses`, `state`, `lastReview` and `flagged`. Dates are
UTC date-times without offset; absent values are `null`.

#### Scenario: Card of a new session
- **GIVEN** in a source `probe-src` (name "Probe", start page 1, no level, `VOCABULARY`, `PDF`) the card
  `probe-f04` stored with data `{"word":"lernen","type":"VERB","translation":{"hu":"tanulni"},"examples":[{"de":"x","isSelected":false,"images":[{"id":"a","isFavorite":false}]}]}`,
  state `NEW`, due `2026-12-22 14:07:31.216789`, all numbers 0 and no last review, in today's session
- **WHEN** a client reads the current card of `probe-src`
- **THEN** `card` equals `{"id":"probe-f04","source":{"id":"probe-src","name":"Probe","sourceType":"pdf","startPage":1,"bookmarkedPage":null,"languageLevel":null,"cardTypes":["vocabulary"],"formatType":null,"typingPractice":false,"aiLanguage":"hungarian"},"sourcePageNumber":1,"type":"vocabulary","data":{"word":"lernen","type":"VERB","translation":{"hu":"tanulni"},"forms":null,"examples":[{"de":"x","en":null,"hu":null,"ch":null,"images":[{"id":"a"}]}]},"readiness":"READY","due":"2026-12-22T14:07:31.216789","stability":0.0,"difficulty":0.0,"elapsedDays":0.0,"scheduledDays":0.0,"learningSteps":0,"reps":0,"lapses":0,"state":"NEW","lastReview":null,"flagged":false}`
  (as JSON values, key order aside)

### Requirement: Card data format

`data` SHALL be written in the legacy card model: `word`, `type`, `translation`, `forms` and
`examples` always (`null` when absent); `gender`, examples' `isSelected`, images' `isFavorite` and
audio's `selected` only when non-empty and not false; the other optional fields only when not
null; examples always with `de`, `en`, `hu`, `ch` and `images`. Stored data with a key outside the
model SHALL make the request fail with `500`.

#### Scenario: Optional fields
- **GIVEN** a session card whose stored data is `{"word":"Datenbank","type":"NOUN","gender":"FEMININE","translation":{"hu":"adatbázis"},"forms":[],"examples":[{"de":"a","hu":"b","isSelected":true,"images":[{"id":"i1","isFavorite":true,"model":"gpt-image-1"}]}],"hint":null}`
- **WHEN** a client reads it as the current card
- **THEN** its `data` is `{"word":"Datenbank","type":"NOUN","gender":"FEMININE","translation":{"hu":"adatbázis"},"forms":[],"examples":[{"de":"a","en":null,"hu":"b","ch":null,"isSelected":true,"images":[{"id":"i1","isFavorite":true,"model":"gpt-image-1"}]}]}`

#### Scenario: Unknown stored key
- **GIVEN** the only card of today's goethe-a1 session has stored data with an extra key `"unknownKey":1`
- **WHEN** a client reads the goethe-a1 current card
- **THEN** the status is `500`

#### Scenario: Unknown stored key on session creation
- **GIVEN** goethe-a1 has no session today and its only card, ready and due yesterday, has stored
  data with an extra key `"unknownKey":1`
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` with `X-Timezone: UTC`
- **THEN** the status is `500`
- **AND** `study_sessions` has no session for `goethe-a1`

### Requirement: Vocabulary flashcard front

The current vocabulary card SHALL be an article named "Flashcard" showing a level-2 heading with the
Hungarian translation (`translation.hu`), the word type chip labelled "Word type", and the Hungarian
sentence of the selected example (`isSelected`). Forms, gender, the German word and other examples
SHALL not be visible; the Swiss German translation is never shown.

#### Scenario: study page initial state
- **GIVEN** a NEW ready card `abfahren-elindulni` in goethe-a1 (page 9) with word "abfahren", type
  VERB, gender NEUTER, forms "fährt ab", "fuhr ab", "abgefahren", translation hu "elindulni,
  elhagyni", and two examples: "Wir fahren um zwölf Uhr ab." / "Tizenkét órakor indulunk." with a
  favorite yellow image, and the selected "Wann fährt der Zug ab?" / "Mikor indul a vonat?" with a
  favorite green image
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows a level-2 heading "elindulni, elhagyni" and no level-2 heading
  "abfahren"
- **AND** the flashcard's "Word type" element has the text "Ige"
- **AND** the first list item of the page contains an element labelled "State: New"
- **AND** "Gender: Neuter", "fährt ab", "fuhr ab", "abgefahren" and "Tizenkét órakor indulunk."
  are not visible in the flashcard
- **AND** "Mikor indul a vonat?" is visible in the flashcard
- **AND** no image named "Wir fahren um zwölf Uhr ab." is visible, an image named "Mikor indul a
  vonat?" is visible and its content is green

### Requirement: Word type chip

The "Word type" chip SHALL show the Hungarian name of `data.type`, on both sides of the card:
VERB "Ige", ADJECTIVE "Melléknév", ADVERB "Határozószó", PRONOUN "Névmás", PREPOSITION
"Elöljárószó", CONJUNCTION "Kötőszó", INTERJECTION "Indulatszó", ARTICLE "Névelő", NUMERAL
"Számnév", DETERMINER "Determináns", NOUN "Főnév", EXPRESSION "Kifejezés", OTHER "Egyéb". Without a
known type no chip is shown.

#### Scenario: Noun chip
- **GIVEN** the current card is the NOUN "datenbank"
- **WHEN** the flashcard is shown
- **THEN** its "Word type" element has the text "Főnév"

### Requirement: Revealing the flashcard

Clicking the flashcard SHALL toggle it between front and back. The back SHALL show the German word
as the level-2 heading (coloured by gender), the hidden text "Gender: <Masculine|Feminine|Neuter>"
when the card has a gender, the forms joined with ", ", the selected example's German sentence and
the word type chip. The Hungarian texts are not visible on the back.

#### Scenario: study page revealed state
- **GIVEN** the card `abfahren-elindulni` of "study page initial state", in state LEARNING
- **WHEN** the user starts the goethe-a1 study session and clicks the text "elindulni, elhagyni"
  in the flashcard
- **THEN** "abfahren" is visible in the flashcard, and "elindulni, elhagyni" and "abfahra, verlah"
  are not
- **AND** the "Word type" element has the text "Ige"
- **AND** the first list item of the page contains an element labelled "State: Learning"
- **AND** the text "Gender: Neuter" and the texts "fährt ab", "fuhr ab" and "abgefahren" are visible
- **AND** "Wir fahren um zwölf Uhr ab." is not visible, "Wann fährt der Zug ab?" is visible and
  "Mikor indul a vonat?" is not visible
- **AND** the image named "Wann fährt der Zug ab?" is green
- **AND** the buttons "Incorrect" and "Correct" are visible

### Requirement: Example images

The flashcard SHALL show every favorite image of the selected example, named by the example sentence
on the current side (Hungarian on the front, German on the back). Each image is loaded with the
signed-in request to `GET /api/image/{id}` and shown from an in-memory (`blob:`) URL; a placeholder
is shown while it loads.

#### Scenario: Only favorite images of the selected example
- **GIVEN** the selected example has a favorite green image and a non-favorite yellow image, and
  another example has a favorite red image
- **WHEN** the flashcard is shown
- **THEN** exactly one image is shown, it is green and its `src` starts with `blob:`

### Requirement: Image API

`GET /api/image/{id}` SHALL require the role `readDecks` and answer `200` with the stored file
`images/{id}.webp` of the file storage, `Content-Type: image/webp` and
`Cache-Control: public, max-age=31536000, immutable`. A missing file SHALL answer `500`. A file
outside the file storage's `images` directory SHALL never be served: an id that, once decoded,
contains a path separator SHALL be rejected before any file is read.

#### Scenario: Stored image
- **GIVEN** the file storage holds `images/<uuid>.webp` with the green test image bytes
- **WHEN** a client calls `GET /api/image/<uuid>` with the owner's token
- **THEN** the status is `200`, the body is those bytes, `Content-Type` is `image/webp` and
  `Cache-Control` is `public, max-age=31536000, immutable`

#### Scenario: Missing image
- **WHEN** a client calls `GET /api/image/00000000-0000-0000-0000-000000000000` with the owner's token
- **THEN** the status is `500`

#### Scenario: Path traversal id is not served
- **GIVEN** the file storage holds `secret.webp` next to (not inside) its `images` directory
- **WHEN** a client calls `GET /api/image/..%2Fsecret` with the owner's token
- **THEN** the status is not `200` and the body does not contain the bytes of `secret.webp`

### Requirement: Due cards list

Below the card the page SHALL show a group "Due cards", without text, containing a list "Study
queue" with one list item per `queue` entry, in order, each holding a dot image labelled "State:
New", "State: Learning", "State: Review" or "State: Relearning" in that state's colour. The current
card's item is the current step, titled "<state name> — Current card" (others: the state name),
with an enlarged, outlined dot. No other list item precedes it on the page.

#### Scenario: Queue of two new cards
- **GIVEN** the goethe-a1 session holds two NEW cards
- **WHEN** the user starts the session
- **THEN** the list "Study queue" has two items, each labelled "State: New", and the first is the
  current step

#### Scenario: study grading area shows one labeled dot per due card in each state
- **GIVEN** in goethe-a1, via the legacy card arrangement (ids `goethe-a1_<state>_<i>`, due one
  second apart from yesterday), 3 NEW, 2 LEARNING, 1 REVIEW and 4 RELEARNING ready cards due
  yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" (exact name) contains exactly 3 images named "State: New", 2 named
  "State: Learning", 1 named "State: Review" and 4 named "State: Relearning" (exact names)
- **AND** the group "Due cards" has the text ""

### Requirement: Grading buttons appear on reveal

The buttons "Incorrect" and "Correct" SHALL be hidden while the card is not revealed or a card is
loading, and visible once the card is revealed.

#### Scenario: grading buttons visibility after reveal
- **GIVEN** a LEARNING ready card `bewerten-ertekelni` with translation hu "értékelni" in goethe-a1
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the buttons "Incorrect" and "Correct" are not visible
- **WHEN** the user clicks the heading "értékelni" in the flashcard
- **THEN** the buttons "Incorrect" and "Correct" are visible

### Requirement: FSRS-6 scheduling on grading

"Incorrect" SHALL grade the card Again (rating 1) and "Correct" Good (rating 3) with the FSRS-6
scheduler: default FSRS-6 weights, desired retention 0.9, learning steps 1m and 10m, relearning step
10m, short-term scheduling on, no fuzz, whole days, maximum interval 36500 days. A NEW card is
scheduled from no previous review; elapsed days are the whole days since the last review.

#### Scenario: v6 scheduling preserves stored ${state} progress when grading ${button}
- **GIVEN** a ready card `v6-<state>-<button>` in goethe-a1 (word "lernen", VERB, hu "tanulni") in
  state `<state>` with stability 10, difficulty 5 and reps 3 (0, 0 and 0 when NEW), last review 3
  days ago, elapsed days 99, scheduled days 2, learning steps 1 when LEARNING else 0, due yesterday
- **WHEN** the user starts the session with the browser clock fixed at `now`, reveals the card and
  activates `<button>`
- **THEN** the `PUT /api/card/v6-<state>-<button>` request succeeds and carries `elapsedDays` 0 for
  NEW else 3, `reps` 1 for NEW else 4, `lastReview` equal to `now`, `rating` 3 for Correct and 1 for
  Incorrect, and `state` as follows: NEW→LEARNING (both buttons); LEARNING: Correct→REVIEW,
  Incorrect→LEARNING; REVIEW: Correct→REVIEW, Incorrect→RELEARNING; RELEARNING: Correct→REVIEW,
  Incorrect→RELEARNING
- **AND** the stored card has that state and those reps
- **AND** the card has exactly one review log, with that rating

#### Scenario: grading card updates database
- **GIVEN** a NEW ready card `datenbank-adatbazis` (NOUN, FEMININE, hu "adatbázis") in goethe-a1
- **WHEN** the user starts the session, clicks the heading "adatbázis" and activates "Correct"
- **THEN** eventually the stored card has state `LEARNING`, reps 1, stability greater than 0 and
  difficulty greater than 0

### Requirement: Grading stores a review log

Grading SHALL store a review log with the card, the rating, the new state, due, stability,
difficulty, elapsed days, scheduled days and learning steps, the review time (current UTC time),
the time from showing the card to its latest reveal in milliseconds, and no learning partner.

#### Scenario: grading card creates review log
- **GIVEN** a NEW ready card `protokoll-naplo` (NOUN, NEUTER, hu "napló") in goethe-a1
- **WHEN** the user starts the session, clicks the heading "napló" and activates "Correct"
- **THEN** eventually `protokoll-naplo` has exactly one review log, with rating 3, state `LEARNING`,
  stability and difficulty greater than 0, and no learning partner

### Requirement: Card update API for grading

`PUT /api/card/{cardId}` SHALL require `createDeck` and `X-Timezone`, take `due`, `stability`,
`difficulty`, `elapsedDays`, `scheduledDays`, `learningSteps`, `reps`, `lapses`, `state`,
`lastReview`, `rating`, `learningPartnerId` and `reviewDuration`, store each non-null scheduling
field, and answer `200` `{"detail":"Card updated successfully"}`. With a `rating` it SHALL also log
the review and move the card to the back.

#### Scenario: Stored values in the legacy precision
- **GIVEN** the card `probe-f04` of "Card of a new session" in today's session at position 0
- **WHEN** a client calls `PUT /api/card/probe-f04` with `X-Timezone: Europe/Zurich` and
  `{"due":"2026-12-23T12:10:00.000Z","stability":2.3065,"difficulty":2.11810397,"elapsedDays":0,"scheduledDays":0,"learningSteps":1,"reps":1,"lapses":0,"state":"LEARNING","lastReview":"2026-12-23T12:00:00.000Z","learningPartnerId":null,"rating":3,"reviewDuration":1234}`
- **THEN** the status is `200` and the body is `{"detail":"Card updated successfully"}`
- **AND** the card has due `2026-12-23 12:10:00`, last review `2026-12-23 12:00:00`, stability
  `2.3065`, difficulty `2.118104`, state `LEARNING`, reps 1 and learning steps 1
- **AND** its stored data is `{"word":"lernen","type":"VERB","translation":{"hu":"tanulni"},"forms":null,"examples":[{"de":"x","en":null,"hu":null,"ch":null,"images":[{"id":"a"}]}]}`
- **AND** one review log has rating 3, review duration 1234, state `LEARNING`, due
  `2026-12-23 12:10:00`, stability `2.30649995803833`, difficulty `2.1181039810180664`, elapsed days
  0, scheduled days 0, learning steps 1, no last elapsed days and a review time within the last
  minute (UTC)

#### Scenario: Unknown card
- **WHEN** a client calls `PUT /api/card/nope` with `X-Timezone: UTC` and `{"rating":3}`
- **THEN** the status is `404`

#### Scenario: Invalid grading
- **GIVEN** the NEW card `gut-jo`
- **WHEN** a client calls `PUT /api/card/gut-jo` with a full scheduling body and `rating` 5, or with
  `rating` 3 and no `stability`
- **THEN** the status is `500` and neither the card nor the review logs change

### Requirement: Graded card moves to the back

After grading, the card's entry in its source's session of the caller's day SHALL get the position
one above the session's highest and its version increased by one, so the next due card is shown
next, whether the grade was Correct or Incorrect; a card that is still due today comes back after
the other due cards. The revealed state is cleared and the next current card is loaded.

#### Scenario: incorrect button functionality
- **GIVEN** NEW ready cards `wiederholen-ismetelni` (hu "ismételni") and then `nachste-kovetkezo`
  (hu "következő") in goethe-a1
- **WHEN** the user starts the session, sees the heading "ismételni", clicks it and activates
  "Incorrect"
- **THEN** the flashcard shows the heading "következő" and not "ismételni"
- **AND** the "Incorrect" button is not visible
- **AND** the review logs of `wiederholen-ismetelni` are exactly one with rating 1

#### Scenario: correct button functionality
- **GIVEN** NEW ready cards `gut-jo` (hu "jó") and then `dritte-harmadik` (hu "harmadik") in goethe-a1
- **WHEN** the user starts the session, sees the heading "jó", clicks it and activates "Correct"
- **THEN** the flashcard shows the heading "harmadik" and not "jó"
- **AND** the review logs of `gut-jo` are exactly one with rating 3

#### Scenario: Position and version
- **GIVEN** today's goethe-a1 session holds `gut-jo` at position 0 and `dritte-harmadik` at
  position 1, both version 0
- **WHEN** `gut-jo` is graded through `PUT /api/card/gut-jo`
- **THEN** `gut-jo` has position 2 and version 1, and `dritte-harmadik` is unchanged

#### Scenario: most recently reviewed card moves to back of queue
- **GIVEN** LEARNING ready ADJECTIVE cards in goethe-a1 with stability 0.4, difficulty 5.0 and
  learning steps 1: `erste-elso2` (page 62, word "erste", translation en "first", hu "első", ch
  "erschti") due and last reviewed three days ago, `zweite-masodik3` (page 63, "zweite", en
  "second", hu "második", ch "zwöiti") due and last reviewed two days ago, and `dritte-harmadik2`
  (page 64, "dritte", en "third", hu "harmadik", ch "dritti") due and last reviewed yesterday
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "első"
- **WHEN** the user clicks the heading "első" and activates "Incorrect"
- **THEN** the flashcard shows the heading "második"
- **WHEN** the user clicks the heading "második" and activates "Incorrect"
- **THEN** the flashcard shows the heading "harmadik"
- **WHEN** the user clicks the heading "harmadik" and activates "Incorrect"
- **THEN** the flashcard shows the heading "első"

#### Scenario: card graded with Incorrect reappears after other due cards
- **GIVEN** NEW ready VERB cards in goethe-a1, created in this order: `wiederkommen-visszajonni`
  (page 65, word "wiederkommen", translation en "to come back", hu "visszajönni", ch "zruggcho")
  and `warten-varni` (page 66, word "warten", en "to wait", hu "várni", ch "warte"), both due
  yesterday
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "visszajönni"
- **WHEN** the user clicks the heading "visszajönni" and activates "Incorrect"
- **THEN** the flashcard shows the heading "várni"
- **WHEN** the user clicks the heading "várni" and activates "Correct"
- **THEN** the flashcard shows the heading "visszajönni"

### Requirement: All caught up

When the session has no current card, the page SHALL show a heading "All caught up!" and the texts
"No cards are due for review right now." and "Great job keeping up with your studies! 🎉", and no
flashcard or grading buttons.

#### Scenario: grading with no next card shows empty state
- **GIVEN** a NEW ready card `letzte-utolso` (hu "utolsó") in goethe-a1
- **WHEN** the user starts the session
- **THEN** the first list item contains "State: New"
- **WHEN** the user clicks the heading "utolsó" and activates "Correct"
- **THEN** the first list item contains "State: Learning"
- **WHEN** the user clicks the heading "utolsó" and activates "Correct"
- **THEN** the texts "All caught up!", "No cards are due for review right now." and "Great job
  keeping up with your studies! 🎉" are visible

### Requirement: Study API access

The session, session check, current card, skip card and session stats endpoints,
`GET /api/source/{sourceId}/card-ids` and `GET /api/image/{id}` SHALL require a valid token with the
API scope and role `readDecks`; `PUT /api/card/{cardId}` and `PUT /api/cards/mark-known` the role
`createDeck`. Without a token or with an invalid one they SHALL answer `401`; with a valid token
lacking the role, `403`.

#### Scenario: Without a token
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` with `X-Timezone: UTC` and no
  `Authorization` header
- **THEN** the status is `401`

#### Scenario: Missing role
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/current-card` with a token whose
  only role is `createDeck`
- **THEN** the status is `403`

#### Scenario: Session check and skip without a token
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session` or
  `POST /api/source/goethe-a1/study-session/skip-card/gut-jo` with `X-Timezone: UTC` and no
  `Authorization` header
- **THEN** the status is `401`

#### Scenario: Session check and skip without the readDecks role
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session` or
  `POST /api/source/goethe-a1/study-session/skip-card/gut-jo` with `X-Timezone: UTC` and a token
  whose only role is `createDeck`
- **THEN** the status is `403`

#### Scenario: Stats, card ids and mark known without a token
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats`,
  `GET /api/source/goethe-a1/card-ids?suggestedKnown=true` (both with `X-Timezone: UTC`) or
  `PUT /api/cards/mark-known` with the body `["gut-jo"]`, without an `Authorization` header
- **THEN** the status is `401`

#### Scenario: Stats and card ids without the readDecks role
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` or
  `GET /api/source/goethe-a1/card-ids` with `X-Timezone: UTC` and a token whose only role is
  `createDeck`
- **THEN** the status is `403`

#### Scenario: Mark known without the createDeck role
- **WHEN** a client calls `PUT /api/cards/mark-known` with the body `["gut-jo"]` and a token whose
  only role is `readDecks`
- **THEN** the status is `403` and `gut-jo` keeps its readiness

### Requirement: Caller time zone

The session, session check, current card, skip card, session stats, card ids and card update
endpoints SHALL take the caller's time zone from the required `X-Timezone` header (a time zone id
such as `Europe/Zurich`, `UTC`, or a fixed offset such as `+01:00`); the day starts at local
midnight. A missing or unknown time zone SHALL answer `400`. The client SHALL send the browser's
time zone on every API request.

#### Scenario: Missing header
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` without `X-Timezone`
- **THEN** the status is `400`

#### Scenario: Unknown zone
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` with `X-Timezone: Mars/Base`
- **THEN** the status is `400`

#### Scenario: Local day boundary
- **GIVEN** two ready goethe-a1 cards, one due one minute before and one due one minute after the
  next midnight in `Asia/Tokyo`
- **WHEN** a client creates the goethe-a1 session with `X-Timezone: Asia/Tokyo`
- **THEN** the session holds the first card and not the second

#### Scenario: Session check and skip without a time zone
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session` or
  `POST /api/source/goethe-a1/study-session/skip-card/gut-jo` without `X-Timezone`
- **THEN** the status is `400`

#### Scenario: Session check on the local day boundary
- **GIVEN** goethe-a1 has a study session created one minute after the start of today in
  `Asia/Tokyo`
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session` with `X-Timezone: Asia/Tokyo`
- **THEN** the status is `200`

#### Scenario: Session check before the local day
- **GIVEN** goethe-a1 has a study session created one minute before the start of today in
  `Asia/Tokyo`
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session` with `X-Timezone: Asia/Tokyo`
- **THEN** the status is `204`

#### Scenario: Stats and card ids without a time zone
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` or
  `GET /api/source/goethe-a1/card-ids` without `X-Timezone`
- **THEN** the status is `400`

#### Scenario: Stats on the local day boundary
- **GIVEN** goethe-a1 has a study session created one minute after the start of today in
  `Asia/Tokyo`, holding `gut-jo`, which has a review log with rating 1 one minute before that
  day's start and one with rating 3 two minutes after it
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` with
  `X-Timezone: Asia/Tokyo`
- **THEN** the status is `200`, `goodCount` is 1 and `badCount` is 0

### Requirement: Continuing the session of the day

When the source has a study session of the caller's day, the study page SHALL show, instead of the
start state, a heading "Welcome back!", the text "You have an ongoing study session from today." and
a button named "Continue study session" (visible text "Continue"). Activating it SHALL continue that
session exactly as "Start study session" does and show its current card. The URL stays unchanged.

#### Scenario: study session shows continue button when returning same day
- **GIVEN** a ready vocabulary card `bleiben-maradni` in goethe-a1 (page 5) with word "bleiben",
  type VERB and translation en "to stay", hu "maradni", ch "bliibe", due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the article "Flashcard" shows a heading "maradni"
- **AND** the page URL does not contain `session=`
- **WHEN** the user reloads the page
- **THEN** a heading "Welcome back!" is visible
- **AND** a button named "Continue study session" is visible
- **AND** no button named "Start study session" is visible
- **WHEN** the user activates "Continue study session"
- **THEN** the article "Flashcard" shows a heading "maradni"

#### Scenario: Continue shows the welcome back texts
- **GIVEN** goethe-a1 has a study session created today
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** the heading "Welcome back!", the text "You have an ongoing study session from today."
  and the button "Continue study session" with the text "Continue" are visible

#### Scenario: A session of another source does not count
- **GIVEN** goethe-a2 has a study session created today and goethe-a1 has none
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** the heading "Ready to study?" and the button "Start study session" are visible and no
  heading "Welcome back!" is

#### Scenario: Returning without reloading
- **GIVEN** the user started the goethe-a1 study session today
- **WHEN** the user goes to `/` and opens `/sources/goethe-a1/study` again in the same tab
- **THEN** the heading "Welcome back!" is visible

### Requirement: Session check on page load

Every time the study page is opened for a source it SHALL first ask whether that source has a study
session of the caller's day, showing the card placeholder and no start, welcome back or card state
until the answer arrives. When the check fails, the page SHALL show the start state ("Ready to
study?") after the application's error notification.

#### Scenario: Check failure falls back to the start state
- **GIVEN** the session check request fails with `503`
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** the heading "Ready to study?" and the button "Start study session" are visible
- **AND** the error notification starting with "An error occurred." is shown

### Requirement: Session check API

`GET /api/source/{sourceId}/study-session` SHALL answer `200` with `{"sessionId": "<uuid>"}`, the id
of the source's session created since the start of the caller's day, and `204` with no body when
there is none (also for an unknown source). It SHALL not create, change or delete any session.

#### Scenario: Session of today
- **GIVEN** goethe-a1 has a study session `s1` created today
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session` with `X-Timezone: UTC`
- **THEN** the status is `200` and the body's `sessionId` is `s1`

#### Scenario: No session of today
- **GIVEN** goethe-a1 has a study session created yesterday and none today
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session` with `X-Timezone: UTC`
- **THEN** the status is `204`
- **AND** the session of yesterday still exists

#### Scenario: Check of an unknown source
- **WHEN** a client calls `GET /api/source/nope/study-session` with `X-Timezone: UTC`
- **THEN** the status is `204`

### Requirement: Card actions menu

Next to the grading buttons the page SHALL show a button named "Card actions" that opens a menu
with the item "Skip Card". The button SHALL be hidden whenever the grading buttons are (card not
revealed or loading), and opening the menu SHALL not toggle the card.

#### Scenario: Card actions hidden until reveal
- **GIVEN** a ready card with hu "értékelni" in goethe-a1
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the button "Card actions" is not visible
- **WHEN** the user clicks the heading "értékelni" in the flashcard
- **THEN** the button "Card actions" is visible
- **WHEN** the user activates "Card actions"
- **THEN** the menu item "Skip Card" is visible and the flashcard still shows its back

### Requirement: Skipping a card

Activating "Skip Card" SHALL move the current card behind the other cards of the session without
grading it: no review log is written and the card's scheduling (state, reps, lapses, due,
stability, difficulty) is unchanged. Then the revealed state is cleared and the next current card
is loaded, as after grading. When the skip fails, the error notification is shown and the card
stays.

#### Scenario: skip button moves card to back without grading
- **GIVEN** NEW ready cards in goethe-a1, created in this order: `uberspringen-atugrani` (page 46,
  word "überspringen", VERB, translation en "to skip", hu "átugrani", ch "überspringe", selected
  example "Ich überspringe die Frage." / "Átugrom a kérdést.") and `warten-varni2` (page 47, word
  "warten", VERB, translation en "to wait", hu "várni", ch "warte", selected example "Ich warte
  hier." / "Itt várok."), both due yesterday
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "átugrani"
- **WHEN** the user clicks the heading "átugrani", activates "Card actions" and the menu item
  "Skip Card"
- **THEN** the flashcard shows the heading "várni" and not "átugrani"
- **AND** `uberspringen-atugrani` has no review logs
- **AND** the stored `uberspringen-atugrani` has state `NEW` and reps 0
- **AND** the stored `uberspringen-atugrani` scheduling columns (`state`, `due`, `stability`,
  `difficulty`, `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses`,
  `last_review`) equal the values read before the skip
- **WHEN** the user clicks the heading "várni" and activates "Correct"
- **THEN** the flashcard shows the heading "átugrani"

### Requirement: Skip card API

`POST /api/source/{sourceId}/study-session/skip-card/{cardId}` SHALL give the card's entry in the
source's session of the caller's day the position one above the session's highest and increase its
version by one, leaving every other entry, the card and the review logs unchanged, and answer `204`
with no body. Without such a session or entry it SHALL change nothing and still answer `204`.

#### Scenario: Skip moves the entry to the back
- **GIVEN** today's goethe-a1 session holds `gut-jo` at position 0 and `dritte-harmadik` at
  position 1, both version 0
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session/skip-card/gut-jo` with
  `X-Timezone: UTC`
- **THEN** the status is `204` with an empty body
- **AND** `gut-jo` has position 2 and version 1, and `dritte-harmadik` is unchanged
- **AND** `gut-jo` has no review logs
- **AND** the stored `gut-jo` scheduling columns (`state`, `due`, `stability`, `difficulty`,
  `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses`, `last_review`) equal the
  values read before the call

#### Scenario: Skip without a session
- **GIVEN** goethe-a1 has no session today
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session/skip-card/gut-jo` with
  `X-Timezone: UTC`
- **THEN** the status is `204` and no study session exists

#### Scenario: Skip of a card outside the session
- **GIVEN** today's goethe-a1 session holds only `gut-jo` at position 0
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session/skip-card/nope` with
  `X-Timezone: UTC`
- **THEN** the status is `204` and `gut-jo` is still at position 0 with version 0

### Requirement: Keyboard reveal

While the study page shows a card that is not loading and not being graded, pressing `Enter`, `h`
or `l` anywhere on the page SHALL toggle the card between front and back exactly as clicking it
does (including the review timer). Letters SHALL be matched case-insensitively. `Enter` SHALL NOT
toggle the card while focus is on a button, a link or a form field (the focused element handles it
instead); `h` and `l` toggle it also while a button has focus.

#### Scenario: Enter key reveals and unreveals card
- **GIVEN** a LEARNING ready card `keyboard-reveal-test` in goethe-a1 (page 70, word "Tastatur",
  NOUN, FEMININE, translation en "keyboard", hu "billentyűzet", ch "Tastatur", selected example
  "Ich benutze eine Tastatur." / "Billentyűzetet használok." / "I use a keyboard."), due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the flashcard shows the heading "billentyűzet" and the button "Correct" is not visible
- **WHEN** the user presses `Enter`
- **THEN** the flashcard shows the exact text "Tastatur" and the button "Correct" is visible
- **WHEN** the user presses `Enter`
- **THEN** the flashcard shows the heading "billentyűzet" and the button "Correct" is not visible

### Requirement: Keyboard grading

While the card is revealed and not loading or being graded, pressing `j` SHALL grade it Incorrect
(Again, rating 1) and `k` Correct (Good, rating 3), exactly as activating the button does, also
while a button has focus. While the card is not revealed `j` and `k` SHALL do nothing.

#### Scenario: h and l toggle the card and j and k grade answers
- **GIVEN** LEARNING ready ADJECTIVE cards in goethe-a1: `letter-keys-wrong` (page 71, word "rot",
  translation en "red", hu "piros", ch "rot") due four hours ago and `letter-keys-correct` (page 72,
  word "grün", en "green", hu "zöld", ch "grüen") due two hours ago
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "piros"
- **WHEN** the user presses `j`, `k` and `Control+h`
- **THEN** the button "Correct" is not visible and there are no review logs
- **WHEN** the user presses `h`
- **THEN** the button "Correct" is visible
- **WHEN** the user presses `h`
- **THEN** the button "Correct" is not visible
- **WHEN** the user presses `l`
- **THEN** the button "Correct" is visible
- **WHEN** the user presses `l`
- **THEN** the button "Correct" is not visible
- **WHEN** the user presses `h`
- **THEN** the button "Correct" is visible
- **WHEN** the user focuses the button "Correct" and presses `j`
- **THEN** the flashcard shows the heading "zöld"
- **WHEN** the user presses `l`
- **THEN** the button "Correct" is visible
- **WHEN** the user presses `k`
- **THEN** eventually the review logs include `letter-keys-wrong` with rating 1 and
  `letter-keys-correct` with rating 3

### Requirement: Remote color keys

While the card is revealed and not loading or being graded, the remote key `Red` (a key event whose
key is "Red") SHALL grade it Incorrect (Again, rating 1) and the key `Green` Correct (Good, rating
3). Other color keys SHALL do nothing. While the card is not revealed the color keys SHALL do
nothing.

#### Scenario: Green color key grades card as Correct when revealed
- **GIVEN** NEW ready NOUN cards in goethe-a1, due yesterday: `green-key-test-1` (page 71, word
  "Fernbedienung", FEMININE, translation en "remote control", hu "távirányító", ch "Fernbediänig",
  selected example "Wo ist die Fernbedienung?" / "Hol van a távirányító?" / "Where is the remote
  control?") and `green-key-test-2` (page 72, word "Fernseher", MASCULINE, en "television", hu
  "televízió", ch "Fernseh", selected example "Der Fernseher ist an." / "A televízió be van
  kapcsolva." / "The television is on.")
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "távirányító"
- **WHEN** the user presses `Enter`
- **THEN** the button "Correct" is visible
- **WHEN** a `keydown` event with the key "Green" is dispatched on the document
- **THEN** the flashcard shows the heading "televízió" and the button "Correct" is not visible

#### Scenario: all color keys map to correct grades
- **GIVEN** LEARNING ready ADJECTIVE cards in goethe-a1 with stability 0.4, difficulty 5.0, reps 1,
  learning steps 1 and last review two days ago: `color-keys-card-1` (page 73, word "rot",
  translation en "red", hu "piros", ch "rot") due four hours ago and `color-keys-card-3` (page 75,
  word "grün", en "green", hu "zöld", ch "grüen") due two hours ago
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "piros"
- **WHEN** the user clicks the heading "piros"
- **THEN** the button "Incorrect" is visible
- **WHEN** a `keydown` event with the key "Red" is dispatched on the document
- **THEN** the button "Incorrect" is not visible
- **AND** the flashcard shows the heading "zöld"
- **WHEN** the user clicks the heading "zöld"
- **THEN** the button "Incorrect" is visible
- **WHEN** a `keydown` event with the key "Green" is dispatched on the document
- **THEN** eventually the ratings of all review logs, sorted, are `[1, 3]`

#### Scenario: color keys do not grade when card is not revealed
- **GIVEN** a NEW ready card `no-grade-unrevealed` in goethe-a1 (page 77, word "Schutz", NOUN,
  MASCULINE, translation en "protection", hu "védelem", ch "Schutz", selected example "Der Schutz
  ist wichtig." / "A védelem fontos." / "Protection is important."), due yesterday
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "védelem"
- **WHEN** `keydown` events with the keys "Green" and then "Red" are dispatched on the document
- **THEN** the flashcard still shows the heading "védelem" and the button "Correct" is not visible

### Requirement: Ignored key presses

The study shortcuts SHALL ignore a key press when no card is shown (start state, welcome back,
loading, "All caught up!"), while a grade is being saved or a skip is pending, when Ctrl, Alt or
Meta is held, when the key is held down (repeat), during text composition, when another handler
already handled it, or when it is typed into an input, select, text area, text box or editable
content. A handled
shortcut SHALL suppress the key's default action.

#### Scenario: Shortcuts before the session starts
- **GIVEN** a NEW ready card with hu "billentyűzet" in goethe-a1
- **WHEN** the user opens `/sources/goethe-a1/study` and presses `h`, `j` and `k`
- **THEN** the heading "Ready to study?" is still visible and there are no review logs

#### Scenario: Shortcut with a modifier
- **GIVEN** the current card is revealed
- **WHEN** the user presses `Control+k` or `Alt+j`
- **THEN** the card stays revealed and no review log is written

### Requirement: Source selector on the study page

The header of the study page SHALL show, before the profile menu, a button named by the current
source's name, or "Select source" when the source is not in the source list. Activating the button
SHALL open a menu with one menu item per source, in the order of the source list, each a link to
`/sources/{sourceId}/study` whose text is the source's name.

#### Scenario: source selector routing works
- **GIVEN** NEW ready VERB cards due yesterday: `lernen-tanulni` in goethe-a1 (page 15, word
  "lernen", forms "lernt", "lernte", "gelernt", translation en "to learn", hu "tanulni", selected
  example "Ich lerne Deutsch." / "Németül tanulok." / "I learn German.") and `schreiben-irni` in
  goethe-a2 (page 10, word "schreiben", forms "schreibt", "schrieb", "geschrieben", translation en
  "to write", hu "írni", selected example "Ich schreibe einen Brief." / "Levelet írok." / "I am
  writing a letter.")
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the flashcard shows the heading "tanulni"
- **WHEN** the user activates the button "Goethe A1" and the menu item "Goethe A2"
- **THEN** the URL is `/sources/goethe-a2/study`
- **WHEN** the user activates "Start study session"
- **THEN** the flashcard shows the heading "írni" and no heading "tanulni"

#### Scenario: Source missing from the list
- **WHEN** the user opens `/sources/nope/study`
- **THEN** a button named "Select source" is visible
- **WHEN** the user activates it
- **THEN** the menu items "Goethe A1", "Goethe A2", "Goethe B1", "Grammar A1" and "Speech A1" are
  shown in this order

### Requirement: Source selector placeholder

Until both the source list and the due counts have been loaded, the header SHALL show a
placeholder instead of the source selector button. The placeholder SHALL also replace the button
while they are reloaded after starting a session, grading or skipping a card.

#### Scenario: Placeholder while the due counts load
- **GIVEN** the due card count request of the study page has not answered yet
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** no button named "Goethe A1" is visible
- **AND WHEN** the due counts arrive
- **THEN** the button "Goethe A1" is visible

#### Scenario: Placeholder while the source list loads
- **GIVEN** the source list request of the study page has not answered yet
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** no button named "Select source" and no button named "Goethe A1" is visible
- **AND WHEN** the source list arrives
- **THEN** the button "Goethe A1" is visible

### Requirement: Source selector on narrow screens

Below 600px of width, the source selector button and the profile menu SHALL share the header row
with the home link, wrapping when they do not fit, and no part of the study page SHALL scroll
sideways.

#### Scenario: Selector on a phone
- **GIVEN** the cards of "source selector routing works" and a 390x844 viewport
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** the button "Goethe A1" and the button "Profile menu" are in the viewport and the page
  does not scroll sideways
- **WHEN** the user activates the button "Goethe A1" and the menu item "Goethe A2"
- **THEN** the URL is `/sources/goethe-a2/study` and the button "Goethe A2" is visible

### Requirement: Source selector due counts

Each menu item of the study page's source selector SHALL show, after the source's name, one chip
per due count entry of that source in the order the due card count API returns them: its `title`
is the state name ("New", "Learning", "Review" or "Relearning"), its text the count, coloured as
the state. A source without due cards shows no chip.

#### Scenario: source selector dropdown shows stats
- **GIVEN** goethe-a1 has 2 NEW and 3 LEARNING cards and goethe-a2 has 5 NEW and 1 LEARNING card,
  all due yesterday
- **WHEN** the user starts the goethe-a1 study session and the flashcard is visible
- **AND** the user activates the button "Goethe A1"
- **THEN** in the menu item "Goethe A1" the element titled exactly "New" has the text "2" and the
  one titled "Learning" the text "3"
- **AND** in the menu item "Goethe A2" the element titled "New" has the text "5" and the one titled
  "Learning" the text "1"

#### Scenario: Counts follow grading
- **GIVEN** goethe-a1 has 2 NEW cards due yesterday
- **WHEN** the user starts the goethe-a1 study session, reveals the card, activates "Correct" and
  then activates the button "Goethe A1"
- **THEN** in the menu item "Goethe A1" the element titled "New" has the text "1" and the one titled
  "Learning" the text "1"

### Requirement: Switching the study source

Following a source selector link SHALL change the URL without reloading the application and show
the chosen source's study page from its session check: the card placeholder, then its start or
welcome back state. The previous source's card, reveal and queue SHALL NOT be shown for the new
source.

#### Scenario: Switching to a source with a session of today
- **GIVEN** goethe-a2 has a study session created today and goethe-a1 a due card
- **WHEN** the user starts the goethe-a1 study session and chooses "Goethe A2" in the source selector
- **THEN** the heading "Welcome back!" and the button "Continue study session" are visible

### Requirement: Session card limit

When the source has a card limit, a new session SHALL hold only that many of its due ready cards,
the earliest due first; without a card limit it holds all of them. A card limit below one SHALL
make the creation of a new session fail with `500` and store nothing.

#### Scenario: Session holds at most the card limit
- **GIVEN** goethe-a1 has card limit 2 and three ready cards `erste` (due three days ago), `zweite`
  (due two days ago) and `dritte` (due yesterday)
- **WHEN** a client creates the goethe-a1 session with `X-Timezone: UTC`
- **THEN** the session holds exactly `erste` at position 0 and `zweite` at position 1

#### Scenario: Card limit below one
- **GIVEN** goethe-a1 has card limit 0 and a ready card due yesterday
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` with `X-Timezone: UTC`
- **THEN** the status is `500`
- **AND** goethe-a1 has no study session

### Requirement: Due cards grid layout

The dots SHALL be laid out in 20 px square cells, left to right then top to bottom, in as many
columns as fit the group's width (at least one), re-flowing when the width changes. The group SHALL
be at most 60 px high and scroll vertically beyond that, and SHALL never scroll sideways. From
768 px wide it sits in the grading row before the buttons; narrower, on its own row below them.

#### Scenario: large study queues keep all dots within a bounded grading area
- **GIVEN** the viewport is 768x1024
- **AND** goethe-a1 (card limit 50) has 100 NEW ready cards due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" contains exactly 50 images named "State: New"
- **AND** the group's client width is greater than 200, its client height is at most 60 and
  greater than 8, its scroll height is at least its client height and its scroll width equals its
  client width
- **AND** the button "Goethe A1" is in the viewport

#### Scenario: Re-flow on a phone
- **GIVEN** the viewport is 390x844 and goethe-a1 has 30 NEW ready cards due yesterday
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the group "Due cards" contains 30 images named "State: New", is below the grading
  buttons, is at most 60 px high and its scroll width equals its client width

### Requirement: Due cards animation

A dot moving to another cell SHALL slide there in 450 ms; a dot entering the queue SHALL fade and
grow in over 350 ms; a dot leaving SHALL fade and shrink out over 350 ms before it is removed;
colour changes take 450 ms and the current card's highlight 350 ms. With reduced motion, moves,
colour and highlight changes SHALL be instant and entering and leaving SHALL last 1 ms.

#### Scenario: Last dot leaves
- **GIVEN** the goethe-a1 session holds one ready REVIEW card due yesterday
- **WHEN** the user reveals it and activates "Correct", so it is next due on a later day
- **THEN** its dot fades and shrinks out and is then removed, leaving the group without dots

#### Scenario: Reduced motion
- **GIVEN** the user prefers reduced motion and the goethe-a1 session holds 3 NEW and 2 LEARNING ready cards due yesterday
- **WHEN** the study page shows the session and the user reveals the first card and activates "Correct", so its dot leaves the queue
- **THEN** no list item of "Study queue" and no dot has a transition, and every enter and leave animation the dots run lasts 1 ms

### Requirement: Due cards follow the session

The dots SHALL always show the current queue of the source the study page shows: with no current
card ("All caught up!") the group SHALL contain no dots, and after switching to another source it
SHALL show that source's queue once its session starts.

#### Scenario: study dots update after changing source
- **GIVEN** goethe-a1 has 3 NEW and 2 LEARNING ready cards and goethe-a2 has 1 NEW and 4 LEARNING
  ready cards, all due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" contains 3 images named "State: New" and 2 named "State: Learning"
- **WHEN** the user activates the button "Goethe A1", chooses the menu item "Goethe A2" and
  activates "Start study session"
- **THEN** the group "Due cards" contains 1 image named "State: New" and 4 named "State: Learning"

#### Scenario: study progress dots disappear when the last review card is completed
- **GIVEN** in goethe-a1 a single ready REVIEW card `dot-progress-review` (stability 10, difficulty
  5, reps 3, last review three days ago, word "lernen", VERB, translation en "learn", hu "tanulni",
  ch "lerne")
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" contains 1 image named "State: Review"
- **WHEN** the user clicks the heading "tanulni" in the article "Flashcard" and activates "Correct"
  (exact name)
- **THEN** the heading "All caught up!" is visible
- **AND** the group "Due cards" contains no image

### Requirement: Celebration confetti

Whenever a started session shows "All caught up!", the page SHALL also show a confetti canvas: a
decorative element hidden from assistive technology, fixed over the whole viewport above the page
content, that lets every click through. The confetti SHALL not be shown in the start, welcome back,
loading or card states.

#### Scenario: confetti celebration appears when all cards are caught up
- **GIVEN** a NEW ready VERB card `confetti-test-card` in goethe-a1 (page 51, word "feiern",
  translation en "to celebrate", hu "ünnepelni", ch "fiire"), due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **AND** the user clicks the heading "ünnepelni" in the article "Flashcard" and activates
  "Correct" (exact name), twice
- **THEN** the text "All caught up!" is visible
- **AND** the confetti canvas is visible

#### Scenario: No confetti before the session ends
- **GIVEN** a NEW ready card with hu "ünnepelni" in goethe-a1, due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study`, and then activates "Start study session"
- **THEN** no confetti canvas is shown in the start state nor while the flashcard is shown

#### Scenario: Confetti does not block the page
- **GIVEN** the "All caught up!" page shows the confetti
- **WHEN** the user activates the button "Goethe A1" in the header
- **THEN** the source selector menu opens

### Requirement: Confetti animation

On appearing, the confetti SHALL drop 150 pieces (small rectangles in eight bright colours) from
just above the top edge, falling, drifting, spinning and slowly fading. The animation SHALL stop
once every piece has faded or left the bottom of the viewport; the empty canvas stays until "All
caught up!" goes away.

#### Scenario: Animation ends
- **GIVEN** the "All caught up!" page shows the confetti
- **WHEN** every piece has fallen below the viewport
- **THEN** no further frames are drawn and the empty canvas is still present

### Requirement: Session statistics

Whenever a started session shows "All caught up!", the page SHALL load the statistics of the
source's session of the day and, once they arrive, show them below the texts (and below the "Mark …
as known" button when it is shown) in a region named "Session statistics". They are loaded again
every time "All caught up!" appears. While they load, when the session has no statistics (`204`) or
when loading fails (after the error notification), the region SHALL not be shown.

#### Scenario: Stats loading fails
- **GIVEN** the database is unavailable when the stats request reaches the server, so it answers
  `503`
- **WHEN** a started goethe-a1 session shows "All caught up!"
- **THEN** the error notification starting with "An error occurred." is shown and no region
  "Session statistics" is visible

### Requirement: Session statistics content

The region "Session statistics" SHALL hold a two-column grid of the groups "Total time"
(`totalDurationMs` as a duration, label "Total time"), "Average per card" (`averageDurationMs`,
"Avg per card"), "Good reviews" (`goodCount`, "Good") and "Struggled reviews" (`badCount`,
"Struggled"), each value in an element labelled "value"; below it a group "Accuracy" with the label
"Accuracy", a "value" element with the accuracy and "%", and a progress bar "Accuracy".

#### Scenario: session stats appear on celebration page after completing all cards
- **GIVEN** REVIEW ready NOUN cards in goethe-a1 with stability 10, difficulty 5, reps 3, last
  review now, elapsed days 1 and scheduled days 10, due yesterday: `stats-test-card-1` (page 80,
  word "Statistik", FEMININE, translation en "statistics", hu "statisztika", ch "Statistik") and
  `stats-test-card-2` (page 81, word "Ergebnis", NEUTER, translation en "result", hu "eredmény", ch
  "Ergebnis")
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **AND** the user clicks the heading "statisztika" in the article "Flashcard" and activates
  "Correct" (exact name)
- **AND** clicks the heading "eredmény" and activates "Incorrect"
- **AND** clicks the heading "eredmény" and activates "Correct" (exact name)
- **THEN** the text "All caught up!" is visible
- **AND** the region "Session statistics" is visible
- **AND** in it the element labelled "value" of the group "Total time" has a text matching
  `/\d+s/`, and the one of the group "Average per card" too
- **AND** the element labelled "value" of the group "Good reviews" has the text "1" and the one of
  the group "Struggled reviews" the text "1"
- **AND** the group "Accuracy" contains the text "50%"

### Requirement: Session statistics formats

A duration of `ms` milliseconds SHALL be shown as `s = round(ms / 1000)` seconds, written
`"<m>m <r>s"` with `m = floor(s / 60)` and `r = s mod 60` when `m > 0`, else `"<s>s"`. The accuracy
SHALL be `round(goodCount / (goodCount + badCount) * 100)`, and 0 when both are 0.

#### Scenario: Durations of a minute and more
- **GIVEN** goethe-a1 has two NEW cards due yesterday, each with a review log of earlier today
  (rating 3), with `review_duration` 83500 and 0
- **WHEN** the user starts a goethe-a1 session and grades both cards "Correct", so "All caught up!"
  shows the statistics (`totalDurationMs` 83500, `averageDurationMs` 41750)
- **THEN** the value of "Total time" is "1m 24s" and the value of "Average per card" is "42s"

#### Scenario: Session without reviews
- **GIVEN** goethe-a1 has no cards
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** "All caught up!" shows the region "Session statistics" with the values "0s", "0s", "0"
  and "0", and the group "Accuracy" contains "0%"

### Requirement: Session stats API

`GET /api/source/{sourceId}/study-session/stats` SHALL answer, for the source's session created
since the start of the caller's day, `200` with an object of the integers `totalDurationMs`,
`averageDurationMs`, `goodCount` and `badCount`, the session's stored `studyMode` and
`personStats` (`[]` for `SOLO`), in that order; and `204` with no body when there is no such
session (also for an unknown source). It SHALL not change anything.

#### Scenario: Stats without a session of today
- **GIVEN** goethe-a1 has a session created yesterday and none today
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` with `X-Timezone: UTC`
- **THEN** the status is `204` with an empty body

### Requirement: Session stats computation

The statistics SHALL come from the review logs of the session's cards reviewed at or after the
start of the caller's day, in id order, grouped by card and learning partner (no partner is one
key). A group with any rating below 3 is struggled (`badCount`), else good (`goodCount`).
`totalDurationMs` sums each group's first log's review duration (missing counts as 0);
`averageDurationMs` is that sum divided by the number of groups, rounded down, 0 without groups.

#### Scenario: Stats of today's session
- **GIVEN** today's goethe-a1 session holds `gut-jo` and `dritte-harmadik`
- **AND** today `gut-jo` has review logs (in id order) with rating 3 and duration 4000, and
  `dritte-harmadik` has logs with rating 1 and duration 3000, then rating 3 and duration 2000
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` with `X-Timezone: UTC`
- **THEN** the status is `200` and the body is
  `{"totalDurationMs":7000,"averageDurationMs":3500,"goodCount":1,"badCount":1,"studyMode":"SOLO","personStats":[]}`

#### Scenario: Logs of earlier days and other cards are left out
- **GIVEN** today's goethe-a1 session holds only `gut-jo`
- **AND** `gut-jo` has a review log of yesterday with rating 1 and one of today with rating 3 and
  no duration, and `dritte-harmadik` (not in the session) has a log of today with rating 1
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` with `X-Timezone: UTC`
- **THEN** the body is
  `{"totalDurationMs":0,"averageDurationMs":0,"goodCount":1,"badCount":0,"studyMode":"SOLO","personStats":[]}`

#### Scenario: Session without reviews
- **GIVEN** today's goethe-a1 session holds `gut-jo` and no card has a review log
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` with `X-Timezone: UTC`
- **THEN** the body is
  `{"totalDurationMs":0,"averageDurationMs":0,"goodCount":0,"badCount":0,"studyMode":"SOLO","personStats":[]}`

#### Scenario: Average rounds down
- **GIVEN** today's goethe-a1 session holds three cards, each with one review log of today with
  rating 3, with durations 1000, 1000 and 1001
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/stats` with `X-Timezone: UTC`
- **THEN** `totalDurationMs` is 3001 and `averageDurationMs` is 1000

### Requirement: Mark suggested words button

Whenever a started session shows "All caught up!", the page SHALL show, below its texts, a button
"Mark N words as known" ("Mark 1 word as known" for one), where N is the current source's
`suggestedKnownCardCount` in the source list. The button SHALL be hidden when N is 0, while the
source list loads or reloads, when the source is not in the list, and after the suggested words of
this source were marked from this page.

#### Scenario: Nothing to suggest
- **GIVEN** goethe-a1 has no suggested-known card (for example a REVIEW card with stability 10)
- **WHEN** a started goethe-a1 session shows "All caught up!"
- **THEN** no button named like "Mark … as known" is visible

### Requirement: Marking suggested words as known

Activating "Mark N words as known" SHALL disable it, ask for the ids of the source's
suggested-known cards and, when there are any, mark them as known. On success the button is
hidden, the source list and the due counts are loaded again and, when at least one card was marked,
the success notification "N words marked as known" ("1 word marked as known") is shown. When a
request fails, the error notification is shown and the button is enabled again.

#### Scenario: celebration marks all suggested words as known
- **GIVEN** a NEW ready VERB card `celebration-completion-card` in goethe-a1 (page 51, word
  "lernen", translation en "to learn", hu "tanulni", ch "lerne"), due yesterday
- **AND** REVIEW ready NOUN cards in goethe-a1 (page 52) with stability 50, reps 8, lapses 0, due
  in two days: `known-suggestion-hund` (word "Hund", translation en "Hund", hu "kutya", ch "Hund")
  and `known-suggestion-katze` (word "Katze", translation en "Katze", hu "macska", ch "Katze")
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **AND** the user clicks the heading "tanulni" in the article "Flashcard" and activates "Correct"
  (exact name), twice
- **THEN** the button "Mark 2 words as known" is visible
- **WHEN** the user activates it
- **THEN** the button "Mark 2 words as known" is not visible
- **AND** eventually the stored readiness of `known-suggestion-hund` and `known-suggestion-katze`
  is `["KNOWN", "KNOWN"]`

#### Scenario: Success notification and one word
- **GIVEN** goethe-a1 has one suggested-known card and "All caught up!" is shown
- **THEN** the button "Mark 1 word as known" is visible
- **WHEN** the user activates it
- **THEN** the notification "1 word marked as known" with a "Dismiss" button is shown

#### Scenario: Count out of date
- **GIVEN** goethe-a1 has one suggested-known card and "All caught up!" shows the button "Mark 1
  word as known"
- **AND** the card's stored readiness is then changed to `KNOWN`, so the fresh id list is empty
- **WHEN** the user activates "Mark 1 word as known"
- **THEN** no mark-known request is sent, the button "Mark 1 word as known" is not visible and no
  notification "… marked as known" is shown

#### Scenario: Marking fails
- **GIVEN** goethe-a1 has two suggested-known cards, "All caught up!" is shown and the database is
  unavailable, so the server answers the marking requests with `503`
- **WHEN** the user activates "Mark 2 words as known"
- **THEN** the error notification starting with "An error occurred." is shown
- **AND** the button "Mark 2 words as known" is visible and enabled again and the cards keep
  readiness `READY`

### Requirement: Card ids API

`GET /api/source/{sourceId}/card-ids` SHALL answer `200` with a JSON array of the ids of the
source's cards, in no specified order; with `suggestedKnown=true` only the suggested-known ones
(readiness `READY`, state `REVIEW`, stability at least 30, at least 5 reps, at most 1 lapse).
`suggestedKnown=false` or no parameter applies no filter. The answer SHALL reflect every earlier
write. An unknown source answers `[]`.

#### Scenario: Suggested known ids
- **GIVEN** in goethe-a1 a READY REVIEW card `a` with stability 30, reps 5 and lapses 1, a READY
  REVIEW card `b` with stability 29.9, reps 8 and lapses 0, a READY REVIEW card `c` with stability
  50, reps 4, a READY REVIEW card `d` with stability 50, reps 8 and lapses 2, a READY LEARNING card
  `e` with stability 50 and reps 8, an `IN_REVIEW` REVIEW card `f` with stability 50 and reps 8,
  and in goethe-a2 a READY REVIEW card `g` with stability 50 and reps 8
- **WHEN** a client calls `GET /api/source/goethe-a1/card-ids?suggestedKnown=true` with
  `X-Timezone: UTC`
- **THEN** the status is `200` and the body, sorted, is `["a"]`

#### Scenario: Without the filter
- **GIVEN** the cards of "Suggested known ids"
- **WHEN** a client calls `GET /api/source/goethe-a1/card-ids` with `X-Timezone: UTC`
- **THEN** the body, sorted, is `["a","b","c","d","e","f"]`

#### Scenario: Freshly written cards are seen
- **GIVEN** goethe-a1 has a READY REVIEW card `a` with stability 50, reps 8 and lapses 0
- **AND** a client called `GET /api/source/goethe-a1/card-ids?suggestedKnown=true` and got `["a"]`
- **WHEN** the card's stability is set to 10 and the client calls it again
- **THEN** the body is `[]`

### Requirement: Mark known API

`PUT /api/cards/mark-known` with a JSON array of card ids as its body SHALL set the readiness of
each listed card that exists to `KNOWN`, change nothing else, and answer `200` with
`{"detail": "<n> card(s) marked as known"}`, where `<n>` is the number of ids in the request. Ids of
unknown cards are ignored. A body that is not a JSON array of strings SHALL answer `400`.

#### Scenario: Cards marked as known
- **GIVEN** READY cards `gut-jo` and `dritte-harmadik` in goethe-a1
- **WHEN** a client calls `PUT /api/cards/mark-known` with the body `["gut-jo","nope"]`
- **THEN** the status is `200` and the body is `{"detail":"2 card(s) marked as known"}`
- **AND** `gut-jo` has readiness `KNOWN` with its scheduling columns unchanged and
  `dritte-harmadik` still has readiness `READY`

#### Scenario: Not an array
- **WHEN** a client calls `PUT /api/cards/mark-known` with the body `{"ids":["gut-jo"]}`
- **THEN** the status is `400`

### Requirement: Study page fits the safe viewport

While the study page is shown, the application SHALL be exactly as high as the dynamic viewport
and never scroll as a document. The header SHALL stay at the top below the top safe-area inset; the
page area SHALL take the remaining height and keep clear of the bottom and side insets. Only the
page area, or an element inside it such as a long flashcard's scrolling text column, SHALL scroll,
and none of them SHALL pass its scrolling on to the document. A vocabulary card that fits
SHALL show without anything in the page area or the flashcard scrolling, on both sides.

#### Scenario: vocabulary study fits the safe viewport at ${width}x${height}
- **GIVEN** a viewport of 1024x768, 768x1024 or 390x844 with safe-area insets of 24 px at the top,
  20 px at the bottom and none at the sides
- **AND** a ready NEW card `layout-card` in goethe-a1 (page 1) with word "die Entscheidung", type
  NOUN, gender FEMININE, translation en "decision", hu "döntés", forms "die Entscheidungen" and one
  selected example "Wir müssen heute eine wichtige Entscheidung treffen." / "Ma egy fontos döntést
  kell hoznunk." with the favorite image `layout-image`, an 800x600 teal SVG
- **WHEN** the user opens `/sources/goethe-a1/study`, activates "Start study session" and the
  flashcard (article "Flashcard") shows the heading "döntés"
- **THEN** the document's scroll width and scroll height equal the viewport's width and height
- **AND** the page's main area does not overflow (its scroll height is at most its client height)
- **AND** the flashcard and every element in it either do not overflow (scroll height at most
  client height + 1) or clip their content vertically
- **AND** the flashcard's image is visible
- **WHEN** the user clicks the heading "döntés"
- **THEN** the flashcard shows the heading "die Entscheidung" and the exact text "die
  Entscheidungen", and the four checks above hold again
- **AND** the button "Correct" is entirely in the viewport and its bottom edge is at most at
  viewport height − 20 px
- **WHEN** the user turns the mouse wheel by 600 px over the middle of the viewport
- **THEN** the window's vertical scroll position stays 0
- **AND** the top of the button "Profile menu" is at least 24 px from the top of the viewport
- **AND** activating the button "Profile menu" opens the profile menu (its "Settings" menu item is
  checked from F31 on, when the menu has it)

#### Scenario: Study page states without a card fit the safe viewport
- **GIVEN** a 390x844 viewport with safe-area insets of 24 px at the top and 20 px at the bottom
- **AND** the card `layout-card` of "vocabulary study fits the safe viewport at ${width}x${height}"
- **WHEN** the user opens `/sources/goethe-a1/study` and the button "Start study session" shows
- **THEN** the document's scroll width and scroll height equal the viewport's width and height
- **AND** the top of the button "Profile menu" is at least 24 px from the top of the viewport
- **WHEN** the user activates "Start study session" while the response for the session's card is
  held back
- **THEN** the button "Start study session" is gone, no article "Flashcard" shows yet (the loading
  placeholder is shown) and the document's scroll width and scroll height equal the viewport's
  width and height
- **WHEN** the held response is released
- **THEN** the flashcard shows the heading "döntés"
- **WHEN** the database has no card and the user opens `/sources/goethe-a1/study` and activates
  "Start study session"
- **THEN** the heading "All caught up!" shows and the document's scroll width and scroll height
  equal the viewport's width and height
- **AND** turning the mouse wheel by 600 px over the middle of the viewport leaves the window's
  vertical scroll position at 0

### Requirement: Vocabulary card layout

Below 768 px of width, the vocabulary flashcard SHALL show its image across the card's width above
the texts, filling the height the texts leave but at least min(10rem, 25 % of the dynamic viewport
height), cropped to cover. From 768 px wide, the image SHALL take 55 % of the card's width at its
full height, with the texts beside it scrolling on their own when they do not fit.

#### Scenario: Phone card
- **GIVEN** the card `layout-card` of "vocabulary study fits the safe viewport at ${width}x${height}"
  and a 390x844 viewport
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard's image is above the heading "döntés", spans the card's width and is at
  least 160 px high

#### Scenario: Tablet card
- **GIVEN** the card `layout-card` and a 1024x768 viewport
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard's image is left of the heading "döntés" and is as high as the flashcard

#### Scenario: Long tablet card scrolls its text column
- **GIVEN** the card `long-layout-card` of "long mobile vocabulary cards retain their image while
  scrolling" and a 1024x768 viewport
- **WHEN** the user starts the goethe-a1 study session and clicks the heading "döntés" in the
  flashcard
- **THEN** the flashcard's text column (the element containing the heading "die Entscheidung")
  overflows (its scroll height is greater than its client height) while the flashcard itself does
  not
- **WHEN** the user turns the mouse wheel by 2000 px over the text column
- **THEN** the text column's scroll position is greater than 0
- **AND** the flashcard's image has the same bounding box as before scrolling and is as high as the
  flashcard
- **AND** the window's vertical scroll position is 0 and the button "Correct" is entirely in the
  viewport

### Requirement: Long vocabulary cards scroll within the card

Below 768 px of width, a vocabulary card whose content is taller than the card SHALL scroll inside
the flashcard: the image scrolls away with the texts and back into view at its full height, while
the header, the window and the grading buttons stay where they are.

#### Scenario: long mobile vocabulary cards retain their image while scrolling
- **GIVEN** a 390x844 viewport with safe-area insets of 24 px at the top and 20 px at the bottom
- **AND** a ready NEW card `long-layout-card` in goethe-a1 (page 1) with word "die Entscheidung",
  type NOUN, gender FEMININE, translation en "decision", hu "döntés", forms "die Entscheidungen" and
  one selected example whose German sentence is "Wir müssen heute eine wichtige Entscheidung
  treffen. " repeated 12 times, Hungarian "Ma egy fontos döntést kell hoznunk.", with the favorite
  image `long-layout-image`, an 800x600 teal SVG with the white text "Vocabulary image"
- **WHEN** the user opens `/sources/goethe-a1/study`, activates "Start study session" and clicks
  the heading "döntés" in the flashcard
- **THEN** the flashcard's image is entirely in the viewport and more than 100 px high
- **WHEN** the user turns the mouse wheel by 2000 px at (200, 400)
- **THEN** the top of the flashcard's image moves above the viewport (y < 0)
- **AND** the button "Profile menu" has the same bounding box as before scrolling
- **AND** the window's vertical scroll position is 0
- **AND** the button "Correct" is entirely in the viewport
- **WHEN** the image is scrolled back into view
- **THEN** it is entirely in the viewport and more than 100 px high
