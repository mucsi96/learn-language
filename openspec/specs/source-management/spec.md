# source-management Specification

## Purpose

The Sources page of Learn Language, reached from the profile menu: it lists every learning source
with its name and language level, shows an empty state when there are none, and is backed by the
source list API in the legacy JSON format.

## Requirements

### Requirement: Sources page lists every source

The page at `/sources` SHALL show a level-1 heading "Sources", followed by the text "Manage your
learning sources" and a button "Add Source". Below them it SHALL show a table whose accessible name
is "Ungrouped sources", with the column headers "Name" and "Level" and one row per source, ordered
by source id ascending. The Name cell SHALL show the source's name. The Level cell SHALL show the
source's language level (for example "A1"), and SHALL be empty when the source has none.

#### Scenario: displays sources
- **GIVEN** the default sources goethe-a1 "Goethe A1" (A1), goethe-a2 "Goethe A2" (A2),
  goethe-b1 "Goethe B1" (B1), grammar-a1 "Grammar A1" (A1) and speech-a1 "Speech A1" (A1)
- **WHEN** the user opens `/sources`
- **THEN** a heading of level 1 named "Sources" is visible
- **AND** a row named "Goethe A1" is visible
- **AND** a row named "Goethe A2" is visible
- **AND** a row named "Goethe B1" is visible

#### Scenario: Rows follow the source id order
- **GIVEN** the default sources
- **WHEN** the user opens `/sources`
- **THEN** the table "Ungrouped sources" has the rows, in this order: "Goethe A1" with level "A1",
  "Goethe A2" with "A2", "Goethe B1" with "B1", "Grammar A1" with "A1", "Speech A1" with "A1"

#### Scenario: A source without a level
- **GIVEN** only a source "Ohne Niveau" with no language level
- **WHEN** the user opens `/sources`
- **THEN** the row "Ohne Niveau" has an empty Level cell

### Requirement: Sources empty state

When there are no sources, the Sources page SHALL still show the heading "Sources", the text
"Manage your learning sources" and the button "Add Source", and instead of the table it SHALL show a
heading "No sources yet" with the text "Create your first source to start adding cards.". No sources
table SHALL be shown.

#### Scenario: displays empty state when no sources exist
- **GIVEN** no sources exist
- **WHEN** the user opens `/sources`
- **THEN** a heading with the exact name "No sources yet" is visible
- **AND** the text "Create your first source to start adding cards." is visible
- **AND** a button named "Add Source" is visible
- **AND** no table named "Sources" is visible

### Requirement: Add Source button awaits source creation

The "Add Source" button SHALL be shown whether or not sources exist. Until source creation is
available, the button SHALL be disabled, so activating it does nothing.

#### Scenario: Add Source is shown but not yet usable
- **GIVEN** the default sources
- **WHEN** the user opens `/sources`
- **THEN** a button named "Add Source" is visible and disabled

### Requirement: Sources loading and failure states

While the source list is loading, the Sources page SHALL show only a loading indicator named
"Loading sources" (no heading, no table, no empty state). When loading the list fails, the Sources
page SHALL show the heading "Sources", the text "Manage your learning sources" and the button
"Add Source", and SHALL show neither a sources table nor the empty state.

#### Scenario: Loading indicator
- **WHEN** the user opens `/sources` and the source list has not arrived yet
- **THEN** a loading indicator named "Loading sources" is visible
- **AND** no heading "Sources" is visible

#### Scenario: Source list fails
- **WHEN** the user opens `/sources` and the source list request answers `503`
- **THEN** a heading of level 1 named "Sources" is visible
- **AND** the text "Manage your learning sources" is visible
- **AND** a button named "Add Source" is visible
- **AND** no table and no heading "No sources yet" is visible
- **AND** the loading indicator "Loading sources" is gone

### Requirement: Sources page title

The Sources page SHALL set the document title to "Sources | Learn language".

#### Scenario: sources page title
- **WHEN** the user opens `/sources`
- **THEN** the document title is "Sources | Learn language"

### Requirement: Source list API access

`GET /api/sources` SHALL require a valid access token with the API scope and the role `readDecks`.
Without a token or with an invalid one it SHALL answer `401`; with a valid token lacking
`readDecks` it SHALL answer `403`.

#### Scenario: Source list without a token
- **WHEN** a client calls `GET /api/sources` without an `Authorization` header
- **THEN** the response status is `401`

#### Scenario: Source list with an invalid token
- **WHEN** a client calls `GET /api/sources` with the header `Authorization: Bearer invalid`
- **THEN** the response status is `401`

#### Scenario: Source list without the readDecks role
- **WHEN** a client calls `GET /api/sources` with a valid access token whose only role is
  `createDeck`
- **THEN** the response status is `403`

### Requirement: Source list API fields

An authorized `GET /api/sources` SHALL answer `200` with a JSON array, one object per source
by id ascending, with at least `id`, `name`, `sourceType`,
`collectionPath`, `cardTypes`, `startPage`, `languageLevel`, `formatType`, `cardLimit`,
`newCardLimit`, `newCardIntroduction`, `typingPractice`, `aiLanguage`, `learningPartnerId`,
`groupId` and `suggestedKnownCardCount`; absent values are `null`, never omitted. Later items add
the other count fields, `pendingWordImportCount` and `pageCount`.

#### Scenario: Source list in the legacy JSON format
- **GIVEN** the default sources
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** the response status is `200`
- **AND** the body is an array of 5 objects with the ids, in order, `goethe-a1`, `goethe-a2`,
  `goethe-b1`, `grammar-a1`, `speech-a1`
- **AND** the first object has these fields and values
  `{"id":"goethe-a1","name":"Goethe A1","sourceType":"pdf","collectionPath":null,"cardTypes":["vocabulary"],"startPage":9,"suggestedKnownCardCount":0,"languageLevel":"A1","formatType":"wordListWithFormsAndExamples","cardLimit":50,"newCardLimit":null,"newCardIntroduction":"DIRECT","typingPractice":false,"aiLanguage":"hungarian","learningPartnerId":null,"groupId":null}`
- **AND** the `goethe-b1` object (no bookmarked page, start page 16) has `startPage` 16
- **AND** the `speech-a1` object has `sourceType` `"images"`, `cardTypes` `["speech"]` and
  `formatType` `"flowingText"`

#### Scenario: No sources
- **GIVEN** no sources exist
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** the response status is `200` and the body is `[]`

### Requirement: Source list start page

Each source's `startPage` SHALL be its bookmarked page when one is stored, else its start page.

#### Scenario: Bookmarked page wins over the start page
- **GIVEN** a source with start page 8 and bookmarked page 12
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** that source's `startPage` is 12

### Requirement: Source list enum formats

`sourceType`, `formatType` and `aiLanguage` SHALL be written as the legacy codes: the stored
upper-case name converted to camel case (`PDF` → `"pdf"`, `EBOOK_DICTIONARY` →
`"ebookDictionary"`, `WORD_TRIAGE` → `"wordTriage"`, `AUDIO_COLLECTION` → `"audioCollection"`,
`WORD_LIST_WITH_FORMS_AND_EXAMPLES` → `"wordListWithFormsAndExamples"`, `HUNGARIAN` →
`"hungarian"`). `languageLevel` and `newCardIntroduction` SHALL stay as stored.

#### Scenario: Every source type code
- **GIVEN** sources whose stored `source_type` values are `PDF`, `IMAGES`, `EBOOK_DICTIONARY`,
  `JSON`, `WORD_TRIAGE` and `AUDIO_COLLECTION`
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** their `sourceType` values are `"pdf"`, `"images"`, `"ebookDictionary"`, `"json"`,
  `"wordTriage"` and `"audioCollection"`

#### Scenario: Every format type code
- **GIVEN** sources whose stored `format_type` values are `WORD_LIST_WITH_EXAMPLES`,
  `WORD_LIST_WITH_FORMS_AND_EXAMPLES` and `FLOWING_TEXT`
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** their `formatType` values are `"wordListWithExamples"`,
  `"wordListWithFormsAndExamples"` and `"flowingText"`

#### Scenario: Stored as is
- **GIVEN** a source with stored `language_level` `C2` and `new_card_introduction` `TABLE`
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** its `languageLevel` is `"C2"` and its `newCardIntroduction` is `"TABLE"`

#### Scenario: English AI language
- **GIVEN** a source whose stored `ai_language` is `ENGLISH`
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** that source's `aiLanguage` is `"english"`

### Requirement: Source list card types

`cardTypes` SHALL be the stored comma-separated names `VOCABULARY`, `SPEECH`, `GRAMMAR`, `SIMPLE`
as an array of `"vocabulary"`, `"speech"`, `"grammar"`, `"simple"` in stored order.

#### Scenario: Several card types
- **GIVEN** a source whose stored `card_types` is `VOCABULARY,SPEECH`
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** that source's `cardTypes` is `["vocabulary","speech"]`

### Requirement: Source list rejects unknown stored values

A stored enum or card type value outside the legacy sets SHALL make `GET /api/sources` fail with
`500`.

#### Scenario: Unknown stored source type
- **GIVEN** a source whose stored `source_type` is `EXTENSION`
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** the response status is `500`

### Requirement: Source list suggested known count

Each source of `GET /api/sources` SHALL have `suggestedKnownCardCount`: the number of the source's
cards that are suggested known (readiness `READY`, state `REVIEW`, stability at least 30, at least 5
reps and at most 1 lapse), and 0 for a source without cards. The list SHALL first refresh the card
overview, so the count reflects every earlier write.

#### Scenario: Suggested known count per source
- **GIVEN** in goethe-a1 a READY REVIEW card with stability 30, reps 5 and lapses 1, a READY REVIEW
  card with stability 50, reps 8 and lapses 0, a READY REVIEW card with stability 50, reps 8 and
  lapses 2, and a `KNOWN` REVIEW card with stability 50 and reps 8
- **WHEN** a client calls `GET /api/sources` with the owner's access token
- **THEN** goethe-a1 has `suggestedKnownCardCount` 2 and goethe-a2 has 0

#### Scenario: Count follows marking as known
- **GIVEN** goethe-a1 has two suggested-known cards
- **AND** a client called `GET /api/sources` and got goethe-a1's `suggestedKnownCardCount` 2
- **WHEN** both cards are marked as known through `PUT /api/cards/mark-known` and the client calls
  `GET /api/sources` again
- **THEN** goethe-a1 has `suggestedKnownCardCount` 0
