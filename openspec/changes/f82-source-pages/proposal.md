# Proposal

## Why

Backlog item **F82 `source-pages` (extend)** - Several PDFs in one source. A course rarely comes as one file: there is
a textbook, a workbook and a word list, or one PDF per chapter. With one PDF per source the learner has to split such a
course into several sources, and its cards, limits and study sessions with it. Several PDFs in one source keep the
course together.

## What Changes

- The page viewer of a PDF source offers "Add PDF": the learner picks another PDF of up to 10 MB, which is added to the
  source and opened at page 1.
- When a source has several PDFs, a "Document" choice above the page names them and switches between them. The chosen
  PDF opens at page 1.
- The product remembers for each source which PDF was shown last, together with the page, and opens the source there
  next time.
- Adding a PDF source again under the same identifier makes its PDF one more choice of the existing source.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `source-pages`: adding a PDF from the page viewer, choosing between the PDFs of a source, and remembering the PDF
  shown last.
- `source-management`: what happens to the PDFs of a source that is added again.

## Impact

- Learners can keep all PDFs of a course in one source. A source with one PDF looks as it does now, apart from
  "Add PDF".
- One page is remembered per source, not per PDF: going back to a PDF starts at its page 1 again.
- PDFs are still told apart by their file name. Adding a file whose name the source already has replaces that PDF
  instead of listing it twice, and a file name shared with another source changes that source's PDF too.
- A PDF cannot be removed from a source or renamed.
- Marking the regions already used for cards, per PDF, comes with F88.
