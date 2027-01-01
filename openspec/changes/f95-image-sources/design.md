# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Data**: `documents` lists the files of a source. Its `page_number` exists and is unused. `document_files` holds the content of each PDF under its file name, which all sources with a PDF of that name share.
  `sources.bookmarked_page` is the last visited page, `bookmarked_document_id` the PDF it belongs to.
- **Server**: `POST /api/source-page` reads a page of a PDF and makes it the last visited one. `PUT /api/source-document` adds a PDF in one transaction that locks the source and checks its type. `SourceType` knows
  JSON, e-book and PDF sources; the start page and the format type belong to PDF sources only.
- **Client**: `SourcePageViewer` holds the heading, the controls and everything about selecting on a PDF. `useSourcePage` keeps no page after it is left and never reads an open one again. `pagesPath` decides where
  "Pages" and the source switcher lead. `SourceForm` is the form of both source dialogs, and takes a new source without a PDF for a JSON source.
- **Failures**: every failed query or mutation shows "An error occurred." with the server's reason; `reportFailure` does so for anything else.

## Goals / Non-Goals

**Goals:** a page image belongs to one page of one source and to nothing else; the server alone decides what the page of a source is made of.

**Non-Goals:** no check, scaling or conversion of pictures, no renumbering or reordering of pages, no selecting on page images (F109), no new table, crate, npm package or container.

## Decisions

### Data model

- **`documents` gets the nullable column `image_data bytea`**, also in the `db` skill's `schema.sql` in the same pull request. A page image is a row with `source_id`, `file_name`, `page_number` and `image_data`; a PDF
  is a row without the last two. Reason: `document_files` has one content per file name, but two page images named "image.png" must not share theirs. In its own row, the picture also goes with its source, by the
  foreign key's `ON DELETE CASCADE`.
  - Not chosen: made-up unique names in `document_files`, which would hide a second identifier in a file name and leave the content behind when a source is deleted.
  - Not chosen: `example_images`, which is emptied of every picture that no card uses when the service starts.
- **Migration** `add_page_images`: `ALTER TABLE documents ADD COLUMN IF NOT EXISTS image_data bytea`; `schema.rs` regenerated.
- **A source's `source_type` is `IMAGES`** for an image collection, its `start_page` 1 and its `bookmarked_document_id` always null. Reason: page numbers alone tell its pages apart.
- **`documents::of_source` lists only rows without a `page_number`.** Reason: a source that was an image collection and became a PDF source keeps its page images, which are no PDFs.

### Server: source type

- `SourceType::Images` and `SourceContent::Images { format_type }` in `sources/`. `format_type_for` applies as it is; its message no longer names PDF sources.
- **Adding** (`POST /api/sources`, `"sourceType": "IMAGES"`): `formatType` by the same rule as for a PDF source, 400 with a `fileName` or a `startPage`. `start_page` is stored as 1 and typing practice as off, whatever was sent,
  as for a PDF source. Replacing a source already forgets the last visited page and keeps its `documents`.
- **Editing** (`PUT /api/source`): `fitted_to` treats an image collection like a PDF source, except that a `startPage` is refused with 400.
- **`openingPage`** in `GET /api/sources` and `GET /api/source` is also given for image collections: the last visited page or else the start page.

### Server: reading pages

- **`POST /api/source-page?id=<source>&page=<number>`** answers by the type of the source, and both answers get a `"sourceType"`:
  - PDF: `{"sourceType": "PDF", "fileName", "page", "pageCount", ...}`, as now.
  - Image collection: `{"sourceType": "IMAGES", "page": 2, "image": {"id": 7, "fileName": "zwei.png"}}`, with `"image": null` for a page without one. A number below 1 means page 1; one above the largest `integer` means that one.
    The page becomes the last visited one, with or without an image. `fileName` in the query is ignored.

  Reason: one route keeps "reading remembers" in one place, and the client needs no second request to learn the type, nor trust a cached one that may be outdated after the source was added again.
  `remember_page` takes the document as an `Option`. `sources::is_image_collection(conn, id)` tells the type, next to `holds_card_type`.
- **`GET /api/page-images/{id}`** in `documents/` answers the picture for `CreateDeck`, 404 without one. The content type follows from the ending of the file name. Reason for the role: it is part of reading a page, which needs
  it. Reason for the identifier instead of source and page: a page whose image was deleted and replaced has another address, so the browser never shows the deleted picture.

### Server: adding and deleting page images

In `sources/page_images.rs`, as both need the source; the rows are read and written by `documents/images.rs`.

- **`POST /api/source-image?id=<source>&fileName=<name>`** with the picture as the raw body, for `CreateDeck`. Answers 201 with `{"page": 3, "image": {"id": 8, "fileName": "drei.png"}}`. `POST`, because sending the same file again
  adds another page.
  - 400 `Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed` for another ending or a name longer than 255 characters; 400 `Only an image collection can have page images` for a source of another type; 404 for an unknown
    source; 413 above 10 MB (the limit of PDFs, whose constant becomes `MAX_FILE_LEN`); 403 without the role.
  - One transaction locks the source, checks its type and inserts the row with the highest `page_number` of the source plus one. Reason: the lock keeps two uploads from getting the same page. `add_document` locks the same
    way, so the locking read becomes one function of `sources/store.rs`.
- **`DELETE /api/source-image?id=<source>&page=<number>`**, for `CreateDeck`. Answers 204, or 404 when the source has no image on that page or does not exist.
- **`image_content_type(file_name) -> Option<&'static str>`** in `documents/images.rs` is the only place that knows the endings, in upper or lower case. Adding refuses `None`, serving uses the value. Reason: only these four image
  types are ever sent to the browser, so an uploaded file never runs as a document of the app.

### Client: one viewer for each kind of source

- **`SourcePageViewer`** reads the source and the page and chooses by `sourceType` of the page's answer or, until there is one, of the source. It renders `ImagePageViewer` for an image collection and `PdfPageViewer` otherwise. While
  neither is known it shows only the frame with "Loading page". Reason: the controls of a PDF must not flash up for an image collection.
- **`PageViewerFrame.tsx`** has what both share: title, heading, "Previous page", "Page", "Next page", "View all cards" and "Loading page". It takes what stands before and after these controls, and the page, as React nodes. Reason:
  explicit variants instead of conditions all over one component that is already long.
- **`PdfPageViewer.tsx`** takes over all about PDFs from today's `SourcePageViewer`, unchanged. Selecting and "Card type" exist only there, so an image collection offers neither.
- **`useSourcePage`** answers the union `PdfPage | ImagePage`. `useRememberAreas` changes PDF pages only.
- **`pagesPath`** and **`rememberOpeningPage`** treat image collections like PDFs. "Pages" and both switchers then lead there without further changes.

### Client: `ImagePageViewer.tsx` and `PageImage.tsx`

- "Next page" is never disabled, and the field "Page" has no upper end, as there is no page count.
- **The picture** is an `<img>` with the file name as its alternative text, `w-full h-auto`, alone in the region "Page content", without a border. Reason: the region then has the picture's own proportions, and browsers turn a
  photo by its orientation note by themselves.
- **Until it is loaded** the region is `hidden` and "Loading page" shown. `PageImage` is keyed by the image's identifier, so the picture before never stands in. `useKeptScrollPosition` counts the page as shown once its picture is loaded.
- **When it cannot be loaded**, `onError` calls `reportFailure` with "The picture could not be shown." and neither region nor indicator is left. The controls do not depend on the picture.
- **"Delete image"** is an outline button after "Cards", shown while the page has an image. It is disabled but keeps the focus while deleting.

### Client: `ImageDropzone.tsx`

- A `<section aria-label="Image upload dropzone">` with the look of `PdfField`'s area: the text with the button "browse", described by the hint, and a hidden file input that is emptied after each choice. Of several files the
  first counts. It stays apart from `PdfField`. Reason: that one holds a chosen file in a form, and two places do not justify a shared component yet.
- **The ending is checked before uploading** by `isImageFile`, next to `isPdfFile`. The message "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" and "Upload failed" are alerts inside the region. Only the outcome of the last
  choice is shown: a rejected file clears a failed upload, and an accepted one clears the message.
- **While uploading**, the region keeps only the hint and ignores drops, without letting the browser open the file. The indicator "Uploading" stands where "Loading page" does, also when the learner has turned to a page with an
  image meanwhile. For that the mutation belongs to `ImagePageViewer`, not to the drop zone.

### Client: after adding and deleting

- **`useAddPageImage(sourceId)` and `useDeletePageImage(sourceId)`** put the new state (the added image, or none) into the open page's query with `setQueriesData`, which only changes pages that are in the cache. Reason: the server's
  answer says all there is to know, and reading the page again would remember it again and race with the page opened next.
- **After adding**, the viewer goes to the address of the added page unless it is there already, in the `onSuccess` given to `mutate`. Reason: that one is skipped once the viewer has been left.
- The focus then goes to the element around the page, without scrolling. Reason: the button used is gone, and the keyboard must not start again at the top of the app.

### Client: source dialogs

- `SourceForm` offers "PDF Document", "Image Collection" and "JSON". An image collection needs the format type as a PDF does, and has the description text under "Content", as JSON sources have theirs.
- `onSubmit` gives the settings and the **content** of a new source: `{ sourceType: "PDF", pdf }`, `{ sourceType: "IMAGES" }` or `{ sourceType: "JSON" }`. Reason: that there is no PDF no longer tells the type. A PDF chosen before the type
  was changed is not part of it, so it is never uploaded.
- `EditSourceDialog` knows the type `IMAGES`; its form then shows the fixed type without further changes.

### External services and test helpers

No external service is involved, so the test pod stays as it is.

- `test/db.ts`: `createImageCollection({ id, name, cardTypes, formatType, images, lastVisitedPage })`, `addPageImage({ sourceId, page, fileName, data })` and `pageImages(sourceId)`, which gives page numbers and file names in order.
  `pdfSettings` lists only PDFs.
- `test/page-images.ts`: locators of the drop zone, "Delete image" and a picture by file name; picking and dropping files.
- `test/pictures.ts`: a PNG of two colours, one above or beside the other, in a given size; a GIF of one colour, written by hand; JPEG and WEBP pictures, encoded by the test's browser with a canvas; a JPEG with the note to turn it, as an
  inserted EXIF segment. Files of 9 MB and 11 MB are small pictures followed by zeros, which decoders ignore.
- `pictureColor` in `test/app.ts` takes the point to look at, by default the centre.
- "Answering slowly" holds the request with `page.route` until the test releases it. Failing requests are answered once by `page.route` with 503 `{"error": "Service unavailable"}`.

## Scenario coverage

New `ui` tests in `test/tests/`: `viewing` is `image-pages.ui.test.ts`, `adding` is `page-images.ui.test.ts`, `dialogs` is `image-sources.ui.test.ts`. `api` is the new `image-sources.api.test.ts`, for requests no UI can send. Existing files go by
their names without the ending.

### image-sources

| Scenario | Test |
| --- | --- |
| Can create an image source | dialogs: "creates an image collection" |
| A PDF chosen before is not added | dialogs: "a PDF chosen before is not added" |
| Can create a speech source with image collection | dialogs: "sentences and grammar are flowing text" |
| Can create a grammar source with image collection | dialogs: "sentences and grammar are flowing text" |
| Can create a source with multiple card types | dialogs: "creates an image collection with several card types" |
| Can create a source with simple card type | dialogs: "an image collection for simple cards has no format type" |
| The format type is needed for vocabulary | dialogs: "Create needs a format type for vocabulary" |
| The source type is disabled during edit | dialogs: "the Edit Source dialog shows an image collection with a fixed source type" |
| Adding vocabulary needs a format type | dialogs: "adding vocabulary asks for a format type" |
| Saving changes keeps the pages | dialogs: "renaming keeps the page images and the page" |
| A JSON source becomes an image collection | dialogs: "a JSON source becomes an image collection and keeps its cards" |
| An image collection is added again | dialogs: "an image collection added again keeps its page images and forgets its page" |
| Controls of a page with an image | viewing: "Pages opens a page image with its controls" |
| Controls of a page without an image | viewing: "a page without an image cannot be deleted" |
| The last visited page is remembered | viewing: "remembers the last visited page" |
| Going on after the last image | viewing: "goes on to an empty page after the last image" |
| Going to a page by its number | viewing: "goes to any page by its number" |
| Image source shows empty dropzone initially | viewing: "an empty page shows the drop zone" |
| Can upload image to image source from page view | adding: "adds an image with browse" |
| Dropping an image | adding: "adds the first of several dropped files" |
| Adding page after page | adding: "adds page after page" |
| Adding on an empty page further on | adding: "an image added further on becomes the page after the last one" |
| A picture in its proportions | viewing: "shows the whole picture in its proportions" |
| A photo taken sideways | viewing: "shows a photo taken sideways upright" |
| Page images on a phone | viewing: "pages with and without an image fit a phone screen" |
| A picture takes a while | viewing: "a picture being loaded replaces the one before" |
| Every accepted kind is shown | adding: "shows every accepted kind of picture" |
| Another kind of file is rejected | adding: "rejects a file that is not a picture" |
| Adding another kind of file without the page viewer | api: "refuses to add another kind of file" |
| The upload takes a while | adding: "offers no other file while one is uploaded" |
| A failed upload can be tried again | adding: "a failed upload can be tried again" |
| An image that is too large | adding: "an image that is too large is refused" |
| A photo of several megabytes | adding: "adds a photo of 9 MB" |
| Two screenshots with the same name | adding: "two images of the same name stay apart" |
| The same name in another source | adding: "another source can have an image of the same name" |
| Can delete image from image source | adding: "deletes an image without asking" |
| Other pages keep their numbers | adding: "deleting leaves the other pages and the cards" |
| Replacing the last picture | adding: "a deleted last image is replaced by another" |
| A failed deletion keeps the picture | adding: "a failed deletion keeps the picture" |
| Nothing to delete | api: "finds nothing to delete on an empty page or in an unknown source" |
| A text file with the name of a picture | adding: "a file that is not readable is reported and can be deleted" |
| Page images survive a start of the service | viewing: "page images survive a start of the service" |
| A deleted source takes its pages with it | dialogs: "a deleted image collection takes its page images with it" |
| Changing page images requires permission to create decks | api: "refuses to change page images without permission to create decks" |
| Only image collections take images | api: "refuses to add an image to anything but an image collection" |

The speech and the grammar source are two cases of one test, each created through the dialog. "adds an image with browse" opens the file choice with the keyboard. The existing `source-pages.api` test "refuses to read a page without
permission to create decks" also asks for a picture.

### source-pages

| Scenario | Test |
| --- | --- |
| Displays the current page | source-pages.ui: "Pages opens the last visited page with its controls" (exists) |
| View all cards is offered as text | source-pages.ui: "View all cards opens the source's cards" (exists) |
| Add PDF is offered as text | source-pages.ui: "Pages opens the last visited page with its controls" (exists) |
| Card type and document come first | several-pdfs.ui: "Card type comes before Document" (exists) |
| Card type and document on a phone | several-pdfs.ui: "both choices fit a phone screen" (exists) |
| To a JSON source | page-viewer-switcher.ui: "opens the JSON page of a JSON source" (exists) |
| To the source of an e-book | page-viewer-switcher.ui: "opens the drafts of an e-book's source" (exists) |
| To an image collection and back | page-viewer-switcher.ui: "goes to an image collection and back" |
| To an image collection that was never opened | page-viewer-switcher.ui: "opens an image collection that was never opened at page 1" |

### page-card-extraction

| Scenario | Test |
| --- | --- |
| A source for sentences | page-areas.ui: "a source for sentences offers selecting" (exists) |
| A source for grammar | page-areas.ui: "a source for grammar offers selecting" (exists) |
| A source for simple cards | page-areas.ui: "a source for simple cards offers no selecting" (exists) |
| Several card types with Vocabulary | card-type-choice.ui: "confirming needs a card type" (exists) |
| Several card types without Vocabulary | card-type-choice.ui: "Speech can be chosen without Vocabulary" (exists) |
| Several card types without Vocabulary and Speech | card-type-choice.ui: "Grammar can be chosen without Vocabulary and Speech" (exists) |
| An image collection | page-areas.ui: "an image collection offers no selecting" |

### json-card-import

| Scenario | Test |
| --- | --- |
| From a JSON source to a PDF source | json-page-switcher.ui: "goes from a JSON source to a PDF source" (exists) |
| From one JSON source to another | json-page-switcher.ui: "goes from one JSON source to another" (exists) |
| Choosing the JSON source shown | json-page-switcher.ui: "choosing the source shown keeps its JSON page" (exists) |
| The switcher for an unknown JSON source | json-page-switcher.ui: "an unknown source reads Select source" (exists) |
| From a JSON source to an image collection | json-page-switcher.ui: "goes from a JSON source to an image collection" |

### source-management

| Scenario | Test |
| --- | --- |
| Creating a JSON source with simple cards | sources.ui: "creates a JSON source with simple cards and an identifier from its name" (exists) |
| Create is enabled only when required fields are filled | sources.ui: "Create is enabled only when the required fields are filled, and each of them is needed" (exists) |
| Each required field is needed | sources.ui: the same test (exists) |
| A source without card types is refused | sources.api: "refuses a source without card types" (exists) |
| Actions menu lists source actions | sources.ui: "the actions menu offers Cards, Pages, Edit and Delete in order and opens the Cards page" (exists) |
| Opening a new JSON source's page from the Sources table | sources.ui: "the actions menu opens a new JSON source's page" (exists) |
| Cards action navigates to cards table | sources.ui: "the actions menu offers Cards, Pages, Edit and Delete in order and opens the Cards page" (exists) |
| Actions of a PDF source | source-pages.ui: "Pages opens the last visited page with its controls" (exists) |
| All four card types are offered | sources.ui: "before a source type is chosen, offers all four card types and the introduction but no typing practice" (exists) |
| Creating a JSON source with vocabulary cards | sources.ui: "creates a JSON source with vocabulary cards that previews its new cards" (exists) |
| Creating a JSON source with several card types | sources.ui: "remembers several card types in the offered order" (exists) |
| Update requires a name and a card type | sources.ui: "Update is enabled only with a name, a card type and limits of at least 1" (exists) |
| Saving other changes keeps the limits | sources.ui: "saving other changes keeps the limits, partner, group, introduction and cards" (exists) |
| Creating a PDF source | pdf-sources.ui: "creates a PDF source" (exists) |
| Options follow the source type | pdf-sources.ui: "the options follow the source type" (extended) |
| A source that starts on a later page | pdf-sources.ui: "a new source opens at its start page" (exists) |
| Format types are offered for vocabulary only | pdf-sources.ui: "format types are offered for vocabulary only" (extended) |
| A PDF source for grammar cards | pdf-sources.ui: "a source for grammar cards is flowing text" (exists) |
| A PDF source for simple cards | pdf-sources.ui: "a source for simple cards has no format type" (exists) |

## Risks / Trade-offs

- [Pictures of up to 10 MB in a table that is often listed] → No query but the one that serves a picture selects `image_data`, and PostgreSQL stores such values apart from the row.
- [Until the type of a source is known, the page viewer shows fewer controls than now for a moment] → Either of two small requests ends it, and a source listed before is mostly cached.
- [`onError` of an `<img>` tells no reason] → The notification says what happened in words that fit an unreadable file and a failed request alike.
- [A file with the ending of a picture may hold anything] → It is only ever served with an image content type, so the browser shows it as a picture or not at all.

## Open questions

- **Turning pages during an upload.** Chosen: allowed; the added page opens when the upload has finished.
- **Leaving the viewer during an upload.** Chosen: the image is still added, but its page is neither opened nor remembered.
- **A PDF named in the address of an image collection.** Chosen: ignored, as its pages belong to no PDF.
- **PDFs of a source that is now an image collection.** Chosen: kept and not shown, as for every other change of type.
- **A file name of more than 255 characters.** Chosen: refused like another kind of file, as for PDFs.
- **The alternative text of a picture.** Chosen: its file name, the only thing the product knows about it.
