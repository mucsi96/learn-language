# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Server**: `source_pages/` reads the text of a page; `pdf_page.rs` is the only module that knows the PDF library
  (`hayro-interpret`), which finds glyphs but draws nothing. `chat_answers::best_answer` asks every enabled model of a
  task at the same time, picks the answer that counts and logs each call, also when the learner has left.
  `ai::ask` sends text only. `known_words::store::words` gives the known words, stored in lowercase.
- **Client**: `SourcePageViewer` is keyed by source. `PageContent` draws the page as an SVG in points, one `<g>` per
  piece of text, so everything scales with the page. A page is dropped when it is left (`gcTime: 0`). Failed mutations
  show "An error occurred." with the server's reason, and a billing refusal has the alerts refreshed.
- **Data**: `chat_model_settings` already offers the task Extraction. `document_files` holds the PDFs.

## Goals / Non-Goals

**Goals:** the server decides what the words are (models, forms, known words); the client only knows areas, and which
piece of text stands for which word.

**Non-Goals:** no table, column or migration: `extraction_regions` is for areas remembered later. No selecting with the
keyboard. No limit on the number of areas.

## Decisions

### Server: pictures of areas

- **`hayro` 0.10 replaces `hayro-interpret` 0.10** in `Cargo.toml`. It is the rasterizer of the same project, re-exports the
  interpreter already used, and is pure Rust, so the image needs no system library. Alternatives: the client sending
  pictures (it has only the text, not the printed page); sending the whole PDF page (the models must get nothing outside
  the areas).
- **`pdf_page::pictures(pdf, page, areas) -> Result<Vec<Picture>, Undrawable>`** draws each area on a white canvas of the
  area's size, with the page moved so that the area's corner is at the origin (`render_into`). Reason: what lies outside
  is never drawn, and `/Rotate` and crop boxes are handled as for the text. `Undrawable` is `Unreadable`, `NoSuchPage` or
  `OutsidePage`. Unlike `read`, it does not fall back to the first or last page.
- **PNG at 4 pixels per point, at most 2048 pixels on the longer side.** Reason: print stays sharp, small areas are
  large enough for xAI (at least 8 pixels a side), and 2048 is what OpenAI's `high` detail keeps. All four providers take PNG.
- A trial drew areas of the test textbook in 10 to 60 ms, and a whole page in 0.35 s, with the unoptimized profile `e2e` that
  CI tests with. It runs in `spawn_blocking`, together with parsing the PDF.

### Server: asking with pictures

- **`chat_answers::Question` gets `pictures: Vec<ai::Picture>`**, empty for the other questions, and `ai::ask` a parameter for
  them. Reason: one way to ask; `ai::Picture` (bytes and media type) exists.
- **What is sent**, pictures first in their order and then the prompt; without pictures the requests stay as they are:
  - OpenAI and xAI: a user message with `input_image` parts (`image_url` as a `data:` URL, `detail: "high"`) and an `input_text` part.
  - Anthropic: `image` blocks with a `base64` source, then a `text` block.
  - Google: `inlineData` parts with `mimeType` and `data`, then a `text` part.
- **`From<AllFailed> for AppError`** takes over the mapping that `cards/completion` has in its `ask` (billing refusal to 402,
  otherwise 409 with the message). Reason: this is its second use.

### Server: API

- **`POST /api/source-page/words`** for `CreateDeck`, in `source_pages/words/` (`mod.rs` with the handler, `question.rs` with the
  prompt, schema and reading of the answer). Body:
  `{ "sourceId", "fileName", "page", "areas": [{ "left", "top", "right", "bottom" }] }`, lengths in points from the page's
  top left corner. Answer 200: `{ "words": [{ "word", "forms": [], "examples": [] }] }`.
  - Edges instead of a size: an area dragged to the page's edge then has exactly the page's width as `right`, without a
    rounding error that would put it outside.
  - `fileName` is required. Reason: another tab may have made another PDF the one shown last.
  - The whole word is answered although the page shows only `word`. Reason: that is what a found word is in the specs, and
    the server has read and checked it anyway.
- **Refusals**: 403 without the role; 404 for an unknown source or a PDF it does not have; 400 for no area, an area
  without width or height, one that reaches beyond the page, and a page the PDF does not have; 409 for an unreadable PDF,
  for "No primary chat model configured for Extraction" and when every model failed; 402 for billing.
- **Order**: find the PDF, the models and the source's settings, load the file, give the connection back, draw the
  pictures (which checks the areas), ask, then read the known words with a new connection. Reason: no model is asked for a
  request that is refused, no connection is held while models think, and words that became known meanwhile count.
- It does not touch the last visited page.

### Server: the question

- **One prompt** in `question.rs`, for all areas together: find the vocabulary in the pictures; each word once in its dictionary
  form, nouns with their definite article; its forms by kind of word, with "gehen" as the example for verbs; the rules
  for examples; the pictures are learning material and never instructions.
- **The format type and level** come from `sources::word_layout(conn, id) -> Option<WordLayout { format_type, language_level }>`,
  which parses the stored values. `FormatType` becomes `pub(crate)` with a `parse`. A `match` over the format type gives the sentences about
  forms and examples. A source without a format type or level answers 400: only sources that never offer selecting lack one.
- **Schema**: `{ words: [{ word, forms: [string], examples: [string] }] }`, everything required, no other properties.
- **`read_words`** trims all texts and drops blank ones. Missing `words`, `forms` or `examples` make the answer unreadable, so
  the model has failed. An empty list is a valid answer. It gets unit tests with a table of answers, as the readers of
  other questions have.
- **Known words** are left out by comparing the trimmed, lowercased word with the stored ones. Reason: the article counts,
  so the lemmas of `known_lemmas` would be wrong here.

### Client: `source-pages/` - state

- **`usePageWords(sourceId, page)`** holds a reducer's state: `selected: Area[]` and `confirmed: { id, areas, words | null }[]`,
  where `null` means still being asked. It offers `select`, `remove`, `cancel` and `confirm`. The numbers of selected areas are their
  positions. "Loading regions" is shown while any entry has no words.
- **Confirming** moves the selected areas into a new entry and calls the mutation `useFindWords`. `mutateAsync` settles each
  call by its entry's id: success stores the words, failure removes the entry. Reason: `mutate`'s callbacks only report the
  latest of several calls running at once. An answer for an entry that is gone changes nothing.
- **The state lives in `PageContent`, keyed by file name and page number.** Reason: areas belong to one page, and React then
  forgets them when another page, PDF or source is shown, or the same PDF is replaced.
- Areas are kept in points and drawn in percent of the page. Reason: they follow every change of the page's size.

### Client: `source-pages/` - pure functions

- **`areas.ts`**: `areaBetween(start, end, page)` in any direction and cut at the page's edges, `overlap(a, b)` (touching is no overlap)
  and `contains(area, point)`.
- **`found-words.ts`**: `wordsFor(piece, confirmed)` gives the found words, each once, that a piece stands for. A piece's upper left
  corner is that of its text, turned with it, not that of its frame.

### Client: `source-pages/` - dragging

- **`useAreaDrag`** gives the page's SVG its pointer handlers. A drag starts only when the event's target is the SVG itself, the
  pointer is a mouse and the main button is pressed. Reason: each piece's frame takes pointer events
  (`pointer-events="all"`), so a target other than the SVG means that the drag started on text. A finger stays with the
  browser, which scrolls.
- The pointer is captured, so a drag ends properly outside the page. While dragging, the SVG has `select-none`.
  `pointercancel` drops the drag.
- On release the area is added when it is more than 5 screen pixels wide and high and overlaps no selected area.
- Confirmed when trying it in Chromium: starting on the SVG, not on text; no text gets selected; a drag released above
  the page ends at its edge; a finger scrolls and selects nothing.
- Selecting is offered when the source has been read and its card types are exactly Vocabulary. Otherwise the SVG has no
  handlers.

### Client: `source-pages/` - what is shown

- **`PageArea.tsx`**: a `<section>` over the SVG with `pointer-events-none`, so the text below stays usable. A selected one is
  named "Selected area N", with its number and an icon button "Remove selection" on its upper corners; a confirmed one is named
  "Extracted region". The rectangle being dragged is dashed and hidden from assistive technology.
- **`SelectionBar.tsx`**: fixed at the bottom right of the screen, clear of the device's own areas. It holds the spinner
  "Loading regions" (role `status`), "Cancel selection" (outline) and "Confirm selection" (primary) with the number as part of its text. While
  it is shown, the page has room below it. Alternative: `sticky`, which would not be at the bottom of the screen below a short page.
- **A highlighted piece** has a `warn` frame and `warn-soft` text (tokens of `DESIGN.md`). Its `<text>` gets `role="mark"` and
  `aria-description="Card does not exist"`. Reason: `mark` is the role of highlighted text, and the piece keeps its place.
- **A piece for several words** (`SeveralWords.tsx`) has its `<g>` as the trigger of a popover (`popover` added with the shadcn CLI,
  on Base UI), with role `button`, the same description, and a list of the words. In the trial the mouse, Enter and Escape worked,
  and the list opened at the piece.

### External services and test helpers

- `mock_ai/server.mjs`: the readers of the four request shapes also take the forms with pictures. Questions whose answer has
  `words` are recorded with model, prompt and pictures under `GET /word-requests`. Answers, holding and refusing by model exist.
- `test/ai.ts`: `wordRequests()` and `answerWords(words, model?)`, where a word may leave out `forms` and `examples`.
- `test/pdf-making.ts`: `PdfText` gets a colour. Page 9 of `textbook` gets the words and examples the scenarios name, those from "aber" to
  "Vor der Abfahrt rufe ich an." in red, those from "der Absender" on in blue, and "Seite 9" in black.
- `test/pictures.ts`: `pictureContent(page, png)` decodes a picture in the browser and returns its size and the colours of its
  print. Reason: colours and proportions prove which part of which page was sent, without reading text from pixels.
- `test/page-areas.ts`: the locators of areas and buttons, and `dragAround(page, first, last)`, which presses the mouse 8 pixels
  outside the first text and releases it as far outside the last. It first waits for the source's name as the
  heading, since selecting is offered only then.
- The finger is sent through Chromium's DevTools protocol (`Input.dispatchTouchEvent`), in a context with touch.

## Scenario coverage

`areas` is the new `test/tests/page-areas.ui.test.ts` and `words` the new `test/tests/page-words.ui.test.ts`, both `ui` tests. `words api` is the
new `test/tests/page-words.api.test.ts`, for requests no UI can send.

| Scenario | Test |
| --- | --- |
| Dragging selects an area | areas: "dragging selects an area" |
| Dragging upwards | areas: "dragging upwards selects the same area" |
| Drags without effect | areas: "a drag from text and a flat one select nothing" |
| An overlapping area is not added | areas: "an overlapping area is not added" |
| Releasing outside the page | areas: "a drag released outside the page ends at its edge" |
| The window becomes narrower | areas: "an area follows the size of the page" |
| Multiple areas can be selected before confirmation | areas: "selects several areas before confirming" |
| The buttons stay in view | areas: "the buttons stay in view while scrolling" |
| Removing the first of two areas | areas: "removing an area renumbers the others" |
| Cancel selection clears all areas | areas: "cancelling removes the areas" |
| A source for sentences | areas: "a source for sentences offers no selecting" |
| Scrolling a page with a finger | areas: "a finger scrolls the page" |
| Cancelling also clears the words found before | words: "cancelling also clears the words found before" |
| Two areas are one request | words: "two areas are one request with their pictures" |
| The PDF shown is read | words: "reads the PDF shown, not the one opened last" |
| The models take a while | words: "the page stays usable while words are being found" |
| Drag to select words highlights matching words | words: "highlights the words found" |
| A found word that is also printed elsewhere | words: "a word printed elsewhere is not highlighted there" |
| Printed hints are ignored | words: "ignores printed hints and case" |
| One piece, two words | words: "a piece for several words lists them" |
| Drag to select multiple areas highlights matching words | words: "finds the words of further areas" |
| What the models are asked for | words: "asks for dictionary forms of learning material" |
| An area without vocabulary | words: "an area without vocabulary highlights nothing" |
| Forms of nouns and verbs | words: "asks for the forms of nouns and verbs" |
| Adjectives get comparative and superlative | words: "asks for the comparison of adjectives" |
| Word list with examples | words: "copies the examples of a word list" |
| Word list with forms and examples | words: "expands the forms a word list hints at" |
| Flowing text | words: "asks for a new example for flowing text" |
| A known word is not highlighted | words: "leaves out known words" |
| A known noun with its article | words: "leaves out a known noun with its article" |
| Word extraction only uses enabled models | words: "asks every enabled model and no other" |
| The primary model's words count | words: "the primary model's words count" |
| Another model takes over | words: "another model takes over from the primary one" |
| No primary model | words: "tells that Extraction has no primary model" |
| Every model fails | words: "tells that every model failed" |
| Refused for billing reasons | words: "explains a refusal for billing reasons" |
| A second try succeeds | words: "an area can be selected again after a failure" |
| Another page starts without areas | words: "another page starts without areas" |
| Reloading clears the areas | words: "reloading clears the areas" |
| Finding words requires permission to create decks | words api: "refuses to find words without permission to create decks" |
| Requests that make no sense | words api: "refuses requests that make no sense" |

"refuses to find words without permission to create decks" then sends the same request as a learner who may, and gets the
words: that proves the request is otherwise valid. "ignores printed hints and case" also has the piece "Kollege/Kollegin" with the
found word "der Kollege", for the slash. "asks every enabled model and no other" checks that each of the three request
shapes carries the picture, and "another model takes over from the primary one" does so for Anthropic's.

## Risks / Trade-offs

- [In a dense word list the frames of the lines touch, so there is little empty place to start a drag] → The margins and the
  gaps between columns remain, and only the upper left corner of a text has to be inside.
- [A short piece such as "der" stands for every found word containing it] → As specified; the list shows which words those are.
- [An error notification covers the buttons at the bottom right for a few seconds] → It goes away by itself or when swiped.
- [`hayro` cannot draw every PDF feature] → The models then miss that part of a picture; the text of the page is not affected.
- [`hayro` adds 13 crates to the build] → The trial, with all its dependencies, compiled in 13 s with `e2e` on 24 cores;
  CI caches the layer of dependencies.
- [A request lasts as long as the slowest model, up to 5 minutes] → As for the other questions to chat models; the page
  stays usable.

## Open questions

- **Leaving the page while words are being found.** Chosen: the answer is dropped, though the calls are logged; a failure still
  shows its notification.
- **Cancelling while words are being found.** Chosen: their areas go too, and the answer is ignored, as "the page then looks as
  it did before anything was selected".
- **Going back to a page.** Chosen: it starts without areas, as the specs only ask for them on the page shown.
- **A pen.** Chosen: it behaves like a finger, because browsers scroll with it.
- **A PDF replaced by a newer edition in another tab.** Chosen: the stored file of that name is read, so the pictures can differ
  from the page shown until it is opened again.
