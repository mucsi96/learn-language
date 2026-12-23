# Proposal

## Why

Migrate backlog item **F03 `source-management` (new)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: the Sources page lists every source as a table row, shows
an empty state when there are none, has the page title "Sources" and is reachable from the profile
menu. It is the first item that reads persisted data, so it also brings the legacy `sources` table
(with every column, and the tables its foreign keys and the legacy test fixture need) into the
target database, and the `GET /api/sources` endpoint the page reads.

## What Changes

- New page `/sources` (document title "Sources | Learn language"): heading "Sources", the line
  "Manage your learning sources", an "Add Source" button, and one table row per source (columns
  Name and Level), ordered by source id. While the list loads, a "Loading sources" indicator is
  shown instead. With no sources, the page shows the heading "No sources yet" and the text
  "Create your first source to start adding cards." and no table. When the list fails to load, the
  heading, the line and the button are shown without a table or empty state, as in legacy; the
  legacy global "An error occurred. …" notification for failed requests is ported by the new
  backlog item F99 `app-shell` (extend), added right after F03.
- The "Add Source" button is shown (as in legacy) but disabled until the create dialog arrives with
  F11 (recorded deviation, see design.md).
- The profile menu gets its first link: a "Sources" menu item to `/sources`.
- New endpoint `GET /api/sources` (role `readDecks`) answering a JSON array with each source's
  stored settings in the legacy field names and value formats. Card counts, attention counts,
  `pageCount` and `pendingWordImportCount` are added by the later items that compute them.
- New Diesel migration that creates, exactly as the legacy Liquibase changelog leaves them, the
  tables `sources`, `documents` (the fixture seeds one per Goethe source), and `learning_partners`
  and `source_groups` (targets of the `sources` foreign keys).
- Test data helpers `createSource`, `createDocument` and the legacy default seed
  (goethe-a1/a2/b1, speech-a1, grammar-a1), seeded before every UI test as the legacy fixture does.

## Capabilities

### New Capabilities

- `source-management`: the Sources page (list, empty state, title, profile menu entry) and the
  source list API.

### Modified Capabilities

- `app-shell`: the profile menu now contains its first feature link, "Sources".

## Impact

- Legacy sources: `client/src/app/admin/admin.component.{html,ts,css}`,
  `client/src/app/sources.service.ts`, `client/src/app/parser/types.ts` (`Source`),
  `client/src/app/header/header.component.html` (menu link), `client/src/app/app.routes.ts`
  (`sources`, title "Sources"), `server/.../controller/SourceController.java` (`getSources`),
  `server/.../service/SourceService.java` (`getAllSources`), `server/.../entity/Source.java`,
  `server/.../entity/CardTypeListConverter.java`, `server/.../model/SourceResponse.java` and the
  enums `SourceType`, `CardType`, `LanguageLevel`, `SourceFormatType`, `NewCardIntroduction`,
  `AiLanguage`; `server/src/main/resources/db/changelog/db.changelog-master.yaml` (changesets 1, 2,
  3, 5, 6, 23, 36, 39, 40, 42, 43, 45), `source-content.yaml` (57), `audio-collections.yaml` (62),
  `new-card-introduction.yaml`; `test/utils.ts` (`createSource`, `createDocument`,
  `cleanupDbRecords`), `test/fixtures.ts`.
- Legacy tests: `test/tests/sources.spec.ts` › "displays sources", "displays empty state when no
  sources exist"; `test/tests/page-titles.spec.ts` › "sources page title";
  `test/tests/profile.spec.ts` › "navigates to sources from popup".
- Target: new `server/migrations/<timestamp>_create_sources/`, `server/src/schema.rs`, new
  `server/src/sources.rs`, `server/src/lib.rs`; new `client/src/sources/SourcesPage.tsx`,
  `client/src/App.tsx`, `client/src/profile/ProfileMenu.tsx`; `test/db.ts`, `test/fixtures.ts`, new and extended test files in `test/tests/`.
- Database: four new tables in schema `learn_language`, copied from the legacy changelog. No
  deployment changes.
