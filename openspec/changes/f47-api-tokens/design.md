# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** `schema.sql` defines `api_tokens` (`id`, `name`, `encrypted_token`, `created_at`,
  `scope`, all required). No change has created it yet, and no other table refers to it.
- **The `auth` skill** fixes how tokens work: random, encrypted with the vault secret
  `token-encryption-key`, one scope each (`DICTIONARY` or `KNOWN_CARDS_EXPORT`), managed by learners
  with the `createDeck` role.
- **The closest features** are `learning_partners` and `known_words`: a server module with list, add
  and delete, a client folder with `api.ts` and one page, placeholder rows, an empty state, the shared
  `ConfirmationDialog`, and a delete that succeeds for something already gone.
- **Files.** `fetchFile` in `client/src/lib/api.ts` returns an answer as a `Blob`, and `saveFile`
  downloads it. The struggled cards export uses both.
- **Failures.** The query client reports every failed query and mutation as "An error occurred."
  followed by the server's reason.

## Goals / Non-Goals

**Goals:** tokens stored so that a later interface can recognise them, and given out in exactly one
answer.

**Non-Goals:** checking a token. Nothing accepts one yet, so the extractor that does, its decryption
and its exemption from the CSRF layer come with F48, the first interface that needs them.

## Decisions

### Data model

- **One migration, `create_api_tokens`**: `CREATE TABLE IF NOT EXISTS api_tokens` with the columns and
  the constraint of `schema.sql`, verbatim; `schema.rs` is regenerated. Reason: the first change that
  uses a table creates it.
- **`created_at` holds UTC**, set by the server from `Utc::now().naive_utc()`. Reason: the other times
  the server stores are UTC too.

### The token

- **48 random bytes** from `rand::random` (a cryptographically secure generator) **as unpadded
  URL-safe Base64**. Reason: that gives exactly the 64 characters the spec asks for, from exactly its
  alphabet, with 384 bits of randomness.
- **Stored encrypted with AES-256-GCM**, as standard Base64 of a random 12-byte nonce followed by the
  ciphertext with its tag: 124 characters, within the column's 255. Reason: the `auth` skill asks for
  encryption, and the crate `aes-gcm` is maintained and pure Rust. Alternative: storing a hash,
  rejected because the skill and the column define an encrypted token.
- **The key is the SHA-256 of the secret's text.** Reason: AES-256 needs exactly 32 bytes, and this
  works for a random secret of any length and encoding, so the server need not assume one.
- **`TokenCipher`** in `server/src/api_tokens/cipher.rs` hides all of that behind `new(secret: &str)`
  and `encrypt(&self, token: &str)`. It is a field of `AppState`, so the handler extracts
  `State<TokenCipher>`. No unit test: it only wires crates together, and a `ui` test decrypts a stored
  token (see Tests).
- **How a later interface recognises a token**: it decrypts the stored tokens and compares each with
  the one it got, in constant time. A random nonce rules out a lookup by value, and a learner has a
  handful of tokens.

### Configuration

- **`Config` gets `token_encryption_key`**, read from the Key Vault secret `token-encryption-key` or
  from `TOKEN_ENCRYPTION_KEY`; a missing value stops the server like every other setting.
  `test/test-pod.yaml` sets a fixed value. `scripts/deploy.sh` stays as it is, because the server reads
  the vault itself.
- **New direct dependencies**: `aes-gcm`, `base64` and `sha2`. The last two are already in
  `Cargo.lock` through other crates.

### Server

- **Module `server/src/api_tokens/`** with `mod.rs` (routes, handlers, `TokenName`, `Scope`),
  `store.rs` (queries) and `cipher.rs`, merged into the `/api` router. Reason: a feature is a folder.
- **API.** Every route takes `CreateDeck`, before `DbConn`. The doc comment of `CreateDeck` names the
  API tokens next to the known words, as something it is needed for even to list.

  | Route | Request | Answer |
  | --- | --- | --- |
  | `GET /api/api-tokens` | | 200 `[{ "id": 1, "name": "Kindle", "scope": "DICTIONARY", "createdAt": "2026-03-05T13:30:00Z" }]`, oldest first |
  | `POST /api/api-tokens` | `{ "name": "Kindle", "scope": "DICTIONARY" }` | 201 with the token as `text/plain`, nothing else; 400 for an invalid name or scope |
  | `DELETE /api/api-tokens/{id}` | | 204, also when the token is gone |

- **Generating answers the token itself, as text.** Reason: the body is the file, so the client saves
  it without reading it. Alternative: JSON with the token and the new entry, rejected because the
  client would have to take the token out and build the file.
- **`TokenName`** is parsed with `try_from`, like `PartnerName`: trimmed, then 1 to 255 characters.
  **`Scope`** is an enum whose serde names are the stored strings, so a missing or unknown one is
  refused while the body is read. `deny_unknown_fields` applies too.
- **The list never selects `encrypted_token`.** The row type has only the four columns shown, so the
  answer cannot contain it.
- **Order by `id`**: identifiers only grow, so this is the order of generation even for equal times.
- **An API token is no sign-in without further code**: `CreateDeck` and `ReadDecks` accept only a
  signed access token and answer 401 to anything else.

### Client

- **`client/src/api-tokens/api.ts`** holds the type `ApiToken`, the list `purposes` and the hooks
  `useApiTokens`, `useGenerateApiToken` and `useDeleteApiToken`, with the query key `["api-tokens"]`.
  `purposes` is one array of `{ value, label, fileName }`:

  | value | label | fileName |
  | --- | --- | --- |
  | `DICTIONARY` | Dictionary (e-book reader) | `ai-dictionary.token` |
  | `KNOWN_CARDS_EXPORT` | Known cards export | `known-cards-export.token` |

  Reason: the choice, the list and the download each need a part of it.
- **The mutation function saves the file and returns nothing.** Reasons: the download happens even when
  the learner leaves the page before the answer arrives, which matters because there is no second
  chance; and the token does not stay in TanStack Query's mutation cache. `onSuccess` returns the
  invalidation, so the button stays disabled until the new entry is shown.
- **`client/src/api-tokens/ApiTokensPage.tsx`**, in `settingsPages` between "Source Groups" and "Daily
  Sessions" as `/settings/api-tokens`, "API Tokens". Its structure follows `LearningPartnersPage`:
  title, `h1`, description, form, list, dialog.
- **Form**: an `Input` labelled "Token name" with `maxLength={255}`, the shared `Select` labelled
  "Purpose", whose value is `null` at first and which then shows "Choose a purpose", and a submit
  button "Generate" with `aria-label` "Generate token". One `canGenerate` (trimmed name, a purpose, not
  pending) disables the button and guards the submit handler, which Enter also reaches. Both fields are
  read-only while pending, so nothing entered meanwhile is lost when success empties them; a failure
  leaves them alone. The fields are stacked on a phone and in one row from `sm`.
- **List**: a `ul` named "API tokens" with `max-h-[50svh] overflow-y-auto`. Reason: with the header, the
  description and the form above it, the whole page then stays below a screen 900 pixels high. Each
  entry has the name, below it "<purpose> · <time>", and at its end an icon button "Delete <name>".
- **Time**: one `Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "medium" })`, which
  uses the browser's time zone. The locale is fixed because the spec fixes the form.
- **Loading**: a `ul` named "Loading API tokens" with `aria-busy` and three placeholder rows. A failed
  load shows neither a list nor the empty state, as on the other settings pages.
- **Deleting** uses `ConfirmationDialog` with the text Delete API token "<name>"? and invalidates the
  list in `onSettled`. The mutation lives in the page, because the dialog closes before it finishes.

### External services

- None. The test pod needs no new mock.

### Tests

- `test/db.ts` gets:
  - `createApiToken({ name, scope, createdAt? })`, which stores a fixed placeholder as the encrypted
    token, since nothing reads it;
  - `apiTokens()`, which returns `{ name, scope, createdAt, encryptedToken }` in order of `id`, with
    `createdAt` read as UTC;
  - `decryptApiToken(encrypted)`, which uses Node's `crypto` and the key from `test-pod.yaml`.
- "Nothing stored contains the token in readable form" checks that the stored value contains neither the
  token nor its Base64 form. The same test checks that it decrypts to the downloaded token. Reason:
  until F48 nothing else would notice a stored value that no interface could ever recognise.
- "Created just now" compares `createdAt` with the times before and after the click.
- Slow and failing requests are arranged with `page.route`, and downloads are read with
  `page.waitForEvent("download")`, as in the existing tests.
- "Visible" in the long list is checked with `toBeInViewport`, and "the page has not scrolled" with
  `window.scrollY`.
- Two existing tests list every settings link and gain "API Tokens": "the settings navigation links to
  Source Groups between Learning Partners and Daily Sessions" in `settings.ui.test.ts` and "the settings
  lead to Daily Sessions, which survives a reload" in `daily-sessions.ui.test.ts`.

## Scenario coverage

All are `ui` tests in the new `test/tests/api-tokens.ui.test.ts` unless another file is named.

| Scenario | Test title |
| --- | --- |
| Opening API Tokens from the settings | `settings.ui.test.ts`: "the settings navigation links to API Tokens between Source Groups and Daily Sessions" |
| Opening the API Tokens page by its address | "opening the API Tokens page by its address shows its title and heading" |
| API Tokens fits a phone screen | `settings.ui.test.ts`: "the API Tokens page fits a phone screen" |
| The page explains what tokens are for | "the page explains what tokens are for" |
| Placeholder rows while loading | "three placeholder rows stand in while the tokens load" |
| The empty state is shown without tokens | "shows the empty state without tokens" |
| The form offers a name and two purposes | "the form offers a name and two purposes" |
| Generating a dictionary token | "generates a dictionary token" |
| Generating an export token with Enter trims the name | "Enter generates an export token with the trimmed name" |
| Two tokens with the same name | "two tokens can have the same name" |
| Token generation requires an explicitly selected purpose | "Generate token is enabled only with a purpose" |
| Token generation requires a name | "Generate token is enabled only with a name" |
| Enter without a purpose generates nothing | "Enter without a purpose generates nothing" |
| No second token while one is being generated | "Enter generates no second token while one is being generated" |
| Invalid tokens are refused | `api-tokens.api.test.ts`: "refuses invalid tokens" (api: the page never sends them) |
| The file holds only the token | "the downloaded file holds only the token" |
| The token cannot be seen again | "a generated token cannot be seen again" |
| Trying again after a failure | "a failed generation keeps the entries for another try" |
| Tokens are listed with purpose and creation time | "lists the tokens with their purpose and creation time" |
| A long list scrolls inside its own part | "a long list scrolls inside its own part" |
| Deleting the only token | "deletes the only token after confirmation" |
| Only the chosen token is deleted | "deletes only the chosen token" |
| Answering No or pressing Escape keeps the token | "answering No or pressing Escape keeps the token" |
| A token deleted in another tab | "deleting a token that another tab already deleted shows no error" |
| Only a token of the right purpose is accepted | Not in this change: the spec assigns it to the first interface that accepts tokens. F48 adds "accepts only an export token" to its `known-cards-export.api.test.ts` |
| Deleting a token revokes it at once | Not in this change, for the same reason. F48 adds "refuses a token as soon as it is deleted" to its `known-cards-export.ui.test.ts` |
| A token does not sign in to the app | `api-tokens.api.test.ts`: "refuses an API token as a sign-in" (api: the server's own check) |
| API tokens require permission to create decks | `api-tokens.api.test.ts`: "refuses learners without permission to create decks" (api: the server's own check) |

## Risks / Trade-offs

- [The answer to generating a token is lost on its way, so an entry exists without its file] → the
  learner sees the entry after a reload, deletes it and generates another.
- [`token-encryption-key` changes, and no stored token can be recognised any more] → the learner
  deletes the tokens and generates new ones; nothing else depends on the key.
- [The server does not start without `token-encryption-key`] → the secret must be in the app's Key
  Vault before this version is deployed. The `auth` skill lists it among the vault's secrets.

## Open questions

- **What "Purpose" shows while nothing is chosen** is left open: "Choose a purpose".
- **The reason shown when a token is refused as invalid** is the general "Bad request", as for learning
  partners, because the page never sends such a token.
- **Leaving the page while a token is being generated** still downloads the file, since the token was
  created and is given out only once.
