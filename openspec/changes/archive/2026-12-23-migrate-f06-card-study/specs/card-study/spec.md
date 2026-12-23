## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Study API access

The session, session check, current card and skip card endpoints and `GET /api/image/{id}` SHALL
require a valid token with the API scope and role `readDecks`; `PUT /api/card/{cardId}` the role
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

### Requirement: Caller time zone

The session, session check, current card, skip card and card update endpoints SHALL take the
caller's time zone from the required `X-Timezone` header (a time zone id such as `Europe/Zurich`,
`UTC`, or a fixed offset such as `+01:00`); the day starts at local midnight. A missing or unknown
time zone SHALL answer `400`. The client SHALL send the browser's time zone on every API request.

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
