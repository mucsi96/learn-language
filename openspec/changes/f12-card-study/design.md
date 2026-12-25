# Design

## Context

The `card-study` delta (see proposal.md - Why) gives vocabulary cards their own faces while
studying: a Hungarian front (meaning, word type label, the chosen example's Hungarian sentence and
its favourite pictures) and a German back (word coloured by gender with the gender named for
assistive technology, forms, the chosen example's German sentence, same label and pictures).
Revealing, grading, skipping, the keys and the session order stay as they are.

What exists on `rewrite` (F06-F11):

- Server `server/src/study/`: `GET /api/study/sessions/{id}/next-card` answers the session's next
  due card as `StudyCard { id, frontText, backText, topic?, category? }` or `null`.
  `store::next_card` selects `cards.id` and `cards.data` and decodes `data` as `SimpleTexts`, so a
  ready vocabulary card in a session today fails with 500.
- Server `server/src/cards/store.rs` stores a vocabulary card's `data` (JSONB) as
  `{ "word", "translation": { "hu"?, "en"?, "ch"? }, "examples": [{ "de", "translation": {} }] }`;
  a JSON import never chooses an example and has no word type, gender, forms or pictures.
- Client `client/src/study/`: `api.ts` (`StudyCard`, `useNextCard`, grading and skipping),
  `StudyPage.tsx` (`StudyTurn` owns `revealed`, the grading buttons, "Card actions" and the study
  keys) and `Flashcard.tsx` (the clickable `section` named "Flashcard" with a simple card's
  category/topic `dl`, front and back Markdown).
- Tests: `test/tests/card-study.ui.test.ts` with `startStudying`, `goetheA1`, the `flashcard`,
  `correctButton` and `gradingButtons` locators; `test/db.ts` `createCard({ type, data, ... })`
  arranges a card of any type with raw `data`; `test/app.ts` `themeColor(page, name)` resolves a
  theme variable to a computed colour.
- `db` skill `schema.sql` has no table for pictures; `pending_photos` already keeps image bytes in
  a `bytea` column.

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-study` delta, with every existing study test still
passing.

**Non-Goals:** making, uploading or choosing pictures and choosing an example (F15, F53); sentence
and grammar faces (F13, F14); the queue dots (F26); audio; typing practice on vocabulary cards;
layout rules for long cards (F28).

## Decisions

### Stored vocabulary data (JSONB `cards.data`)

The F10 shape is kept and extended with optional keys, all camelCase like the simple card's:

```json
{
  "word": "abfahren",
  "wordType": "VERB",
  "gender": "NEUTER",
  "forms": ["fährt ab", "fuhr ab", "abgefahren"],
  "translation": { "hu": "elindulni, elhagyni", "en": "to leave", "ch": "abfahra, verlah" },
  "examples": [
    { "de": "Wir fahren um zwölf Uhr ab.", "translation": { "hu": "Tizenkét órakor indulunk." },
      "images": [{ "id": "<uuid>", "isFavorite": true }] },
    { "de": "Wann fährt der Zug ab?", "translation": { "hu": "Mikor indul a vonat?" },
      "isSelected": true, "images": [{ "id": "<uuid>", "isFavorite": true }] }
  ]
}
```

- `wordType`: one of `VERB`, `ADJECTIVE`, `ADVERB`, `PRONOUN`, `PREPOSITION`, `CONJUNCTION`,
  `INTERJECTION`, `ARTICLE`, `NUMERAL`, `DETERMINER`, `NOUN`, `EXPRESSION`, `OTHER`; `gender`: one of
  `MASCULINE`, `FEMININE`, `NEUTER`. Upper-case like the other stored enums (`READY`, `NEW`).
- `forms` absent means none; `isSelected` and `isFavorite` absent mean false; `images` absent
  means none.
- Reason: extending the shape F10 already writes keeps imported cards readable with no data
  migration; F15 and F53 will write the same keys.

### Data model: pictures (`example_images`, new in `schema.sql`)

```sql
CREATE TABLE example_images (
    id uuid NOT NULL,
    content_type character varying(100) NOT NULL,
    data bytea NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT example_images_pkey PRIMARY KEY (id)
);
```

- Added to `.agents/skills/db/schema.sql` and created by a new forward-only migration
  `server/migrations/<timestamp>_create_example_images/up.sql` (`CREATE TABLE IF NOT EXISTS`),
  with `schema.rs` regenerated. `diesel` gains its `uuid` feature (the `uuid` crate is already a
  dependency).
- A picture is referenced from the example's `images[].id`; there is no foreign key because the
  reference lives in JSONB.
- Reason: the product has no picture storage yet; bytes in PostgreSQL follow the existing
  `pending_photos` precedent and need no new service, volume or mock in the test pod. Alternatives:
  base64 inside `cards.data` (bloats every card read and listing), a blob store (a new external
  service to run and mock for one read route).

### API

- `GET /api/study/sessions/{id}/next-card` (unchanged route, `readDecks`) now answers a tagged
  union on `type`:
  - `{ "type": "SIMPLE", "id", "frontText", "backText", "topic"?, "category"? }`
  - `{ "type": "VOCABULARY", "id", "word", "hungarian"?, "wordType"?, "gender"?, "forms": [],
    "example"?: { "german", "hungarian"?, "pictureIds": ["<uuid>"] } }`
  - `example` is the chosen example (the first with `isSelected`), absent without one;
    `pictureIds` are only its favourite pictures, in stored order. English and Swiss German
    translations and the other examples are never sent.
  - Reason: the server owns which example and which pictures count, so the client only renders;
    the wire never carries what the card must not show.
- `GET /api/images/{id}` (`readDecks`, new): the picture's bytes with its stored `Content-Type`;
  404 (`AppError::NotFound`) for an unknown id, 400 for an id that is not a UUID (the `extract.rs`
  `Path` rejection). Reason: an `<img src>` under `/api` gets the gateway's token and the CSRF
  check like every other read (`Sec-Fetch-Site: same-origin` for a same-origin image).

### Server modules

- `server/src/study/store.rs`: `next_card` also selects `cards.type_` and decodes `data` per card
  type into `CardContent::Simple(SimpleTexts)` or `CardContent::Vocabulary(VocabularyData)`
  (serde structs for the stored shape above, with `#[serde(default)]` for the optional lists and
  flags); any other card type is a `NextCardError::UnsupportedType` (500), as now.
- `server/src/study/mod.rs`: `StudyCard` becomes a `#[serde(tag = "type", rename_all =
  "UPPERCASE", rename_all_fields = "camelCase")]` enum built from `store::DueCard`; the pure
  conversion picks the chosen example and its favourite picture ids. `WordType` and `Gender` are
  serde enums (`rename_all = "UPPERCASE"`) in the study module; they move to `cards` when F15
  edits them.
- New `server/src/images/` (`mod.rs`: `routes()` with `GET /images/{id}`; `store.rs`:
  `find(conn, id) -> Option<(content_type, bytes)>`), merged into the `/api` router in `lib.rs`.
  Reason: pictures are their own feature folder, reused by F53.

### Client

- `client/src/study/api.ts`: `StudyCard = SimpleStudyCard | VocabularyStudyCard`, discriminated by
  `type`; `WordType` and `Gender` string unions.
- `client/src/study/Flashcard.tsx`: keeps the clickable `section` named "Flashcard" and renders by
  `card.type`: the existing simple faces, or `VocabularyFaces`.
- New `client/src/study/VocabularyFaces.tsx` (`{ card, revealed }`), top to bottom:
  - the word type label: `<dl>` with a visually hidden `<dt>Word type</dt>` and a `<dd>` badge with
    the Hungarian name, coloured per word type (same markup pattern as Category/Topic, so tests
    read `term` and `definition`); omitted without a word type;
  - the heading `<h2>`: front `hungarian` in `text-card-foreground`; back `word` in the gender's
    colour (`text-gender-masculine|feminine|neuter`) or `text-card-foreground`, followed by a
    visually hidden `<span class="sr-only">Gender: Neuter</span>` sibling (outside the heading, so
    the heading's name stays the word);
  - back only: the forms joined with ", " in one `<p>`, omitted when empty;
  - the example sentence `<p>`: front `example.hungarian`, back `example.german`, each omitted when
    absent;
  - `ExamplePictures`: one `<img src="/api/images/{id}" alt={the sentence this face shows}>` per
    picture id in a responsive grid (`grid-cols-1`, two columns from `sm`), each in a fixed-aspect
    box with a `bg-muted animate-pulse` placeholder until `onLoad`. On the front without a
    Hungarian sentence the alt is the card's Hungarian meaning (see Open questions).
- New `client/src/study/vocabulary.ts`: `wordTypeNames: Record<WordType, string>` (Ige, Melléknév,
  Határozószó, Névmás, Elöljárószó, Kötőszó, Indulatszó, Névelő, Számnév, Determináns, Főnév,
  Kifejezés, Egyéb), `genderNames` (Masculine, Feminine, Neuter) and the colour class per word
  type and gender. Reason: one place for the domain's display names and colours.
- `client/src/index.css`: theme variables `--gender-masculine: var(--link)` (blue),
  `--gender-feminine: var(--destructive-soft)` (red), `--gender-neuter: var(--success-soft)`
  (green), and one `--word-type-<type>` per word type derived from the `--bt-*` palette with
  `color-mix()`, each exposed to Tailwind as `--color-…` in `@theme inline`. Reason: no hard-coded
  colours; `design/shadcn-theme.css` mirrors upstream and stays untouched.
- `StudyPage.tsx` is unchanged: revealing, grading, skipping and keys already work on any
  `StudyCard`.

### Tests

- `test/db.ts`: `createExampleImage({ id, png })` inserts into `example_images` (`image/png`).
- New `test/pictures.ts`: hand-made solid-colour PNG bytes `greenPicture` and `yellowPicture`.
- `test/app.ts`: `pictureColor(img: Locator)` waits for the image to load, draws it on a canvas in
  the page and returns its centre pixel as `rgb(r, g, b)`, so "it is the green picture" is checked
  on what the browser shows.
- `test/tests/card-study.ui.test.ts`: a `createVocabularyCard({ id, word, hungarian, ... })` helper
  builds `data` in the stored shape and calls `createCard({ type: "VOCABULARY", readiness: "READY",
  ... })`; colours are checked with `toHaveCSS("color", await themeColor(page,
  "--gender-masculine"))` and `"--card-foreground"` for the regular colour.
- `test/tests/card-study.api.test.ts`: the picture route refuses a token without `readDecks`
  (server security check no UI can reach).

## Scenario coverage

All `ui` tests are in `test/tests/card-study.ui.test.ts`.

| Scenario | Test title | Type | Task |
| --- | --- | --- | --- |
| The front shows the Hungarian meaning and the chosen example | "a vocabulary card's front shows the Hungarian meaning and the chosen example" | ui | 1.3 |
| The back shows the German word with gender, forms and example | "a vocabulary card's back shows the German word with gender, forms and example" | ui | 1.3 |
| Forms are listed in their order | "lists a vocabulary card's forms in their order" | ui | 1.1 |
| Hiding the answer shows the Hungarian front again | "hiding a vocabulary card's answer shows the Hungarian front again" | ui | 1.1 |
| A noun is labelled Főnév on both faces | "labels a noun Főnév on both faces" | ui | 1.2 |
| An adjective is labelled Melléknév | "labels an adjective Melléknév" | ui | 1.2 |
| Each gender has its colour on the back | "colours the German word by its gender on the back" | ui | 1.2 |
| Another example's sentences are not shown | "shows only the chosen example's sentences" | ui | 1.1 |
| A card without a chosen example shows only the word | "a vocabulary card without a chosen example shows only the word" | ui | 1.2 |
| A chosen example without a Hungarian sentence shows no front sentence | "a chosen example without a Hungarian sentence shows no front sentence" | ui | 1.2 |
| Only favourite pictures of the chosen example are shown | "shows only the favourite pictures of the chosen example" | ui | 1.3 |
| Several favourite pictures are all shown | "shows every favourite picture of the chosen example" | ui | 1.3 |
| A vocabulary card is graded and the next one shown | "a vocabulary card is graded and the next one shown" | ui | 1.1 |

Extra (no scenario, server security check): `card-study.api.test.ts` "refuses a picture without
permission to read decks" (1.3).

## Risks / Trade-offs

- [Pictures in PostgreSQL grow the database] → acceptable for one learner's favourite pictures;
  the table is behind one store function, so moving the bytes elsewhere later touches only
  `images/`.
- [An unknown stored `wordType` or `gender` makes the next card fail with 500] → only this product
  writes them, with the same enums; strict decoding finds mistakes early.
- [Thirteen word type colours from a palette with few hues] → derived with `color-mix()` from
  `--bt-*` tokens, kept in one place in `index.css`.
- [Pictures under `/api` are not cached (`no-store`)] → acceptable at one card at a time; no
  optimization without a measurement.

## Migration Plan

One additive migration creates `example_images`; no existing row changes. Forward-only, as all
migrations here.

## Open Questions

- A vocabulary card without a Hungarian translation: the front heading is left empty (the card is
  still studied and can be revealed). Choosing the simplest reading; such cards are flagged later
  by card health (F39).
- Several examples marked chosen: the first marked one is shown.
- A picture's name on the front when the chosen example has no Hungarian sentence: the card's
  Hungarian meaning, since the front must not give away the German sentence. The spec names
  pictures by the sentence the face shows and has no scenario for this case.
- The spec does not say how pictures are made; tests arrange them in the database, and F53 adds
  making them.
