# Design

## Context

The specs add three card types besides Simple: Vocabulary, Speech (sentence cards) and Grammar.
`source-management` offers them in the "Add Source" dialog and remembers a source's card types in
the fixed order Vocabulary, Speech, Grammar, Simple. `json-card-import` lets the import dialog
choose one of the source's own types, shows that type's expected structure, checks the pasted text
against that type's fields (and again when the type changes), and saves each entry as a draft of
the chosen type holding the German word or sentence, its translations, an example, and for grammar
a topic and a hint.

What exists on `rewrite`:

- Server: `sources/mod.rs` has `pub(crate) enum CardType { Simple }` (stored and sent as `SIMPLE`).
  `NewSource`'s `try_from` sorts and dedups the card types by the enum's `Ord`, and `store::save`
  joins them with "," into `sources.card_types`. `GET /api/source?id=` returns `cardTypes` as
  the stored list split at ",". `cards/mod.rs` has `POST /api/cards` (`CreateDeck`) with a flat
  body `{sourceId, type, id, frontText, backText, topic?, category?}` parsed through
  `NewCardInput` (`deny_unknown_fields`) and `try_from` (trims, refuses empty required texts and
  ids over 255 characters, drops empty optional texts). `cards/store.rs` `new_draft` builds the
  row with the new-card schedule and `data` = `SimpleCardData`; 404 for a missing source and 409
  for a taken id come from the database error kinds. `make_ready` completes only `SIMPLE` drafts.
- Client: `cards/card-import.ts` (`CardType = "SIMPLE"`, `cardTypes` with label and example,
  `checkCards(text)` with the simple field lists, `pastedFieldOrders`), unit-tested in
  `card-import.test.ts`; `cards/ImportCardsDialog.tsx` (introduction, "Card type" `Select`,
  "Expected JSON structure" figure, "Cards JSON" textarea, `FieldError` alert, import button);
  `cards/api.ts` `useImportCards` posting `{sourceId, type, ...card}` one card at a time;
  `sources/JsonSourcePage.tsx` passes the source's known card types to the dialog;
  `sources/AddSourceDialog.tsx` has one "Simple" checkbox and sends `cardTypes: ["SIMPLE"]`.
- Tests: `test/db.ts` `createSource` always stores `card_types = 'SIMPLE'`; `getCard` returns
  `type` and `data`; `json-card-import.ui.test.ts`, `json-card-import.api.test.ts`,
  `sources.ui.test.ts` cover the simple-card behavior.
- `schema.sql` (`db` skill): `cards.type` and `sources.card_types` are free text and `cards.data`
  is `jsonb` with no shape defined, so no schema change is needed.

## Goals / Non-Goals

**Goals:** every scenario of both delta specs.

**Non-Goals:** studying, completing or editing vocabulary, speech and grammar cards (F12-F15, F56);
re-importing an existing id and refusing a card type the source does not hold (F11).

## Decisions

### Data model

- No migration. `schema.sql` already has every column; only new values are written. Reason: the
  `db` skill keeps the schema as it is unless the product needs something new.
- Card types are stored as `VOCABULARY`, `SPEECH`, `GRAMMAR` and `SIMPLE` in `cards.type`, and
  comma-joined in that fixed order in `sources.card_types` (e.g. `VOCABULARY,GRAMMAR,SIMPLE`).
- `cards.data` per type, all texts trimmed, optional texts left out when absent or empty.
  `translation` holds only the languages given (`hu`, `en`, `ch`) and is `{}` when none is:
  - Simple, unchanged: `{"frontText": "...", "backText": "...", "topic"?: "...", "category"?: "..."}`.
  - Vocabulary: `{"word": "das Haus", "translation": {"hu": "ház", "en": "house", "ch": "s Huus"}, "examples": [{"de": "Das Haus ist groß.", "translation": {}}]}`;
    `examples` is `[]` when no example was given.
  - Speech: `{"examples": [{"de": "Wie geht es dir?", "translation": {"hu": "Hogy vagy?", "en": "How are you?", "ch": "Wie gahts dir?"}}]}`.
  - Grammar: `{"examples": [{"de": "Ich bin gestern nach Hause gegangen.", "translation": {"hu": "Tegnap hazamentem."}}], "grammarTopic"?: "Perfekt", "hint"?: "Use sein with movement verbs."}`.

  Reason: the specs describe a vocabulary card as a word with translations and examples, and
  speech and grammar cards as one example; one example shape (`de` plus `translation`) serves all
  three, and later items can add fields to an example (images, more examples) without reshaping.
- The new-card schedule, `readiness = 'DRAFT'` and `source_page_number = 0` stay as for simple
  cards (`new_draft`).

### Server

- `sources/mod.rs`: `CardType` gains `Vocabulary`, `Speech` and `Grammar`, declared before
  `Simple` so the derived `Ord` is the offered order; `as_str` gives the stored names. Reason:
  `NewSource`'s existing sort and dedup then store the types in the offered order whatever order
  the learner picked them in, with no new code; `POST /api/sources` accepts the new names at once.
- `cards/mod.rs`: the body of `POST /api/cards` stays flat - `sourceId`, `type`, `id` and the
  entry's own fields - so the client keeps sending `{sourceId, type, ...entry}`:
  - `{"sourceId":"wortschatz","type":"VOCABULARY","id":"wortschatz-baum","word":"der Baum","hu":"fa","en"?,"ch"?,"example"?}`
  - `{"sourceId":"saetze","type":"SPEECH","id":"saetze-abend","sentence":"Guten Abend!","hu"?,"en"?,"ch"?}`
  - `{"sourceId":"grammatik","type":"GRAMMAR","id":"grammatik-perfekt","sentence":"...","hu"?,"grammarTopic"?,"hint"?}`

  `NewCardInput` becomes an internally tagged enum (`#[serde(tag = "type", rename_all =
  "UPPERCASE", rename_all_fields = "camelCase", deny_unknown_fields)]`) with one struct variant per
  card type, each holding `source_id`, `id` and that type's fields. `NewCard` becomes
  `{ source_id, id, content: CardContent }` with
  `enum CardContent { Simple { front_text, back_text, topic, category }, Vocabulary { word, translation, example }, Speech { sentence, translation }, Grammar { sentence, hu, grammar_topic, hint } }`
  and `Translation { hu, en, ch }` (all `Option<String>`). `try_from` keeps one place for the rules:
  trim every text, refuse an empty id or required text and an id or source id over 255 characters
  (400 `{"error":"Bad request"}`), drop empty optional texts. A field of another type is an unknown
  field and refused with 400. Reason: the type picks the fields, so invalid combinations cannot be
  represented past the boundary, and the wire shape stays the import's own shape.
- `CardContent::card_type()` gives the `CardType` stored in `cards.type`, so a card's type cannot
  disagree with its content.
- `cards/store.rs`: `new_draft` serializes `CardContent` into `data` through private `Serialize`
  structs per type (as `SimpleCardData` today, plus `VocabularyCardData`, `SpeechCardData`,
  `GrammarCardData`, `Example { de, translation }` and `Translation` with
  `skip_serializing_if = "Option::is_none"`). Insert, error mapping, `count_ready`, `list` and
  `make_ready` are unchanged.
- The server does not check the card's type against the source's card types; F11 adds that
  refusal. Reason: the dialog offers only the source's types, and the spec of this item states no
  refusal.

### Client

- `cards/card-import.ts`:
  - `type CardType = "VOCABULARY" | "SPEECH" | "GRAMMAR" | "SIMPLE"`, `cardTypeOrder:
    readonly CardType[]` (that order), and `cardTypes: Record<CardType, { label; required; optional;
    example }>` where `required` lists id and the type's required fields and `optional` the
    optional ones, both in the spec's order, and `example` is the one-entry array shown as the
    expected structure:
    - Vocabulary: required `id, word`; optional `hu, en, ch, example`; example
      `{ id: "vocabulary-1", word: "das Haus", hu: "ház", en: "house", ch: "s Huus", example: "Das Haus ist groß." }`.
    - Speech: required `id, sentence`; optional `hu, en, ch`; example
      `{ id: "speech-1", sentence: "Wie geht es dir?", hu: "Hogy vagy?", en: "How are you?", ch: "Wie gahts dir?" }`.
    - Grammar: required `id, sentence`; optional `hu, grammarTopic, hint`; example
      `{ id: "grammar-1", sentence: "Ich bin gestern nach Hause gegangen.", hu: "Tegnap hazamentem.", grammarTopic: "Perfekt", hint: "Use sein with movement verbs." }`.
    - Simple: unchanged (`id, frontText, backText`; `topic, category`; the placeholder example).
  - `type CardEntry = { id: string } & Record<string, string>`: an entry as pasted, texts as
    given (the server trims), replacing `SimpleCard`.
  - `checkCards(text, type)`: the same steps and messages as today, with the entry rules taken
    from `cardTypes[type]` (required, then optional present but not text, then unknown fields in
    pasted order). Reason: one checker with per-type data instead of four checkers; the order
    rule is the same for every type.
  - Unit tests in `card-import.test.ts` grow table-driven cases per type: each example's fields
    equal `required` + `optional` in order, each type's required and optional fields, fields of
    another type rejected, problem order (the vocabulary scenario), positions of later entries.
- `cards/ImportCardsDialog.tsx`:
  - the introduction becomes the spec's text naming every type's required fields;
  - the "Card type" `Select` lists `cardTypeOrder` filtered to the source's types, and starts on
    the source's first remembered type (`cardTypes[0]` as the server returns them);
  - `check = useMemo(() => checkCards(text, type), [text, type])`, so choosing another type shows
    its structure and re-checks the kept text;
  - `CardImport` becomes `{ type: CardType; cards: CardEntry[] }`.
- `cards/api.ts`: `useImportCards` takes `CardEntry[]`; the request is unchanged.
- `sources/JsonSourcePage.tsx`: unchanged apart from the wider `CardType` (it already filters the
  stored types to the known ones, keeping their stored order).
- `sources/AddSourceDialog.tsx`: "Card Types" shows one checkbox per entry of `cardTypeOrder`,
  labelled by `cardTypes[type].label` ("Vocabulary", "Speech", "Grammar", "Simple"); the state is
  the set of checked types; "Create" needs at least one; the request sends the checked types in
  `cardTypeOrder`. `sources/api.ts` `NewSource.cardTypes` becomes `CardType[]`. Reason: the
  existing checkbox group already is the "Card Types" choice; checkboxes fit "any combination".

### Authentication and the test pod

- No new role or route: importing stays `createDeck`, reading `readDecks`.
- No external service, so no mock.
- `test/db.ts` `createSource` gains `cardTypes` (the stored list, default `"SIMPLE"`, e.g.
  `"SPEECH,GRAMMAR,VOCABULARY"` for Mixed JSON). Reason: the scenarios arrange sources whose
  remembered order differs from the offered order.

## Scenario coverage

UI tests in Playwright Test, API tests in Vitest, as the `testing` skill prescribes.
"Existing" tests already prove the scenario and are kept green (their introduction text updated).

| Scenario | Test (file - title) | Type |
| --- | --- | --- |
| **source-management** | | |
| Creating a JSON source with simple cards | `sources.ui.test.ts` - "creates a JSON source with simple cards" (existing) | ui |
| All four card types are offered | `sources.ui.test.ts` - "the Add Source dialog offers all four card types in order" | ui |
| Creating a JSON source with vocabulary cards | `sources.ui.test.ts` - "creates a JSON source with vocabulary cards" | ui |
| Creating a JSON source with several card types | `sources.ui.test.ts` - "remembers several card types in the offered order" | ui |
| **json-card-import** | | |
| The dialog shows the expected structure and starts disabled | `json-card-import.ui.test.ts` - "the import dialog shows the expected structure and starts disabled" (existing, new introduction) | ui |
| Valid simple cards are imported as drafts | `json-card-import.ui.test.ts` - "valid simple cards are imported as drafts" (existing) | ui |
| Wrong shapes and missing required fields are reported | `json-card-import.ui.test.ts` - "wrong shapes and missing required fields are reported" (existing) | ui |
| Changing the card type checks the text again | `json-card-import.ui.test.ts` - "changing the card type checks the text again" | ui |
| Several problems of one card are listed in order | `json-card-import.ui.test.ts` - "several problems of one card are listed in order" (existing) | ui |
| Problems of a vocabulary card are listed in order | `json-card-import.ui.test.ts` - "problems of a vocabulary card are listed in order" | ui |
| An imported card is new and never studied | `json-card-import.ui.test.ts` - "an imported card is new and never studied" (existing) | ui |
| Creating and importing a speech source | `json-card-import.ui.test.ts` - "creates a speech source and imports a speech card" | ui |
| Creating and importing a grammar source | `json-card-import.ui.test.ts` - "creates a grammar source and imports a grammar card" | ui |
| Creating and importing a vocabulary source | `json-card-import.ui.test.ts` - "creates a vocabulary source and imports a vocabulary card" | ui |
| Unknown fields are rejected | `json-card-import.ui.test.ts` - "unknown fields are rejected" (existing) | ui |
| A required field of only white space is missing | `json-card-import.ui.test.ts` - "a required field of only white space is missing" (existing) | ui |
| An entry that is not an object is reported | `json-card-import.ui.test.ts` - "an entry that is not an object is reported" (existing) | ui |
| A problem of a later speech entry names its position | `json-card-import.ui.test.ts` - "a problem of a later speech entry names its position" | ui |
| The introduction names every card type's required fields | `json-card-import.ui.test.ts` - "the introduction names every card type's required fields" | ui |
| A single card type is chosen from the start | `json-card-import.ui.test.ts` - "a single card type is chosen from the start" | ui |
| The source's card types are offered in a fixed order | `json-card-import.ui.test.ts` - "the source's card types are offered in a fixed order" | ui |
| The vocabulary structure is shown | `json-card-import.ui.test.ts` - "the vocabulary structure is shown" | ui |
| A vocabulary card with only its word | `json-card-import.ui.test.ts` - "a vocabulary card with only its word" | ui |
| A field of another card type is rejected | `json-card-import.ui.test.ts` - "a field of another card type is rejected" | ui |
| The speech structure is shown | `json-card-import.ui.test.ts` - "the speech structure is shown" | ui |
| A speech card with some translations | `json-card-import.ui.test.ts` - "a speech card with some translations" | ui |
| Grammar fields are not speech fields | `json-card-import.ui.test.ts` - "grammar fields are not speech fields" | ui |
| The grammar structure is shown | `json-card-import.ui.test.ts` - "the grammar structure is shown" | ui |
| A grammar card with only its sentence | `json-card-import.ui.test.ts` - "a grammar card with only its sentence" | ui |
| English and Swiss German are not grammar fields | `json-card-import.ui.test.ts` - "English and Swiss German are not grammar fields" | ui |

How the tests arrange and assert:

- Sources are arranged with `createSource({ id, name, languageLevel: "A1", cardTypes })`, e.g.
  `{ id: "wortschatz", name: "Wortschatz", cardTypes: "VOCABULARY" }` and
  `{ id: "mixed-json", name: "Mixed JSON", cardTypes: "SPEECH,GRAMMAR,VOCABULARY" }`. "A JSON source
  with the card type X" without a name uses a fixed one per type (e.g. "Speech Import Invalid").
- Locators as in the existing file: `combobox` "Card type", its `option`s once opened (the offered
  names and order read with `getByRole("option")` and `toHaveText([...])`), `figure` "Expected
  JSON structure" compared whole with `JSON.stringify(example, null, 2)`, `textbox` "Cards JSON",
  `alert` (`toHaveText` for one message, `textLines(alert)` toEqual for ordered lines,
  `toContainText` for "contains"), and the import `button`.
- "Card Types" in the Add Source dialog: `getByRole("group", { name: "Card Types" })
  .getByRole("checkbox")` has the accessible names `["Vocabulary", "Speech", "Grammar",
  "Simple"]` in order. "Remembers ... card types" reads `getSource(id).cardTypes`
  (`"VOCABULARY"`, `"VOCABULARY,GRAMMAR,SIMPLE"`). "B1 - Intermediate" and "A1 - Beginner" are
  the level options.
- The "Creating and importing" scenarios go through the Sources page: "Add Source", fill the
  dialog, then the row's "Actions for JSON Speech" menu and its "Pages" item, then "Import JSON".
- Saved cards are read with `getCard(id)` through `expect.poll`: `type` (`"SPEECH"`, ...),
  `readiness` `"DRAFT"`, `state` `"NEW"`, and `data` compared with `toEqual` against the shapes in
  "Data model" (e.g. `{ word: "der Baum", translation: { hu: "fa" }, examples: [] }` for "a
  vocabulary card with only its word"; `{ examples: [{ de: "Ich bin nach Hause gegangen.",
  translation: {} }] }` for "a grammar card with only its sentence").
- Guard tests for server rules no scenario states, in `json-card-import.api.test.ts` (requests the
  dialog never sends): "refuses a vocabulary card without a word" (`word: "  "` → 400, no card),
  "refuses a speech card with a grammar field" (`hint` → 400, no card) and "refuses a grammar card
  with an English translation" (`en` → 400, no card).

Unit tests: `client/src/cards/card-import.test.ts` (Vitest), per card type as above.

## Risks / Trade-offs

- [Field lists live in the client and again in the server's types] → the server is the boundary
  that must hold; the client's lists give the learner messages before anything is saved. The
  e2e scenarios fail if the two disagree on a field.
- [The server accepts a card type the source does not hold] → the dialog never sends one; F11 adds
  the refusal.
- [Drafts of the new types can be selected on the Cards page but not completed] → `make_ready`
  completes only simple drafts, so such a card stays a draft, as the existing "Cards that cannot
  be completed" behavior describes; completing them comes with F56.

## Migration Plan

No schema change; the release only writes new values into existing columns.

## Open questions

- "Opens the Card Types choice" (Add Source dialog): the choice is the always-visible group of
  checkboxes, so "opening" it is reading the group; the test asserts the checkboxes in order.
- Stored shape of the new cards' `data`: the specs leave it open; chosen as in "Data model", with
  example translations under `translation` and `examples` always present for vocabulary.
- A source's first remembered card type, when the stored order differs from the offered order
  (only possible for sources not created through the dialog, such as Mixed JSON in the scenarios),
  is the first in the stored list; the choice still lists the types in the offered order.
- Stored card types unknown to the client are left out of the "Card type" choice, as today.
- The card type is not checked against the source's card types on the server (F11).
