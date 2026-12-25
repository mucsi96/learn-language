# Design

## Context

The delta spec of `json-card-import` turns the import into "add or update": an entry whose id is
already a card of the same source and the chosen card type replaces that card's content and keeps
everything else (readiness, schedule, page, gradings); an id used by a card of another source or of
another card type is refused for that entry only, which then counts as failed; and adding a card of
a type the source does not hold, or without a type, is refused as an invalid request before the id
is looked at.

What exists on `rewrite`:

- Server: `cards/mod.rs` `POST /api/cards` (`CreateDeck`) takes the flat body
  `{sourceId, type, id, ...fields of that type}`, parsed through `NewCardInput` (internally tagged
  by `type`, `deny_unknown_fields`) and `try_from` into `NewCard { source_id, id, content:
  CardContent }`; a missing `type` is already a 400. `cards/store.rs` `add_draft` inserts the row
  built by `new_draft` (data from `card_data(&content)`, the new-card schedule, `type_` from
  `content.card_type()`); the handler maps a foreign-key violation to 404 and a unique violation
  to 409 `{"error":"A card with this id already exists"}`, and answers 201 `{"id": ...}`.
  `sources/mod.rs` owns `CardType` (`as_str` gives the stored names) and a private `store` with
  `find(conn, id)` returning the source with its comma-joined `card_types`.
  `POST /api/sources` already saves with `ON CONFLICT (id) DO UPDATE` and answers 201 for both.
- Client: `cards/api.ts` `useImportCards` posts one card at a time, counts every failed request as
  failed, and shows "Imported N cards as drafts" or "Failed to import F of N cards". Nothing in
  the dialog changes for this item.
- Tests: `test/db.ts` `createCard` arranges simple cards only, always on page 0; `getCard` does not
  return the page; `getReviewLogs` reads a card's gradings, but nothing arranges them.
  `json-card-import.api.test.ts` has "refuses a card whose id is taken" (same source, same type),
  which this change turns into an update.
- `schema.sql` (`db` skill): `cards` has `id` as primary key, `source_id`, `type`, `data`,
  `source_page_number`, the schedule columns, `readiness` and `flagged`; `review_logs` refers to a
  card by `card_id`. Everything needed exists.

## Goals / Non-Goals

**Goals:** every scenario of the delta spec.

**Non-Goals:** editing a card in the app, deleting cards that a re-import no longer lists, moving a
card to another source or changing its card type.

## Decisions

### Data model

- No migration and no schema change. An update writes only `cards.data`; every other column of
  the card and every `review_logs` row stay untouched. Reason: the spec keeps everything but the
  content, and `data` is exactly the content.

### Server

- `sources/mod.rs` gains `pub(crate) async fn holds_card_type(conn, source_id: &str, card_type:
  CardType) -> diesel::QueryResult<Option<bool>>`: `None` when there is no such source, otherwise
  whether `card_type.as_str()` is one of the source's stored card types (split at ","). Reason: the
  sources module already owns how card types are stored, so cards does not parse that column.
- `cards/mod.rs` `create`, in this order:
  1. the body is parsed as today (no type, an unknown type, a field of another type or an invalid
     text → 400 `{"error":"Bad request"}`);
  2. `holds_card_type` → `None` gives 404 `{"error":"Not found"}`, `Some(false)` gives 400
     `{"error":"Bad request"}` (`AppError::BadRequest`), so a type the source does not hold is
     refused before the id is looked at, for new and existing ids alike;
  3. `store::save` adds or updates the card; when it reports that the id belongs to a card of
     another source or another type, 409 `{"error":"A card with this id already exists"}`;
  4. otherwise 201 `{"id": ...}` for both an added and an updated card.

  Reason: one route, as the dialog sends one request per entry; 201 for both is what
  `POST /api/sources` already answers for its add-or-replace, and the client only needs success or
  failure. A foreign-key violation (source deleted between steps 2 and 3) still maps to 404.
- `cards/store.rs`: `add_draft` becomes `save(conn, card, now) -> QueryResult<bool>`, one
  statement:

  ```sql
  INSERT INTO cards (...) VALUES (... the new draft ...)
  ON CONFLICT (id) DO UPDATE SET data = excluded.data
  WHERE cards.source_id = excluded.source_id AND cards.type = excluded.type
  ```

  written with Diesel's `.on_conflict(cards::id).do_update().set(cards::data.eq(excluded(cards::data)))
  .filter(cards::source_id.eq(excluded(cards::source_id)).and(cards::type_.eq(excluded(cards::type_))))`.
  It returns whether a row was inserted or updated (`execute` = 1); 0 means the id is taken by a
  card of another source or type, which the statement left alone. Reason: one atomic statement
  decides add, update or refuse by the primary key, with no read-then-write race and no
  transaction; `new_draft` and `card_data` stay as they are, so the updated content is "exactly the
  content built from the entry, as for a new card", and optional fields the entry leaves out
  disappear with the old `data`.
- `make_ready`, `list`, `count_ready` and the study routes are unchanged.

### Client

- No change in behavior: a refused entry is a failed request and is already counted as failed; an
  updated card answers like an added one and counts as imported. Only the doc comment of
  `useImportCards` changes to say that ids the source already has are updated.

### Authentication and the test pod

- No new role or route: importing stays `createDeck`. No external service, so no mock.
- `test/db.ts`:
  - `CardRow` gains `sourcePageNumber` (default 0) and `type` (default `"SIMPLE"`) and `data`; when
    `data` is given it is stored as is and `frontText`/`backText` become optional, so a vocabulary
    card is arranged as `{ type: "VOCABULARY", data: { word: "gehen", translation: { en: "to go" },
    examples: [] } }`.
  - `getCard` also returns `sourcePageNumber` and `flagged`.
  - New `createReviewLog({ cardId, rating, review, state, due, stability, difficulty, elapsedDays,
    scheduledDays, learningSteps? })` inserts one `review_logs` row.

  Reason: the scenarios arrange cards with a page, of another type and with gradings, which only
  the database can set up.

## Scenario coverage

UI tests in Playwright Test (`test/tests/json-card-import.ui.test.ts`), API tests in Vitest
(`test/tests/json-card-import.api.test.ts`), as the `testing` skill prescribes. "Existing" tests
already prove the scenario and stay green.

| Scenario | Test (file - title) | Type |
| --- | --- | --- |
| **Importing cards as drafts** (modified) | | |
| An imported card is new and never studied | `json-card-import.ui.test.ts` - "an imported card is new and never studied" (existing) | ui |
| Creating and importing a speech source | `json-card-import.ui.test.ts` - "creates a speech source and imports a speech card" (existing) | ui |
| Creating and importing a grammar source | `json-card-import.ui.test.ts` - "creates a grammar source and imports a grammar card" (existing) | ui |
| Creating and importing a vocabulary source | `json-card-import.ui.test.ts` - "creates a vocabulary source and imports a vocabulary card" (existing) | ui |
| **Re-importing a card of the same source and type** | | |
| Re-importing updates existing cards with matching ids | `json-card-import.ui.test.ts` - "re-importing updates existing cards with matching ids" | ui |
| Re-importing keeps the schedule and the gradings | `json-card-import.ui.test.ts` - "re-importing keeps the schedule and the gradings" | ui |
| A re-imported draft stays a draft | `json-card-import.ui.test.ts` - "a re-imported draft stays a draft" | ui |
| **Learning history survives a re-import** | | |
| A ready card stays ready with its progress | `json-card-import.ui.test.ts` - "a ready card stays ready with its progress" | ui |
| **An id used by another source** | | |
| Re-importing does not touch cards belonging to another source | `json-card-import.ui.test.ts` - "re-importing does not touch cards belonging to another source" | ui |
| **An id used by another card type** | | |
| Re-importing rejects an id already used by a different card type | `json-card-import.ui.test.ts` - "re-importing rejects an id already used by a different card type" | ui |
| **Card types a source holds** | | |
| Card creation rejects a card type not allowed by the source | `json-card-import.api.test.ts` - "refuses a card of a card type the source does not hold" | api |

How the tests arrange and assert:

- Sources with `createSource({ id, name, languageLevel: "A1", cardTypes })` (`"SIMPLE"` by default,
  `"VOCABULARY"` for wortschatz and goethe-a1). Cards with `createCard`, e.g. ckad-upsert-pod with
  `sourcePageNumber: 5`, `readiness: "READY"`, `state: "REVIEW"`, `reps: 3`, `stability: 10`,
  `difficulty: 5`, `lastReview: now`, `due: now + 10 days`, topic "Pods". Gradings of ckad-keep-pod
  with four `createReviewLog` calls before the import.
- The import goes through the dialog (`openImportDialog`, "Cards JSON", the import button); the
  vocabulary scenario chooses "Vocabulary" (the source's only type, chosen from the start).
- Notifications by their text as in the existing tests.
- Stored cards with `getCard` through `expect.poll`: `data` compared with `toEqual` (so a dropped
  topic or category is proven absent), and `readiness`, `state`, `reps`, `lapses`, `stability`,
  `difficulty`, `lastReview`, `due` and `sourcePageNumber` compared with the arranged values. The
  gradings: `getReviewLogs(id)` read before the import equals the one read after it, with length 4.
- "The source has exactly N cards" with `cardIds(source)`; "still belongs to ckad-owner" with
  `getCard(...).sourceId`; "is still a vocabulary card ... and has no front text" with `type`
  `"VOCABULARY"` and `data` equal to the arranged vocabulary data. "1 cards in this source" on the
  JSON page as in the existing tests.
- The API scenario posts `{ sourceId: "goethe-a1", type: "GRAMMAR", id: "rejected-grammar-card",
  sentence: "Ich gehe nach Hause." }` signed in with `getAccessToken()` from the app's own site
  (the file's `addCard`), expects 400 `{ error: "Bad request" }` and `getCard("rejected-grammar-card")`
  `undefined`.
- Guard tests in `json-card-import.api.test.ts` for rules no scenario states through a status:
  - "refuses a card without a card type" (no `type` → 400, no card);
  - "refuses a card type the source does not hold even for an existing id" (a simple card
    `goethe-a1-haus` arranged in goethe-a1, a simple-card request for that id → 400, the card's
    data unchanged);
  - "refuses a card whose id is taken" becomes "refuses an id another source's card has"
    (409 `{ error: "A card with this id already exists" }`, the other card unchanged);
  - new "updates a card the source already has" (201 `{ id }`, `data` replaced, readiness kept).

## Risks / Trade-offs

- [A re-import cannot remove a card or change its type] → the spec asks only for updates and
  refusals; removing cards is not part of the import.
- [201 Created for an update] → the same answer `POST /api/sources` gives for its add-or-replace;
  telling them apart would cost a second query and no caller needs it.

## Migration Plan

No schema change; nothing to migrate.

## Open questions

- "From page 9" in "Card creation rejects a card type not allowed by the source": the card route
  takes no page (imported cards have none), so the request carries no page; the refusal does not
  depend on it.
- "The vocabulary card ... for the German verb "gehen" ... with no forms": the stored vocabulary
  content has no part of speech or forms, so it is arranged as the word "gehen" with the English
  translation "to go" and no examples.
- Answer to an update: 201 `{id}` like an addition (see Decisions).
- An id taken by another source or type: 409 with the existing message; the dialog only counts it
  as failed.
- A source that no longer exists: 404 as today, checked together with the card type.
