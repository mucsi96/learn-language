# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Reading a page**: `POST /api/source-page` reads a page on every visit and makes it the last visited one. The client never keeps a page it has left
  (`gcTime: 0`) and never reads an open one again by itself.
- **Areas of the session**: `SourceWordsProvider` keeps the selected and confirmed areas of every source in memory. Cancelling and reloading clear them,
  and `useForgetPdfAreas` drops those on a PDF that was uploaded anew.
- **Areas on the server**: `source_pages/words` parses areas (`Area`, `PlacedArea`, `by_pdf`), and `pdf_page` checks that each is on its page. Their edges
  are single-precision points, as the page's own size. Those of the client are double-precision.
- **Creating cards**: `useCardCreation` runs `useDraftCompletion`, which calls `onDone` with the number of completed cards. `CompletionDialog` offers
  "Close" as soon as every card is completed or failed.
- **PDFs**: a file is shared by all sources with a PDF of its name. Both ways of replacing it go through `documents::save_file`.
- **Schema**: `schema.sql` defines `extraction_regions`, which no migration has created yet.

## Goals / Non-Goals

**Goals:** the server alone knows what is remembered, and the client shows it together with the areas of the session.

**Non-Goals:** nothing tells from which area a card came. Remembered areas are not removed one by one, and found words are still not stored.

## Decisions

### Data model

- **`extraction_regions`, exactly as in `schema.sql`**, with its index and its foreign key to `sources` (`ON DELETE CASCADE`), in one migration
  `create_extraction_regions`, and `schema.rs` regenerated. Deleting a source thus forgets its areas without further code.
- A row is one area: its source, its page, its PDF by `document_id`, and its left top corner, width and height in points. Reason: points belong to the page,
  so the size of the screen does not matter.
- `document_id` may be empty and has no foreign key in the schema. Every row we write has it, and only rows of the PDF shown are read.

### Server: modules

- **`documents/areas.rs`** owns the table: `remember_areas`, `areas_on` (a page of a document) and `forget_areas` (all on the PDFs of a file name, called by
  `save_file` only). Reason: replacing a file must forget its areas, so both belong to the module that stores files.
- **`source_pages/areas.rs`** has the new route, and what it shares with finding words, which moves there from `words/mod.rs`: `SelectedArea`, `by_pdf`, and
  getting the source's documents and their contents by file name, which is not found when one is missing.
- **`pdf_page::check(pdfs, areas)`** tells whether every area is on its page, without drawing. It shares parsing and `page_around` with `pictures`.
  `Area` gets the conversions from and to corner, width and height, and is serialized as its four edges.

### Server: API

- **`POST /api/source-page` also answers `rememberedAreas`**, a list of `{ "left", "top", "right", "bottom" }`, empty without any. Reason: each visit then shows
  what is remembered at that moment, in one request and without the outlines appearing late. Alternative: a route of its own for the areas of
  the source. It would be a second request with its own failure, and could disagree with the page after a replacement.
- **`POST /api/source-page/areas`** in `source_pages::areas::remember`, with the same areas as `POST /api/source-page/words`:

  ```json
  { "sourceId": "goethe-a1",
    "areas": [{ "fileName": "Wortliste.pdf", "page": 9, "edges": { "left": 50.5, "top": 60.25, "right": 400, "bottom": 150 } }] }
  ```

  - 204 when all are remembered. It needs `CreateDeck` (403).
  - 404 for an unknown source or a PDF it does not have, also when the source is deleted meanwhile (foreign key violation).
  - 400 for no area at all, an empty one, one that reaches beyond its page, and a page the PDF does not have. 409 for a file that is not a readable PDF, as when finding words.
  - All areas are checked first and then added by one `INSERT`, so either all are remembered or none.
  - An area that is remembered already, or twice in the request, is stored once. Reason: the client can then send the same areas again, and needs no record
    of what was remembered.

### Server: replacing a PDF

- **`save_file` forgets the areas in the same transaction**, when it has changed the content of a file. The upsert gets the condition that the data
  differ, so its number of rows tells this. Reason: uploading the same file again, as for a second source, replaces nothing, so what was remembered stays
  right. When storing fails, the transaction keeps the areas.

### Client: outlining

- **The cached page is the only place for remembered areas.** `SourcePage` gets `rememberedAreas`. `useRememberAreas(sourceId)` in `source-pages/api.ts` is the
  mutation for the new route and, when it succeeds, adds the areas to the cached page they are on. Reason: after that, "Cancel selection" can clear the
  session as it does today. Reading the page again would make it the last visited one once more. Every other page is read when it is opened.
- **`PageContent` outlines the remembered areas and those confirmed areas that are not among them.** `coverSamePart(one, other)` in `areas.ts` compares the edges in
  single precision (`Math.fround`), the one the server keeps, and is also used when areas are added to the cached page. Confirmed areas are
  compared with remembered ones only, so selecting the same place twice still shows two until they are remembered.
- **Words are looked up in confirmed areas only**, as today. So nothing in a remembered area is highlighted or counted, and no model is asked.
- `PageArea` shows both kinds alike. Its state `confirmed` becomes `extracted`. An outline takes no pointer events and the reducer compares a new
  area with selected ones only, so selecting over a remembered area needs no change. Nor does a failure, which drops only the request's own areas.

### Client: remembering

- **`useCardCreation` gets the confirmed requests** and, on `create`, keeps the areas of those whose words are found. When all cards are finished and at least
  one is completed, it sends these areas. Reason: areas confirmed meanwhile are not meant, and the learner may have cancelled.
- **Every creation sends all of them, also those sent before.** Reason: areas that could not be remembered are then sent with the next cards without any
  record of the failure. They are gone once the learner cancels or reloads, as the specs want.
- **"Close" waits for it.** `useCardCreation` returns `isRemembering`, true from `create` until the request is answered or known to be unnecessary, and
  `CompletionDialog` gets the optional `isBusy`, which keeps it unfinished. Reason: a flag set only after the last card would show "Close" for a moment.
  The Cards page does not pass it.
- **Failure**: the mutation is not `silent`, so the app's notification gives the server's reason. `useCardCreation` goes on as after a success.

### External services and test helpers

- The AI mock needs no change. A failure is arranged with `page.route` on `/api/source-page/areas` (or the upload), answered with 503 and `{ "error": "Service unavailable" }`.
- `test/db.ts` gets `rememberArea({ sourceId, fileName, page, edges })` and `rememberedAreas(sourceId)`, which answers file name, page and edges.
- `test/page-areas.ts` gets `abfahrtArea`, the edges on page 9 around "aber" to "Vor der Abfahrt rufe ich an." in points.
- `createCards`, `findNewWords` and `completions` move from `creating-cards.ui.test.ts` to the new `test/creating-cards.ts`, and filling in the dialog for a PDF
  source (`addPdfSource` and what it uses) from `pdf-sources.ui.test.ts` to the new `test/pdf-sources.ts`.
- `createKursbuch` in `test/page-areas.ts` already has the two PDFs of the scenarios.

## Scenario coverage

`remembered` is the new `test/tests/remembered-areas.ui.test.ts`, a `ui` test file. `remembered api` is the new `test/tests/remembered-areas.api.test.ts`, for requests no
UI can send.

| Scenario | Test |
| --- | --- |
| Creating cards remembers the area | remembered: "creating cards remembers the area" |
| The area is still outlined after closing the dialog | remembered: "creating cards remembers the area" |
| Coming back to the page | remembered: "creating cards remembers the area" |
| Areas of several pages | remembered: "remembers the areas of several pages" |
| An area whose words all had cards | remembered: "remembers an area whose words all had cards" |
| Some cards fail | remembered: "remembers the area when some cards fail" |
| Every card fails | remembered: "remembers nothing when every card fails" |
| Leaving before creating has ended | remembered: "remembers nothing when the learner leaves before the end" |
| Only the outline comes back | remembered: "only the outline comes back" |
| On a phone-sized screen | remembered: "the outline follows the page on a phone" |
| Creating cards twice from the same area | remembered: "an area is outlined once however often cards are created" |
| Another PDF of the source has none | remembered: "another PDF of the source has none" |
| Cards from two PDFs at once | remembered: "remembers the areas of two PDFs" |
| Another source with the same PDF has none | remembered: "another source with the same PDF has none" |
| Finding the words again | remembered: "finds words again inside a remembered area" |
| Finding the words fails | remembered: "a failure keeps the remembered area" |
| The cards are deleted | remembered: "stays when its cards are deleted" |
| The source gets another card type | remembered: "stays when the source gets another card type" |
| The source is deleted and added again | remembered: "a source added again starts without areas" |
| A newer edition forgets the remembered areas | remembered: "a newer edition forgets the areas on it" |
| Replaced while adding another source | remembered: "replacing a PDF while adding a source forgets its areas" |
| Replacing fails | remembered: "a failed upload keeps the areas" |
| Remembering fails once | remembered: "areas that cannot be remembered are remembered with the next cards" |
| Remembering areas requires permission to create decks | remembered api: "refuses to remember areas without permission to create decks" |
| Requests to remember areas that make no sense | remembered api: "refuses requests that make no sense" |
| Cancel selection clears all areas | `page-areas.ui.test.ts`: "cancelling removes the areas" (exists) |
| Cancelling also clears the words found before | `page-words.ui.test.ts`: "cancelling also clears the words found before" (exists) |
| Cancelling clears all pages | `areas-across-pages.ui.test.ts`: "cancelling clears all pages" (exists) |
| Cancelling keeps the remembered areas | remembered: "cancelling keeps the remembered areas" |
| Another page starts without areas | `page-words.ui.test.ts`: "another page starts without areas" (exists) |
| Reloading clears the areas | `page-words.ui.test.ts`: "reloading clears the areas" (exists) |
| Reloading clears the areas of other pages | `areas-across-pages.ui.test.ts`: "reloading clears the areas of other pages" (exists) |
| Reloading keeps only the remembered areas | remembered: "reloading keeps only the remembered areas" |

- "creating cards remembers the area" checks the stored area against the corners of the drag, closes the dialog, turns to page 10 and back, and then reloads, so it
  asserts every THEN of its three scenarios.
- "remembers nothing when the learner leaves before the end" lets the models answer after the reload and waits until their call is logged, before it checks that
  nothing is remembered.
- "refuses to remember areas without permission to create decks" then sends the same request twice as a learner who may, and finds the area once.
- "replacing a PDF while adding a source forgets its areas" first adds a source with the same file, which keeps the area.
- "refuses to read a page without permission to create decks" (`source-pages.api.test.ts`) compares the whole answer, so it gets `rememberedAreas`.
- No unit tests: comparing edges and converting corners are single expressions that the tests above exercise.

## Risks / Trade-offs

- [A PDF is replaced in another tab while this one still has confirmed areas on it] → Creating cards here would remember them for the new edition, or be refused
  when they do not fit its pages. This needs two tabs at the same moment, the cards are kept in both cases, and cancelling ends it.
- [Areas are sent again with every creation of a session] → A few numbers each, and the server stores them once.
- [Checking the areas parses the PDFs once more] → It runs off the async workers like reading a page, after work with models that takes far longer.

## Open questions

- **The same file is uploaded again.** Chosen: its areas stay, as the specs speak of another file. The areas of the session are still cleared, as today.
- **The learner leaves the page viewer, but not the app, while cards are created.** Chosen: this gives up the remaining cards and so ends creating. The areas are
  remembered when a card had been completed by then. The specs rule out only leaving or reloading the app.
- **Areas in which no word was found.** Chosen: remembered as well, as the models have answered for them.
- **The same place confirmed twice before it is remembered.** Chosen: outlined twice, as today. The specs want one outline for remembered areas.
- **A source replaced by adding one under its identifier.** Chosen: its areas stay, as its cards and PDFs do.
