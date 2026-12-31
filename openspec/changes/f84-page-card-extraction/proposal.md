# Proposal

## Why

Backlog item **F84 `page-card-extraction` (extend)** - Select across pages. A lesson or a word list rarely ends where
the page does. When areas and found words are lost with every turn of the page, the learner has to finish each page
before looking at the next and cannot gather the words of a whole lesson. Keeping them lets the learner go through
several pages first and have all their words found together.

## What Changes

- Selected areas, confirmed areas and highlighted words are kept while the learner turns pages, switches between the PDFs
  of the source, or leaves the page viewer and comes back. Each is still shown only on its own page.
- The numbers of the selected areas and the number on "Confirm selection" count across all pages of the source.
- "Confirm selection" has the areas of all pages read together, as one request. "Cancel selection" clears all pages.
- The learner can turn pages while words are being found; the result is there on return.
- Each source keeps its own areas. This is a deliberate decision: areas of different sources are never counted, confirmed
  or cancelled together, as their words belong to different sources. Replacing a PDF drops the areas on it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: areas and found words last beyond the page shown, and areas of several pages are confirmed,
  cancelled and numbered together.

## Impact

- Learners can gather the words of a lesson that spans pages. Confirming several pages together costs one call per
  enabled Extraction model instead of one per page.
- "Confirm selection" and "Cancel selection" can now concern areas that are not on the page shown; the number on
  "Confirm selection" tells how many there are.
- Areas and words still last only until the app is reloaded. Remembering the areas used for cards comes with F88.
- The number of cards to create, counted over all pages, comes with F86, and keeping a chosen card type while turning
  pages with F90. The list of the words found on all pages of a flowing text, and having areas of several page images of
  an image collection source read together, come with F96. All are added to the scope of these backlog items.
