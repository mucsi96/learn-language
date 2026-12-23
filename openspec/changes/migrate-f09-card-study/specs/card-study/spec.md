## ADDED Requirements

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

## MODIFIED Requirements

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
