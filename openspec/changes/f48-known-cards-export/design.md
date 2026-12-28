# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Tokens.** `server/src/api_tokens/` generates them and stores each with its scope, encrypted by
  `TokenCipher` with a random nonce. Nothing decrypts or accepts one yet. The scope
  `KNOWN_CARDS_EXPORT` exists.
- **The `auth` skill** fixes the route `GET /api/known-cards`: it verifies the token in its own
  extractor, its exact path is exempt from the CSRF layer, and the gateway lets it through as an
  exclusion.
- **Words.** `known_words::store::words` returns every known word. `cards::store::words_in_groups`
  returns the German words of the vocabulary cards in some groups, of every readiness, reading only the
  word. The known lemmas (`server/src/known_lemmas/`) combine both.
- **Repeated query parameters.** `extract::Query` reads a repeated `groupId` into a `Vec`.
- **Test pod.** Traefik sends all of `/api` to the server and adds no sign-in, so a plain `fetch` from a
  test arrives as a tool's request does in production.

## Goals / Non-Goals

**Goals:** one place that decides whether an API token is accepted; an export module that holds only
the route and the form of a word.

**Non-Goals:** accepting dictionary tokens (F63), recording when a token was last used, limiting the
request rate, paging or caching the answer, any change to the client.

## Decisions

### Data model

- **No migration.** The change only reads `api_tokens`, `known_words`, `cards` and `sources` as
  `schema.sql` defines them.

### API

| Request | Answer |
| --- | --- |
| `GET /api/known-cards` with `Authorization: Bearer <export token>` | 200 `{ "words": ["apfel", "haus"] }` |
| the same with `?groupId=group-a&groupId=group-b` | 200, with only the cards of these groups |
| no token, an unknown or deleted one, or any other credentials | 401 `{ "error": "Unauthorized" }` with `WWW-Authenticate: Bearer` |
| a token of another scope | 403 `{ "error": "Forbidden" }` |

### Accepting a token

- **`TokenCipher::matches(&self, encrypted_token: &str, token: &str) -> bool`** in
  `api_tokens/cipher.rs` decrypts the stored value and compares it with the token in constant time.
  Reason: callers never handle a decrypted token. The comparison uses the crate `subtle`, which is
  already in `Cargo.lock` and becomes a direct dependency.
- **A stored value that cannot be decrypted matches nothing** and is no error. Reason: one unreadable
  entry, for example from before the encryption key changed, must not lock out the other tokens.
- **`api_tokens::store::credentials(conn)`** returns the scope and encrypted token of every token. All
  are read, because the random nonce rules out a lookup by value and a token of another scope must be
  told apart from an unknown one. A learner has a handful of tokens.
- **The extractor `KnownCardsExportToken`** lives in the new `api_tokens/access.rs`. Like the role
  extractors in `auth.rs`, it is a unit struct whose `from_request_parts` calls one function,
  `require_scope(parts, state, Scope::KnownCardsExport)`: no bearer token or no match is
  `Unauthorized`, a match with another scope is `Forbidden`. Reason: the handler names what it needs
  among its arguments, as every other handler does.
- **The bearer header is read by `auth::bearer_token`**, taken out of `auth::require_role`, which then
  calls it too. Reason: both need the same rule, that a missing, empty or non-bearer header is
  `Unauthorized`.
- **The extractor borrows its own connection** from the pool and gives it back before the handler's
  `DbConn` takes one. Reason: the tokens are in the database, so this check cannot do without. Holding
  one connection while waiting for a second could block the pool. Without a bearer token none is taken.
- **A learner's access token is refused without extra code**: it matches no stored token.

### The export

- **Module `server/src/known_cards_export/mod.rs`** with the route, the handler and the form of a word.
  It has no `store.rs`; each query stays with the feature that owns the table, as for the known lemmas.
- **Handler arguments in order**: `KnownCardsExportToken`, `DbConn`, `extract::Query`. Reason: a refused
  request learns nothing about its other parts.
- **Groups**: `group_id: Vec<String>` with `#[serde(default)]`; empty identifiers are dropped. With none
  left the handler calls the new `cards::store::words(conn)`, otherwise `words_in_groups`. Reason: two
  short queries with plain names. Alternative: one query where an empty list means "all", rejected
  because the known lemmas could then get every card by mistake.
- **`fn exported(words: impl IntoIterator<Item = String>) -> BTreeSet<String>`** trims and lowercases
  each word and drops empty ones. Reason: the set lists each word once and in code point order, which is
  the order the spec asks for, whatever collation the database has. It serializes as a JSON array.
- **`known_lemmas::lemma` is not reused.** Reason: lemmas lose their article and gain variants; exported
  words keep what they have. Only the lowercasing looks alike.

### Request without a sign-in

- **`known_cards_export::PATH`** (`"/known-cards"`) is used by the route and by
  `.allowing([known_cards_export::PATH])` on the `SecFetchLayer` in `lib.rs`. Reason: the exemption can
  then never name another path than the route. The layer sits inside the router nested at `/api`, so it
  sees the path without that prefix. The comment above the layer gets the exemption and its reason: the
  token is sent explicitly, never by a browser on its own, so there is no request to forge.

### Screens, components and external services

- None. The API Tokens page already offers the export token, and no new system is called, so the pod
  needs no mock.

### Hosting

- **The platform (p07, `learn_language.tf`) must list `GET /api/known-cards` in `excluded_routes`**, as
  the `auth` skill says. Without it the gateway answers 401 itself. That repository is the owner's; the
  plan's pull request names it. It should ship once every task here is merged.
- `token-encryption-key` is already read at startup, so no new secret is needed.

### Tests

- Most scenarios are `api` tests in the new `test/tests/known-cards-export.api.test.ts`, because no
  screen shows the export. The two where the learner acts on a page are `ui` tests in the new
  `known-cards-export.ui.test.ts`; there the tool's requests are sent from Node with `fetch`, not from
  the page.
- `test/known-cards.ts` holds `requestKnownCards({ token?, query? })`, used by both files. It sends to
  `pod.baseUrl` with nothing but the `Authorization` header, so every test also proves that no Fetch
  Metadata is needed.
- `createApiToken` in `test/db.ts` gets an optional `token`, which it stores encrypted with the test
  pod's key, the counterpart of `decryptApiToken`. Without it the placeholder stays.
- No unit test: the form of a word is two standard library calls, and the scenarios cover it.

## Scenario coverage

`api` is `test/tests/known-cards-export.api.test.ts`, `ui` is `test/tests/known-cards-export.ui.test.ts`.

| Scenario | File | Test title |
| --- | --- | --- |
| Without a group, words from all sources and the known words | api | "exports the known words and the cards of all sources" |
| Every readiness counts | api | "counts cards of every readiness" |
| Cards without a German word add nothing | api | "leaves out cards without a German word" |
| The export follows later changes | ui | "the export follows a word deleted on the Known Words page" |
| The words of one group plus the known words | api | "exports one group's cards and the known words" |
| Several groups | api | "combines several groups" |
| Cards of another group are left out | api | "leaves out cards of another group" |
| An unknown group gives only the known words | api | "gives only the known words for an unknown group" |
| An unknown group beside an existing one | api | "ignores an unknown group beside an existing one" |
| Lowercase without surrounding spaces, with the article | api | "gives words in lowercase without surrounding spaces and with their article" |
| A word that is both known and on a card | api | "lists a word that is known and on a card once" |
| The same word on cards of two sources | api | "lists a word on cards of two sources once" |
| Umlauts come after z | api | "lists umlauts after z" |
| Nothing to export yet | api | "answers an empty list when there are no words" |
| A long list comes in one answer | api | "answers 1500 words at once" |
| The export of two groups | api | "answers the export of two groups as JSON" |
| An empty group counts as none | api | "counts an empty group as none" |
| A missing token is refused | api | "refuses a request without a token" |
| A dictionary token is forbidden | api | "forbids a dictionary token" |
| Unknown tokens and other credentials are refused | api | "refuses unknown tokens and other credentials" |
| A learner's sign-in does not replace the token | api | "refuses a learner's sign-in" |
| Only a token of the right purpose is accepted (`api-tokens`) | api | "accepts only an export token" |
| Deleting a token revokes it at once (`api-tokens`) | ui | "refuses a token as soon as it is deleted" |
| An old token is still accepted (`api-tokens`) | api | "accepts a token created two years ago" |

One more `api` test covers a decision above: "accepts a token beside one that cannot be decrypted".

## Risks / Trade-offs

- [The route is public, and each request with a bearer token reads all tokens] → they are a handful of
  short rows, and 384 random bits cannot be guessed. Nothing measured asks for a rate limit.
- [The known words and the cards are read by two queries, so a change between them can show in only one]
  → the next export is right, and nothing is stored from it.
- [`token-encryption-key` changes, and existing tokens are refused with 401] → the learner generates new
  ones on the API Tokens page.

## Open questions

- **An empty `groupId` beside a filled one** is ignored; only the filled ones count.
- **Unknown query parameters** are ignored, as on the other routes.
- **Two encodings of the same umlaut** count as two words, because the spec gives a word as it is kept
  apart from case and surrounding whitespace.
- **Whitespace inside a word** stays as it is, for the same reason.
- **A vocabulary card without any German word** adds nothing, like one with a blank word.
