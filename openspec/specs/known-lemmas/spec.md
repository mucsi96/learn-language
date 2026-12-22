# known-lemmas Specification

## Purpose

Gives other apps in the cluster the lemmas the owner already knows, so they can show how much of their
own content is familiar without reading Learn Language's data directly.

## Requirements

### Requirement: Known lemmas list

The server SHALL answer `GET /internal/known-lemmas` with a JSON object whose `lemmas` field lists,
without duplicates, the lowercase match keys of every known word and of every vocabulary card's word,
whatever the card's readiness. A card word matches without its article, and a reflexive verb matches
as written, with "sich" and without it. Cards of other types SHALL NOT contribute.

#### Scenario: Known words and cards in any state

- **GIVEN** "gehen" is a known word
- **AND** there is a draft vocabulary card "das Haus" and a ready vocabulary card "(sich) freuen"
- **WHEN** `GET /internal/known-lemmas` is requested
- **THEN** `lemmas` holds exactly "gehen", "haus", "(sich) freuen", "sich freuen" and "freuen"

#### Scenario: Word both known and on a card

- **GIVEN** "haus" is a known word and there is a vocabulary card "das Haus"
- **WHEN** `GET /internal/known-lemmas` is requested
- **THEN** `lemmas` holds "haus" once

#### Scenario: Other card types are ignored

- **GIVEN** the only card is a grammar card
- **WHEN** `GET /internal/known-lemmas` is requested
- **THEN** `lemmas` is empty

### Requirement: Known lemmas are reachable only inside the cluster

The known lemmas list SHALL be served outside the public `/api` path, which is the only path routed to
the server from outside the cluster. It SHALL need no sign-in. It SHALL NOT be served under `/api`.

#### Scenario: No sign-in inside the cluster

- **WHEN** `GET /internal/known-lemmas` is requested without credentials
- **THEN** the list is returned

#### Scenario: Not under the public path

- **WHEN** a signed-in request asks for `GET /api/internal/known-lemmas`
- **THEN** the request is answered "not found"
