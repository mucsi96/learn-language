## Context

The specs ask for:

- a "Settings" link in the profile menu, after "Sources", that opens a new Settings area: a side
  navigation "Settings navigation" next to the chosen settings page, with its own address and one
  address per page, surviving reloads and fitting a 390 px wide screen;
- its first page, "Learning Partners": heading, tab title and description, three placeholder rows
  while loading, an empty state, a "Partner name" field with an "Add" button (also Enter; trimmed
  name, field emptied, disabled while blank or adding), the list "Learning partners" in the order
  added with a "Delete <name>" button per entry, and a "Confirmation" dialog before deleting;
- the server refusing a blank name, listing only for learners allowed to read decks, adding and
  deleting only for learners allowed to create decks;
- a "Learning Partner" choice in the Add and Edit Source dialogs ("None" then every partner, in the
  order added), remembered by the source, kept when other settings change, and cleared when the
  partner is deleted.

What exists:

- `schema.sql` (db skill) already defines `learning_partners (id integer identity, name varchar(255))`
  and the nullable `learning_partner_id` columns of `sources`, `review_logs` and
  `study_session_cards`, each with an `ON DELETE SET NULL` foreign key
  (`sources_learning_partner_fkey`, `review_log_learning_partner_fkey`,
  `study_session_cards_partner_fkey`). The existing migrations created the three columns and left
  those foreign keys to "the migration that creates that table".
- `server/src/sources/` (routes `/api/sources`, `/api/source?id=`) with `NewSourceInput` /
  `SourceChangesInput` (`deny_unknown_fields`, `try_from` validation), `store::save` (upsert),
  `store::update` (changeset) and `SourceDetails`.
- `auth.rs` role extractors `ReadDecks` and `CreateDeck`; `extract.rs` `Json`, `Query`, `Path`;
  `AppError` with `Invalid(&'static str)` (400) and `NotFound` (404).
- Client: `App.tsx` routes by pathname; `ProfileMenu` holds the `AppLink` "Sources" item;
  `NavLink` marks the current page with `aria-current="page"`; `SourceForm` (shared by the Add and
  Edit dialogs) with "Study Settings"; `EditSourceDialog` fills from `useSource`; the query client
  reports every failed mutation with the "An error occurred." toast; `DeleteSourceDialog` is the
  confirmation pattern; `pageTitle()`.
- Tests: `test/db.ts` (`createSource`, `getSource`), `test/auth.ts` (`getAccessToken`,
  `getReaderAccessToken`, `getAccessTokenWithoutRoles`), `expectNoSidewaysScrolling`, and the
  held-route pattern (`page.route` awaiting a promise) for loading states.

## Goals / Non-Goals

**Goals:** naming, listing and deleting learning partners; the Settings area with its navigation;
the source's learning partner in both source dialogs.

**Non-Goals:** anything studying does with a partner (later items); other settings pages; editing a
partner's name (not in the specs).

## Decisions

### Data model

- **Migration `server/migrations/<timestamp>_create_learning_partners/up.sql`**:
  `CREATE TABLE IF NOT EXISTS learning_partners` exactly as `schema.sql`, then one `DO` block per
  foreign key (`sources_learning_partner_fkey`, `review_log_learning_partner_fkey`,
  `study_session_cards_partner_fkey`, all `ON DELETE SET NULL`), each guarded by a `pg_constraint`
  lookup on its name. Reason: the db skill says the migration creating the referenced table adds
  them, idempotently; `ON DELETE SET NULL` is what makes a deleted partner leave its sources (and
  later review logs and session cards) without a partner.
- `schema.rs` regenerated (adds `learning_partners` and the `joinable!` entries). `schema.sql`
  needs no change.
- The order "in which they were added" is `id` ascending: the identity only grows. Reason: no extra
  column, and the schema already defines none.

### Server

- **New feature module `server/src/learning_partners/`** (`mod.rs` routes and handlers, `store.rs`
  queries), merged in `lib.rs` inside the CSRF layer. Reason: one folder per feature (architecture,
  server-stack).
- **API**:
  - `GET /api/learning-partners` (`ReadDecks`) → `200 [{ "id": 1, "name": "Alice" }]`, ordered by
    `id`.
  - `POST /api/learning-partners` (`CreateDeck`), body `{ "name": "  Bob  " }`
    (`deny_unknown_fields`) → `201 { "id": 2, "name": "Bob" }`. The name is parsed with `try_from`
    into a `PartnerName`: trimmed, refused with `400 {"error": "a learning partner needs a name of
    1 to 255 characters"}` when empty after trimming or longer than 255 characters. Duplicates are
    allowed. Reason: the server refuses a blank name "even when asked without the page"; 255 is
    the column's size.
  - `DELETE /api/learning-partners/{id}` (`CreateDeck`, `extract::Path<i32>`) → `204`, or `404`
    when there is no such partner. One `DELETE` statement; the foreign keys clear the sources.
    Reason: a REST resource path is the simplest; integer ids fit a path segment, unlike source ids.
  - A learner without the role gets `403`; nothing is written (the role extractor runs before the
    connection is taken).
- **Sources carry the partner** (`server/src/sources/`):
  - `NewSourceInput` and `SourceChangesInput` gain `learning_partner_id: Option<i32>`
    (`learningPartnerId`, `null` or missing = no partner). `store::save` writes it, also on the
    upsert's `do_update`; `store::update` sets it next to the existing changeset,
    `.set((&changeset, sources::learning_partner_id.eq(changes.learning_partner_id)))`, so `None`
    clears it while `None` limits still keep their stored value.
    Reason: the Edit dialog always sends the choice it shows, so "keeps the partner unless the
    learner changes the choice" falls out of the form being prefilled.
  - `SourceDetails` (`GET /api/source?id=`) gains `learningPartnerId: number | null`.
  - A `learningPartnerId` naming no partner violates `sources_learning_partner_fkey`; the store maps
    Diesel's `ForeignKeyViolation` to `AppError::Invalid("no such learning partner")` (400),
    classified by kind. Reason: no extra read, and a partner deleted while the dialog was open is
    reported by the app's notification rather than as a 500.

### Client

- **Settings area, `client/src/settings/SettingsPage.tsx`**: `settingsPages`, a list of
  `{ path, label, render }` in the spec's fixed order (for now only
  `{ path: "/settings/learning-partners", label: "Learning Partners" }`), and
  `SettingsPage({ pathname })` rendering a responsive layout: `<nav aria-label="Settings
  navigation">` holding one `NavLink` per page (current when the path is the page's path, or
  `/settings` and it is the first page), and the chosen page next to it. Mobile-first: the nav is a
  horizontal, wrapping row above the page; from `md` up a `grid-cols-[12rem_1fr]` side column.
  Reason: one list keeps the order and the routing in one place; later items append to it.
- **`App.tsx`**: `/settings` and every `settingsPages` path render `SettingsPage`; `/settings`
  shows the first page in place (no redirect). Reason: the client router is a pathname switch, and
  rendering in place survives reloads with no extra navigation.
- **`ProfileMenu`**: a second `DropdownMenuItem render={<AppLink href="/settings" />}` "Settings"
  after "Sources". Reason: same link pattern as "Sources", so it opens in a new tab too.
- **`client/src/learning-partners/api.ts`**: `LearningPartner = { id: number; name: string }`;
  `useLearningPartners()` (key `["learning-partners"]`), `useAddLearningPartner()` and
  `useDeleteLearningPartner()`, both invalidating `["learning-partners"]`; deleting also
  invalidates `["sources"]` (a source's details lose the partner). Reason: TanStack Query for all
  server state, as in `sources/api.ts`.
- **`client/src/learning-partners/LearningPartnersPage.tsx`**: `<title>` via
  `pageTitle("Learning Partners")`, `h1` "Learning Partners", the description paragraph, then:
  - a `<form>` with a labelled `Input` "Partner name" and a submit `Button` "Add" (Enter submits
    the form), disabled while `name.trim() === ""` or the mutation is pending; it sends the trimmed
    name and empties the field on success;
  - while the query is pending, `<ul aria-label="Loading learning partners" aria-busy="true">` with
    three `<li>` `animate-pulse bg-muted` bars, and nothing else;
  - with no partners, the shadcn `Empty` with title "No learning partners yet" and description "Add
    a partner to study together";
  - otherwise `<ul aria-label="Learning partners">`, one `<li>` per partner with its name and a
    ghost icon `Button` `aria-label="Delete <name>"` (trash icon, `aria-hidden`).
  Reason: semantic lists give the tests "list"/"listitem" roles; the page uses existing shadcn
  pieces.
- **`DeleteLearningPartnerDialog.tsx`** in the same folder: copy of the confirmation pattern
  (title "Confirmation", description `Delete learning partner "<name>"?`, "No" closes, "Yes" calls
  `onDelete(id)` and closes). Reason: same behaviour as `DeleteSourceDialog`; a shared dialog would
  be a premature abstraction for two users with different texts.
- **`SourceForm`**: `SourceFormValues` gains `learningPartnerId: number | null`; `NewSource` gains
  `learningPartnerId: number | null`. Under "Study Settings", between "New Card Limit" and "AI
  Interaction Language", a `Select` labelled "Learning Partner" whose items are `{ value: "none",
  label: "None" }` followed by `useLearningPartners()` in order, value `null` when unset (the
  trigger then shows no text), the partner's id as a string when set; "None" submits `null`.
  `EditSourceForm` passes `source.learningPartnerId` and waits for both the source and the partners
  before showing the form, so the trigger shows the partner's name rather than its id.
  `SourceChanges` (`Omit<NewSource, "sourceType">`) carries it automatically. Reason: extends the
  one shared form; Base UI's `Select` needs its items to show a label.

### External services

- None. The test pod needs no new mock.

### Tests

- `test/db.ts`: `createLearningPartner(name): Promise<number>` (returns the id),
  `learningPartners(): Promise<{ id: number; name: string }[]>` (ordered by id), `SourceRow` gains
  `learningPartnerId?: number | null`, `StoredSource` gains `learningPartnerId: number | null`.
  `resetState()` already truncates with `RESTART IDENTITY`.
- New `test/tests/learning-partners.ui.test.ts`, `test/tests/learning-partners.api.test.ts` and
  `test/tests/settings.ui.test.ts`; source-partner tests go in the existing
  `test/tests/sources.ui.test.ts`.

## Scenario coverage

| Spec | Scenario | Test (file - title) | Type |
| --- | --- | --- | --- |
| app-shell | Navigating to the settings from the profile menu | `settings.ui.test.ts` - "the profile menu leads to the Settings area" | ui |
| app-shell | The settings navigation links to Learning Partners | `settings.ui.test.ts` - "the settings navigation links to Learning Partners and survives a reload" | ui |
| app-shell | Settings fit a phone screen | `settings.ui.test.ts` - "the Learning Partners page fits a phone screen" | ui |
| learning-partners | Opening the Learning Partners page | `learning-partners.ui.test.ts` - "opening the Learning Partners page by its address shows its title, heading and description" | ui |
| learning-partners | Placeholder rows while loading | `learning-partners.ui.test.ts` - "three placeholder rows stand in while the partners load" | ui (held `page.route`) |
| learning-partners | Learning partners settings page displays empty state | `learning-partners.ui.test.ts` - "shows the empty state without learning partners" | ui |
| learning-partners | Can add a learning partner | `learning-partners.ui.test.ts` - "adds a learning partner" | ui |
| learning-partners | Can add multiple learning partners | `learning-partners.ui.test.ts` - "adds several learning partners" | ui |
| learning-partners | Adding with Enter trims the name and empties the field | `learning-partners.ui.test.ts` - "Enter adds the trimmed name and empties the field" | ui |
| learning-partners | Add is disabled without a name | `learning-partners.ui.test.ts` - "Add is enabled only with a name" | ui |
| learning-partners | A blank name is refused | `learning-partners.api.test.ts` - "refuses a learning partner with a blank name" | api (request no UI sends) |
| learning-partners | Partners are listed in the order they were added | `learning-partners.ui.test.ts` - "lists partners in the order they were added" | ui |
| learning-partners | Can delete a learning partner | `learning-partners.ui.test.ts` - "deletes a learning partner after confirmation" | ui |
| learning-partners | Answering No keeps the partner | `learning-partners.ui.test.ts` - "answering No keeps the partner" | ui |
| learning-partners | Deleting a partner leaves their sources without a partner | `learning-partners.ui.test.ts` - "deleting a partner leaves their sources without a partner" | ui |
| learning-partners | Adding a partner requires permission to create decks | `learning-partners.api.test.ts` - "refuses to add a partner without permission to create decks" | api (security) |
| learning-partners | Deleting a partner requires permission to create decks | `learning-partners.api.test.ts` - "refuses to delete a partner without permission to create decks" | api (security) |
| learning-partners | Listing partners requires permission to read decks | `learning-partners.api.test.ts` - "refuses to list partners without permission to read decks" | api (security) |
| source-management | Can assign a learning partner to a source | `sources.ui.test.ts` - "assigns a learning partner to a source" | ui |
| source-management | Can remove a learning partner from a source | `sources.ui.test.ts` - "removes a source's learning partner with None" | ui |
| source-management | The choice offers None and every partner | `sources.ui.test.ts` - "the Learning Partner choice offers None and every partner in order" | ui |
| source-management | A new source can be created with a partner | `sources.ui.test.ts` - "creates a source with a learning partner" | ui |
| source-management | A new source has no partner unless chosen | `sources.ui.test.ts` - "a new source has no learning partner unless chosen" | ui |
| source-management | Saving other changes keeps the partner | `sources.ui.test.ts` - "saving other changes keeps the learning partner" | ui |

The api tests send `sec-fetch-site: same-origin` ("a request from the app's own site") with
`getAccessToken()` (blank name), `getReaderAccessToken()` (add/delete forbidden) and
`getAccessTokenWithoutRoles()` (list forbidden), and check what is stored with `learningPartners()`.

## Risks / Trade-offs

- The placeholder scenario asserts a loading state, which the testing skill normally avoids; it is
  made reliable by holding `GET /api/learning-partners` in `page.route` until the test releases it,
  as `study-dashboard.ui.test.ts` already does.
- `/settings` shows the first page without changing the address, so the same page has two
  addresses. Acceptable: both are reachable and survive a reload, as the spec asks.

## Open questions

- **Longest name**: not in the specs; the server refuses names over 255 characters (the column
  size) with 400, and the field has `maxLength={255}`.
- **Unset choice in the Add dialog** ("shows no choice"): the trigger shows no text and no
  placeholder; leaving it unset sends `null`.
- **Partner that no longer exists when a source is saved**: refused with 400 "no such learning
  partner", shown by the app's notification; the Add dialog stays open with its values, as for any
  failed create.
- **Deleting a partner that no longer exists**: 404, reported by the notification; the list is
  refreshed either way (`onSettled`).
- **Failure while adding**: the field keeps its text (only success empties it).
- **`/settings` address**: renders the first page in place rather than redirecting.
- **Settings navigation on a phone**: a wrapping row of links above the page, not a drawer.
