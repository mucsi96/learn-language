# known-lemmas Specification

## Purpose

Gives other apps in the cluster the lemmas the owner already knows, so they can show how much of their
own content is familiar without reading Learn Language's data directly, and the source groups and card
types they can ask for them by.

## Requirements

### Requirement: Known lemmas list

The server SHALL answer `GET /internal/known-lemmas` with a JSON object whose `lemmas` field lists,
without duplicates, the lowercase match keys of every known word and of the word of every card of the
requested card type in a source of the requested source groups, whatever the card's readiness. A card
word matches without its article, and a reflexive verb matches as written, with "sich" and without it.

#### Scenario: Known words and cards in any state

- **GIVEN** "gehen" is a known word
- **AND** the group "German" holds a draft vocabulary card "das Haus" and a ready vocabulary card
  "(sich) freuen"
- **WHEN** the known lemmas of the group "German" and the card type vocabulary are requested
- **THEN** `lemmas` holds exactly "gehen", "haus", "(sich) freuen", "sich freuen" and "freuen"

#### Scenario: Cards outside the groups or of another type are ignored

- **GIVEN** the group "German" holds a vocabulary card "das Haus" and a grammar card
- **AND** a source outside the group holds a vocabulary card "das Zebra"
- **WHEN** the known lemmas of the group "German" and the card type vocabulary are requested
- **THEN** `lemmas` holds only "haus"

#### Scenario: Several groups

- **GIVEN** the group "A" holds a vocabulary card "das Haus" and the group "B" one "der Baum"
- **WHEN** the known lemmas of the groups "A" and "B" and the card type vocabulary are requested
- **THEN** `lemmas` holds "baum" and "haus"

#### Scenario: Word both known and on a card

- **GIVEN** "haus" is a known word and the group "German" holds a vocabulary card "das Haus"
- **WHEN** the known lemmas of the group "German" and the card type vocabulary are requested
- **THEN** `lemmas` holds "haus" once

### Requirement: Known lemmas need source groups and a card type

A request for the known lemmas SHALL name at least one source group (`groupId`, repeatable) and exactly
one card type (`cardType`). A request missing either, or naming an unknown card type, SHALL be rejected
as a bad request.

#### Scenario: Missing group

- **WHEN** the known lemmas are requested with a card type but no group
- **THEN** the request is rejected as a bad request

#### Scenario: Missing or unknown card type

- **WHEN** the known lemmas are requested with a group but no card type, or with the card type "WORDS"
- **THEN** the request is rejected as a bad request

### Requirement: Known lemmas are reachable only inside the cluster

The known lemmas list SHALL be served outside the public `/api` path, which is the only path routed to
the server from outside the cluster. It SHALL need no sign-in. It SHALL NOT be served under `/api`.

#### Scenario: No sign-in inside the cluster

- **WHEN** `GET /internal/known-lemmas` is requested without credentials
- **THEN** the list is returned

#### Scenario: Not under the public path

- **WHEN** a signed-in request asks for `GET /api/internal/known-lemmas`
- **THEN** the request is answered "not found"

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
