# Spec Delta

## ADDED Requirements

### Requirement: Word sources list

The server SHALL answer `GET /internal/word-sources` with a JSON object whose `sourceGroups` field lists
every source group as its `id` and `name`, sorted by name, and whose `cardTypes` field lists the card
type names the known lemmas accept, in a fixed order: `VOCABULARY`, `SPEECH`, `GRAMMAR`, `SIMPLE`. It
SHALL need no sign-in and SHALL NOT be served under `/api`.

#### Scenario: Groups and card types

- **GIVEN** the source groups "Swiss German" (`swiss`) and "German" (`german`)
- **WHEN** the word sources are requested without credentials
- **THEN** `sourceGroups` holds "German" (`german`) and then "Swiss German" (`swiss`)
- **AND** `cardTypes` holds `VOCABULARY`, `SPEECH`, `GRAMMAR` and `SIMPLE`

#### Scenario: Not under the public path

- **WHEN** a signed-in request asks for `GET /api/internal/word-sources`
- **THEN** the request is answered "not found"
