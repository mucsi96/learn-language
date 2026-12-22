# Design

## Context

- Since #567 the server has no servlet context path: every controller writes `/api` in its own mapping,
  and actuator is served on port 8080 at `/actuator`. The `spring-app` chart's HTTPRoute forwards only
  `PathPrefix /api` to port 8080, so any other path on 8080 is reachable only inside the cluster. The
  probes rely on this for `/actuator`.
- `ContentTextService.matchingKeys` already turns a word into the keys `ContentCoverageService` matches
  content words with: lowercase, NFKC, no article, and "(sich) freuen" also as "sich freuen" and
  "freuen".

## Goals / Non-Goals

**Goals:**

- One source of truth for how a stored word becomes a match key: reuse `matchingKeys`.

**Non-Goals:**

- Filtering by readiness. Film Tracker counts any card as known.
- Filtering known words. They belong to no source, so they always count, as in the known-cards export.
- A token or any other authentication. The path is not routed publicly, the same trust model as
  actuator.

## Decisions

### Read both tables with one SQL query, normalize in Java

A `KnownLemmaService` reads `SELECT word FROM known_words UNION SELECT c.data->>'word' FROM cards c
JOIN sources s ... WHERE s.group_id IN (:groupIds) AND c.type = :cardType` (blank words skipped)
through `JdbcClient`, as `ContentCoverageService` does, then
flat-maps `matchingKeys`, drops duplicates and sorts. Normalizing in SQL would duplicate the rules of
`matchingKeys`.

*Alternative:* reuse `KnownWordService.getExportWords`. Rejected: it returns words, not match keys,
so "(sich) freuen" would not give "freuen", and it cannot filter by card type.

### The caller names the groups and the card type

`groupId` (repeatable, at least one) and `cardType` (a `CardType` name, such as `VOCABULARY`) are
required request parameters. Production has one group, `german`, holding the German sources, while
the CKAD, VIM and Spring Boot sources carry vocabulary cards but no group. Grammar and speech cards
hold sentences, not words. Missing parameters or an unknown card type are Spring's 400 responses.

*Alternative:* defaults in Learn Language (all groups, vocabulary only). Rejected: the caller knows
which cards make sense for its words, and a default would silently count the non-German cards.

### Controller mapped at `/internal/known-lemmas`

A `KnownLemmaController` in the controller package maps `/internal/known-lemmas` without the `/api`
prefix, and `SecurityConfiguration` adds `/internal/**` to the `permitAll` matchers next to
`/actuator/**`. `/api/internal/known-lemmas` has no handler, so a signed-in request gets Spring's 404.

*Alternative:* a separate port or management endpoint. Rejected in Film Tracker's design: a second
connector or a custom actuator endpoint adds configuration for no gain.

## Risks / Trade-offs

- [A future gateway route for a path outside `/api` would expose the list] → The README notes that
  `/internal` must stay unrouted, next to the actuator note.
- [The list grows with the vocabulary] → A few thousand short strings per Film Tracker list load is
  small. Film Tracker does not cache it.
