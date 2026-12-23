# home-dashboard Specification

## Purpose

The home page's study overview: every source as a tile with the number of cards due today per
FSRS state, the tiles that lead to studying a source, and the due card count API behind them.

## Requirements

### Requirement: Source tiles on the home page

Below the welcome text the home page SHALL show a region named "Ungrouped sources" with one tile per
source, in the order of the source list (by source id). Each tile SHALL be a group named after the source and hold
a heading of level 2 with the source name. Without source groups no "Ungrouped" heading is shown.

#### Scenario: displays source list
- **GIVEN** the default sources
- **WHEN** the user opens `/`
- **THEN** headings with the exact names "Goethe A1", "Goethe A2" and "Goethe B1" are visible

#### Scenario: Tiles follow the source list order
- **GIVEN** the default sources and no cards
- **WHEN** the user opens `/`
- **THEN** the region "Ungrouped sources" holds the groups, in this order, "Goethe A1",
  "Goethe A2", "Goethe B1", "Grammar A1", "Speech A1"
- **AND** no heading "Ungrouped" is visible

### Requirement: Due count chips

Inside a tile's heading, after the source name, the home page SHALL show one chip per due count
entry of that source (one per FSRS state with due cards, except for a source with several study
sessions today, see "Several study sessions of a source today"): its `title` is the state name ("New", "Learning", "Review" or
"Relearning"), its text the count, coloured as the state (New blue, Learning green, Review amber,
Relearning red). A state without due cards SHALL show no chip.

#### Scenario: due cards count by state
- **GIVEN** goethe-a1 has 2 NEW and 2 REVIEW cards due yesterday, and 1 LEARNING and 1 RELEARNING
  card due tomorrow
- **WHEN** the user opens `/`
- **THEN** the element titled "New" contains the text "2"
- **AND** the element titled "Learning" is not visible
- **AND** the element titled "Review" contains the text "2"
- **AND** the element titled "Relearning" is not visible

### Requirement: Cards due today

A card SHALL count as due when its readiness is `READY` and its due time is before the start of the
caller's next local day, so cards due later today count at any time of day. Cards in any other
readiness (`DRAFT`, `IN_REVIEW`, `REVIEWED`, `KNOWN`) SHALL NOT count.

#### Scenario: cards due later today are counted regardless of time of day
- **GIVEN** goethe-a1 has 1 NEW card due today at 23:59 and 1 REVIEW card due tomorrow at 00:01,
  local time
- **WHEN** the user opens `/`
- **THEN** in the heading "Goethe A1" the element titled "New" contains the text "1"
- **AND** in the heading "Goethe A1" the element titled "Review" is not visible

#### Scenario: in review cards not on home page
- **GIVEN** goethe-a1 has one NEW card "test" with readiness `IN_REVIEW` and one NEW card "test2"
  with readiness `READY`, both due yesterday
- **WHEN** the user opens `/`
- **THEN** the element titled "New" contains the text "1"

### Requirement: Source card limits cap the counts

For a source without a study session today, the counts SHALL include only the source's
`card limit` earliest-due due cards (all when it has none), and of these only its `new card limit`
earliest-due new cards (all when it has none). The other states are not limited by the new card
limit. In the default data Goethe A1 has a card limit of 50 and the other sources none.

#### Scenario: due cards limited to max 50
- **GIVEN** goethe-a1 has 60 NEW cards due yesterday
- **WHEN** the user opens `/`
- **THEN** the element titled "New" contains the text "50"

#### Scenario: due cards limited to max 50 mixed states
- **GIVEN** goethe-a1 has, due yesterday one second apart in this order, 20 NEW, 15 LEARNING,
  10 REVIEW and 25 RELEARNING cards
- **WHEN** the user opens `/`
- **THEN** the heading "Goethe A1" is visible
- **AND** in it the element titled "New" contains "20", "Learning" contains "15", "Review" contains
  "10" and "Relearning" contains "5"

#### Scenario: New card limit
- **GIVEN** goethe-a2 has a new card limit of 2 and 5 NEW and 3 REVIEW cards due yesterday
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: UTC`
- **THEN** goethe-a2 has the entries NEW with count 2 and REVIEW with count 3

### Requirement: Counts of a source with a study session today

For a source with a study session created since the start of the caller's local day, the counts
SHALL be its session's cards that are `READY` and due before the next local day, without the card
limits; its cards outside the session SHALL NOT count. Each source SHALL be counted on its own.

#### Scenario: due card counts are independent per source when study session exists
- **GIVEN** goethe-a1 has 3 NEW cards due yesterday, all in a goethe-a1 study session created now
- **AND** goethe-a2 has 2 NEW cards and 1 REVIEW card due yesterday and no session
- **WHEN** the user opens `/`
- **THEN** in the heading "Goethe A1" the element titled "New" contains the text "3"
- **AND** in the heading "Goethe A2" the element titled "New" contains the text "2" and the element
  titled "Review" the text "1"

#### Scenario: Only the session's due ready cards count
- **GIVEN** goethe-a1 has 4 NEW cards due yesterday, of which `goethe-a1_new_0` and
  `goethe-a1_new_1` are in today's goethe-a1 session, and `goethe-a1_new_1` is then set to
  readiness `KNOWN`
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: UTC`
- **THEN** the only goethe-a1 entry is NEW with count 1

#### Scenario: A session of an earlier day is ignored
- **GIVEN** goethe-a1 has 3 NEW cards due yesterday and a session created two days ago holding one
  of them
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: UTC`
- **THEN** the only goethe-a1 entry is NEW with count 3

### Requirement: Several study sessions of a source today

Each of a source's study sessions created since the start of the caller's local day SHALL be
counted on its own, in creation order, as legacy does: the source gets one set of entries per
session, so its tile can show more than one chip for a state (legacy quirk, kept). The legacy
unique index allows one session per source and UTC date, so this happens when the caller's local
day spans a UTC midnight.

#### Scenario: Several sessions of one source today
- **GIVEN** goethe-a1 has 3 NEW cards due yesterday, `goethe-a1_new_0` in a goethe-a1 session
  created one minute after the start of the local day in `Etc/GMT-1` (UTC+1), and
  `goethe-a1_new_1` and `goethe-a1_new_2` in one created just after the following UTC midnight
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: Etc/GMT-1`
- **THEN** goethe-a1 has, in this order, the entries NEW with count 1 and NEW with count 2

### Requirement: Chip order

The chips of a source without a study session today SHALL be ordered Learning, New, Relearning,
Review; those of a source with a study session today New, Relearning, Learning, Review.

#### Scenario: Chips of a source without a session
- **GIVEN** goethe-a1 has 1 REVIEW, 1 NEW, 1 RELEARNING and 1 LEARNING card due yesterday
- **WHEN** the user opens `/`
- **THEN** the chips in the heading "Goethe A1" have the titles, in order, "Learning", "New",
  "Relearning", "Review"

#### Scenario: Chips of a source with a session
- **GIVEN** the same four cards, all in today's goethe-a1 session
- **WHEN** the user opens `/`
- **THEN** the chips in the heading "Goethe A1" have the titles, in order, "New", "Relearning",
  "Learning", "Review"

### Requirement: Tiles lead to studying

A tile of a source with at least one due card SHALL be a link to `/sources/{sourceId}/study` that is
reachable with the keyboard. A tile without due cards SHALL be dimmed and its link disabled
(`aria-disabled="true"`, no target, not in the tab order).

#### Scenario: Tile with due cards opens the study page
- **GIVEN** goethe-a1 has 1 NEW card due yesterday
- **WHEN** the user opens `/` and clicks the tile "Goethe A1"
- **THEN** the address is `/sources/goethe-a1/study`
- **AND** the button "Start study session" is visible

#### Scenario: Tile without due cards is disabled
- **GIVEN** goethe-a2 has no cards
- **WHEN** the user opens `/`
- **THEN** the link in the tile "Goethe A2" has `aria-disabled="true"` and no `href`

### Requirement: Counts follow studying

After the user starts a study session or grades a card and returns to the home page, the home page
SHALL show the counts as they are then.

#### Scenario: Grading lowers the count
- **GIVEN** goethe-a1 has 2 NEW cards due yesterday
- **WHEN** the user opens `/`, clicks the tile "Goethe A1", starts the session, reveals the card,
  clicks "Correct" and follows the link "Learn language"
- **THEN** in the heading "Goethe A1" the element titled "New" contains the text "1" and the element
  titled "Learning" the text "1"

### Requirement: Home page loading and failure states

Until both the source list and the due counts have arrived, the home page SHALL show only a loading
indicator named "Loading study overview". When either request fails, it SHALL show the welcome
heading and text without source tiles, with the error notification.

#### Scenario: Overview that cannot load
- **WHEN** the database does not answer, the user opens `/`, and `GET /api/sources` and
  `GET /api/sources/due-cards-count` answer `503`
- **THEN** the heading "Welcome to Learn Language" and the text "Select a source to start
  learning:" are visible
- **AND** no heading "Goethe A1" and no region "Ungrouped sources" is visible
- **AND** a text starting with "An error occurred. Http failure response for" is visible
- **AND** the loading indicator "Loading study overview" is gone

### Requirement: Due card count API

`GET /api/sources/due-cards-count` SHALL answer `200` with a JSON array holding, per source and
state with due cards (per session and state for a source with study sessions today), an object `{"sourceId": <string>, "state": <"NEW"|"LEARNING"|"REVIEW"|"RELEARNING">, "count": <integer>}`.
Sources and states without due cards SHALL have no entry.

#### Scenario: Entries in the legacy format
- **GIVEN** goethe-a1 has 2 NEW cards and 1 REVIEW card due yesterday and no other source has cards
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: Europe/Zurich`
- **THEN** the status is `200` and the body is exactly
  `[{"sourceId":"goethe-a1","state":"NEW","count":2},{"sourceId":"goethe-a1","state":"REVIEW","count":1}]`

#### Scenario: Nothing due
- **GIVEN** no cards
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: UTC`
- **THEN** the status is `200` and the body is `[]`

#### Scenario: Unknown stored key in a session card
- **GIVEN** a goethe-a1 card whose stored data has the key `unknownKey`, in today's goethe-a1
  session
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: UTC`
- **THEN** the status is `500`

### Requirement: Due card count API access

The endpoint SHALL require a valid token with the API scope and the role `readDecks` (`401` without
or with an invalid token, `403` without the role) and the caller's time zone in the `X-Timezone`
header (`400` when missing or unknown); the day starts at local midnight in that zone.

#### Scenario: Due counts without a token
- **WHEN** a client calls `GET /api/sources/due-cards-count` with `X-Timezone: UTC` and no
  `Authorization` header
- **THEN** the status is `401`

#### Scenario: Due counts without the readDecks role
- **WHEN** a client calls it with a token whose only role is `createDeck`
- **THEN** the status is `403`

#### Scenario: Due counts without a time zone
- **WHEN** a client calls it with a valid token and no `X-Timezone` header
- **THEN** the status is `400`

#### Scenario: Due counts on the local day boundary
- **GIVEN** goethe-a2 has one NEW card due one minute before and one REVIEW card due one minute after
  the next midnight in `Asia/Tokyo`
- **WHEN** a client calls it with `X-Timezone: Asia/Tokyo`
- **THEN** the only goethe-a2 entry is NEW with count 1
