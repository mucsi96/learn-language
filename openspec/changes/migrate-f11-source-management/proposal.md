# Proposal

## Why

Migrate backlog item **F11 `source-management` (extend)** from `openspec/migration/FEATURES.md` from
the legacy application, keeping its behavior: the "Add Source" button on the Sources page opens the
"Add New Source" dialog, which creates a PDF source with a name, an uploaded PDF document, a start
page, a language level and a format, keeps "Create" disabled until the required fields are filled,
and can be cancelled without creating anything.

## What Changes

- The "Add Source" button (disabled since F03) is enabled and opens the "Add New Source" dialog
  (the requirement "Add Source button awaits source creation" is replaced by "Add Source button opens the new source dialog").
- The dialog has the legacy sections and fields this item needs: "General" (Name),
  "Classification" (Card Types, Language Level, Source Type, Format Type) and "Content" (the PDF
  drop zone with "browse" and "Remove file", and Start Page), with "Cancel" and "Create". Its
  option lists are the legacy ones: card type "Vocabulary", source type "PDF Document", levels
  "A1 - Beginner" … "C2 - Proficient", formats "Word list with examples", "Word list with forms and
  examples", "Flowing text".
- "Create" is enabled only with a name, a card type, a source type, a level, a format, a start page
  of at least 1 (or none) and a chosen `.pdf` file. A file not ending in `.pdf` is refused with
  "Only PDF files are allowed".
- "Create" uploads the file (`POST /api/source/upload`, stored as `sources/<file name>` in the file
  storage), closes the dialog, creates the source (`POST /api/source`) with the id slugified from
  the name and the legacy defaults (card limit 50, new card limit 50, direct new card introduction,
  no typing practice, Hungarian AI language) plus one document row for the file, and reloads the
  list. A failed upload keeps the dialog open with "Upload failed".
- Cancel, Escape and a click outside close the dialog and create nothing.
- `GET /api/environment` gains the legacy `languageLevels`, `sourceFormatTypes` and `sourceTypes`
  lists (code and display name), which the dialog reads.
- Ports `test/tests/sources.spec.ts` › "can create a new source", "can cancel source creation" and
  "validates required fields when creating source", plus target-only API and UI tests for the
  untested legacy behavior.
- Left to later items: editing and deleting (F12), the Study Settings section with card limits
  (F13), new card introduction (F98), learning partner (F36), group (F34), AI interaction language
  (F86), other card types (F50 and the card type items), other source types (F70, F79, F84, F92),
  the "At least one card type is required" check (F50), more PDFs per source (F17) and the page
  viewer that reads the stored PDF (F15).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `source-management`: the Sources page can create a PDF source through the Add Source dialog,
  backed by the PDF upload and source creation APIs and the environment's option lists.

## Impact

- Legacy sources: `client/src/app/shared/source-dialog/` (template, component, CSS),
  `client/src/app/admin/admin.component.{ts,html}` (`openAddSourceDialog`),
  `client/src/app/sources.service.ts` (`createSource`), `client/src/app/utils/slugify.ts`,
  `client/src/app/utils/uploadDocument.ts`, `client/src/app/cardTypes/card-type-options.ts`,
  `server/.../controller/SourceController.java` (`createSource`, `uploadSourceFile`),
  `server/.../controller/EnvironmentController.java`, `server/.../model/SourceRequest.java`,
  `server/.../model/{LanguageLevel,SourceFormatType,SourceType}.java`,
  `server/.../service/{SourceService,FileStorageService}.java`, `server/.../entity/Source.java`,
  `server/src/main/resources/application.yml` (10 MB multipart limit).
- Legacy tests: `test/tests/sources.spec.ts` › "can create a new source", "can cancel source
  creation", "validates required fields when creating source"; helpers `getSource` and
  `getDocuments` from `test/utils.ts`.
- Target: `server/src/sources/` (create and upload routes), `server/src/environment.rs`,
  `client/src/sources/` (Sources page, new source dialog, slugify), shadcn `select` and `field`
  components, `test/db.ts`, `test/storage.ts`, `test/tests/sources.{ui,api}.test.ts`,
  `test/tests/environment.api.test.ts`. No schema change: `sources` and `documents` exist since F03.
