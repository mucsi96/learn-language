# Proposal

## Why

Backlog item **F95 `image-sources` (new)** - Image collection sources: the learner builds a source from uploaded page
images. Not every learning material is a PDF: a worksheet from class, a few photographed textbook pages or a screenshot
of an exercise are pictures. The learner needs a source that grows page by page as such pictures come in.

## What Changes

- The source dialogs get a third source type, "Image Collection", for any combination of card types. Such a source
  starts without pages.
- The page viewer opens image collections too. A page without an image shows a drop zone, where the learner adds a PNG,
  JPG, GIF or WEBP picture by dropping it or picking it. A page with an image shows the picture.
- "Delete image" removes the picture of a page.
- The source switcher on the page viewer and the JSON page opens the pages of an image collection.

Deliberate decisions:

- An added image always becomes the page after the last one, and the viewer opens it, also when the learner was on an
  empty page further on.
- Deleting an image leaves its page empty and does not renumber the others, so a page number keeps meaning the same page.
- Two page images of a source may have the same file name, as screenshots and phone photos often do. Each page keeps its
  own picture.
- "Delete image" asks for no confirmation, as the picture can be added again.

## Capabilities

### New Capabilities

- `image-sources`: sources made of page images: adding and editing one, adding, viewing and deleting its page images,
  which files are accepted, and who may change them.

### Modified Capabilities

- `source-management`: the source dialogs offer "Image Collection", with a format type for vocabulary, and "Pages" in the
  actions menu opens its pages.
- `source-pages`: the page viewer's controls listed there are those of a PDF source, and the source switcher leads to
  image collections too.
- `json-card-import`: the source switcher on the JSON page leads to image collections too.
- `page-card-extraction`: selecting areas is offered on the pages of PDF sources only.

## Impact

- Learners can keep and read pictures of their learning material in the app, next to their PDFs.
- PDF and JSON sources work as before.
- The product remembers each page image with its file name and page number.
- No cards can be created from page images yet: that comes with F109, which this change adds to the backlog, and with F96
  for flowing text and F97 for phone photos.
- Pictures left behind by a deleted source are cleaned up with F108.
