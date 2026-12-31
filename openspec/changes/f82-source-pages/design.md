# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Data**: `documents` lists the PDFs of a source in the order of their `id`, and `document_files` holds each file under
  its name. A source can already have several PDFs, by being added again, but only the first is ever shown.
  `sources.bookmarked_page` is the last visited page; `sources.bookmarked_document_id` exists and is unused.
- **Server**: `PUT /api/documents` stores a file whatever source it is for. `POST /api/source-page` reads a page of the
  source's first PDF and, once it could be read, remembers it. `documents::attach` gives a source a file unless it has it.
- **Client**: `SourcePageViewer` is keyed by source and shows the page its address names. `useSourcePage` keeps no page
  after it is left (`gcTime: 0`) and never reads one again while it is open. `useKeptScrollPosition` follows the window's
  scrolling while a page is shown.
- **Failures**: every failed query or mutation shows "An error occurred." with the server's reason.

## Goals / Non-Goals

**Goals:** the server alone decides which PDF an address without one opens, and adds a PDF to a source completely or not at
all.

**Non-Goals:** no removing or renaming of PDFs, no page remembered per PDF, no new table, column, crate or container.

## Decisions

### Data model

- **No migration.** `bookmarked_document_id` holds the `documents.id` of the PDF shown last, next to `bookmarked_page`. Reason:
  the `db` skill's `schema.sql` already has it.
- **A null `bookmarked_document_id` means the source's first PDF.** Reason: that is right for a source never opened, and
  also for one whose page was remembered before this change, as only first PDFs were shown until now.

### Server: which PDF to show

- **`documents/store.rs`** gets `of_source` (the PDFs of a source as `Document { id, file_name }`, in order) and `content` (the
  bytes of a file). They replace `first_of_source`.
- **`sources::document_to_show(conn, id, file_name)`** returns the `Document` a page belongs to: the one named, else the one
  shown last, else the first; none when the source does not exist, has no PDF or not the one named. A pure function,
  `opening_document(documents, last_shown)`, holds the rule for "none named", and `GET /api/source` uses it too. Reason: the
  rule needs the source and its PDFs, and `sources` already knows `documents`.
- **`remember_page`** also takes the document's id and writes both columns in one statement. Reason: the page is only
  meaningful with its PDF.
- **`store::save`** also clears `bookmarked_document_id`, for every source type, as it does with the page.

### Server: API

- **`POST /api/source-page?id=<source>&page=<number>&fileName=<name>`**: `fileName` is new and optional. The answer gets
  `"fileName"`, the PDF the page belongs to. 404 also when the source has no PDF of that name. As before, a page that cannot
  be read is not remembered. Reason: PDFs are told apart by their file name everywhere else, and an address with the name
  can be read by people.
- **`GET /api/source`** gets `"fileNames"`, all PDFs of a PDF source in order (empty for other types), and
  `"openingFileName"`, the PDF that opens when none is named (null without a PDF). Reason: the viewer needs both when the page
  itself cannot be read, so they cannot come with the page. It reads the source already for its heading.
- **`PUT /api/source-document?id=<source>&fileName=<name>`** with the PDF as the raw body, for `CreateDeck`, in `sources/`.
  Answers 204.
  - 400 `Only PDF files are allowed` by the name rule of `PUT /api/documents`; 400 `Only a PDF source can have PDFs` for a source
    of another type; 404 for an unknown source; 413 above 10 MB; 403 without the role.
  - One transaction locks the source, checks its type, stores the file and attaches it. Reason: storing a file replaces
    that of the same name for every source, so a refused request must not have stored anything. `PUT /api/documents`
    followed by a second request could not promise that. The lock also keeps the source from being given the same file twice.
  - `PUT`, because the same name replaces the same file. The name rule and the size limit stay in `documents/`, which makes
    them available to `sources/`, so both uploads share them.

### Client: `source-pages/` - address and page

- **Address**: `/sources/<id>/pages/<number>?pdf=<file name>`, where `pdf` may be missing. `sourcePagePath(id, page, fileName?)`
  builds it, and the viewer reads `pdf` with `useSearch`. Reason: the path keeps its form, and an address without a PDF
  stays valid.
- **When the links and the field name the PDF**: "Previous page", "Next page" and "Page" name the PDF shown when the address
  does or the source has several PDFs. Reason: they must stay in the PDF shown, even if another one was opened in another
  window meanwhile. With a single PDF the address stays short.
- **`useSourcePage(id, page, fileName)`** adds the file name (or null) to its query key and request.
- **The PDF shown** is the one the address names, else the one in the page's answer, else `openingFileName`. A page count is
  used only while it belongs to that PDF, so a number typed right after switching is not cut to the other PDF's length.

### Client: `DocumentField.tsx` - the choice "Document"

- It appears first among the controls when `fileNames` has more than one entry. Choosing a PDF navigates to its page 1.
- **It is shadcn's `native-select`**, added with the shadcn CLI, not the `Select` used elsewhere. Reason: in a trial in
  Chromium with the window scrolled down by 400 pixels, opening `Select` with the keyboard scrolled the window back to the
  field (to 235 pixels), also with `modal={false}`, without aligning the popup to the trigger, and when the position was put
  back on choosing. The native one stayed at 400. It also reports no change when the same PDF is chosen again, and a phone
  shows long names in its own picker.
- When the address names a PDF the source does not have, the field shows a hidden, disabled option "Choose a PDF". Reason: no
  PDF is shown, and any of them can then be chosen.

### Client: `AddPdfButton.tsx` - "Add PDF"

- A button with `aria-label` "Add PDF document" opens a hidden file input with `accept=".pdf"`. The input is emptied after each
  choice. Reason: otherwise the browser reports no change when the same file is picked again after a failure.
- **The name's ending is checked before uploading**, by an `isPdfFile` that moves out of `PdfField` to `sources/api.ts`.
  "Only PDF files are allowed" is shown as an alert below the controls until the next file is picked.
- **`useAddPdf(sourceId)`** sends the file. When it succeeds, it refreshes the source and waits for it, so "Document" already lists
  the PDF when its page opens, and resets a page query for page 1 of that PDF if one is open. Reason: replacing the PDF whose
  page 1 is shown leads to the same address, which would not be read again by itself.
- The viewer then navigates to page 1 of the PDF in the `onSuccess` given to `mutate`. Reason: that one is skipped once the
  viewer has been left, so a finished upload never pulls the learner back.
- While it runs, a `Spinner` named "Uploading" stands next to the button, which is disabled but keeps the focus
  (`focusableWhenDisabled`). A failure is reported by the app's notification; nothing else changes.

### Client: layout

- The controls wrap. On a phone "Document" takes a row of its own; from `sm` on it has a fixed width in the same row. A long
  name is cut off in the field. Reason: in the trial at 390 pixels, "Add PDF" did not fit beside the other four controls.

### External services and test helpers

No external service is involved, so the test pod stays as it is.

- `test/db.ts`:
  - `addPdf({ sourceId, fileName, pdf, lastVisitedPage })` gives a source another PDF, optionally as the one shown last.
  - `lastVisited(id)` reads the remembered page and file name. It is apart from `pdfSettings`, whose results tests compare
    as a whole.
  - `createPdfSource` stores the PDF with a last visited page, and may be given a file name another source has.
- `test/source-pages.ts` gets the locators of the viewer's controls, which two test files need, and `pickPdf`.
- `test/pdf-making.ts` gets `pdfSaying(...pages)`, which two test files define today.
- "Answering slowly" is an upload held with `page.route` until the test releases it. The failing upload is answered by
  `page.route` with 503 `{"error": "Service unavailable"}` once.
- "With the keyboard, without scrolling" is: focus "Document", scroll down by 400 pixels, then press keys on the page.

## Scenario coverage

`several` is the new `test/tests/several-pdfs.ui.test.ts`, `pages` is `test/tests/source-pages.ui.test.ts`, `pdf` is
`test/tests/pdf-sources.ui.test.ts`, all `ui` tests. `pdf api` is `test/tests/pdf-sources.api.test.ts`, for requests no UI can send.

### source-pages

| Scenario | Test |
| --- | --- |
| Displays the current page | pages: "Pages opens the last visited page with its controls" (extended) |
| View all cards is offered as text | pages: "View all cards opens the source's cards" (exists) |
| Add PDF is offered as text | pages: "Pages opens the last visited page with its controls" (extended) |
| Remembers the last visited page | pages: "remembers the last visited page" (exists) |
| Sources remember their pages separately | pages: "sources remember their pages separately" (exists) |
| Preserves the last used document on revisit | several: "Pages opens the PDF shown last" |
| A source with several PDFs that was never opened | several: "a source that was never opened starts with its first PDF" |
| Displays the document selector with multiple PDFs | several: "Document offers the PDFs in the order they were added" |
| Does not show the document selector with a single PDF | several: "adds a PDF and opens it" |
| Several PDFs on a phone | several: "the controls fit a phone screen" |
| Switches between documents | several: "switching opens page 1 of the other PDF" |
| Resets the page to 1 when switching documents | several: "switching opens page 1 of the other PDF" |
| Resets the remembered page when switching documents | several: "switching opens page 1 of the other PDF" |
| Turning pages stays in the chosen PDF | several: "turning pages stays in the chosen PDF" |
| Going back to the first PDF starts at its page 1 | several: "going back to the first PDF starts at its page 1" |
| Switching keeps the scroll position | several: "switching keeps the scroll position" |
| The address after switching leads to the same PDF | several: "the address after switching leads to the same PDF" |
| An address without a PDF opens the PDF shown last | several: "an address without a PDF opens the PDF shown last" |
| A PDF of another source | several: "a PDF of another source is reported" |
| Uploads an additional PDF to a source | several: "adds a PDF and opens it" |
| The added PDF is remembered | several: "the added PDF is remembered" |
| The upload takes a while | several: "the page stays readable while a PDF is uploaded" |
| Another kind of file is rejected | several: "rejects a file that is not a PDF" |
| A failed upload can be tried again | several: "a failed upload can be tried again" |
| A PDF that is too large | several: "a PDF that is too large is refused" |
| A newer edition of a PDF of the source | several: "a newer edition takes the place of the PDF of its name" |
| The only PDF is replaced | several: "replaces the only PDF, also for another source" |
| Adding a file that is not a readable PDF | several: "a file that is not a readable PDF leaves the others usable" |
| Adding a PDF requires permission to create decks | pdf api: "refuses to add a PDF without permission to create decks" |
| Only PDF sources take PDFs | pdf api: "refuses to add a PDF to anything but a PDF source" |

"switching opens page 1 of the other PDF" follows "Resets the page to 1 when switching documents" step by step and adds the
texts of "Switches between documents" and the remembered page. "a newer edition takes the place of the PDF of its name" then
adds a third edition while page 1 of "Teil 1.pdf" is shown, which leads to the same address. "turning pages stays in the chosen
PDF" starts at an address without a PDF and first turns one page in "Teil 1.pdf" to see the address name it.

### source-management

| Scenario | Test |
| --- | --- |
| A JSON source becomes a PDF source | pdf: "a JSON source becomes a PDF source and keeps its cards" (exists) |
| A PDF source is added again | pdf: "a source added again keeps its first PDF and forgets its page" (extended with "Document") |
| Adding again forgets the PDF shown last | pdf: "a source added again forgets the PDF shown last" |

## Risks / Trade-offs

- [The menu of a native select is drawn by the browser, so it looks different from the app's other choices] → Accepted for
  the scroll position; the closed field is styled like the others.
- [Reading a page now takes a few small queries before the file] → They find rows by key or within one source; the file
  dominates.
- [A cached source can name an outdated PDF in "Document" for a moment when the viewer is opened by an address without a
  PDF] → The page's answer and the refreshed source correct it; the page itself is always the right one.
- [Replacing a file while another device reads it] → That device keeps the page it has until it opens another.

## Open questions

- **Going back in the browser after switching.** An address without a PDF opens the PDF shown last, so going back to the page
  first opened from "Pages" shows that page number in the PDF switched to. Chosen: as specified. Every page turned to in a
  source with several PDFs names its PDF, so only the first address is affected.
- **Leaving the viewer during an upload.** Chosen: the PDF is still added, but neither opened nor remembered, as the viewer
  that would open it is gone.
- **Turning pages during an upload.** Chosen: allowed; the added PDF opens when the upload has finished.
- **How long "Only PDF files are allowed" stays.** Chosen: until the next file is picked or the viewer is left.
- **PDFs of a source that is now of another type.** Chosen: kept, as before, and not named by `GET /api/source`.
