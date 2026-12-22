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

- Filtering by source group or readiness. Film Tracker counts any card as known.
- A token or any other authentication. The path is not routed publicly, the same trust model as
  actuator.

## Decisions

### Read both tables with one SQL query, normalize in Java

A `KnownLemmaService` reads `SELECT word FROM known_words UNION SELECT data->>'word' FROM cards WHERE
type = 'VOCABULARY'` (blank words skipped) through `JdbcClient`, as `ContentCoverageService` does, then
flat-maps `matchingKeys`, drops duplicates and sorts. Normalizing in SQL would duplicate the rules of
`matchingKeys`.

*Alternative:* reuse `KnownWordService.getExportWords`. Rejected: it filters by group and returns
words, not match keys, so "(sich) freuen" would not give "freuen".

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
