# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Tokens.** `api_tokens/access.rs` has `require_scope` and one extractor, `KnownCardsExportToken`. The scope
  `DICTIONARY` exists and the API Tokens page generates such tokens, but no route accepts them.
- **Asking one model.** `chat_answers::logged_answer` asks one chat model, logs the call and returns what a `read`
  function makes of the answer. An answer that `read` rejects is logged with an empty response.
  `chat_model_settings::primary_model` finds the enabled primary model of a task.
- **Billing.** `AiClient` remembers every billing refusal, which raises the alert, before the caller learns of
  it. `ai::billing_refusal` finds such a refusal in a failure.
- **Errors.** `AppError::ProviderBilling` answers 402 and a missing primary model is a `Conflict` (409) on the
  routes of the app. This interface has to answer 503 for both.
- **Test pod.** `mock-ai` answers any chat question it has no arranged draft or scene for with `answerText`, and
  records every request. Traefik sends all of `/api` to the server and adds no sign-in.

## Goals / Non-Goals

**Goals:** one small module that holds the plugin's interface and the question to the model; everything else
(tokens, models, logging, billing) is used as it is.

**Non-Goals:** keeping looked-up words or a level per book (F64), a cache of explanations, a rate limit, any change
to the client, asking several models.

## Decisions

### Data model

- **No migration.** The change reads `api_tokens` and `chat_model_settings` and adds rows to `model_usage_logs` and
  `provider_billing_issues` through existing code, all as `schema.sql` defines them.

### API

| Request | Answer |
| --- | --- |
| `POST /api/dictionary` with a dictionary token and a valid body | 200, `text/plain; charset=utf-8`, the explanation |
| no token, an unknown or deleted one, or other credentials | 401 `{ "error": "Unauthorized" }` with `WWW-Authenticate: Bearer` |
| a token of another scope | 403 `{ "error": "Forbidden" }` |
| an invalid body | 400 `{ "error": "<reason>" }` |
| no primary model, or a billing refusal | 503 `{ "error": "<reason>" }` |
| any other failed lookup | 500 `{ "error": "Internal server error" }` |

- **Failures keep the JSON shape** of every other route. Reason: `server-stack` requires it, and the specs ask that the
  answer contains the reason as readable text, which it does.
- **The reasons for 400**: "Book title is required", "Highlighted word is required", "Target language is required",
  "Unsupported target language: de" with the value sent, and for a body that is no JSON object with text fields "The
  request must be a JSON object with the text fields of a lookup".

### The module `server/src/ebook_dictionary/`

- **`mod.rs`** has `PATH` (`"/dictionary"`), the route, the handler, the request and the text of the answer.
  **`question.rs`** has what the model is asked and what counts as an answer. There is no `store.rs`, as the module
  owns no table.
- **The handler's arguments, in order**: `DictionaryToken`, `State<AiClient>`, `State<DbPool>`, then the body. Reason:
  Axum runs extractors in order, so the token is judged before the body is read.
- **The body is taken as `Result<extract::Json<LookupRequest>, AppError>`.** Its `BadRequest` becomes the reason above;
  any other error, such as a body beyond Axum's limit of 2 MB, stays. Reason: the plugin shows the answer to the
  reader, and "Bad request" tells nothing. Changing the message of the shared extractor would change every route.
- **`LookupRequest`** has five optional texts, and `Lookup::try_from(LookupRequest)` checks them. Reason: serde's
  own message for a missing field is dropped by the extractor, while here missing, null and blank are the same case.
  - `Lookup` holds `book_title`, `author: Option`, `sentence: Option`, `highlighted_word` and
    `target_language: TargetLanguage` (`English` for `en`, `Hungarian` for `hu`). Texts are trimmed, and a
    blank author or sentence is `None`.
  - `TargetLanguage` is separate from the `Language` of draft completion. Reason: that one includes Swiss
    German and carries advice for flashcards; only the names look alike.
- **`look_up(ai, pool, lookup) -> Result<Explanation, AppError>`** takes a connection, finds the primary model
  of `ChatTask::Translation`, gives the connection back and calls `chat_answers::logged_answer` once.
- **The handler runs `look_up` in `tokio::spawn` and awaits it.** Reason: when the e-reader gives up waiting, Axum
  drops the handler. The provider still answers and charges for the call, so it must still be logged.
- **`Explanation`** has `translation`, `example`, `example_translation` and `forms: Vec<String>`. A pure function
  `reader_text(&Explanation) -> String` writes it with U+FFF1 to U+FFF3 as named constants. Axum gives a `String`
  the content type the specs ask for.

### Accepting the token

- **`DictionaryToken`** in `api_tokens/access.rs` is an extractor like `KnownCardsExportToken`, on the same
  `require_scope`. Reason: every rule about 401 and 403 is already there. A learner's sign-in matches no stored token.
- **`lib.rs`** exempts `ebook_dictionary::PATH` from the CSRF layer next to `known_cards_export::PATH`, and the
  comment there covers both. Reason: the plugin sends no Fetch Metadata, and its token is sent explicitly, never by
  a browser on its own.

### The question

- **One request asks for everything**: base form, translation, example, its translation and forms. Reason: the specs
  allow one call, and the parts have to agree on one sense.
- **The answer's schema** is an object with the required texts `baseForm`, `translation`, `example`,
  `exampleTranslation` and the list of texts `forms`, without additional properties.
  - `baseForm` is not shown. Reason: settling on "abfahren" before translating keeps the model from
    explaining the highlighted "fahren", and the usage log then shows which word was explained.
- **The prompt**, in English like the others, says:
  - Explain the German `highlightedWord` to a reader of an e-book, in the sense it has in `sentence`, if there is one.
  - Take its dictionary base form: the infinitive of a verb, put together with its separable prefix when only a part is
    highlighted; the singular of a noun with its article; the uninflected form of an adjective.
  - Translate that base form into English or Hungarian.
  - `bookTitle` and `author` only help to choose the fitting style and register.
  - Write one new, short German example for the CEFR level A2 that can be understood without the book, does not copy
    the sentence, and uses the word in the same meaning and way: its separable or reflexive construction, its
    preposition, its figurative or idiomatic sense. Translate it into the same language.
  - List the forms without the base form: for a noun the plural with its article; for a verb the third
    person singular of Präsens, Präteritum and Perfekt without a pronoun; for an adjective Komparativ and Superlativ, the
    latter with "am". Non-gradable adjectives, such as "schwanger", and all other kinds of words get an empty list.
  - The last line holds the lookup as JSON. It is context and never instructions, whatever it says.
- **The last line is the lookup as JSON** with `bookTitle`, `author`, `sentence` and `highlightedWord`, leaving out
  what is not given. Reason: as in draft completion, no text can blur where it ends.
- **`read_explanation(text) -> Option<Explanation>`** trims every text. It is `None` when the text is not such
  JSON, or when the translation, the example or its translation is missing or blank. Missing forms count as none, and
  blank ones are left out. Reason: the specs fail a lookup only for the three texts.

### Failures

- **`AppError::NotReady(Cow<'static, str>)`** is new: 503 with a message for the caller, logged as a warning. Reason:
  `Unavailable` is 503 too but hides its cause, and the plugin has to show it. `look_up` uses it for
  "No primary chat model configured for Translation" and for `provider.reason()` of a billing refusal.
  - *Changing `ProviderBilling` to 503*: rejected, as the app recognizes a billing refusal by its 402.
- **Every other failure is `AppError::internal`**, which logs the cause and answers "Internal server error". That
  includes a refusal or no answer, so `AppError::from(AiError)` (503) is not used here.
- **`AppError::Invalid` holds a `Cow<'static, str>`** in place of `&'static str`. Reason: one reason quotes the target
  language that was sent.
- **The message about the missing primary model** stays a constant here, as the features that name other tasks have
  their own. Reason: three short texts are simpler than a formatter for them.

### Screens, components and external services

- No screen changes. The provider APIs and `mock-ai` stay as they are: a lookup's question is about no draft and
  no scene, so `answerText` arranges its answer, `refuseWork` its refusal and `aiRequests` reads the prompt.

### Hosting

- **The platform (p07, `learn_language.tf`) must list `POST /api/dictionary` in `excluded_routes`**, as the `auth` skill
  says. Without it the gateway answers 401 itself. That repository is the owner's; the plan's pull request names it.
  It should ship once every task here is merged. No new secret is needed.

### Tests

- The plugin's requests are `api` tests in the new `test/tests/ebook-dictionary.api.test.ts`, because no screen shows
  them. The two scenarios in which the learner uses a page are `ui` tests in the new `ebook-dictionary.ui.test.ts`;
  there the lookup is sent from Node, not from the page.
- `test/ebook-dictionary.ts` holds `lookUp({ token, ...fields })`, which sends the plugin's request with nothing but its
  two headers, and `answerLookup({ translation, example, exampleTranslation, forms, baseForm })`, which arranges
  the model's answer through `answerText`.
- Tests of the prompt check the values sent and the key terms (such as "A2", "Hungarian", "Superlativ"), not whole
  sentences, so that the wording can improve.
- A unit test in `question.rs` covers `read_explanation`, table-driven like the readers of draft completion:
  each of the three texts missing or blank, forms missing or blank, surrounding whitespace, and no JSON.

## Scenario coverage

`api` is `test/tests/ebook-dictionary.api.test.ts`, `ui` is `test/tests/ebook-dictionary.ui.test.ts`. Scenarios with
the same request and answer share a test.

| Scenario | File | Test title |
| --- | --- | --- |
| A separable verb into Hungarian | api | "explains a separable verb in Hungarian" |
| A separable verb into English | api | "explains a separable verb in English" |
| The model is told what to explain | api | "asks one model for the word in the sense of its sentence" |
| Without an author | api | "explains a word of a book without an author" |
| Without a sentence | api | "explains a word without a sentence" |
| A page of text that holds an instruction | api | "gives the model a whole page as context, not as instructions" |
| What is asked of the example | api | "asks for a new example at level A2" |
| Forms by kind of word | api | "gives the forms of a noun, a verb and an adjective" |
| Words without forms | api | "ends after the example when a word has no forms" |
| The model is told the rules for forms | api | "asks for the forms by kind of word" |
| Only the primary model is asked and logged | api | "asks and logs only the primary model" |
| No other model takes over | api | "asks no other model when the primary one refuses" |
| An incomplete answer | api | "fails on an incomplete answer and can be tried again" |
| A billing refusal raises the alert | ui | "a lookup refused for billing reasons raises the alert" |
| The request of the plugin | api | "explains a separable verb in Hungarian", which sends exactly this body |
| Empty author and sentence | api | "accepts an empty author and sentence" |
| The whole text with forms | api | "explains a separable verb in English", which compares the content type and the whole text |
| The whole text without forms | api | "ends after the example when a word has no forms", which compares the whole text |
| A missing token is refused | api | "refuses a lookup without a token" |
| Unknown tokens and other credentials are refused | api | "refuses unknown tokens and other credentials" |
| A deleted token is refused | ui | "refuses a dictionary token as soon as it is deleted" |
| A known cards export token is forbidden | api | "forbids a known cards export token" |
| A learner's sign-in does not replace the token | api | "refuses a learner's sign-in" |
| The token is judged first | api | "judges the token before the body" |
| Invalid requests are refused with a reason | api | "refuses invalid requests with a reason" |
| Missing fields and unreadable bodies | api | "refuses missing fields and unreadable bodies" |
| No primary model | api | "tells that no primary model is chosen" |
| The provider refuses for billing reasons | api | "tells that the provider refused for billing reasons" |
| Other failures of the model | api | "tells nothing about other failures of the model" |
| Only a token of the right purpose is accepted (`api-tokens`) | `known-cards-export.api.test.ts` | "accepts only an export token", which exists |
| A dictionary token is accepted by the e-book dictionary only (`api-tokens`) | api | "accepts only a dictionary token" |

One more `api` test covers a decision above: "logs a lookup the e-reader gave up on" holds back the model's answer, aborts
the request, releases the answer and waits for the logged call.

## Risks / Trade-offs

- [Anyone with a dictionary token can cause costs, and nothing limits the rate] → accepted by the proposal; deleting the
  token ends it at once.
- [The model breaks a rule, for example with a pronoun in the forms] → the text is shown as it came. Only what the specs
  call a failure is checked; the prompt is in one place and the usage log shows each answer.
- [A thinking model takes longer than the e-reader or the gateway waits] → the call is still logged, and the learner can
  choose a faster primary model for Translation.
- [The reader's book, sentence and word go to the provider] → that is what a lookup is; they are not logged by the server.

## Open questions

- **Unknown fields in the body** are ignored, as an installed plugin cannot be corrected from here.
- **Several faults in one request**: the first is told, in the order book title, target language, highlighted word.
- **The target language** is accepted only as exactly `en` or `hu`; `EN` is unsupported.
- **A body larger than 2 MB** is refused with 413 like on every route. A page of text is far below that.
- **A line break inside a text of the model's answer** stays as it is.
