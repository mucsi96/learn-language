# card-study Specification

## Purpose

Studying a source's due cards in Learn Language: the study session of the day, the vocabulary
flashcard and its reveal, FSRS-6 grading that stores the card and a review log, the empty state,
and the study, card update and image APIs behind them, in the legacy formats.

## Requirements

### Requirement: Study page start state

The page `/sources/{sourceId}/study` SHALL set the document title to "Study | Learn language" and
first show a heading "Ready to study?", the text "Click start to begin your study session." and a
button named "Start study session" (visible text "Start"). No flashcard is shown before the button
is used.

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

#### Scenario: Due today and ready only
- **GIVEN** in goethe-a1 a ready card due yesterday, a ready card due later today, a ready card due
  tomorrow, an `IN_REVIEW` card due yesterday and a `DRAFT` card due yesterday
- **WHEN** a client creates the goethe-a1 session with the header `X-Timezone: Europe/Zurich`
- **THEN** the session holds exactly the two ready cards due yesterday and later today, the one due
  yesterday at position 0 and the other at position 1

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

Below the card the page SHALL show a group "Due cards" containing a list "Study queue" with one list
item per `queue` entry, in order. Each item SHALL contain an image labelled "State: New", "State:
Learning", "State: Review" or "State: Relearning" after the card's state; the current card's item is
marked as the current step. No other list item precedes it on the page.

#### Scenario: Queue of two new cards
- **GIVEN** the goethe-a1 session holds two NEW cards
- **WHEN** the user starts the session
- **THEN** the list "Study queue" has two items, each labelled "State: New", and the first is the
  current step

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
next. The revealed state is cleared and the next current card is loaded.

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

The session and current card endpoints and `GET /api/image/{id}` SHALL require a valid token with
the API scope and role `readDecks`; `PUT /api/card/{cardId}` the role `createDeck`. Without a token
or with an invalid one they SHALL answer `401`; with a valid token lacking the role, `403`.

#### Scenario: Without a token
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` with `X-Timezone: UTC` and no
  `Authorization` header
- **THEN** the status is `401`

#### Scenario: Missing role
- **WHEN** a client calls `GET /api/source/goethe-a1/study-session/current-card` with a token whose
  only role is `createDeck`
- **THEN** the status is `403`

### Requirement: Caller time zone

The session, current card and card update endpoints SHALL take the caller's time zone from the
required `X-Timezone` header (a time zone id such as `Europe/Zurich`, `UTC`, or a fixed offset such
as `+01:00`); the day starts at local midnight. A missing or unknown time zone SHALL answer `400`.
The client SHALL send the browser's time zone on every API request.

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
