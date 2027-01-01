# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **PDFs** are rows of `document_files`, keyed by file name. A source has a PDF through a row of `documents` with the
  same `file_name`. No foreign key links the two, so a file outlives the last source that had it, and one that was
  uploaded for a source that was never added has no row in `documents` at all.
- **Page images** are rows of `documents` themselves, with `page_number` and `image_data`. Their `source_id` is not
  null and its foreign key has `ON DELETE CASCADE`, so a page image without a source cannot exist.
- **Changing a source's type** (`sources/store.rs`, `save`) keeps its rows in `documents`.
- **`main.rs`** awaits `remove_unused_pictures` after the migrations and before binding, and logs a failure. That
  clean-up stops when there are no cards and never looks at documents.

## Goals / Non-Goals

**Goals:** one more clean-up at startup, which deletes files no source has in a single statement.

**Non-Goals:** no route, screen, setting, table, migration or dependency; no clean-up while the service runs; no change
to the clean-up of pictures.

## Decisions

### Server: `documents/retention.rs`

- **One public function**, `remove_unused_documents(pool: &DbPool) -> Result<(), AppError>`, re-exported from
  `documents/mod.rs` and `lib.rs` for `main.rs`, like `remove_unused_pictures`. Reason: `documents` owns both tables.
- **One `DELETE` on `document_files`** with two conditions, in Diesel's DSL:
  - `exists(documents::table.select(documents::id))`: some source has a PDF or a page image. This is the safeguard.
  - `document_files::file_name.ne_all(documents::table.select(documents::file_name))`: no source has the file.

  Reason: the rule is a comparison of two tables, so the database applies it without reading any file into the
  server, and a single statement is all or nothing without an explicit transaction. `documents.file_name` is not null,
  so the comparison is never unknown. The query compiles against `schema.rs`.
- **Neither the source's type nor the file's content is looked at.** Reason: a source keeps its documents when it
  becomes one of another type, and an unreadable file counts like any other.
- **Names of page images are not left out of the comparison.** They end like pictures and PDFs end in `.pdf`, which
  both uploads check, so they can never match. A condition for them would only add a way to get it wrong.
- **One `info` line** with the number of removed files, when there are any. No file names: they are the learner's.

### Page images

No code. The foreign key already guarantees what the requirement asks for. The tests pin it.

### Startup

- **`serve()` awaits it next to `remove_unused_pictures`, before binding.** Reason: no request of this process can
  upload or attach a file meanwhile, and "started" also means "cleaned up", which the tests rely on.
- **The two calls are independent.** Each logs its own failure and the service starts anyway. Reason: cards and
  documents are judged separately, and a leftover file does no harm until the next start.

### Data model, API, screens, external services

Nothing changes. The change uses `document_files` and `documents` exactly as in the `db` skill's `schema.sql`. Last
visited pages and remembered areas refer to `documents`, from which nothing is deleted. No external service is involved.

### Tests and their helpers

- **A new file, `test/tests/document-retention.ui.test.ts`**, because `media-retention.ui.test.ts` is already long and
  arranges cards, which these tests hardly need.
- **`test/db.ts`**: `storeFile(fileName, data)`, taken out of `addPdf`, adds an uploaded file without a source;
  `storedFiles()` lists the names of all stored files in ascending order, for "still exists" and "no longer exists".
- **`test/pdf-sources.ts`**: `addImageCollection` moves here, with its `fillInImageCollection`, from
  `image-sources.ui.test.ts`, as a second file now needs it.
- **Adding a source fails** through `page.route` answering one `POST` to `/api/sources` with 503, after the real upload.

## Scenario coverage

"The service starts" is `restart("server")`. Scenarios that do not get in each other's way share one start, since a
restart is the slow part. What no page shows is read from the database.

New tests, all in `test/tests/document-retention.ui.test.ts`:

| Scenario | Test |
| --- | --- |
| The PDF of a deleted source stays until the next start | "removes the documents of deleted sources at the next start, not before" |
| All PDFs of a deleted source are removed | "removes the documents of deleted sources at the next start, not before" |
| No page image of a deleted source is left | "removes the documents of deleted sources at the next start, not before" |
| A document no source has is removed | "removes a document no source has, also without any cards" |
| An unreadable PDF of a source is kept | "removes a document no source has, also without any cards" |
| Unused documents are removed without any cards | "removes a document no source has, also without any cards" |
| A PDF whose source could not be added is removed | "removes a PDF whose source could not be added" |
| A source keeps all its PDFs and what is remembered about them | "sources keep all their PDFs, also one shared with a deleted source" |
| A PDF shared with a deleted source is kept | "sources keep all their PDFs, also one shared with a deleted source" |
| Page images of a source that became another type are kept | "keeps the page images of a source that became another type" |
| Starting while no source has a document | "removes no document until a source has one" |
| The only source with a PDF was deleted | "keeps the PDF of the only source with one after its deletion" |
| A page image counts as a document | "a page image of a source is enough to remove unused documents" |
| Unused pictures are removed without any documents | "removes unused pictures while no source has a document" |

Existing tests in `test/tests/media-retention.ui.test.ts`, which stay as they are:

| Scenario | Test |
| --- | --- |
| Pictures stay until the next start | "a known card loses all its pictures at the next start, not before" |
| A known card moved back to draft in time keeps its pictures | "a known card moved back to draft in time keeps its pictures" |

No unit test: the rule is one query, which only the database can evaluate.

## Risks / Trade-offs

- [Removal is for good, so a wrong rule destroys uploads] → One short statement, the safeguard inside it, and a test for
  every kind of document that must stay.
- [The service starts between the upload of a PDF and adding its source, and removes the file] → Adding the source is
  then refused, as the server checks that the file exists. The dialog keeps its values, and "Create" uploads it again.
- [While an earlier instance of the server is still finishing requests, it may attach an unused file at the very moment
  this one deletes it, and the source would lack its file] → Accepted: it takes an upload of an unused file's name in
  the same milliseconds, and adding the PDF again repairs it. Table locks for this would cost more than they save.
- [PostgreSQL does not give the space back to the disk at once] → Autovacuum makes it available for new uploads.

## Open questions

- **When exactly do page images of a deleted source go?** The requirement says at the next start and at no other time,
  while the database schema removes them together with their source, as the proposal notes. Chosen: follow the schema.
  A learner cannot tell the difference, and the scenario's outcome is the same.
- **What if the clean-up fails?** Not specified. Chosen: the service starts and tries again at the next start, as for
  pictures.
- **Does a document count for the safeguard when its file is missing?** Not specified. Chosen: yes. What counts is that
  a source has it.
