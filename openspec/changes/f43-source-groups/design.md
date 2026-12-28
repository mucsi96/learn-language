# Design

## Context

See `proposal.md` for the motivation and `specs/source-groups/spec.md` for the requirements. What the
change builds on:

- **Schema.** `schema.sql` (db skill) defines `source_groups (id varchar(255), name varchar(255))` with
  `source_groups_pkey` and `source_groups_name_unique`, and `sources_group_fkey` from
  `sources.group_id` with `ON DELETE SET NULL`. The `sources` table already has the nullable
  `group_id` column, which nothing reads or writes; its foreign key was left to the migration that
  creates `source_groups`.
- **Identifier rule.** `server/src/sources/identifier.rs` holds the "Readable source identifier" rule
  as the pure, unit-tested function `source_id(name)`. It is private to `sources`.
- **Errors.** `AppError::Invalid(&'static str)` answers 400 and `AppError::Conflict(&'static str)`
  answers 409, each with its message. The client shows the server's `error` text under
  "An error occurred." for every failed query and mutation, and retries only 429.
- **Closest feature.** Learning partners: `server/src/learning_partners/`,
  `client/src/learning-partners/`, and their `ui` and `api` tests. The page has the same parts
  (description, name form, placeholder rows, empty state, list with delete buttons).
- **Settings area.** `settingsPages` in `client/src/settings/SettingsPage.tsx` is the one list behind
  the navigation, its order and the page addresses. `ConfirmationDialog` is shared.

## Goals / Non-Goals

**Goals:** one new feature module on each side, following the learning partners' structure; one
identifier rule for sources and groups; an existing group that cannot be overwritten, even by two
requests at the same moment.

**Non-Goals:** reading or writing `sources.group_id`, showing groups on other pages, sharing known
words (F44); renaming a group; an interface for other applications (F46, F48).

## Decisions

### Data model

- **Migration `server/migrations/<timestamp>_create_source_groups/up.sql`**: `CREATE TABLE IF NOT
  EXISTS source_groups` exactly as `schema.sql`, with both named constraints, then a `DO` block
  that adds `sources_group_fkey` (`ON DELETE SET NULL`) unless `pg_constraint` already has it.
  `schema.rs` is regenerated; `schema.sql` does not change. Reason: the db skill has the migration
  that creates the referenced table add the key. It also keeps sources when a group is deleted.

### Server

- **Shared identifier rule.** `server/src/sources/identifier.rs` moves to `server/src/identifier.rs`,
  and `source_id` becomes `readable_id`, with its unit tests. `sources` and `source_groups` both
  call it. Reason: the spec asks for the same rule, and this is its second user. Alternative:
  making `sources::identifier` public, rejected because groups would then depend on the internals
  of sources.
- **New module `server/src/source_groups/`**: `mod.rs` (routes, handlers, validation) and `store.rs`
  (`list`, `add`, `delete`), merged in `lib.rs` inside the CSRF layer. Reason: one folder per
  feature.
- **API**:

  | Route | Role | Answers |
  | --- | --- | --- |
  | `GET /api/source-groups` | `ReadDecks` | `200 [{ "id": "goethe", "name": "Goethe" }]`, in no promised order |
  | `POST /api/source-groups` with `{ "name": "  Goethe  " }` (`deny_unknown_fields`) | `CreateDeck` | `201 { "id": "goethe", "name": "Goethe" }`; `400` for an invalid name; `409` for a taken identifier |
  | `DELETE /api/source-groups/{id}` | `CreateDeck` | `204`, also when there is no such group |

  A learner without the role gets `403` before a connection is taken. Reason: the same resource
  style as learning partners. Identifiers hold only a-z, 0-9 and "-" and are never empty, so they fit
  a path segment unescaped.
- **Validation** is a pure function from the received name to `Result<NewGroup, AppError>`, where
  `NewGroup` holds the identifier and the trimmed name:
  - empty after trimming, or over 255 characters: `Invalid("A source group needs a name of 1 to 255
    characters")`;
  - an empty `readable_id`: `Invalid("A source group name needs at least one letter from a to z or
    digit")`.

  The handler calls it after extracting the body, not through Serde's `try_from`. Reason: a Serde
  failure becomes the generic "Bad request", and the learner can reach the second refusal from the
  page, where the notification should say what is wrong.
- **Never overwriting**: `store::add` is one `INSERT ... ON CONFLICT DO NOTHING RETURNING`, read as an
  `Option`. `None` becomes `Conflict("Source group already exists: <identifier>")`. The conflict
  clause names no target, so it covers both the key and the unique name. Reason: one atomic
  statement; a lookup before the insert could lose a race.
- **`AppError::Conflict` takes a `Cow<'static, str>`**, and `ErrorBody` borrows its text. The three
  existing uses add `.into()`. Reason: this is the first message that contains a value. The
  identifier comes from the caller's own request, so nothing internal is exposed.

### Client

- **`client/src/source-groups/api.ts`**: `SourceGroup = { id: string; name: string }`,
  `useSourceGroups()` (key `["source-groups"]`), `useAddSourceGroup()` (invalidates the key on
  success and stays pending until the list is fresh) and `useDeleteSourceGroup()` (invalidates it on
  settle). Reason: the pattern of the other features. Sources are not invalidated, because no source
  answer mentions a group yet.
- **Order**: `useSourceGroups` sorts in `select` with a module-level `Intl.Collator("de")`. Reason:
  it orders names alphabetically whatever their case and puts "Übung" next to "U". SQL ordering
  would depend on the database's collation, and `lower(name)` would put umlauts after "z".
- **`client/src/source-groups/SourceGroupsPage.tsx`**: tab title through `pageTitle("Source Groups")`,
  `h1`, the description, then:
  - a `<form>` with the labelled `Input` "Group name" (placeholder "Enter group name",
    `maxLength={255}`) and a submit `Button` with the text "Add" and `aria-label="Add group"`. It is
    disabled while the trimmed name is empty or adding is pending; the submit handler checks the
    same, so Enter adds nothing either. The field is emptied only on success;
  - while loading, `<ul aria-label="Loading source groups" aria-busy="true">` with three pulsing
    `<li>` rows;
  - without groups, the shadcn `Empty` with "No source groups yet" and its hint;
  - otherwise `<ul aria-label="Source groups">`, each `<li>` with the name and a ghost icon `Button`
    named "Delete <name>";
  - `ConfirmationDialog` used directly, asking `Delete source group "<name>"?`. The page holds the
    group being deleted and the mutation, because the dialog closes before the request finishes.

  When loading fails, neither the list nor the empty state is shown; the notification reports it.
- **No component shared with learning partners.** Reason: the two pages look alike but have different
  texts, names and orders, and this is only the second occurrence (architecture skill, DRY).
- **`settingsPages`** gets `{ path: "/settings/source-groups", label: "Source Groups" }` between
  "Learning Partners" and "Daily Sessions". Reason: that list already gives the navigation, the
  address and the order.

### External services

- None. The test pod needs no new mock.

### Tests

- `test/db.ts` gets `createSourceGroup({ id, name })` and `sourceGroups()`, which returns every group's
  `id` and `name` ordered by `id`. `resetState()` already empties every table.
- New files `test/tests/source-groups.ui.test.ts` and `test/tests/source-groups.api.test.ts`; the
  navigation and phone tests go to the existing `test/tests/settings.ui.test.ts`.
- The loading test holds `GET /api/source-groups` in `page.route` until it has checked the placeholder
  rows. The retry test answers the first `POST` with `503 {"error": "Service unavailable"}` through
  `page.route` and lets the second one reach the server.

## Scenario coverage

`ui` tests are in `source-groups.ui.test.ts` unless another file is named; `api` tests are in
`source-groups.api.test.ts`.

| Scenario | Test title | Type |
| --- | --- | --- |
| Opening Source Groups from the settings | `settings.ui.test.ts` - "the settings navigation links to Source Groups between Learning Partners and Daily Sessions" | ui |
| Opening the Source Groups page by its address | "opening the Source Groups page by its address shows its title, heading and description" | ui |
| Source Groups fits a phone screen | `settings.ui.test.ts` - "the Source Groups page fits a phone screen" | ui |
| Placeholder rows while loading | "three placeholder rows stand in while the groups load" | ui |
| Source groups settings page displays empty state | "shows the empty state without source groups" | ui |
| Can add a source group | "adds a source group" | ui |
| Can add multiple source groups | "adds several source groups" | ui |
| Adding with Enter trims the name | "Enter adds the trimmed name and empties the field" | ui |
| Add button is disabled when group name is empty | "Add group is enabled only with a name" | ui |
| Enter with a blank name adds nothing | "Enter with a blank name adds nothing" | ui |
| A blank name is refused | "refuses a source group with a blank name" | api (the page never sends it) |
| A name that is too long is refused | "refuses a source group with a name of 256 characters" | api (the page never sends it) |
| Creates a source group with a readable identifier | "a group gets a readable identifier from its name" | ui |
| Identifier from a name with umlauts, ß and punctuation | "umlauts, ß and punctuation become a plain identifier" | ui |
| Identifier of a long name is shortened | "a long name gives a shortened identifier" | ui |
| A name without letters or digits is refused | "a name without letters or digits is refused" | ui |
| Does not overwrite an existing group when a new name gives the same identifier | "another name with a taken identifier does not overwrite the group" | ui |
| The same name cannot be added twice | "the same name cannot be added twice" | ui |
| Trying again after a failure | "a failed addition keeps the name for another try" | ui |
| Groups are listed by name | "lists groups by name regardless of case" | ui |
| Can delete a source group | "deletes a source group after confirmation" | ui |
| Only the chosen group is deleted | "deletes only the chosen group" | ui |
| Answering No or pressing Escape keeps the group | "answering No or pressing Escape keeps the group" | ui |
| The name of a deleted group can be used again | "the name of a deleted group can be used again" | ui |
| Sources and cards outlive a deleted group | "deleting a group keeps sources and their cards" | ui |
| A group deleted in another tab | "deleting a group that another tab already deleted shows no error" | ui |
| Adding a group requires permission to create decks | "refuses to add a group without permission to create decks" | api (security) |
| Deleting a group requires permission to create decks | "refuses to delete a group without permission to create decks" | api (security) |
| Listing groups requires permission to read decks | "refuses to list groups without permission to read decks" | api (security) |

The identifier rule's edge cases stay in the unit tests that move with `readable_id`. The `api` tests
send `sec-fetch-site: same-origin` and check what is stored with `sourceGroups()`.

## Risks / Trade-offs

- [The loading scenario asserts a loading state, which the testing skill avoids] → the test holds the
  answer until it has checked the rows, as the learning partners' test does.
- [`ON CONFLICT DO NOTHING` could hide a clash of names under different identifiers] → it cannot
  happen: the same name always gives the same identifier.
- [In the two-tab scenario the second tab could refresh its list before the click] → the page
  refreshes only when its tab becomes visible again, and Playwright's pages stay visible. The test
  opens both tabs first and checks that the second still shows "Goethe".

## Open questions

- **Reasons shown for an invalid name**: the spec only fixes the beginning of the notification. The
  server gives the two texts under "Validation".
- **How length is counted**: in characters, after trimming, as for sources and learning partners. The
  field takes at most 255, so the page never sends a longer name.
- **Letters outside a-z**: a name such as "日本語" gives an empty identifier and is refused, since the
  spec wants a letter or digit "to make one from".
- **A learner who may only read decks** sees the same page; adding and deleting are refused by the
  server and reported by the notification, as on the Learning Partners page.
- **A refused duplicate that another tab added**: the list is not refreshed by the refusal; the
  notification names the identifier.
