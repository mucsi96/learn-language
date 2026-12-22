# Proposal

## Why

Film Tracker counts a film's known words from the cards of the source groups and the card type its
owner chooses in Film Tracker's Settings. To offer that choice, it needs Learn Language's source groups
and card types, and it reaches Learn Language only through the cluster-internal path that already
serves `/internal/known-lemmas` (mucsi96/film-tracker#107, task 3.3).

## What Changes

- A new `GET /internal/word-sources` endpoint answers
  `{"sourceGroups": [{"id": "german", "name": "German"}], "cardTypes": ["VOCABULARY", "SPEECH", "GRAMMAR", "SIMPLE"]}`:
  every source group sorted by name, and the card type names in declaration order, the values
  `/internal/known-lemmas` takes as `groupId` and `cardType`.
- Like `/internal/known-lemmas`, it lives outside `/api`, so it is reachable only inside the cluster,
  and it needs no sign-in.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `known-lemmas`: adds the list of source groups and card types a caller can ask the known lemmas for.

## Impact

- **Server**: `KnownLemmaController` becomes `InternalController` and serves both internal endpoints.
  `/internal/**` is already permitted without a token.
- **Tests**: a Playwright spec calls the server directly on the test pod's port 8172.
- **README**: documents the endpoint next to `/internal/known-lemmas`.
- **Consumers**: Film Tracker's Settings page calls
  `http://learn-language-server.learn-language.svc.cluster.local:8080/internal/word-sources`. A new
  group or card type shows up there without a Film Tracker change.
