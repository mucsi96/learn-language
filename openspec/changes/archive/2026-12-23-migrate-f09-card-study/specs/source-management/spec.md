## ADDED Requirements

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

## MODIFIED Requirements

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
