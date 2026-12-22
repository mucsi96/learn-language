# Design

## Context

- `GET /internal/known-lemmas?groupId=<group>&cardType=<type>` is served outside `/api`, so the
  gateway does not route it and it needs no token (`/internal/**` is in `SecurityConfiguration`'s
  `permitAll` matchers).
- `CardType` serializes as its lowercase type name (`"vocabulary"`) through `@JsonValue`, while
  `known-lemmas` binds `cardType` by the enum name (`VOCABULARY`).

## Goals / Non-Goals

**Goals:**

- The caller gets exactly the values `known-lemmas` accepts, so it never hard-codes them.

**Non-Goals:**

- Card counts or sources per group. Film Tracker only lets the owner pick groups and a card type.
- Changing `GET /api/source-groups`, which the client uses unsorted.

## Decisions

### One controller for both internal endpoints

`KnownLemmaController` is renamed `InternalController` and gets `GET /internal/word-sources`, which
answers a `WordSourcesResponse` with `sourceGroups` (`SourceGroupResponse` items) and `cardTypes`.
Both endpoints serve the same consumer on the same unrouted path.

### Card types as enum names

`cardTypes` is `CardType.values()` mapped to `name()`, a list of strings, so the response holds
`"VOCABULARY"`, the form `known-lemmas` binds, not the lowercase `@JsonValue`.

*Alternative:* `List<CardType>`. Rejected: it would serialize as `"vocabulary"`, which
`known-lemmas` rejects with 400.

### Groups sorted by name in the query

`SourceGroupService.getSourceGroupsByName()` reads `sourceGroupRepository.findAll(Sort.by("name"))`.

## Risks / Trade-offs

- [A future gateway route outside `/api` would expose the group names] → The README already says never
  to route `/internal` publicly.
