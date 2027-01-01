# Proposal

## Why

Backlog item **F108 `media-retention` (extend)** - Remove unused documents. The PDFs and page images that learners
upload are the largest things the product keeps. When a source is deleted, or could not be added after its PDF was
uploaded, the PDF stays behind, although no one can open it any more. The product already tidies away unused audio and
pictures each time it starts; it should do the same with documents, without ever touching one that a source still has.

## What Changes

- Each time the service starts, it also removes the uploaded PDFs and page images that belong to no source.
- Documents of existing sources stay, whatever the type of the source, and with them everything remembered about them.
- A PDF that several sources share stays as long as one of them has it.
- When no source has any document, no document is deleted, so that starting with missing data never wipes the uploads.
- Cards do not matter for documents, and documents do not matter for audio and pictures: each kind has its own safeguard.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `media-retention`: the removal at the start of the service also covers uploaded PDFs and page images, with the rules
  for which of them are kept.

## Impact

- The space taken by uploads follows the sources in use instead of growing without end.
- Removal is for good. To use a removed PDF again, the learner uploads it again, as adding a source asks for anyway.
- The PDF of a deleted source is kept until the next start, and longer while no source has any document.
- Page images already go together with their page or source, so for them this only guarantees that none is left over.
- Nothing changes for the learner on any page: sources, their pages, remembered areas and cards stay as they are.
