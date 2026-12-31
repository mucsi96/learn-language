# Proposal

## Why

Backlog item **F81 `source-pages` (new)** - PDF textbook sources: the learner uploads a PDF and reads it page by page.
Most German textbooks and official word lists come as PDFs, but so far a source can only be filled by importing JSON.
The learner needs their textbook inside the product, open at the page they are working on. This is also the ground for
the next items, which turn the words of a page into cards.

## What Changes

- The "Add Source" dialog offers a second source type, "PDF Document": the learner drops or picks a PDF of up to 10 MB
  and says at which page to start.
- A PDF source with vocabulary cards also has a format type, which says how its words are laid out: a word list with
  examples, a word list with forms and examples, or flowing text.
- "Pages" in the actions menu of a PDF source opens a page viewer that shows the text of one page where it stands on
  the printed page.
- The learner turns pages with "Previous page" and "Next page" or by typing a page number, and reaches the source's
  cards with "View all cards".
- The product remembers the last visited page of each source and opens the source there next time.
- The start page and the format type can be changed when editing a PDF source; its PDF cannot.

## Capabilities

### New Capabilities

- `source-pages`: reading the pages of a source: opening the page viewer, what a page shows, moving between pages, and
  remembering the last visited page.

### Modified Capabilities

- `source-management`: PDF Document as a source type, with its upload, start page and format type, when adding and
  editing a source, and "Pages" in the actions menu of a PDF source.

## Impact

- Learners can keep a textbook and the cards made from it in one source. JSON and e-book sources work as they do now.
- The viewer is for reading and, later, for picking words. It shows a page's text, not its pictures or its typography,
  so a scanned PDF without text has empty pages.
- A source has one PDF for now. Adding more PDFs to it comes with F82, selecting words on a page with F83, and
  switching sources from the viewer with F94.
- The PDF of a deleted source can no longer be reached. Clearing away its file comes with F108.
- Opening a page moves the remembered page, so it needs the permission to create decks, as every change to a source does.
