# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Client**: `usePageWords` keeps the selected and confirmed areas of one page in a reducer inside `PageContent`, which is
  keyed by PDF and page, so React forgets them with every turn of the page. `SelectionBar` is part of `PageContent`, too.
  `SourcePageViewer` is keyed by source and goes away when the learner leaves it. Areas are kept in points of their page.
- **Server**: `POST /api/source-page/words` takes the areas of one page of one PDF. `pdf_page::pictures` parses that PDF, checks
  the areas and draws them.
- **Files**: a PDF is stored once under its name. Sources with a PDF of the same name share it, so replacing it changes
  the pages of all of them.

## Goals / Non-Goals

**Goals:** one place in the client that knows every area of every source; the page viewer shows the part of it that
belongs to the page shown.

**Non-Goals:** no table, column or migration, and nothing in the browser's storage: areas last until the app is reloaded.
No limit on the number of areas.

## Decisions

### Server: areas of several pages in one request

- **`POST /api/source-page/words`** gets the place of each area with the area. Body:
  `{ "sourceId", "areas": [{ "fileName", "page", "edges": { "left", "top", "right", "bottom" } }] }`, in the order of their numbers. The
  answer stays `{ "words": [...] }`. Reason: the order of selecting can alternate between pages, so a list grouped by page
  could not carry it. `edges` is an object of its own because Serde cannot refuse unknown fields of a flattened one.
- **Refusals** stay: 403 without the role; 404 for an unknown source or any PDF it does not have; 400 for no area, or any
  that is empty, reaches beyond its page or is on a page its PDF does not have; 409 for an unreadable PDF, without a
  primary model and when every model failed; 402 for billing. One wrong area refuses the whole request.
- **Order of work** stays: find every named PDF, the models and the source's settings, load each PDF once, give the
  connection back, draw, ask, then read the known words. Reason: no model is asked for a request that is refused.
- **`pdf_page::pictures(pdfs: Vec<Vec<u8>>, areas: &[PlacedArea])`**, where `PlacedArea { pdf: usize, page: usize, edges: Area }` names its PDF
  by its position. It parses each PDF once, checks all areas, and only then draws them in the given order, with one
  `RenderCache` per PDF. Reason: the module stays the only one that knows the PDF library, and its caller neither
  regroups pictures nor sorts them. Alternative: a call per area, which would parse a PDF of up to 10 MB again and again.
- **The prompt** speaks of parts of one or more pages, and of "each page" where it describes the layout. Reason: the
  pictures can now come from different pages, and the layout is the same for all pages of a source.

### Client: `source-pages/` - where areas are kept

- **`source-words.tsx`** has `SourceWordsProvider`, placed in `App` around everything it shows. It holds a reducer's state: a `Map` from the
  source's identifier to `{ selected: PlacedArea[], confirmed: { id, areas: PlacedArea[], words | null }[] }`.
  - Reason for the place: `App` stays while the learner moves through the app and starts anew with a reload, which is
    exactly how long areas last. `TurnSlotProvider` is there for the same reason.
  - Alternatives: the query cache, which is for what the server knows; state in `App` handed down as props, which would
    pass through components that have no use for it.
- **`PlacedArea = { fileName, page, edges: Area }`** in `areas.ts`, the shape the request has. `fileName` is the one the server answered
  with the page, so an address that names no PDF leads to the same areas.
- **The actions** are those of today with the source's identifier, and `pdfReplaced`. `selected` refuses an area only when it
  overlaps a selected one of the same page and PDF. The number of an area is its position among all selected ones of the
  source, so renumbering after a removal needs no code.
- **`useSourceWords(sourceId)`** in `useSourceWords.ts` replaces `usePageWords` and offers `selected`, `confirmed`, `select`, `remove`, `cancel` and
  `confirm` for the whole source. A file of its own, as it needs the API of the feature, which itself needs `source-words.tsx`.
  - The ids of confirmed entries are counted in the provider. Reason: a counter in the hook would start again when the
    learner comes back, while an earlier request may still be running.
  - The promise of `mutateAsync` settles also after the viewer is gone, and the provider is still there to take the
    result. The error notification comes from the mutation cache, so it is shown wherever the learner is.
- **Every source keeps its own entry.** An answer for an entry that is gone changes nothing, as today.

### Client: `source-pages/` - what a page shows

- **`PageContent`** gets the source's areas and shows those of its page: selected ones with their number in the source, and
  for each confirmed entry the areas on this page. `wordsFor` gets the entries with only these areas and stays as it is.
  Reason: a piece then stands for all words of a request that has an area around it, whichever area they were found in.
- `PageContent` stays keyed by PDF and page, so that a drag ends with its page.
- **`SelectionBar` moves to `SourcePageViewer`**, below the page. Reason: the number, "Cancel selection" and "Loading regions" concern
  the whole source, and so they also stay while a page is being loaded or cannot be read.
- **Pages of different sizes** need nothing new: an area is in points of its own page and drawn in percent of it.

### Client: replaced PDFs

- **`useForgetPdfAreas()`** in `source-words.tsx` gives a function that removes all areas on a PDF by its file name, in every source. An entry
  without areas left is gone, also when its words are still being found; other areas of the entry stay and get their words.
- **`useAddPdf`** calls it together with the reset of the replaced page, after the source has been read again. Reason: until
  then the replaced page is still shown, and an area could be selected on it.
- **`useUploadPdf`** of the Add Source dialog calls it as well. Reason: it replaces a stored PDF of the same name, too.
- For a PDF that is new the call removes nothing, so neither has to know whether it replaced one.

### External services and test helpers

- The AI mock needs no change: it already records the pictures of each question in their order.
- `test/pdf-making.ts`: page 10 of `textbook` gets "ankommen" and below it "die Ankunft", in blue, unless it is the last page. The texts on
  page 9 stay red and blue. `makePdf` takes the size of a page (A4 without one), for the PDF with a wider second page.
  `source-pages.api.test.ts` lists the texts of page 10, so it gets the two new ones.
- `test/page-areas.ts`: `createKursbuch()` with "der Apfel" in red on page 1 of "Teil 1.pdf" and "die Birne" in blue at the same place of
  "Teil 2.pdf", which "reads the PDF shown, not the one opened last" then uses too.
- `highlighted`, `loadingRegions`, `noCard` and the reading of the colours of a request's pictures move from `page-words.ui.test.ts` to
  `test/page-areas.ts`, as the new test file needs them as well.

## Scenario coverage

`areas` is `test/tests/page-areas.ui.test.ts`, `words` is `test/tests/page-words.ui.test.ts`, and `across` is the new
`test/tests/areas-across-pages.ui.test.ts`, all `ui` tests. `words api` is `test/tests/page-words.api.test.ts`, for requests no UI can send.

| Scenario | Test |
| --- | --- |
| Selections persist across page navigation | across: "a selected area is kept while turning pages" |
| Confirmed areas persist when finding words on the next page | across: "words found stay on their page while more are found on the next" |
| Going to a page by its number | across: "a selected area is there again when going to its page by number" |
| Another PDF of the source | across: "each PDF of a source shows its own areas" |
| Coming back from the cards | across: "areas and words are there again after visiting the cards" |
| Another source has its own areas | across: "another source has its own areas" |
| A wider page follows | across: "areas fit pages of different sizes" |
| A word printed on both pages | across: "a word found once is highlighted in the areas of both pages" |
| A newer edition starts without areas | across: "a newer edition of a PDF starts without areas" |
| Drags without effect | areas: "a drag from text and a flat one select nothing" (exists) |
| An overlapping area is not added | areas: "an overlapping area is not added" (exists) |
| The same place on another page | across: "the same place can be selected on another page" |
| Multiple areas can be selected before confirmation | areas: "selects several areas before confirming" (exists) |
| The buttons stay in view | areas: "the buttons stay in view while scrolling" (exists) |
| Numbers continue on the next page | across: "numbers continue on the next page" |
| Removing the first of two areas | areas: "removing an area renumbers the others" (exists) |
| Removing an area renumbers those on other pages | across: "removing an area renumbers those on other pages" |
| Cancel selection clears all areas | areas: "cancelling removes the areas" (exists) |
| Cancelling also clears the words found before | words: "cancelling also clears the words found before" (exists) |
| Cancelling clears all pages | across: "cancelling clears all pages" |
| Two areas are one request | words: "two areas are one request with their pictures" (exists) |
| The PDF shown is read | words: "reads the PDF shown, not the one opened last" (exists) |
| Areas of different pages are one request | across: "areas of two pages are one request" |
| The order of selecting counts, not that of the pages | across: "pictures are in the order of selecting" |
| Areas of two PDFs of a source | across: "areas of two PDFs are one request" |
| The models take a while | words: "the page stays usable while words are being found" (exists) |
| Turning the page while the models are being asked | across: "words found while another page is shown are there on return" |
| A second try succeeds | words: "an area can be selected again after a failure" (exists) |
| A failed request over two pages | across: "a failed request leaves no areas on any page" |
| Another page starts without areas | words: "another page starts without areas" (changed: "Confirm selection" shows 1) |
| Reloading clears the areas | words: "reloading clears the areas" (exists) |
| Reloading clears the areas of other pages | across: "reloading clears the areas of other pages" |
| Finding words requires permission to create decks | words api: "refuses to find words without permission to create decks" (new body) |
| Requests that make no sense | words api: "refuses requests that make no sense" (new body) |
| One area that makes no sense among several | words api: "refuses a request with one area that makes no sense" |

Beyond the scenarios, `across` has "a newer edition starts without the words found before" for the confirmed areas that the
requirement also names, and "a PDF replaced by adding a source loses its areas" for the second way to replace a file.

Which part of which page was sent is told by the colours of the pictures, as in the existing tests. For "Lesebuch" and "Kursbuch" each page
is printed in a colour of its own.

## Risks / Trade-offs

- [Areas on pages not shown are easy to forget] → As specified, the number on "Confirm selection" counts them.
- [A request with areas of many PDFs holds all these files in memory, up to 10 MB each] → A source has few PDFs, and each is
  loaded once and freed after drawing.
- [Many areas make a large question, which a model may refuse] → As today: the reason is shown and the areas are gone.
- [A PDF replaced on another device leaves areas that no longer fit] → They last only until a reload, and "Cancel selection"
  removes them. An area beyond the new page is refused, so no model is asked for it.

## Open questions

- **Leaving the page viewer while words are being found.** The specs ask for the result after turning pages. Chosen: also
  after leaving the viewer, as the areas are kept in one place for both.
- **Cancelling while words are being found.** Chosen: as today, their areas go too and the answer is ignored.
- **A PDF that several sources share is replaced.** The specs speak of the source it is replaced in. Chosen: the areas on it
  go in every source, however it was replaced, because the pages have changed in all of them.
- **A source deleted, or no longer only for vocabulary, while it has areas.** Chosen: nothing special. Its areas are kept until
  they are cancelled, confirmed or the app is reloaded. A request for a PDF the source no longer has fails as not found,
  which removes them.
- **The buttons while a page is loading or cannot be read.** Chosen: they are shown, as the areas do not depend on that page.
