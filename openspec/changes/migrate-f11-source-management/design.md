# Design

## Context

See proposal.md (Why) and `specs/source-management/spec.md` for the behavior. After F03 and the
study items the target has `sources` and `documents` (legacy definitions), `GET /api/sources`
(`server/src/sources/`), the `CreateDeck` extractor (`server/src/auth.rs`), `StorageDirectory`
in `AppState` (`STORAGE_DIRECTORY`, `test/storage` on the host), an empty `GET /api/environment`
(`server/src/environment.rs`, "each field arrives with the feature that reads it"), the Sources page
with a disabled "Add Source" (`client/src/sources/SourcesPage.tsx`), `fetchApi` with the global
error notification (F99), shadcn `dialog`, `input`, `label`, `field`, `progress` and `button`
on Base UI, and `test/db.ts` with `createSource`, `createDocument` and `cleanupDbRecords`.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| "Add Source" → `openAddSourceDialog()`: `MatDialog.open(SourceDialogComponent, { width: '900px', maxWidth: '95vw', data: { mode: 'create' } })`; on a result `sourcesService.createSource(result)` (`POST /api/source`, then `sources.reload()`); errors only `console.error` (plus the global notification of the interceptor) | `client/src/app/admin/admin.component.{ts,html}`, `client/src/app/sources.service.ts` |
| Dialog: `<h2 mat-dialog-title>` "Add New Source"; sections `<h3>` "General" (Name), "Classification" (Card Types `multiple`, Language Level, Source Type, Format Type only when `cardTypes` includes `vocabulary` and the type is not json/wordTriage/audioCollection), "Content" (PDF drop zone when `sourceType === 'pdf'`, else "Images will be added from the page view after creating the source." - also with no type chosen; Start Page only for pdf), "Study Settings"; actions "Cancel" and "Create" (`[disabled]="!isValid()"`) | `client/src/app/shared/source-dialog/source-dialog.component.html` |
| Model defaults: name `''`, sourceType `''`, startPage `1`, languageLevel `''`, cardTypes `[]`, formatType `''`, cardLimit 50, newCardLimit 50, newCardIntroduction `DIRECT`, typingPractice false, aiLanguage `hungarian`, partner and group `null` | `source-dialog.component.ts` (`formModel`) |
| Validation: `required(name)`, `required(languageLevel)`, `required(sourceType)`, `min(startPage, 1)`, cardTypes non-empty, formatType required when vocabulary is chosen (pdf/images); `isValid` also needs a file for pdf in create mode (`hasFile()`) | same (`sourceForm`, `isValid`) |
| Drop zone: "Drag and drop a PDF file here or" + `<label>browse<input type="file" accept=".pdf" aria-label="Upload PDF file"></label>`, "PDF files only"; with a file: icon, name, `(size / 1024 / 1024).toFixed(2) + ' MB'`, icon button "Remove file"; `mat-progress-bar` while uploading; `.error-message` with the upload error. `handleFile`: a name not ending in `.pdf` (lower-cased) → "Only PDF files are allowed", file not taken | same |
| Create: upload the file (`uploadDocument` → `POST /api/source/upload`, `FormData` part `file`), take the answered `fileName`; on failure `uploadError` = "Upload failed" (an `HttpErrorResponse` is not an `Error`) and the dialog stays open; then close with `{ id: slugify(name), name, sourceType, fileName, startPage, languageLevel, cardTypes, formatType, cardLimit: 50, newCardLimit: 50, newCardIntroduction: 'DIRECT', typingPractice: false, aiLanguage: 'hungarian', learningPartnerId: null, groupId: null }` | same (`onSaveClick`, `uploadFile`), `client/src/app/utils/uploadDocument.ts` |
| Slug: NFKD, `ß`→`ss`, drop U+0300-U+036F, lower case, `[^a-z0-9]+`→`-`, trim `-`, first 50 chars, trim trailing `-` | `client/src/app/utils/slugify.ts` |
| Options: `CARD_TYPE_OPTIONS` (Vocabulary, Speech, Grammar, Simple); `environment.languageLevels`, `sourceFormatTypes`, `sourceTypes` from `GET /api/environment`, loaded before the app starts | `client/src/app/cardTypes/card-type-options.ts`, `client/src/main.ts`, `server/.../controller/EnvironmentController.java`, `server/.../model/{LanguageLevel,SourceFormatType,SourceType}.java` (`code`, `displayName`) |
| `POST /api/source/upload` (`createDeck`): name not ending in `.pdf` (lower-cased) → `400 {"error":"Only PDF files are allowed"}`; else `FileStorageService.saveFile(bytes, "sources/" + originalFilename)` (resolve against the storage root, normalize, `IOException` when outside → wrapped in `RuntimeException` → 500; parent directories created; `CREATE, TRUNCATE_EXISTING`) → `200 {"fileName", "detail":"File uploaded successfully"}`. Multipart limits 10MB file and request | `server/.../controller/SourceController.java` (`uploadSourceFile`), `server/.../service/FileStorageService.java`, `application.yml` |
| `POST /api/source` (`createDeck`): empty card types → 400 (F50); word triage / audio collection checks and `collectionPath` (F84, F92); `Source.builder()` with `startPage ?? 1`, `typingPractice ?? false`, `newCardIntroduction ?? DIRECT`, `aiLanguage ?? HUNGARIAN`, partner/group looked up when set (F36, F34); `sourceRepository.save` (assigned id → JPA `merge`: insert, or overwrite every column of an existing row); then for `PDF` with a `fileName` a `documents` row (`page_number` NULL); answers `200 {}`. Enum codes via `@JsonCreator` `equalsIgnoreCase`; `NewCardIntroduction` is a plain enum (exact names); unknown → 400 | `SourceController.createSource`, `server/.../model/SourceRequest.java`, `server/.../entity/Source.java`, `server/.../service/SourceService.java` |
| Stored formats: `sources.source_type` `PDF`, `language_level` `B2`, `card_types` `VOCABULARY` (names joined by `,`), `format_type` `WORD_LIST_WITH_EXAMPLES`, `new_card_introduction` `DIRECT`, `ai_language` `HUNGARIAN`, `typing_practice` boolean, `card_limit`/`new_card_limit` integer; `documents.file_name` the uploaded name, `page_number` NULL, `id` identity | `entity/Source.java`, `entity/Document.java`, `entity/CardTypeListConverter.java`, F03 design "Tables" |
| Test helpers `getSource(id)` (`card_types` split on `,`) and `getDocuments(sourceId)` (`ORDER BY page_number NULLS FIRST`) | `test/utils.ts` |

## Goals / Non-Goals

**Goals:** enabled "Add Source", the new source dialog for PDF sources with one card type
(vocabulary), its validation, file choice, upload, creation and cancel; `POST /api/source/upload`;
`POST /api/source` for the fields this dialog and the legacy request carry except partner, group and
collection path; the environment option lists; the three legacy tests.

**Non-Goals:** edit mode, "Update", the Edit action and fixed source type when editing (F12); the
"Study Settings" section and its fields - Card Limit, New Card Limit (F13), New card introduction
(F98), Learning Partner (F36), Group (F34), AI Interaction Language (F86) - though the request
carries their legacy defaults; other card types in "Card Types" (F50, F71 and the other card type
items); other source types in "Source Type" and their content texts (images F70, JSON F79, word
triage F84, audio collection F92, with "Practice typing the answer" in F79); `collectionPath`,
`learningPartnerId` and `groupId` in the request; the empty card types check (F50); copying the
Goethe PDFs into storage and reading stored PDFs (F15); more documents per source (F17).

## Target design

### Server

- `server/src/sources/upload.rs`: `POST /source/upload` → `upload(_: CreateDeck, State(storage),
  mut multipart: Multipart)` (axum `multipart` feature). Reads the part named `file` (none → `AppError::BadRequest`);
  its `file_name()` is required; a name whose lower case does not end in `.pdf` →
  `AppError::Invalid("Only PDF files are allowed")` (body `{"error":"Only PDF files are allowed"}`,
  the legacy body exactly). The route gets `DefaultBodyLimit::max(10 * 1024 * 1024)`; an
  over-long body → `413` (map the multipart length-limit rejection to `AppError::PayloadTooLarge`).
  A pure `fn storage_path(root, "sources/<name>") -> Option<PathBuf>` normalizes the joined path
  lexically (`.`/`..` components, as `Path.normalize()`) and returns `None` when it leaves the root →
  `AppError::internal` (500). Writes with `tokio::fs::create_dir_all(parent)` and
  `tokio::fs::write` (create or truncate); a write error → 500. Answers
  `Json({"fileName": name, "detail": "File uploaded successfully"})`. `cargo test` unit tests for
  `storage_path` (`a.pdf`, `../up.pdf` inside, `../../x.pdf` outside, absolute names).
- `server/src/sources/create.rs`: `POST /source` → `create(_: CreateDeck, DbConn(mut conn),
  Json(request): Json<SourceRequest>)`. `SourceRequest` is `#[derive(Deserialize)]
  #[serde(rename_all = "camelCase")]` with `Option`s for `id`, `name`, `source_type`, `file_name`,
  `start_page`, `language_level`, `card_types`, `format_type`, `card_limit`, `new_card_limit`,
  `new_card_introduction`, `typing_practice`, `ai_language`; unknown fields are ignored (Spring
  default). The wire enums are read case-insensitively from their codes (a small
  `deserialize_with` that lower-cases both sides against each variant's code, reusing the existing
  enums in `sources/mod.rs`, which gain a `code()`/`stored()` pair); `NewCardIntroduction` exactly.
  A rejected body → `AppError::BadRequest` (400). In one transaction (legacy saves the source and
  the document separately; one transaction never leaves a half-created source):
  `INSERT INTO sources (id, name, source_type, collection_path, start_page, bookmarked_page,
  bookmarked_document_id, language_level, card_types, format_type, card_limit, new_card_limit,
  new_card_introduction, typing_practice, ai_language, learning_partner_id, group_id) VALUES (...)
  ON CONFLICT (id) DO UPDATE SET` every one of those columns to the new values (`NULL` for bookmarks,
  partner, group, collection path), which is what JPA `merge` writes; `card_types` stored as the
  names joined by `,` (an absent list → `''`, as the converter writes an empty list); then for
  source type `PDF` with a `fileName` `INSERT INTO documents (source_id, file_name, page_number)
  VALUES (id, fileName, NULL)`. Answers `Json(json!({}))`. A `NULL` id (no `id` in the body)
  fails the primary key → 500, as JPA fails on a `null` id.
- `server/src/sources/mod.rs`: `routes()` adds both routes; the store helpers go to `store.rs`.
- `server/src/environment.rs`: `Environment` gains `language_levels`, `source_format_types`,
  `source_types` (`Vec<Info { code, display_name }>`, camelCase), built from constant tables in
  legacy order with the legacy display names.
- `server/Cargo.toml`: axum feature `multipart`.

### Client

- `client/src/lib/environment.ts`: `useEnvironment()` → `useQuery({ queryKey: ["environment"],
  queryFn: () => fetchApi<Environment>("/api/environment"), staleTime: Infinity })` with the three
  lists typed `{ code, displayName }[]`. The Sources page calls it so the lists are loaded before the
  dialog opens (legacy loads them before start-up).
- `client/src/lib/slugify.ts`: the legacy `slugify`, with Vitest unit tests (German umlauts, `ß`,
  punctuation runs, leading/trailing separators, 50-character cut with a trailing `-`).
- `client/src/sources/NewSourceDialog.tsx` (shadcn `Dialog` on Base UI, opened by the now enabled
  "Add Source" in `SourcesPage.tsx`; Escape and an outside click close it; `DialogTitle` is the
  `h2` "Add New Source"; width `min(900px, 95vw)`, content scrolling inside on short screens):
  - Local state holding the legacy form model and the chosen `File`; validity is a pure function of
    it (`isValid(model, file)`), mirroring legacy `isValid`.
  - Sections with `h3` "General", "Classification", "Content"; fields in a grid of two columns from
    600 px, one column below (legacy breakpoint `max-width: 599px`). Fields use shadcn `Field`,
    `FieldLabel` and `Input`; the selects use a new shadcn `select` (Base UI `Select`; "Card Types"
    with `multiple`), each trigger labelled by its field label so `getByLabel` finds it, items with
    role `option`. Options: card types `[{ code: "vocabulary", displayName: "Vocabulary" }]` (legacy
    `CARD_TYPE_OPTIONS` restricted to what exists, see Decisions); levels and formats from the
    environment; source types from the environment restricted to `pdf`.
  - Format Type shown while `cardTypes` includes `vocabulary`; Content: the images text when no
    type is chosen, else the drop zone and "Start Page" (`Input type="number"`, empty → `null`).
  - Drop zone: drag events and a visually hidden `<input type="file" accept=".pdf"
    aria-label="Upload PDF file">` inside the "browse" `<label>`; the chosen file's name, size
    (`(size / 1024 / 1024).toFixed(2)` + " MB"), icon button "Remove file"; an indeterminate
    progress bar (role `progressbar`) while uploading; the error text below.
  - "Create" (`disabled={!isValid}`): upload with `fetchApi("/api/source/upload", { method: "POST",
    body: formData })`; on failure set "Upload failed" and stay open (the notification from
    `fetchApi` shows as in legacy). Then close, `fetchApi("/api/source", { method: "POST", headers:
    JSON, body })` with the legacy payload (`slugify(name)`, defaults above, `learningPartnerId:
    null`, `groupId: null`), and on success invalidate `sourcesKey`. A failed create only logs, as
    legacy (`console.error`), beside the global notification.
  - "Cancel" closes; nothing is sent.

### Test harness

- `test/db.ts`: port `getSource(id)` and `getDocuments(sourceId)` with the legacy SQL.
- `test/storage.ts`: `cleanupStorage()` also removes `sources/` (the target-only failure test puts a
  directory there; F15 adds the legacy `populateStorage()` that copies the Goethe PDFs back).
  A helper `storedFile(relativePath)` reads a stored file for the API tests.

## Test port plan

| Legacy test | Target file | Notes |
| --- | --- | --- |
| `sources.spec.ts` › "can create a new source" | `test/tests/sources.ui.test.ts` | as is, `getSource`/`getDocuments` from `../db.ts`; option names "B2" and "Word list with examples" match by substring as in legacy |
| `sources.spec.ts` › "can cancel source creation" | `test/tests/sources.ui.test.ts` | as is |
| `sources.spec.ts` › "validates required fields when creating source" | `test/tests/sources.ui.test.ts` | as is |

Locators are kept: `getByLabel('Card Type')` finds the select labelled "Card Types" (substring), as
in legacy. Each test keeps its title and every assertion.

Target-only tests:

- `test/tests/sources.ui.test.ts`: "add source opens the dialog" (replaces F03's "add source is
  shown but disabled"; with and without sources), "a fresh new source dialog" (fields, sections,
  images text, level and format options in order, "Escape closes only the card type list"), "the
  pdf drop zone shows the chosen file and removes it" (`0.00 MB`, "Remove file"), "a file that is
  not a pdf is refused" (drop of `notes.txt` via a `DataTransfer` `drop` event), "a start page
  below 1 disables create", "create stores the defaults and the file" (stored `PDF`, limits 50/50,
  `DIRECT`, no bookmark; `test/storage/sources/test-file.pdf` holds "PDF content"), "the source id
  is the slugified name" (the two names of the spec), "a failed upload keeps the dialog open"
  (`fs.mkdirSync(STORAGE_DIR/sources/test-file.pdf)` so the server cannot write; "Upload failed",
  no source), "escape cancels source creation", and a "@phone" variant of "can create a new source"
  with `expectNoSidewaysScrolling(page)` while the dialog is open.
- `test/tests/sources.api.test.ts` (no UI reaches these): upload `401`/`403`/`200` with the body and
  stored bytes, `notes.txt` → `400` body, `SCAN.PDF` → `200`, no `file` part → `400`, 11 000 000
  bytes → `413`, `../../escape.pdf` → `500` with nothing written, `../up.pdf` → stored at the root;
  create `401`/`403`, the full request of "Creating through the API", the minimal request,
  `D1` → `400`, codes in another case, `direct` → `400`, creating over `goethe-a1`
  (`createDefaultSources()` first).
- `test/tests/environment.api.test.ts`: the three lists exactly.
- `cargo test`: `storage_path`, case-insensitive code parsing and the stored strings.

## Decisions

- **Only the vocabulary card type and the PDF source type are offered**: the backlog item is the PDF
  slice; offering "Speech" or "Image Collection" now would create sources no screen of the target
  can use yet (half-wired). Each later item adds its option (F50, F71 and the grammar and simple card items for card types, F70, F79, F84,
  F92 for source types). The server still stores every legacy code it is sent, as legacy does.
- **The option lists come from `GET /api/environment`**, as in legacy, so the environment contract
  is complete for these three fields and later source type items only widen the client filter.
  Alternative: client constants - rejected, it would leave the legacy fields out for good.
- **No "Study Settings" section yet**: its six fields belong to F13, F34, F36, F86 and F98. The
  request already sends their legacy create defaults (50, 50, `DIRECT`, `hungarian`, `null`,
  `null`), so stored data is identical to legacy from the first source created.
- **Upsert instead of JPA merge**: one `INSERT … ON CONFLICT (id) DO UPDATE` writes exactly what
  `merge` writes for an existing id, in one statement.
- **One transaction for source and document**: legacy runs two; a failure between them would leave
  a source without its document. Nothing observable changes on success.
- **Failed upload test without mocking our server** (testing skill): a directory where the file
  should go makes the real write fail.

## Risks / Trade-offs

- [Base UI `Select` with `multiple` inside a Base UI `Dialog`: Escape must close only the popup] →
  covered by the target-only test "Escape closes only the card type list"; Base UI nests floating
  layers so the dialog ignores the Escape the select consumed.
- [The legacy 413 for an oversized upload is read from the code (Spring's
  `MaxUploadSizeExceededException` → 413), not observed] → the target answers 413; recorded below.
- [Uploaded files stay in `test/storage/sources` between runs] → `cleanupStorage()` now removes the
  directory before every test.

## Observations

- Untested legacy behavior kept: with no source type chosen the Content section shows the image
  collection text; the id is the slugified name and creating with an existing id overwrites that
  source (name, level, format, start page, limits; bookmarked page and document, partner and group
  cleared) and adds a document, keeping its cards and older documents; a name of only spaces or
  symbols passes the "required" check and gives the id `""` (stored as is); the stored file name is
  the name the client sent, so `../up.pdf` lands at the storage root while `../../x.pdf` fails with
  500; uploading a file with the name of an existing one replaces it for every source using it;
  "Create" is not disabled while uploading, so a double activation uploads twice and the second
  close is ignored.
- Suspected legacy bug kept: a failed upload rethrows after setting "Upload failed", so
  `onSaveClick` never reaches its own `uploadError` check; the visible result (dialog open,
  "Upload failed", the global error notification) is what the target reproduces.
- Legacy `Source.name` and `startPage` are `@Nonnull` only as documentation: a request without a
  name stores `NULL`. The target stores `NULL` too.
- The upload's 413 is derived from the legacy configuration (10 MB file and request limits) and
  Spring's default handling; it was not run against the legacy pod. A body over 10 MiB is refused.
- Card limit and new card limit: legacy's dialog always sends 50/50 on create although the
  database default and the seeded sources have `NULL` new card limit; the target sends the same.
- The "At least one card type is required" 400 belongs to F50 (its test "source creation and update
  reject empty card types"); until then an empty `cardTypes` is stored as `''`, which the dialog
  can never send.
- F03 recorded the disabled "Add Source" as a deliberate, temporary deviation; this item removes it
  (its requirement is removed and replaced) and replaces F03's target-only test "add source is shown but disabled".
- Left to later items: F12 (edit, delete), F13 (Study Settings with the limits), F15 (stored PDFs
  read by the page viewer and `populateStorage()`), F17 (more PDFs), F34 (group), F36 (partner),
  F50 (several card types, empty check), F70/F79/F84/F92 (other source types and their texts,
  `collectionPath`, typing practice), F86 (AI interaction language), F98 (new card introduction).
