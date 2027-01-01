# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Page images**: a page image is a row of `documents` with a `page_number` and its `image_data`. Its `id` is never given twice, so a replaced image has another one. `POST /api/source-page` answers
  `{"sourceType": "IMAGES", "page", "image": {"id", "fileName"}}`, and the browser loads the picture from `/api/page-images/{id}`.
- **Areas on PDFs**: the client sends `{ fileName, page, edges }`, with edges in points. `source_pages/areas.rs` finds the PDFs, `pdf_page.rs` checks and draws the areas. Finding words, sentences and sentences with gaps and remembering
  areas all start there. `extraction_regions` keeps remembered areas by `document_id` and page.
- **Everything after finding** (known words, translation, cards that count, duplicates, drafts, completion) works with words and sentences and not with PDFs. The format type and the level are read alike for both kinds of source.
- **Client**: `PdfPageViewer` holds all about selecting and creating. `SourceWordsProvider` keeps the areas of each source across its pages. `PageContent` draws the PDF's text and the outlines; `ImagePageViewer` and `PageImage` know nothing of areas.

No table or column is new. `extraction_regions` (as in the `db` skill's `schema.sql`) has all that is needed, so there is no migration.

## Goals / Non-Goals

**Goals:** a page image is one more thing an area can be on. Only where an area is, how it is cut out and how it is outlined differ from a PDF.

**Non-Goals:** no change of prompts, of finding, translating or creating, or of what PDFs do. No list of the words found (F96), no phone photos (F97), no check or conversion of a picture when it is added.

## Decisions

### Where an area of a page image is

- **Edges are shares of the picture's width and height as shown, from 0 to 1**, in the request, in the client's store and in `extraction_regions`. Reason: they hold for every size on the screen, and the client needs no size in pixels, which
  browsers may correct by a picture's own resolution note. Not chosen: pixels of the picture.
- **An area names its image by `imageId`** besides the page: `{ "imageId": 7, "page": 2, "edges": { "left": 0.25, "top": 0.25, "right": 0.5, "bottom": 0.5 } }`. Areas on PDFs are sent as before. Reason: this is what keeps an area from being
  read from another image that has taken the page.
- **Each area tells its kind by itself**, and one request may have both. Reason: a source can be added again with another type while areas are selected, and they would otherwise block each other.

### Server: areas

- **`area.rs`** gets `Area` with its `Edges` from `pdf_page.rs`, and the check whether it is within a width and height. Reason: both kinds of page use it.
- **`SelectedArea`** is parsed with `try_from`: exactly one of `fileName` and `imageId` gives `PageFile::Pdf { file_name }` or `PageFile::Image { id, page }`; none or both is 400. Reason: an untagged enum could not say what is wrong.
- **`areas::locate`** groups the areas by their `PageFile`, each with its position in the request, and reads each file once. An image is found by its identifier, its source and its page together (`documents::image_content`), so a deleted one, one of
  another source and a page without an image are all 404. PDFs are found as now.
- **`Selection` hides what the files are.** Its callers get `pictures(self) -> Result<Vec<Picture>, AppError>`, in the order of the request, and `check(self)`, which gives the rows to remember. Both move the blocking work off the async threads
  themselves. Reason: three handlers do the same today, and none should tell PDFs from images. `pdf_page` then gets one PDF with its areas instead of a list.
- **Refusals**, all before a model is asked and for the request as a whole:

  | Case | Status |
  | --- | --- |
  | without `CreateDeck` | 403 |
  | unknown source, no such image on that page | 404 |
  | an empty area, or one beyond 0 to 1 | 400 |
  | an image that cannot be read or is too large to be | 400, "The file is not a readable picture" or "The picture is too large to be read" |

  The routes `/api/source-page/words`, `/sentences`, `/grammar-sentences` and `/areas` stay the same otherwise.

### Server: cutting areas out of a picture

- **The crate `image`** (0.25, without default features, with `gif`, `jpeg`, `png` and `webp`), used only in the new `source_pages/page_image.rs`. Reason: maintained, pure Rust, reads the four accepted kinds and nothing else, and shares `png` and
  `zune-jpeg` with the PDF library. A trial read all four kinds, and took 0.4 seconds to read a PNG of 3200 by 4800 pixels and encode a part of it in an unoptimized build like the test image's.
- **The kind is told by the content**, not by the ending of the name, as browsers do. Of an animated image the crate gives the first picture.
- **Turned as the browser turns it**: by the orientation note of a JPEG or PNG, and not by that of a WEBP. Reason: in a trial Chromium ignored the note in a WEBP, while the crate reads it; the area has to be cut from what the learner saw.
- **Cut, never scaled**: from the edges times the size after turning, rounded outwards to whole pixels, so that an area has at least one. Transparent parts become white, as a PDF is drawn on white too. Reason: the spec wants the image's own
  sharpness, and models scale down by themselves.
- **Sent as PNG, or as JPEG of quality 90 when the PNG has more than 5 MB.** Reason: PNG keeps print exact, but a whole photo as PNG is larger than the 10 MB in base64 that Anthropic takes for one image.
- **One picture at a time is decoded**, for all its areas, and dropped before the next. One that needs more than 150 MB decoded (about 50 megapixels) is refused by its header. Turning needs the same once more, so the server's memory limit in
  `scripts/deploy.sh` goes from 128Mi to 512Mi; the request stays. Reason: a photo of 12 megapixels needs 72 MB, too close to today's limit.
- **`check` reads only the header.** Reason: areas are remembered after words were found in them, so the picture has been read before.

### Server: remembered areas

- **`POST /api/source-page`** answers `"rememberedAreas"` for an image collection too, beside `"image"`, and an empty list without an image. It is read by the image's `document_id` with `documents::areas_on`.
- **`documents::delete_image`** deletes the row and the areas with its `document_id` in one transaction. Adding an image does not touch areas, as its identifier is new.

### Client: areas and their store

- **`PagePlace`** in `areas.ts` becomes `{ page: number } & ({ fileName: string } | { imageId: number })`. `isOnPage` compares both parts, and with it overlapping, numbering and outlining follow. An area on an image has no `texts`, so `pageOf` gives the
  page of its request's first area, as the spec wants.
- **`placeOf(page: SourcePage): PagePlace | null`** in `api.ts`, `null` for an empty page. `useRememberAreas` then updates open pages of both kinds.
- **The store gets the action `imageDeleted`**, which drops the areas on that image in the way `pdfReplaced` does for a PDF: a request without any area left is gone with its words, one with another area stays. `useDeletePageImage` takes the image with its
  page and, on success, empties the open page, its remembered areas included, and dispatches it. Reason: nothing is changed unless the server has deleted the image.

### Client: one way to make cards for both viewers

- **`useCardMaking(sourceId, source, visit)`** takes over from `PdfPageViewer`: the source's words, creating, the review of duplicates, the missing grammar topic, the room for pictures, and whether selecting and "Card type" are offered. Selecting is offered
  for PDF sources and image collections with a card type that can be made from a page.
- **`CardMakingSteps.tsx`** shows what belongs to it below the page: `SelectionBar` and the three dialogs. Each viewer places `CardTypeField` among its own controls. Reason: two viewers now need the same logic, and the PDF viewer keeps only what is about
  PDFs. Not chosen: a context, as nothing between the viewer and these two needs the values.
- **`ImagePageViewer`** gets the `source` instead of its name, and shows `CardTypeField` before the shared controls and `CardMakingSteps` on every page, also an empty or a loading one. That alone meets "Pages without an image while selecting".
- **`PageAreas.tsx`** outlines the remembered, confirmed, selected and dragged areas of a page, given its place and size. `PageContent` and `PageImage` both put it over the page. Reason: numbering and leaving out what is remembered twice is one rule.

### Client: dragging on a picture

- **`useAreaDrag`** works on any element and takes the page's size, for a page image 1 by 1. It converts width and height apart, as shares have another scale in each direction. For a PDF the result is the same.
- **The handlers are on the `<img>`**, which is `draggable={false}`, so the browser does not drag the picture along, and `select-none`, so a drag that leaves it selects no text of the app. Anywhere on it is a place without text by the existing rule.
  Fingers scroll, as only the mouse selects.
- **The region "Page content"** becomes the positioned parent of the outlines and keeps the picture's proportions. Nothing in it is a link or a mark, as `wordsFor` is for pieces of text only.

### External services and test helpers

The AI mock needs no change: it already records the pictures of requests for words and sentences.

- `test/page-image-areas.ts`: `dragOnPicture(page, from, to)` with shares of the picture, which first makes sure both are in view; `confirmOnPicture`; `expectAreaAt(area, edges)`, which compares an outline with shares of "Page content", give or take
  2 pixels; and the opening of page 1 of "Arbeitsblatt".
- `test/pictures.ts`: `redAboveBlue` in any size, with its rows built once; a sideways photo in given colours; a green GIF; `requestPicture(page, picture)`, which gives the size of a picture sent to a model and its colour at given points.
- `test/db.ts`: `rememberArea` picks a page image also by its page, as two may have the same name. `pageImageId(sourceId, page)` for `api` tests.
- "Another browser tab" is a second page of the same browser context.

## Scenario coverage

New files in `test/tests/`: `selecting` is `page-image-areas.ui.test.ts`, `finding` is `page-image-words.ui.test.ts`, `cards` is `page-image-cards.ui.test.ts`, `deleting` is `page-image-deletion.ui.test.ts` and `api` is `page-image-areas.api.test.ts`, for
requests no UI can send. Existing files go by their names without the ending.

### page-card-extraction

| Scenario | Test |
| --- | --- |
| Words of a page image become cards | cards: "words of a page image become cards" |
| Sentences of a page image become cards | cards: "sentences of a page image become cards" |
| Sentences with gaps of a page image become cards | cards: "sentences with gaps of a page image become cards" |
| Finding words on a page image fails | finding: "a failure leaves the picture without areas" |
| Scrolling a page image with a finger | selecting: "a finger scrolls the page" |
| The window gets narrower | selecting: "an area stays around the same part of the picture" |
| Releasing outside the picture | selecting: "a drag released above the picture ends at its edge" |
| Areas of several page images are one request | finding: "areas of two page images are one request" |
| Only the selected part is read | finding: "the model gets the selected part in full sharpness" |
| A photo taken sideways is read upright | finding: "a photo taken sideways is read upright" |
| Every accepted kind of image is read | finding: "every accepted kind of picture is read" |
| Only new words are counted | finding: "only new words are counted" |
| Every word has a card | finding: "nothing is offered when every word has a card" |
| A possible duplicate is left out in the review | cards: "a possible duplicate is left out in the review" |
| One request over two page images | cards: "cards are from the page of the first area" |
| One request for each page image | cards: "each request gives its cards its own page" |
| Adding a page between two selections | selecting: "a page can be added between two selections" |
| Creating is offered on an empty page | finding: "creating is offered on an empty page" |
| The areas are outlined on later visits | cards: "areas are outlined on their own image on later visits" |
| Areas of two page images | cards: "the areas of two page images are remembered" |
| A new picture on the same page has no areas | deleting: "a new picture on the same page has no areas" |
| Selected areas on the deleted picture | deleting: "selected areas on other pages are numbered again" |
| Words found on the deleted picture | deleting: "words found only on the deleted picture are gone" |
| Words found in areas of two pictures | deleting: "words also found on another picture stay" |
| Deleting fails | deleting: "a failed deletion keeps all areas" |
| The picture was replaced in another tab | deleting: "an area is never read from another picture" |
| Areas of page images require permission to create decks | api: "refuses areas of page images without permission to create decks" |
| Areas of page images that make no sense | api: "refuses areas of page images that make no sense" |
| The edges of a photo taken sideways | finding: "the lowest part of a photo taken sideways can be read" |
| Dragging selects an area | page-areas.ui: "dragging selects an area" (exists) |
| Dragging upwards | page-areas.ui: "dragging upwards selects the same area" (exists) |
| A source for sentences | page-areas.ui: "a source for sentences offers selecting" (exists) |
| A source for grammar | page-areas.ui: "a source for grammar offers selecting" (exists) |
| A source for simple cards | page-areas.ui: "a source for simple cards offers no selecting" (exists) |
| Several card types with Vocabulary | card-type-choice.ui: "confirming needs a card type" (exists) |
| Several card types without Vocabulary | card-type-choice.ui: "Speech can be chosen without Vocabulary" (exists) |
| Several card types without Vocabulary and Speech | card-type-choice.ui: "Grammar can be chosen without Vocabulary and Speech" (exists) |
| An image collection | selecting: "confirming needs a card type" (replaces page-areas.ui: "an image collection offers no selecting") |
| An image collection for simple cards | selecting: "an image collection for simple cards offers no selecting" |

- "refuses areas of page images without permission ..." then sends the same requests as a learner who may, so the refusals are not for another reason.
- "a new picture on the same page has no areas" also reads the remembered areas from the database, as a new image would not show those left behind.
- "every accepted kind of picture is read" uses pictures of one colour; the GIF of a single pixel proves that an area has at least one.
- Cutting has no unit tests: rounding and turning are seen in what the models get.

### image-sources

| Scenario | Test |
| --- | --- |
| Controls of a page with an image | image-pages.ui: "Pages opens a page image with its controls" (exists) |
| Controls of a page without an image | image-pages.ui: "a page without an image cannot be deleted" (exists) |
| The last visited page is remembered | image-pages.ui: "remembers the last visited page" (exists) |
| Controls of an image collection with several card types | image-pages.ui: "Card type comes first, also on an empty page" |
| The choice of a card type on a phone | image-pages.ui: "the choice of a card type fits a phone screen" |
| A picture in its proportions | image-pages.ui: "shows the whole picture in its proportions" (exists) |
| A photo taken sideways | image-pages.ui: "shows a photo taken sideways upright" (exists) |
| Page images on a phone | image-pages.ui: "pages with and without an image fit a phone screen" (exists) |
| A picture takes a while | image-pages.ui: "a picture being loaded replaces the one before" (exists) |

## Risks / Trade-offs

- [Another browser may turn a WEBP by its note, and the model would get another part] → Phones store photos as JPEG. The rule is one line in `page_image.rs`.
- [A colour profile of the picture is not passed on, so the colours of a wide-gamut photo are slightly duller for the model] → It does not matter for reading print.
- [A whole page of a very large picture may be over a provider's limit, such as 8000 pixels a side] → That model fails like for any other refusal, others take over, and a smaller area works.
- [Two very large photos read at the same moment may need more than the memory limit] → Such files are mostly over the 10 MB of an upload already; photos of usual size leave ample room.
- [An area is remembered while its image is being deleted] → Its row is left without an image and is never shown, as identifiers are not given twice. It goes with the source.
- [A refactoring of the PDF viewer comes with this change] → It is a step of its own, proven by the many existing tests.

## Open questions

- **Transparent parts of a picture.** Chosen: white for the models, whatever the app's background, as for PDFs.
- **A picture too large to be read.** Chosen: refused as invalid, with a message that says so. It can still be shown.
- **A file whose header is fine but whose picture is damaged.** Chosen: finding words in it is refused as invalid. Having an area on it remembered is not, as only the header is read.
- **Areas on an image that was deleted in another tab.** Chosen: they stay counted until they are confirmed, cancelled or the app is reloaded, as the tab cannot know. Requests about them are refused.
- **The image was replaced in another tab and "Delete image" is clicked here.** Chosen: as now, the image on that page is deleted. The areas on the picture shown here go with it.
