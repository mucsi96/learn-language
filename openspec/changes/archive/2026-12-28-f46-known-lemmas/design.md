# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Data.** Known words are in `known_words.word`. A vocabulary card's German word is
  `cards.data ->> 'word'`, its type `cards.type`, and a source's group `sources.group_id`. All of these
  tables exist.
- **Routing.** `app()` in `server/src/lib.rs` nests the feature routers under `/api`, behind the CSRF
  layer. Only `/healthz` is outside it. The `auth` skill reserves `/internal/*` for routes that are
  served without sign-in inside the cluster.
- **Card types.** `sources::CardType` declares the four types in the order they are offered, with the
  exact names the interface uses.
- **Test pod.** Traefik sends only `/api` to the server, as the gateway does, so the suite cannot reach
  `/internal` yet.

## Goals / Non-Goals

**Goals:** one server module that answers both addresses; the rules that turn a word into lemmas in one
pure function.

**Non-Goals:** the export of known words (F48), any change to the client, caching or paging the answers.

## Decisions

### Data model

- **No migration.** The change only reads `known_words`, `cards`, `sources` and `source_groups` as
  `schema.sql` defines them.

### API

| Route | Answer |
| --- | --- |
| `GET /internal/known-lemmas?groupId=german&groupId=swiss&cardType=VOCABULARY` | 200 `{ "lemmas": ["baum", "gehen", "haus"] }`; 400 `{ "error": "..." }` without a non-empty `groupId`, or when `cardType` is missing or unknown |
| `GET /internal/word-sources` | 200 `{ "sourceGroups": [{ "id": "german", "name": "German" }], "cardTypes": ["VOCABULARY", "SPEECH", "GRAMMAR", "SIMPLE"] }` |

- **Both routes are merged next to `/healthz`, outside the `/api` router**, and take no role extractor.
  Reason: the callers have no session and send no Fetch Metadata. Under `/api` nothing matches these
  addresses, so the router answers 404 by itself and no code is needed for it.

### Server

- **Module `server/src/known_lemmas/`**: `mod.rs` holds the routes and handlers, `lemma.rs` the pure
  rules. It has no `store.rs`; each query lives with the feature that owns the table:
  - `known_words::store::words(conn)` returns every known word;
  - `cards::store::words_in_groups(conn, group_ids)` returns the words of the vocabulary cards whose
    source has one of the groups: `cards` joined with `sources`, `group_id.eq_any(...)`, selecting only
    `data.retrieve_as_text("word")`, without cards that have no word. Reason: the card content can be
    large, and only the word is needed;
  - `source_groups::store::list(conn)` returns the groups. `SourceGroup` already serializes to `id` and
    `name`.

  The `store` modules of `known_words` and `source_groups` become `pub(crate)`.
- **The handler of the known lemmas** collects the known words, adds the card words only for
  `CardType::Vocabulary`, and passes both to
  `fn lemmas(words: impl IntoIterator<Item = String>) -> BTreeSet<String>`. Reason: the set gives
  "listed once" and "in order" at once, because Rust compares strings by code point, whatever collation
  the database has. It serializes as a JSON array.
- **The rules in `lemma.rs`**, applied to each word in this order:
  1. NFKC with the `unicode-normalization` crate, which `identifier.rs` already uses, then
     `to_lowercase()`. Normalizing first lets compatibility capitals become lowercase too.
  2. `split_whitespace()` joined with single spaces.
  3. One leading "der ", "die " or "das " is removed. Matching the space after it is enough to know that
     another word follows, since the text is trimmed by then.
  4. "all-" gives its seven forms; a word starting with "(sich) " gives three; any other gives itself. An
     empty word gives nothing.
- **Query parameters**: `struct KnownLemmasQuery { #[serde(default)] group_id: Vec<String>, card_type:
  CardType }`. `CardType` already deserializes from exactly the four names. Empty group identifiers are
  dropped, and without any left the handler answers
  `AppError::Invalid("At least one source group is needed")`.
- **`extract::Query` wraps `axum_extra::extract::Query`** (feature `query` of the `axum-extra` crate the
  server already has) instead of `axum::extract::Query`, and `error.rs` converts its `QueryRejection`.
  Reason: axum's own extractor cannot collect a repeated parameter into a list. The existing routes keep
  their behavior: their parameters are all required single values, and an empty string is still accepted,
  while a missing or repeated value is still a bad request. Alternatives: a second query extractor,
  rejected because every route would have to choose; reading pairs by hand, rejected because it repeats
  what the crate does.
- **`CardType::ALL`**, a constant array in the declared order, is used by the word sources and by
  `CardType::parse`, which lists the four types itself today. `CardType` also derives `Serialize`.
- **Order of the groups**: `source_groups::store::list` orders by `name COLLATE "de-x-icu"`. Reason: the
  Source Groups page sorts with `Intl.Collator("de")`, and PostgreSQL's built-in German ICU collation
  follows the same rules: case does not separate names, and "Ü" stands next to "U". On the test pod's
  PostgreSQL image, both ordered a sample with capitals, umlauts, spaces and hyphens the same way. Names
  are unique, so the order is always defined. `GET /api/source-groups` uses the same query and becomes
  sorted too. The client keeps `byName`, which it also needs for the sections of the Sources page.
  Alternative: a collation crate, rejected because the database already has one.

### Screens and components

- None. Nothing changes in the client.

### External services

- Film Tracker calls this product and is never called by it, so the pod needs no mock.
- **The test pod publishes the server's port 8080** on a host port Podman picks, as it does for
  PostgreSQL: a `containerPort` in `test/test-pod.yaml`, a `--publish` and `SERVER_URL` in
  `scripts/pod_up.sh`, and `pod.serverUrl` in `test/pod.ts`. Reason: the tests then stand where an app in
  the cluster stands, next to the gateway instead of behind it. Alternative: a Traefik route for
  `/internal`, rejected because the pod would then offer publicly what production must not.
- The `testing` skill and the comment in `test/test-pod.yaml` call Traefik the only entry point. Both get
  the exception: `pod.serverUrl` is only for `/internal` routes.

### Hosting

- The platform's gateway forwards only `/api` to the server, and the `auth` skill keeps everything else
  inside the cluster. No gateway exclusion and no other platform change is needed; in particular
  `/internal` must never be added to the excluded routes.

### Tests

- All scenarios are `api` tests, because no screen shows these answers. They are in the new
  `test/tests/known-lemmas.api.test.ts`. Requests to `pod.serverUrl` carry no headers at all; the two
  requests under `/api` go to `pod.baseUrl` with a valid token and same-origin Fetch Metadata.
- Data is arranged with the existing `createKnownWords`, `createSourceGroup`, `createSource`,
  `createCard` and `createVocabularyCard`. The two encodings of "Ü" are written as escapes
  (`"U\u0308"`, `"\u00fc"`), so that an editor cannot change them.
- `lemma.rs` gets one table-driven unit test, only for edges no scenario names: an article alone, two
  articles in a row, "(sich)" alone, a non-breaking space, and a blank word.

## Scenario coverage

All are in `test/tests/known-lemmas.api.test.ts`.

| Scenario | Test title |
| --- | --- |
| Lists known words and the group's cards of the type in any state | "lists the known words and the group's vocabulary cards" |
| Every readiness counts | "counts cards of every readiness" |
| Ignores cards outside the groups and cards of other types | "ignores cards of other groups, of no group and of other types" |
| Combines several groups | "combines several groups" |
| A card type without German words gives only the known words | "gives only the known words for speech, grammar and simple cards" |
| An unknown group gives only the known words | "gives only the known words for an unknown group" |
| Nothing known yet | "gives an empty list when nothing is known" |
| Articles, upper case and spaces | "drops the definite article, upper case and extra spaces" |
| An umlaut typed as a letter and a separate accent | "gives one lemma for both encodings of an umlaut" |
| Reflexive verbs | "gives the variants of a reflexive verb" |
| The forms of all- | "gives the forms of all-" |
| Lists a word that is both known and on a card once | "lists a word that is known and on a card once" |
| Umlauts come after z | "lists umlauts after z" |
| The known lemmas of two groups | "answers the known lemmas of two groups as JSON" |
| Rejects a request without a group or a card type | "refuses a request without a group or a card type" |
| Rejects an unknown card type | "refuses an unknown card type" |
| Lists the source groups by name and the card types | "lists the source groups by name and the card types" |
| No source groups yet | "lists the card types without source groups" |
| No sign-in inside the cluster | "answers inside the cluster without sign-in" |
| Known lemmas are not served under the public path | "does not serve the known lemmas under /api" |
| Word sources are not served under the public path | "does not serve the word sources under /api" |

## Risks / Trade-offs

- [Any app in the cluster can read the known words and group names] → accepted in the proposal. The
  answers hold no identity, and the routes only read.
- [`de-x-icu` exists only where PostgreSQL is built with ICU] → the official images are. Without it the
  query fails, and the test of the group order shows it.
- [Every request reads all known words and the groups' card words] → these are thousands of short
  strings, and nothing measured asks for a cache.

## Open questions

- **An empty `groupId` next to a filled one** is ignored; only a request with nothing but empty ones is
  refused.
- **A `cardType` given twice** is refused with 400, like any other value than one of the four.
- **"(sich)" written without a space after it**, as in "(sich)freuen", counts as an ordinary word.
- **An article before a special word**: the article is dropped first, so "die all-" gives the forms of
  "all-".
- **A vocabulary card without a German word**, or with a blank one, gives no lemma.
- **Unknown query parameters** are ignored, as on the other routes.
