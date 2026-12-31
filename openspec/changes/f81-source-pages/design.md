# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Sources**: `server/src/sources/` creates, changes and lists sources. The identifier travels in the query, because it
  may be empty. `store::save` inserts a source or replaces the settings of the one that has its identifier. The table
  `sources` already has `start_page`, `format_type` and `bookmarked_page`; nothing reads or writes them yet.
- **Dialogs**: `SourceForm.tsx` is the form of both the Add and the Edit Source dialog. It offers one source type.
- **Files**: pictures and audio are stored in PostgreSQL as `bytea`. The server has no other storage and its file system
  is read-only. `extract::Bytes` reads a raw body up to the route's `DefaultBodyLimit` and answers one that is too large
  only after receiving it, so the browser sees the answer.
- **Pages of the app**: `App.tsx` maps the path to a page. `lib/location.ts` changes the address without touching the
  scroll position. The window scrolls, except on the study page.
- **Failures**: every failed query or mutation shows "An error occurred." with the server's reason. Only 429 is retried.

## Goals / Non-Goals

**Goals:** the server extracts the text of one page at a time; the client only draws it. The same positions can later
serve selecting words on a page (F83).

**Non-Goals:** no rendering of pictures or fonts, no second PDF for a source (F82), no removal of stored files (F108), no
cache of files or extracted pages, no new container or cloud storage.

## Decisions

### Data model

- **`documents` exactly as in the `db` skill's `schema.sql`**, created with its foreign key `document_source_id_fkey`
  inline. A PDF source has one row; `page_number` stays null for PDFs. Reason: it is the contract, and `ON DELETE
  CASCADE` already lets a deleted source give up its PDF.
- **A new table for the files**, added to `schema.sql` in the same pull request as its migration:

  ```sql
  CREATE TABLE document_files (
      file_name character varying(255) NOT NULL,
      data bytea NOT NULL,
      CONSTRAINT document_files_pkey PRIMARY KEY (file_name)
  );
  ```

  Reason: PDFs are told apart by their file name, so the name is the key and a second upload replaces the content for
  every source at once. PostgreSQL is where the other media are, so nothing new has to be run, mocked or backed up.
  Alternative: object storage, which needs a new cloud resource, credentials and a mock for at most a few textbooks.
  `documents.file_name` gets no foreign key, because existing definitions stay as they are. Creating a source checks
  that the file exists instead.
- **`sources`** needs no new column. `start_page` holds the start page, `bookmarked_page` the last visited page (null
  until one is visited). `bookmarked_document_id` stays unused until F82.
- **Stored values:** `source_type` `PDF`; `format_type` `WORD_LIST_WITH_EXAMPLES`, `WORD_LIST_WITH_FORMS_AND_EXAMPLES`,
  `FLOWING_TEXT` or null. Reason: they follow the existing upper-case values.

### Server: `documents/` - the PDFs and whose they are

- `mod.rs` has the upload route and `store.rs` the queries: save a file, whether a file exists, attach a file to a source
  unless it already has it, and the content of a source's first PDF (lowest `documents.id`). Reason: `sources` and
  `source_pages` both need it, and neither should know how files are stored.
- **`PUT /api/documents?fileName=<name>`** with the PDF as the raw body, for `CreateDeck`. Answers 204.
  - 400 `Only PDF files are allowed` unless the name ends in `.pdf` in any case and has at most 255 characters.
  - 413 above 10 MB (`10 * 1024 * 1024` bytes, set as the route's `DefaultBodyLimit`); 403 without the role.
  - It does not look into the file: that waits until a page is opened.
  - Reason: `PUT` because the same name replaces the same file; a raw body because `extract::Bytes` already handles it
    and multipart would need another extractor.

### Server: `sources/` - PDF as a source type

- **The type and its content are one enum** in `NewSource`: `Json`, `EbookDictionary` or
  `Pdf { file_name, start_page, format_type }`. Reason: a PDF source without a file cannot be expressed.
- **`POST /api/sources`** also takes `sourceType: "PDF"` with `fileName`, `startPage` (missing or null: 1) and
  `formatType` (missing or null: none). It answers 400 when the file name is missing or was not uploaded, the start page
  is below 1, a needed format type is missing, or any of the three is sent for a JSON source.
- **One pure rule for the format type**, `format_type_for(card_types, chosen)`: with vocabulary the chosen one, which is
  required; without it but with speech or grammar, flowing text; with only simple cards none. It has no unit test, as
  the scenarios cover each of its cases.
- **Typing practice is stored as off for a PDF**, whatever is sent. Reason: the rule then has one place, and the form may
  keep a choice made before the source type was switched.
- **Saving under a taken identifier** writes start page and format type (null for JSON), clears `bookmarked_page` and
  attaches the file, in one transaction. The documents already there stay, so the first PDF remains the one shown.
- **`PUT /api/source`** also takes `startPage` (null keeps the stored one) and `formatType`. The handler reads the source
  first, because only a PDF source may have them: for another type they are refused with 400. The format type follows
  the rule above; where the rule gives none, the stored one is kept.
- **`openingPage`** in `GET /api/sources` and `GET /api/source`: for a PDF source the last visited page, else the start
  page, else 1; null for other types. One pure function computes it. The menu links to it and the Edit dialog shows it
  as "Start Page". `GET /api/source` also returns `formatType`.
- `pub(crate) remember_page(conn, id, page)` writes `bookmarked_page` for `source_pages`.

### Server: `source_pages/` - reading a page

- **`POST /api/source-page?id=<source>&page=<number>`** without a body, for `CreateDeck`, answers 200 with

  ```json
  { "page": 9, "pageCount": 29, "width": 595.0, "height": 842.0,
    "pieces": [{ "text": "die Abfahrt", "x": 60.0, "y": 142.0, "width": 54.4, "size": 11.0, "angle": 0.0 }] }
  ```

  in PDF points from the page's top left corner; `x` and `y` are the start of the baseline. `page` is the requested
  number (a 64-bit integer) moved into the range 1 to `pageCount`.
  - 404 when there is no such source or it has no PDF; 409 `The file is not a readable PDF` when the file cannot be
    parsed or has no pages. Both variants of `AppError` exist.
  - **It also remembers the page**, after extracting it. Reason: the remembered page is by definition the page that could
    be shown, moved into range, and only the server knows both. One request keeps them together; a second one could
    fail or arrive alone.
  - Reason for `POST`: the request changes data, so it must come from the app's own site. The Fetch Metadata layer
    refuses a `POST` from another site, but lets a `GET` through when it is a navigation, such as a followed link.
    Repeating the request gives the same result.
- **`pdf_page.rs`** turns bytes and a page number into the page's size, count and glyphs with
  [`hayro-interpret`](https://docs.rs/hayro-interpret) 0.10: a `Device` that keeps the text, position, advance, size and
  direction of every glyph and ignores drawing. It runs in `spawn_blocking`.
  - Reason: a maintained crate in safe Rust under MIT/Apache-2.0, which resolves font encodings and page rotation and
    parses only the objects a page needs. In a trial with hand-made PDFs, a page of a 9 MB file took 6 ms and 15 MB of
    memory, rotation, umlauts and spacing came out right, and "PDF content" was refused as an invalid PDF.
  - Alternatives: `pdf-extract` loads the whole document into objects, a risk within the server's 128 MB. PDF.js in the
    browser would download the whole file and leave F83, which works on the server, without positions.
- **`pieces.rs`** joins glyphs to pieces, as a pure function with table-driven unit tests:
  1. Glyphs with the same direction and nearly the same baseline (within 0.3 of the font size) are a line, sorted along it.
  2. A gap of more than one font size starts a new piece. A blank glyph, or a gap of more than 0.2 of the font size, is one
     space. Blank glyphs have no extent of their own, so columns set with many spaces are split too.
  3. A glyph that repeats the one before it at nearly the same place (bold made by printing twice) is dropped.
  4. Glyphs without a known character and those outside the page are left out, as are blank pieces.
  5. Pieces are ordered from top to bottom, then from left to right.

### Client: `source-pages/` - the page viewer

- **Address** `/sources/<id>/pages/<number>`, built by `sourcePagePath(id, page)` and matched in `App.tsx`. The number is
  a whole number that may be negative, cut to the safe integers of JavaScript; anything else is "Page not found". The
  viewer is keyed by source.
- **`api.ts`**: `useSourcePage(id, page)` with the key `["source-page", id, page]`.
  - It is a query whose function sends the `POST`. Reason: the viewer shows whatever page its address names, so it needs
    loading, placeholder and cancelling by key, which a mutation does not have.
  - `gcTime: 0`, so every visit asks the server and is remembered. No refetch on window focus: coming back to the window
    is not turning a page, and must not override a page opened on another device.
  - It passes the query's `signal` to `fetch`, so a page skipped over is cancelled.
  - The previous result stays as placeholder only for its `pageCount`; its text is not shown.
- **`SourcePageViewer.tsx`**: the tab title, the heading (the source's name from `useSource`, the identifier until it is
  known, as on the JSON page), the controls and the page. The number shown is the requested one while loading, then the
  one in the answer. The controls stay mounted while loading, so the keyboard focus stays on "Next page". While loading,
  a `Spinner` named "Loading page" takes the page's place; after a failure nothing does.
- **Turning pages**: `AppLink`s. A disabled one is an `<a role="link" aria-disabled="true" tabIndex={0}>` without `href`,
  so it is still found by role and does not drop the focus. While the page count is unknown "Next page" is enabled, as
  the server keeps the number in range.
- **`PageField.tsx`**: goes to the page when an entry is finished. An empty entry or one below 1 means 1, one above the
  page count the last page. It shares the listener for the browser's own `change` event with `NumberField`, which moves
  to `components/finished-entry.ts`. Reason: `NumberField` drops empty and negative entries, a different rule.
- **`PageContent.tsx`**: a `<section aria-label="Page content">` holding an SVG with the page's size as `viewBox` and full
  width. Each piece is a `<text>` at its baseline, rotated by its angle, with `textLength` as its printed width, and a
  thin `<rect>` around it. Colours come from the theme. Reason: SVG scales text and positions together without measuring,
  and `textLength` keeps the app's typeface within the printed width, so columns never overlap.
- **`scroll-position.ts`**: `useKeptScrollPosition(shown)` keeps one number in a module variable, which lasts until the
  app is loaded anew.
  - While a page is shown it follows the window's `scroll` event. When a page appears it scrolls there in a layout
    effect. It does not listen while loading, because the shorter document then moves the window by itself.
  - While the viewer is mounted `history.scrollRestoration` is `manual`, so neither a reload nor going back is scrolled by
    the browser. Leaving sets it back to `auto`.

### Client: `sources/` - dialogs and menu

- **`SourceForm`** offers "PDF Document" and "JSON" when adding, and only the source's own type when editing. It passes on
  the source type, start page, format type and, when adding, the chosen file. "Start Page" is checked like the session
  limits: empty is allowed and sent as null.
- **`FormatTypeField.tsx`** is a select shown for a PDF with "Vocabulary"; **`PdfField.tsx`** chooses the file.
- **`PdfField`**: an area that takes drops, with a "browse" button that opens a hidden file input. It stays a drop target
  when it shows the chosen file. It checks the name's ending itself, since a drop ignores the input's `accept`, and
  shows "Only PDF files are allowed" as an alert. The file is held by the form, the message by the field.
- **Creating**: `AddSourceDialog` runs `useUploadPdf`, then `useCreateSource`. While either runs, "Create" is disabled;
  while uploading, a `Spinner` named "Uploading PDF" is shown. If the upload fails, "Upload failed" is shown as an alert
  above the buttons, and the source is not created. The form keeps its values, as it does today. Reason: two plain
  requests; a file whose source was then not created does no harm and falls under F108.
- **Menu**: "Pages" of a PDF source links to `sourcePagePath(id, openingPage)`.

### External services and test helpers

No external service is involved, so the test pod gets no mock and stays as it is. `resetState()` empties the new tables.

- `test/pdf-making.ts` writes small PDFs by hand: pages with texts at given positions in Helvetica, a page size, and
  optional padding to reach a size in bytes. `textbook(pages)` gives A4 pages ending with "Seite N", page 9 with the two
  columns of the spec, and the last page without text.
- `test/db.ts`: `createPdfSource` adds a source with its document and file; `pdfSettings(id)` reads start page, format
  type, last visited page and file names. They are apart from `getSource`, whose results tests compare as a whole.
- "Answering slowly" is a request held with `page.route` until the test releases it. The failing upload is answered by
  `page.route` with 503 `{"error": "Service unavailable"}` once.
- "Follows with the keyboard, without scrolling" is: focus the link, scroll by 400 pixels, press Enter.

## Scenario coverage

`pages` is `test/tests/source-pages.ui.test.ts`, `pages api` is `test/tests/source-pages.api.test.ts`, `pdf` is
`test/tests/pdf-sources.ui.test.ts`, `pdf api` is `test/tests/pdf-sources.api.test.ts`; all four are new. `sources` is
`test/tests/sources.ui.test.ts` and `sources api` is `test/tests/sources.api.test.ts`. All are `ui` tests except those in
`api` files, which send requests that no UI can send.

### source-pages

| Scenario | Test |
| --- | --- |
| Pages action navigates to the page viewer | pages: "Pages opens the last visited page with its controls" |
| A source that was never opened starts at its start page | pages: "a source that was never opened starts at its start page" |
| A page opened by its address survives a reload | pages: "a page opened by its address survives a reload" |
| Displays the current page | pages: "Pages opens the last visited page with its controls" |
| View all cards is offered as text | pages: "View all cards opens the source's cards" |
| Navigating to the cards from the page viewer | pages: "View all cards opens the source's cards" |
| Source page title | pages: "the tab title follows the page shown" |
| Displays the page content | pages: "shows each piece of text where it is printed" |
| A page without text | pages: "a page without text is an empty page" |
| Reading on a phone | pages: "the page and its controls fit a phone screen" |
| The next page takes a while | pages: "a page being loaded replaces the one before" |
| Previous page | pages: "turns to the previous page" |
| Next page | pages: "remembers the last visited page" |
| Previous page is disabled on page 1 | pages: "Previous page is disabled on page 1" |
| Next page is disabled on the last page | pages: "a page without text is an empty page" |
| Typing a page number | pages: "goes to a page by its number" |
| Numbers outside the PDF | pages: "numbers outside the PDF open its first or last page" |
| A page number beyond the end | pages: "an address beyond the end shows the last page" |
| Page number 0 | pages: "an address with page 0 shows page 1" |
| Remembers the last visited page | pages: "remembers the last visited page" |
| Sources remember their pages separately | pages: "sources remember their pages separately" |
| Turning the page keeps the scroll position | pages: "turning the page keeps the scroll position" |
| Coming back from the cards | pages: "coming back from the cards keeps the scroll position" |
| A file that is not a readable PDF | pages: "a file that is not a readable PDF is reported" |
| A source that does not exist | pages: "a source that does not exist is reported" |
| Reading pages requires permission to create decks | pages api: "refuses to read a page without permission to create decks" |

pages api also has "refuses to read a page from another site", for the rule "Changes only from the app's own site" of
`app-shell`. The request is otherwise valid and sent as a cross-site navigation (`Sec-Fetch-Site: cross-site`,
`Sec-Fetch-Mode: navigate`, `Sec-Fetch-Dest: document`). It is answered with 403, and page 9 stays the last visited page.
It is sent with `node:http`, because Node's `fetch` replaces `Sec-Fetch-Mode` with `cors`.

The reload test also checks that the app starts at the top after a reload, and the phone test that the text shrinks with
the page; both are required but have no scenario of their own.

### source-management, added

| Scenario | Test |
| --- | --- |
| Creating a PDF source | pdf: "creates a PDF source" |
| Options follow the source type | pdf: "the options follow the source type" |
| A source that starts on a later page | pdf: "a new source opens at its start page" |
| Choosing and removing a file | pdf: "chooses and removes a file" |
| Dropping a file | pdf: "drops a file and replaces it with another" |
| Another kind of file is rejected | pdf: "rejects a file that is not a PDF" |
| Uploading another kind of file without the dialog | pdf api: "refuses to upload another kind of file" |
| Format types are offered for vocabulary only | pdf: "format types are offered for vocabulary only" |
| A PDF source for grammar cards | pdf: "a source for grammar cards is flowing text" |
| A PDF source for simple cards | pdf: "a source for simple cards has no format type" |
| Validates the required fields of a PDF source | pdf: "Create needs every field of a PDF source" |
| The PDF and a valid start page are needed | pdf: "Create needs a PDF and a valid start page" |
| Empty start page | pdf: "an empty start page means page 1" |
| A failed upload can be tried again | pdf: "a failed upload can be tried again" |
| A PDF that is too large | pdf: "a PDF that is too large is refused" |
| A textbook of several megabytes | pdf: "adds a textbook of 9 MB" |
| A newer edition under the same file name | pdf: "a newer edition replaces the PDF of the same name" |
| A JSON source becomes a PDF source | pdf: "a JSON source becomes a PDF source and keeps its cards" |
| A PDF source is added again | pdf: "a source added again keeps its first PDF and forgets its page" |
| The Edit Source dialog of a PDF source | pdf: "edits the start page and the format type" |
| Adding vocabulary to a source without a format type | pdf: "adding vocabulary asks for a format type" |
| Saving other changes keeps the PDF and the page | pdf: "renaming keeps the PDF and the page" |
| The last visited page wins over the start page | pdf: "the last visited page wins over the start page" |
| Uploading requires permission to create decks | pdf api: "refuses to upload without permission to create decks" |

`pdf api` also has "refuses a PDF source that is not complete", for creating without an uploaded file or a needed format
type and with a start page of 0, none of which the dialog can send.

### source-management, modified

| Scenario | Test |
| --- | --- |
| Creating a JSON source with simple cards | sources: "creates a JSON source with simple cards and an identifier from its name" |
| Create is enabled only when required fields are filled | sources: "Create is enabled only when the required fields are filled, and each of them is needed" |
| Each required field is needed | sources: "Create is enabled only when the required fields are filled, and each of them is needed" |
| A source without card types is refused | sources api: "refuses a source without card types" |
| Actions menu lists source actions | sources: "the actions menu offers Cards, Pages, Edit and Delete in order and opens the Cards page" |
| Opening a new JSON source's page from the Sources table | sources: "the actions menu opens a new JSON source's page" |
| Cards action navigates to cards table | sources: "the actions menu offers Cards, Pages, Edit and Delete in order and opens the Cards page" |
| Actions of a PDF source | pages: "Pages opens the last visited page with its controls" |
| All four card types are offered | sources: "before a source type is chosen, offers all four card types and the introduction but no typing practice" |
| Creating a JSON source with vocabulary cards | sources: "creates a JSON source with vocabulary cards that previews its new cards" |
| Creating a JSON source with several card types | sources: "remembers several card types in the offered order" |
| Update requires a name and a card type | sources: "Update is enabled only with a name, a card type and limits of at least 1" |
| Saving other changes keeps the limits | sources: "saving other changes keeps the limits, partner, group, introduction and cards" |

All but "Actions of a PDF source" have their tests already, which must keep passing unchanged.

## Risks / Trade-offs

- [Every page view reads the whole file, up to 10 MB, from the database] → Fine for one learner. If it is ever measured as
  slow, caching is a local change in `source_pages`.
- [Uploading holds several copies of a 10 MB file for a moment, within a limit of 128 MB] → The body limit bounds it. The
  owner can raise the limit in `scripts/deploy.sh` if the server is ever stopped for it.
- [`hayro-interpret` is young and its interface may still change] → Only `pdf_page.rs` uses it, and the end-to-end tests
  notice an upgrade that breaks it. A crash while reading a broken PDF ends in an error for that request only.
- [The trial used hand-made PDFs, not real textbooks, and the thresholds for lines and gaps cannot suit every one] → They
  are named constants next to their unit tests. A wrong guess joins or splits pieces but loses no text.
- [A page asked for just before another can be remembered last] → The earlier request is cancelled when the learner moves
  on, which leaves a very short moment.

## Open questions

- **A start page saved while the field shows the last visited page.** The specs want the field to hold the last visited
  page and "Update" to save it, so renaming a source also moves its start page there. Chosen: as specified. The learner
  does not notice, as the last visited page wins.
- **The address after a number outside the PDF.** Chosen: it stays as entered in the address bar, while the field, the
  title and the remembered page are those of the page shown. Numbers entered in the field are corrected first.
- **Editing a PDF source down to simple cards only.** The specs give only a *new* source no format type. Chosen: the
  stored one is kept, unused, until vocabulary is chosen again.
- **Adding a JSON source under the identifier of a PDF source.** Chosen: start page, format type and last visited page are
  cleared and its PDFs kept, so the same code serves every source type.
- **Text printed at an angle, invisible text and text outside the page.** Chosen: shown at its angle; shown, since it is
  the text layer of scanned books; left out.
- **Several files dropped at once.** Chosen: the first one counts.
- **"MB".** Chosen: 1,048,576 bytes, as 524,288 bytes are "0.50 MB" in the specs, also for the limit of 10 MB.
