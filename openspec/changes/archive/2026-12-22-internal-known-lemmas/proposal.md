# Proposal

## Why

Film Tracker shows how many of a film's words the owner already knows. It needs Learn Language's known
words and vocabulary cards for that, in the same lowercase form Learn Language already matches words in.
Each app owns its own database schema, so Film Tracker asks Learn Language over HTTP inside the cluster
(mucsi96/film-tracker#107, task 3.2).

## What Changes

- A new `GET /internal/known-lemmas?groupId=<group>&cardType=<type>` endpoint answers
  `{"lemmas": [...]}`: the distinct match keys of every known word and of the word of every card of
  the given type in the given source groups (`groupId` repeatable), whatever the card's readiness.
  The caller chooses both, so only the German vocabulary counts, not, for example, the vocabulary
  cards of the CKAD, VIM or Spring Boot sources, which belong to no group.
- The endpoint lives outside `/api`. The gateway routes only `/api` to the server, so the endpoint is
  reachable only inside the cluster, and it needs no sign-in.
- The `/api` routing and actuator move (no servlet context path, actuator on port 8080, `spring-app`
  chart 38.0.0) already shipped in #567, so this change adds the endpoint only.

## Capabilities

### New Capabilities

- `known-lemmas`: the cluster-internal list of the lemmas the owner knows, for other apps to compare
  their words with.

### Modified Capabilities

None.

## Impact

- **Server**: a new controller and service reading `known_words` and `cards`, and the security
  configuration lets `/internal/**` through without a token.
- **Tests**: a Playwright spec calls the server directly on the test pod's port 8172.
- **README**: documents the internal endpoint next to the `/api` routing notes.
- **Consumers**: Film Tracker calls
  `http://learn-language-server.learn-language.svc.cluster.local:8080/internal/known-lemmas?groupId=german&cardType=VOCABULARY`,
  with both values configurable in Film Tracker.
