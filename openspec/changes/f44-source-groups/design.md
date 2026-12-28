# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** `sources.group_id` (nullable) and `sources_group_fkey` with `ON DELETE SET NULL` exist
  already, and `schema.rs` has `joinable!(sources -> source_groups (group_id))`. Nothing reads or
  writes the column yet.
- **Learning partner of a source.** It is the same kind of setting: an optional reference, sent by the
  source dialogs as `learningPartnerId`, written by `store::save` and `store::update` (set apart from
  the changeset, so `None` clears it) and returned by `GET /api/source`. A foreign key violation
  becomes 400 in `partner_error`.
- **Lists.** The Sources page reads `GET /api/sources` (`useSources`). The home page and the study
  page's source switcher read `GET /api/study/due-counts` (`useDueCounts`). Both answers are sorted by
  identifier on the server.
- **Order of groups.** `byName` in `client/src/source-groups/api.ts` sorts groups with the German
  collator for the Source Groups page; the server promises no order.

## Goals / Non-Goals

**Goals:** one more optional setting on a source; one function that decides the sections of both pages;
no page that waits for two requests before it can show its sections.

**Non-Goals:** treating the cards of a group's sources as existing for each other (the backlog items
that check words carry that rule); sections in the source switcher; renaming groups.

## Decisions

### Data model

- **No migration.** The change starts using `sources.group_id` as `schema.sql` defines it. Deleting a
  group already leaves its sources without one through `ON DELETE SET NULL`, in the same statement.

### Server

- **API**: no new routes. Roles stay as they are.

  | Route | Change |
  | --- | --- |
  | `POST /api/sources` | accepts `"groupId": "goethe"`; `null` or missing means no group; `404` for an unknown group |
  | `PUT /api/source?id=` | the same; `null` or missing leaves the source without a group |
  | `GET /api/source?id=` | returns `"groupId": "goethe"` or `null` |
  | `GET /api/sources` | each source gets `"group": { "id": "goethe", "name": "Goethe" }` or `null` |
  | `GET /api/study/due-counts` | the same `group` on each source |

  Reason: the dialogs need the chosen identifier; the lists need the name to head a section.
- **The lists carry the group itself, not its identifier.** Reason: one request holds all a page
  shows, so there is no moment, and no failed second request, in which a source has an unnamed group.
  Alternative: joining `groupId` with `GET /api/source-groups` on the client, rejected for that reason.
- **`source_groups::SourceGroup` becomes the one group type.** It is `pub(crate)`, derives
  `Queryable`, `Selectable` and `Serialize`, and replaces `store::Group` and its `From`. `sources::store::list`
  and `study::store::due_counts` left join `source_groups` and select
  `Option::<SourceGroup>::as_select()` next to their own row. Reason: both lists and the Source Groups
  page serve the same shape, and the two structs were identical.
- **Writing the group.** `NewSource`, `SourceChanges` and their inputs get `group_id: Option<String>`.
  `store::save` inserts it and also writes it when the identifier is taken; `store::update` sets it
  next to `learning_partner_id`, outside the changeset. Reason: the partner's pattern. The cards are
  not touched.
- **Unknown group: 404.** `partner_error` becomes `reference_error`. On a `ForeignKeyViolation` it looks
  at `constraint_name()`: `sources_group_fkey` gives `AppError::NotFound`, anything else stays
  `Invalid("no such learning partner")`. Reason: the insert or update is one statement, so nothing is
  written, and a group deleted at that very moment is caught too. A lookup before writing could lose
  that race. The constraint name is structured data from `schema.sql`, not message text.

### Client

- **"Group" in `SourceForm`**: a `Select` after "Learning Partner" and before "AI Interaction Language",
  with "None" and then `useSourceGroups()`, which is already sorted. `SourceFormValues` and `NewSource`
  get `groupId: string | null`; it is not part of `complete`.
- **The value of "None" becomes `"(none)"`** for both choices, as one constant `noChoice` in place of
  `noPartner = "none"`. Reason: a group named "None" has the identifier `none`, so the current value
  would clash. Identifiers hold only a-z, 0-9 and "-".
- **`EditSourceDialog`** waits for the groups as it does for the partners, and shows "The source could
  not be loaded." when they fail. Reason: without the groups the choice would show an identifier.
  `SourceDetails` gets `groupId`, and "Update" always sends it, so saving other changes keeps the group.
- **`client/src/source-groups/sections.ts`**:

  ```ts
  /** Sources shown together: those of one group, those without one, or all of them. */
  export type SourceSection<T> = {
    /** The group's identifier; empty for the sources without a group. */
    id: string
    /** `null` when no source has a group: the only section, without a heading. */
    heading: string | null
    sources: T[]
  }

  export function sourceSections<T extends { group: SourceGroup | null }>(
    sources: T[]
  ): SourceSection<T>[]
  ```

  It takes the distinct groups of the given sources, sorts them with `byName` (exported from `api.ts`),
  keeps the sources' order within each, and adds "Ungrouped" last when any are left. Reason: both pages
  need the same rule, and a group without a source never appears because groups come from the sources.
  It has no unit test: the end-to-end scenarios cover all its cases.
- **Sources page**: `SourceList` calls `sourceSections` with the sources left after "Needs attention
  only", because the spec speaks of listed sources. With a heading, a section is a `<section>` with an
  `h2` and `SourceTable` labelled "<heading> sources"; without one it is the table "Sources" as today.
  `SourceTable` takes its name as a prop. `useUpdateSource` already refreshes the list, which moves the
  row to its new section.
- **Home page**: with a heading, a section is `<section aria-label="<heading> sources">` with an `h2`
  and the tile grid, whose list needs no name of its own; without one it is the list "Sources" as
  today. `SourceTile` takes its heading level: `h3` inside a section, `h2` otherwise. Reason: the
  heading outline stays correct, and section headings can be told from tile headings by level.
- **Long names**: section headings use `min-w-0 break-words`, as the tile headings do. Each table
  keeps scrolling inside its own container.
- **No extra cache invalidation.** Deleting a group or changing a source's group does not refresh the
  other page's data. Reason: the source list is not kept after leaving its page, and the due counts and
  a source's settings are asked afresh on every visit.

### External services

- None. The test pod needs no new mock.

### Tests

- `getSource()` in `test/db.ts` also returns `groupId`; the `toEqual` of "creating a source from another
  site is refused" in `sources.api.test.ts` gains `groupId: null`. `createSource` already takes `groupId`.
- Two tests in `sources.ui.test.ts` expect "AI Interaction Language" right after "Learning Partner"
  ("creates a source with its own limits", "the Learning Partner choice offers None and every partner
  in order"). They get "Group" in between.
- The Sources page sections get their own file, `test/tests/source-sections.ui.test.ts`. The locator
  `sourcesTable` of `sources.ui.test.ts` also matches "Goethe sources", which suits the dialog tests
  with one table but not a page with several.

## Scenario coverage

All are `ui` tests except the one marked `api`.

### source-management

| Scenario | File | Test title |
| --- | --- | --- |
| The choice offers None and every group | `sources.ui.test.ts` | "the Group choice offers None and every group by name" |
| Without groups only None is offered | `sources.ui.test.ts` | "the Group choice offers only None without groups" |
| Can assign a source to a group | `sources.ui.test.ts` | "assigns a source to a group" |
| Can remove a source from a group | `sources.ui.test.ts` | "removes a source from its group with None" |
| A new source can be created in a group | `sources.ui.test.ts` | "creates a source in a group" |
| A new source has no group unless chosen | `sources.ui.test.ts` | "a new source has no group unless chosen" |
| Saving other changes keeps the group | `sources.ui.test.ts` | "saving other changes keeps the group and the cards" |
| The chosen group was deleted in another tab | `sources.ui.test.ts` | "a source is not changed when its chosen group was deleted in another tab" |
| A source is not added to an unknown group | `sources.api.test.ts` | "refuses a source in an unknown group" (api: the dialog offers only existing groups) |
| Groups sources into a table per source group | `source-sections.ui.test.ts` | "shows a table per source group" |
| Shows ungrouped sources in a table below the groups | `source-sections.ui.test.ts` | "shows ungrouped sources in a table below the groups" |
| Groups are in alphabetical order and Ungrouped is last | `source-sections.ui.test.ts` | "orders the groups by name with Ungrouped last" |
| No Ungrouped section when every source is grouped | `source-sections.ui.test.ts` | "shows no Ungrouped section when every source is grouped" |
| A source moves to its new section without reloading | `source-sections.ui.test.ts` | "a source moves to its new section without reloading" |
| Needs attention only hides groups that are all clear | `source-sections.ui.test.ts` | "the switch hides groups that are all clear" |
| Grouped sources on a phone-sized screen | `source-sections.ui.test.ts` | "grouped sources fit a phone screen" |
| Shows no group headings when no sources are grouped | `source-sections.ui.test.ts` | "shows one table without headings when no source is grouped" |
| Sources are listed | `sources.ui.test.ts` | "lists every source with its level" (existing) |
| Sources are listed in order of their identifiers | `sources.ui.test.ts` | "lists sources in order of their identifiers" (existing) |
| Columns of the table | `sources.ui.test.ts` | "the Sources table has its columns in order, with the actions last" (existing) |
| Sources table on a phone-sized screen | `sources.ui.test.ts` | "every count of a source can be reached on a phone screen" (existing) |

One more test in `sources.ui.test.ts`, "a group named None can be chosen", guards the value of the "None"
choice.

### source-groups

| Scenario | File | Test title |
| --- | --- | --- |
| Sources and cards outlive a deleted group | `source-groups.ui.test.ts` | "deleting a group keeps sources and their cards" (existing) |
| Deleting a group leaves its sources ungrouped | `source-groups.ui.test.ts` | "deleting a group leaves its sources ungrouped" |

### study-dashboard

| Scenario | File | Test title |
| --- | --- | --- |
| Groups sources into a section per source group | `study-dashboard.ui.test.ts` | "shows a section per source group" |
| Shows ungrouped sources in a section below the groups | `study-dashboard.ui.test.ts` | "shows ungrouped sources in a section below the groups" |
| Group sections are in alphabetical order and Ungrouped is last | `study-dashboard.ui.test.ts` | "orders the group sections by name with Ungrouped last" |
| No Ungrouped section when every source is grouped | `study-dashboard.ui.test.ts` | "shows no Ungrouped section when every source is grouped" |
| A grouped source is studied from its tile | `study-dashboard.ui.test.ts` | "a grouped source is studied from its tile" |
| Grouped tiles on a phone-sized screen | `study-dashboard.ui.test.ts` | "grouped tiles fit a phone screen" |
| Shows no group headings when no sources are grouped | `study-dashboard.ui.test.ts` | "shows no group headings when no source is grouped" |
| Displays source list | `study-dashboard.ui.test.ts` | "lists every source as a tile" (existing) |
| Tiles follow the order of the source identifiers | `study-dashboard.ui.test.ts` | "orders the tiles by source identifier" (existing) |

## Risks / Trade-offs

- [A request that leaves out `groupId` when changing a source clears its group] → the app always sends
  it, and the partner behaves the same way. The server step ships first, when no source has a group.
- [In the two-tab scenario the first tab could refresh its groups before "Update"] → it refreshes only
  when its tab becomes visible again, and Playwright's pages stay visible. The test chooses "Goethe"
  before the second tab deletes it.
- [Returning to the home page may show the earlier sections until the fresh answer arrives] → the due
  counts already behave this way, and the answer follows at once.

## Open questions

- **Adding a source under a taken identifier**: the spec lists "study settings" among the replaced
  values, and "Group" stands under "Study Settings". The new choice replaces the group, also when it is
  "None".
- **Reason shown for a deleted group**: the spec fixes only "An error occurred."; the server's general
  "Not found" follows it.
- **After a refused update** the dialog is closed, as for every failed update.
- **A group named "Ungrouped"** gets its own section among the groups, and the sources without a group
  still come last under the same heading. The spec reserves no name.
- **The source switcher** on the study page keeps one list in the order of the identifiers, since its
  requirements do not change.
