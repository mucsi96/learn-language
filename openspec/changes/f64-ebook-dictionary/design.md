# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **The lookup.** `ebook_dictionary/mod.rs` checks the request, then runs `look_up` in a task of its own, which asks the
  primary translation model once. `question.rs` asks for an example at the fixed level A2. The model already answers
  with `baseForm`, which `read_explanation` drops.
- **Sources.** `sources/store.rs` inserts a `SourceRow` and replaces one with the same identifier. The only
  `SourceType` is `Json`. The list of sources does not say their type; `GET /api/source` does.
- **Cards.** `cards/store.rs` writes a new draft from a `NewCard`. Its vocabulary content has no forms. `save` replaces
  the content of a card that has the identifier.
- **Limits.** `study::session_cards::select` and `Limits::left_beside` already treat a missing limit as none, so sessions
  behave as specified. Only `study::store::due_counts` puts 50 in the place of a missing limit.
- **Draft completion** fills what a vocabulary draft misses and keeps the rest, so looked-up words need nothing new there.
- **The Edit Source dialog** shows 50 for a missing limit and saves it with "Update", as specified.

## Goals / Non-Goals

**Goals:** a lookup stays one request to one model. Keeping the word is a side effect that can never cost the reader the
explanation.

**Non-Goals:** adding a book's source by hand, a new card type or screen, a change to the plugin's interface, a rate limit.

## Decisions

### Data model

- **No migration.** `sources` and `cards` hold everything, exactly as `schema.sql` defines them.
- **A book's source** is a `sources` row with `source_type` `EBOOK_DICTIONARY`, `card_types` `VOCABULARY`,
  `language_level` `A2`, both limits `NULL`, `new_card_introduction` `DIRECT`, `ai_language` `HUNGARIAN`,
  `typing_practice` false, and no partner or group. Reason: these are the settings the specs give a new book.
- **A looked-up word** is a `cards` row of type `VOCABULARY`, `DRAFT` and `NEW`, due now, on page 0, with `data` such as
  `{ "word": "abfahren", "translation": { "hu": "elindulni, elhagyni" }, "forms": ["fährt ab"], "examples": [{ "de": "Wir fahren ab.", "translation": {} }] }`.
  Reason: this is the shape of an imported vocabulary draft plus `forms`, which editing, study and completion already read.

### API

| Request | Change |
| --- | --- |
| `POST /api/dictionary` | Three more reasons for 400, below. A successful answer is unchanged. |
| `GET /api/sources` | Each source also has `sourceType`, as `GET /api/source` answers it. |
| `POST /api/sources` | Unchanged: `EBOOK_DICTIONARY` is refused with 400. |

The new reasons, each as `{ "error": "<reason>" }`:

- "Book title is longer than 255 characters"
- "Book title must contain a letter from a to z or a digit"
- "Select a language level in the source settings before looking up words"

### Order of a lookup

1. The token, then the request are judged. `Lookup::try_from` also checks the title's length and derives the source's
   identifier. Reason: a refused request must leave no source.
2. `look_up` finds or adds the book's source and gets its level. Without a level it refuses.
3. It finds the primary model. Reason for this order: the source must exist also when the lookup then fails, and a
   missing model is such a failure.
4. The connection goes back to the pool, and the model is asked with that level.
5. The word is kept as a draft, and the explanation is answered.

All but step 1 run in the existing task of their own, so a word is kept also when the e-reader gave up waiting.

### Identifiers: `server/src/ebook_dictionary/identifiers.rs`

Two pure functions with table-driven unit tests, because their edges need many cases:

- **`source_id(title) -> String`** composes the title (NFC), lowers ASCII letters, turns every run of other characters into one
  "-" and trims "-". It may be empty, which `Lookup::try_from` refuses.
  - Composing first makes "ö" one other character however the book encodes it.
  - It is separate from `readable_id`. Reason: the rules differ on accents, "ß" and length; only the names look alike.
- **`card_id(word, translation) -> String`** joins both parts with "-". Each part is made in the order of the spec:
  lower case, one leading article off, cut at the first `,`, `/`, `(` or `-`, accents off (NFD without combining marks), only
  a-z and spaces kept, then the words joined by "-".
  - German articles are dropped from the word, Hungarian ones from the translation, also from an English one, as "a house"
    gives haus-house.
  - An article counts only with a word after it.

### Sources

- **`SourceType::EbookDictionary`** is added with `#[serde(skip_deserializing)]`. Reason: only a lookup adds such a source.
- **`sources::book_level(conn, id, title) -> QueryResult<Option<LanguageLevel>>`** is all the lookup knows about sources. It
  builds the new source's settings and calls `store::add_or_keep`, which returns the stored level.
  - `add_or_keep` is one statement: `INSERT ... ON CONFLICT (id) DO UPDATE SET name = sources.name RETURNING language_level`.
    Reason: it changes no setting, and it always returns a row, whether lookups arrive together or the source is being deleted.
  - *`DO NOTHING` and a `SELECT`*: rejected, as the source can be deleted between the two.
  - `SourceRow` gets a `From<&NewSource>`, which `save` and `add_or_keep` share.
- **`LanguageLevel::parse`** reads the stored level like `CardType::parse`. A missing, blank or unknown one is none. Reason:
  the product must never assume a level, and the learner can set one.

### Cards

- **`CardContent::Vocabulary` gets `forms: Vec<String>`**, left out of `data` when empty. An import gives none, so
  imported cards are stored as before.
- **`NewCard::looked_up(...)`** builds the card from the source, the identifier, the word, the translation in one language,
  the forms and the example. Reason: the fields of `NewCard` stay private to `cards`.
- **`cards::store::add(conn, card, now)`** inserts with `ON CONFLICT (id) DO NOTHING`. Reason: a card with that identifier, in
  any source, stays untouched, and simultaneous lookups add one card. `save` cannot be used, as it replaces content.
  - The source's card types are not checked, as the specs ask.

### The question and its answer

- **`question(lookup, level)`** names the level of the book's source in place of A2. Nothing else in the prompt changes.
- **`Explanation` gets `base_form: Option<String>`**, trimmed, none when missing or blank. Then there is no card.
- **Failing to keep a word is logged as an error and never answered.** Reason: "The explanation does not depend on the card".
  This covers no free connection, a source deleted meanwhile, and an identifier longer than the column alike.

### Home page counts

- **`due_counts` uses the limits as stored**, through one function that `lock_source` uses too. `DEFAULT_LIMIT` goes away.
  Reason: the counts before a session and the session itself then follow the same rule in one place.

### Screens and components

- **`SourceType = "JSON" | "EBOOK_DICTIONARY"`** in `sources/api.ts` types the list, the details and the form.
- **`SourceActions`** leaves out "Pages" for an e-book's source.
- **`SourceForm`** shows one radio button: "Ebook Dictionary" for an e-book's source, "JSON" for any other and when
  adding. Reason: the type of an existing source is fixed, so a second option would only be noise.
  - The "Content" text depends on the type. "Practice typing the answer" already shows for JSON only.
- **`EditSourceDialog`** gives the form no level when the source has none, so that "Select a level" is shown and "Update"
  waits for a choice. Now the blank level counts as chosen, and saving it is refused.

### External services

- The provider APIs and `mock-ai` stay as they are. `answerLookup` arranges the explanation, `answerDrafts` the completion,
  `aiRequests` reads the prompts, and `holdAnswers` keeps two lookups open at the same time.
- The hosting needs nothing new: `POST /api/dictionary` is already listed as reachable without the sign-in.

### Tests

- A scenario in which the learner uses a page is a `ui` test; the lookup itself is sent from Node. The others are `api`
  tests, because only an e-reader can send a lookup.
- **A source "added by a lookup" is arranged in the database** by `createBookSource` in `test/db.ts`, which writes the
  row above. `createSource` gets an optional `sourceType` and accepts no level.
- "A renamed source", "A deleted source" and "A deleted card" act on pages between lookups, so they are `ui` tests.

## Scenario coverage

Files are in `test/tests/`. `api` is `ebook-dictionary.api.test.ts`, `ui` is `ebook-dictionary.ui.test.ts`, `sources` is
`sources.ui.test.ts`, `dashboard` is `study-dashboard.ui.test.ts`.

### ebook-dictionary

| Scenario | File | Test title |
| --- | --- | --- |
| The first lookup adds the book's source | ui | "the first lookup adds the book's source with a draft" |
| A failed lookup leaves the source without cards | api | "a failed lookup leaves the book's source without cards" |
| A refused request adds no source | api | "a refused request adds no source" |
| Identifiers from titles | api | "makes the source's identifier from the title" |
| Titles that differ in case and punctuation | api | "titles with the same identifier share a source" |
| A source the learner added | api | "uses a source the learner added and keeps its settings" |
| A renamed source | ui | "a renamed source stays the book's source" |
| A deleted source | ui | "a lookup adds a deleted source again" |
| The learner sets the level of a book | ui | "the learner sets the level of a book" |
| A source without a level refuses lookups until it has one | ui | "a source without a level refuses lookups until it has one" |
| A new book's settings | api | "a new book's source has no limits" |
| Setting the limits | sources | "a book's source gets limits only when they are saved" |
| Every due card is taken | `card-study.ui.test.ts` | "a book's session takes every due card" |
| New cards are mixed with the others | `card-study.ui.test.ts` | "a book's session mixes new cards with the others" |
| Cards that become ready later that day all join | `joining-cards.ui.test.ts` | "every card joins the session of a source without limits" |
| A looked-up word is on the Cards page | ui | "a looked-up word is a draft on the Cards page" |
| The degrees of an adjective are on the card | api | "keeps the degrees of an adjective" |
| A phrase without forms, looked up without a sentence, in English | api | "keeps a phrase without forms in English" |
| Identifiers from words and translations | api | "makes the card's identifier from the word and its translation" |
| The same lookup twice | api | "the same lookup twice adds one card" |
| The word is on a card of another source | api | "adds no card for a word on a card of another source" |
| Another meaning and another language | api | "another meaning or language gets its own card" |
| A deleted card | ui | "a word whose card was deleted gets a new one" |
| Two first lookups at once | api | "two first lookups at once add one source and one card" |
| The model leaves out the base form | api | "explains a word without its base form but adds no card" |
| Two looked-up words are completed | ui | "completes two looked-up words" |
| What is asked of the example | api | "asks for a new example at level A2", which exists |
| Invalid requests are refused with a reason | api | "refuses invalid requests with a reason", which exists |
| Missing fields and unreadable bodies | api | "refuses missing fields and unreadable bodies", which exists |
| Titles that cannot name a source | api | "refuses titles that cannot name a source" |
| The book's source has no level | api | "refuses a lookup while the book's source has no level" |

### source-management

| Scenario | File | Test title |
| --- | --- | --- |
| The actions of a book | sources | "the actions menu of a book offers no Pages" |
| The Edit Source dialog of a book | sources | "the Edit Source dialog shows a book's settings" |
| Previewing the new cards of a book | sources | "a book can preview its new cards" |
| Identifier from a simple name | sources | "identifier from a simple name", which exists |
| Identifier from a name with umlauts, ß and punctuation | sources | "identifier from a name with umlauts, ß and punctuation", which exists |
| Identifier of a long name is shortened | sources | "identifier of a long name is shortened", which exists |
| A name without letters a-z or digits gets an empty identifier | sources | "a name without letters or digits gets an empty identifier", which exists |
| A new source gets the default study settings | sources | "a new source gets the default study settings", which exists |

### study-dashboard

| Scenario | File | Test title |
| --- | --- | --- |
| Due cards limited to max 50 | dashboard | "counts at most the card limit", which exists |
| Due cards limited to max 50 mixed states | dashboard | "the card limit applies across learning states", which exists |
| The new-card limit caps the new cards | dashboard | "the new-card limit caps the new cards", which exists |
| The card limit takes the earliest due cards first | dashboard | "the card limit takes the earliest due cards first", which exists |
| Every due card of a source without limits is counted | dashboard | "counts every due card of a source without limits" |

One more `api` test in `sources.api.test.ts` covers a decision above: "a book's source cannot be added by hand".

## Risks / Trade-offs

- [Anyone with a dictionary token can add any number of sources and drafts] → accepted by the proposal; deleting the token
  ends it at once, and drafts are never studied until the learner completes them.
- [A word is not kept and the reader does not notice] → the specs put the explanation first. The log has the cause, and
  the next lookup of the word tries again.
- [A model gives the same word a slightly different translation the next time] → it counts as another meaning and gets a
  second draft, as the specs say. The learner can delete it.
- [Adding a JSON source named like a book replaces the settings of the book's source] → this is the existing rule for a
  name whose identifier is taken; its cards stay.

## Open questions

- **A source without a level and no primary model**: the missing level is told first, as it is judged first.
- **The order of the new reasons**: the title's faults are told together with a blank title, before the target language and
  the word.
- **The title's length** is counted without surrounding spaces, as that is what is stored.
- **A word or translation of which nothing is left** for the identifier, such as "(sich) freuen", gives an empty part:
  "-orulni". The card is kept, as the rule says nothing else.
- **"the" and "an"** are not dropped from an English translation, as the rule treats it like a Hungarian one.
- **The JSON page's address of an e-book's source** still opens when typed by hand. Nothing links to it.
