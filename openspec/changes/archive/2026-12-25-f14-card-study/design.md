# Design

## Context

The `card-study` delta (see proposal.md - Why) gives grammar cards (card type Grammar) their own
faces while studying: the chosen sentence with its bracketed gaps hidden on the front and filled in
and highlighted on the back, with the Hungarian translation, the hint and the grammar topic on both
faces. Parts a card lacks are left out. The flashcard also takes one fixed size whatever it shows.
Revealing, grading, skipping, the study keys and the session order stay as they are.

What exists on `rewrite` (F06-F13):

- Server `server/src/cards/store.rs` stores a grammar card's `data` (JSONB) as
  `{ "examples": [{ "de", "translation": { "hu"? } }], "grammarTopic"?, "hint"? }`; the topic is
  stored by name, and a JSON import never marks the example chosen (`isSelected`). Blank topics and
  hints are never stored (`cards::optional`).
- Server `server/src/study/store.rs`: `next_card` decodes `data` by `cards.type_` into
  `CardContent::{Simple, Vocabulary, Speech}`; a grammar card is
  `NextCardError::UnsupportedType`, a 500. `StoredExample` already decodes the stored example shape.
- Server `server/src/study/mod.rs`: `StudyCard` is a `type`-tagged union (`SIMPLE`, `VOCABULARY`,
  `SPEECH`); `chosen_example` picks the first chosen example as a `StudyExample { german,
  hungarian?, pictureIds }`.
- Client `client/src/study/`: `api.ts` (`StudyCard` union), `Flashcard.tsx` (the clickable
  `section` named "Flashcard", `min-h-48`, growing with its content, dispatching by `card.type`),
  `SentenceFaces.tsx`, `VocabularyFaces.tsx`. `StudyPage.tsx` owns revealing, grading, skipping and
  the keys for any `StudyCard`, and shows `LoadingCard` (`min-h-48`) while the next card loads.
- Tests: `test/tests/card-study.ui.test.ts` has `startStudying`, the `flashcard`, `correctButton`,
  `incorrectButton`, `gradingButtons`, `picture` locators, `createSentenceCard`, `createPictures`
  with `yellowPictureId`, `pictureColor` (`test/app.ts`); `test/db.ts` has `createSource`,
  `createCard`, `getCard` and `getReviewLogs`.

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-study` delta, with every existing study test still
passing.

**Non-Goals:** reading the sentence aloud (a later item); the queue dots (F26); choosing a sentence
or editing grammar cards; pictures on grammar cards (the spec gives them none).

## Decisions

### Stored grammar data (JSONB `cards.data`)

The shape written by the JSON import is read as is:

```json
{
  "examples": [
    { "de": "Ich gehe [jeden] Tag in die Schule.",
      "translation": { "hu": "Minden nap iskolába megyek." },
      "isSelected": true }
  ],
  "grammarTopic": "Präsens",
  "hint": "sein"
}
```

- The chosen sentence is the first example with `isSelected`, as for the other card types; the gaps
  stay in the stored German text as square brackets.
- Reason: no data migration, and an imported card is "not chosen" exactly as the spec describes.
- No schema change and no migration; the `grammar_topics` table stays unused (the topic's name is in
  `data`).

### API

- `GET /api/study/sessions/{id}/next-card` (unchanged route, `readDecks`) gains a fourth variant:
  - `{ "type": "GRAMMAR", "id", "example"?: { "german", "hungarian"?, "pictureIds": [] },
    "grammarTopic"?, "hint"? }`
  - `example` is the chosen sentence (`chosen_example`), absent without one; `german` is the stored
    sentence with its brackets. Absent topic and hint are omitted.
  - Reason: the same `example` part as vocabulary and sentence cards, one rule for the chosen
    sentence; the gaps are a display concern, so the client splits them.

### Server modules

- `server/src/study/store.rs`: `GrammarData { #[serde(default)] examples: Vec<StoredExample>,
  grammar_topic: Option<String>, hint: Option<String> }` (camelCase) and
  `CardContent::Grammar(GrammarData)`; `next_card` decodes `data` as it for `CardType::Grammar`. Every card type
  can now be studied; `UnsupportedType` stays only for a stored type string no card type has.
- `server/src/study/mod.rs`: `StudyCard::Grammar { id, example: Option<StudyExample>,
  grammar_topic: Option<String>, hint: Option<String> }`, converted in `From<DueCard>`.
- Grading, skipping, sessions and scheduling are untouched: they work on any card id.

### Client

- `client/src/study/api.ts`: `GrammarStudyCard = { type: "GRAMMAR", id, example?: StudyExample,
  grammarTopic?: string, hint?: string }` joins the `StudyCard` union.
- New `client/src/study/gaps.ts`: `sentenceParts(sentence: string): SentencePart[]`, where
  `SentencePart = { text: string; gap: boolean }`, a pure split on `/\[([^\[\]]+)\]/g`: each
  bracketed non-empty part is a gap holding its words without brackets; everything else, including
  `[]` and unmatched brackets, is plain text as written. Unit tested in `gaps.test.ts` (Vitest,
  table-driven: none, one, several, adjacent gaps, `[]`, unmatched and nested brackets), the testing
  skill's "parser of a format" case.
- New `client/src/study/GrammarFaces.tsx` (`{ card, revealed }`), top to bottom:
  - one `<dl>` of the parts the card has, each `<dt className="sr-only" id>` with its
    `<dd aria-labelledby>` so the definition is named for assistive technology:
    "Grammar topic" (a small label, `truncate` on one line), "Hint", "Hungarian translation"
    (plain text); a part the card lacks renders nothing;
  - the German sentence as one `<p lang="de">` of `sentenceParts(example.german)`: plain text as
    written; on the front each gap is
    `<span role="img" aria-label="Gap" style={{ width: `${words.length}ch` }}>` with no text (an
    underlined, muted block), so its words are neither on screen nor in the accessibility tree; on
    the back each gap is `<mark>` with its words (role `mark`, highlighted with the theme's accent
    colours). Without a chosen sentence neither the sentence nor the translation is shown.
  - Reason: `dt`/`dd` with `aria-labelledby` gives each label a role-based name without extra
    regions; `role="img"` with a name is the standard way to name a textless visual blank.
- `client/src/study/Flashcard.tsx` dispatches `GRAMMAR` to `GrammarFaces`.

### Flashcard size

- `Flashcard.tsx` gives the card a fixed height, `h-[28rem]`, with `overflow-y-auto`, instead of
  `min-h-48`; its width is already the page column's (`max-w-2xl`, full width below). The height is
  exported as one class constant (`flashcardHeight`) also used by `StudyPage.tsx`'s `LoadingCard`,
  so the placeholder takes the card's place without a jump.
- Reason: the size then depends only on the screen; long content (several pictures, long Markdown)
  scrolls inside the card. 28rem holds a picture and its sentence on a phone (390x844) and two
  pictures side by side on desktop.

### Tests

- `test/tests/card-study.ui.test.ts`: `grammarA1 = { id: "grammar-a1", name: "Grammar A1",
  languageLevel: "A1", cardTypes: "GRAMMAR" }` and `createGrammarCard({ id, german, hungarian?,
  chosen = true, grammarTopic?, hint?, ...card })` building `data` in the stored shape and calling
  `createCard({ type: "GRAMMAR", readiness: "READY", ... })` (`sourcePageNumber` for "from page N").
- Locators: `gaps = flashcard.getByRole("img", { name: "Gap", exact: true })`,
  `highlighted = flashcard.getByRole("mark")`, `labelled(page, name) =
  flashcard.getByRole("definition", { name, exact: true })`; sentence order is asserted with
  `toMatchAriaSnapshot` on the flashcard's sentence paragraph (text, `img "Gap"`, text / text,
  `mark`, text); "cannot be read" is `expect(flashcard).not.toContainText(word)` plus the gap having
  no text; "no [ or ]" is `not.toContainText("[")` and `"]"`; "above" compares `boundingBox()` with
  a small `expectAbove(upper, lower)` helper; stored state via `getCard` and `getReviewLogs`.
- Size: one page at the default viewport; `flashcard.boundingBox()` of the grammar card, then of
  the sentence card once its yellow picture is loaded (`pictureColor`), compared with `toEqual`.
- No API test: the payload is only reachable through the study page, and no route or permission is
  added.

## Scenario coverage

All `ui` tests are in `test/tests/card-study.ui.test.ts`.

| Scenario | Test title | Task |
| --- | --- | --- |
| Several gaps in one sentence | "a grammar sentence hides several gaps and fills them in on the back" | 1.1 |
| A sentence without gaps is shown whole on both faces | "a grammar sentence without gaps is shown whole on both faces" | 1.1 |
| Grammar card study shows sentence with gaps on front, full sentence on reveal | "a grammar card shows its sentence with a gap on the front and the full sentence on reveal" | 1.1 |
| Hiding the answer shows the gaps again | "hiding a grammar card's answer shows the gaps again" | 1.1 |
| Grammar card shows Hungarian translation above the sentence on both sides | "a grammar card shows the Hungarian translation above the sentence on both faces" | 1.1 |
| A sentence without a Hungarian translation shows only the sentence | "a grammar sentence without a Hungarian translation shows only the sentence" | 1.1 |
| Grammar card grading functionality | "a grammar card is graded until it is learned" | 1.1 |
| A grammar card is revealed and graded with the keyboard | "a grammar card is revealed and graded with the keyboard" | 1.1 |
| Grammar card study shows German hint on front when present | "a grammar card shows its hint on both faces" | 1.2 |
| Grammar card study omits hint element when card has no hint | "a grammar card without a hint shows no hint" | 1.2 |
| Grammar card shows hint above the sentence | "a grammar card shows its hint above the sentence" | 1.2 |
| Grammar card shows grammar topic name on both sides | "a grammar card shows its grammar topic on both faces" | 1.2 |
| Grammar card without grammar topic shows no topic | "a grammar card without a grammar topic shows no topic" | 1.2 |
| A card whose sentence is not chosen shows no sentence | "a grammar card whose sentence is not chosen shows only its topic and hint" | 1.2 |
| Grammar card without image keeps the same size as image cards | "a grammar card's flashcard has the same size as a sentence card's with a picture" | 2.1 |

The gap splitting's edge cases (`[]`, unmatched and nested brackets) are also unit tested in
`client/src/study/gaps.test.ts` (1.1).

## Risks / Trade-offs

- [A fixed card height may scroll content that used to show whole, such as a vocabulary card with
  several pictures] → the spec requires it; the content stays reachable by scrolling inside the card,
  and Playwright scrolls to elements before acting on them.
- [The German sentence of a gap is in the payload on the front] → it is never rendered on the front,
  as for sentence cards; the spec only requires it to be unreadable on the screen and to assistive
  technology.

## Migration Plan

None: no schema or stored data changes.

## Open Questions

- Brackets holding only spaces (`[ ]`) count as a gap (shown as a narrow blank); only `[]` with
  nothing between is shown as written, as the spec says. Unmatched brackets are shown as written; in
  nested brackets the innermost bracketed part is the gap.
- A gap's blank is as wide as its words in `ch` units of the sentence's font; on the back the words
  replace it, so the line may reflow.
- A grammar card's chosen sentence may have pictures; the spec lists no pictures among a grammar
  card's faces, so none are shown.
- Several sentences marked chosen: the first marked one is shown (same rule as other card types).
- The topic, hint and translation are plain text, not Markdown, as the spec says "exactly as
  written".
- The fixed card height is 28rem on every screen; the spec only requires it not to depend on the
  card.
