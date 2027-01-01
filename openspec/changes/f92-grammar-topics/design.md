# Design

## Context

See `proposal.md` for the motivation and `specs/grammar-topics/spec.md` for the requirements. What the
change builds on:

- **Schema.** `schema.sql` (db skill) defines `grammar_topics (id integer identity, name varchar(255))`
  with `grammar_topics_pkey` and `grammar_topics_name_unique`. Nothing references the table.
- **Cards.** A grammar card holds its topic as text in its own content (`grammarTopic`), and the study
  page already shows it. No card refers to the list of topics.
- **Closest feature.** Source groups: `server/src/source_groups/`, `client/src/source-groups/` and their
  `ui` and `api` tests. The page has the same parts (description, name form, placeholder rows, empty
  state, list, `ConfirmationDialog`), but no renaming.
- **Errors.** The client shows the server's `error` text under "An error occurred." for every failed
  query and mutation. `AppError::Invalid` (400) and `AppError::Conflict` (409) carry a message;
  `AppError::NotFound` (404) always says "Not found".
- **Settings area.** `settingsPages` in `client/src/settings/SettingsPage.tsx` is the one list behind
  the navigation, its order and the page addresses.

## Goals / Non-Goals

**Goals:** one new feature module on each side in the style of source groups; uniqueness that two
requests at the same moment cannot break; one place that decides the order of topics.

**Non-Goals:** offering topics when creating cards (F93); any change to cards or how they are studied; a
component shared by the settings pages.

## Decisions

### Data model

- **Migration `server/migrations/<timestamp>_create_grammar_topics/up.sql`**: `CREATE TABLE IF NOT EXISTS
  grammar_topics` exactly as `schema.sql`, with both named constraints. `schema.rs` is regenerated;
  `schema.sql` does not change. Reason: the db skill defines the table.
- **No link to cards.** Reason: cards keep the topic name they were given, which their own text already
  ensures.

### Server

- **New module `server/src/grammar_topics/`**: `mod.rs` (routes, handlers, validation) and `store.rs`
  (`list`, `add`, `rename`, `delete`), merged in `lib.rs` inside the CSRF layer. Reason: one folder per
  feature.
- **API**:

  | Route | Role | Answers |
  | --- | --- | --- |
  | `GET /api/grammar-topics` | `ReadDecks` | `200 [{ "id": 1, "name": "Akkusativ" }]`, by name |
  | `POST /api/grammar-topics` with `{ "name": "  Dativ  " }` | `CreateDeck` | `201 { "id": 2, "name": "Dativ" }`; `400` for an invalid name; `409` for a taken one |
  | `PUT /api/grammar-topics/{id}` with `{ "name": "Genitiv" }` | `CreateDeck` | `200 { "id": 2, "name": "Genitiv" }`; `400` for an invalid name; `404` when there is no such topic; `409` for a name another topic has |
  | `DELETE /api/grammar-topics/{id}` | `CreateDeck` | `204`, also when there is no such topic |

  A learner without the role gets `403` before a connection is taken. Both bodies are the same
  `TopicInput` with `deny_unknown_fields`. Reason: the resource style of the other settings; `PUT`,
  because the name is all a topic has. Renaming a topic to its present name succeeds and changes
  nothing; only the page refuses that.
- **Validation** is one pure function, used by adding and renaming, that returns the trimmed name or
  `Invalid("A grammar topic needs a name of 1 to 255 characters")`. Reason: one rule in one place, with a
  reason the caller can read.
- **Uniqueness is the database's constraint.** `add` is a plain `INSERT ... RETURNING` and `rename` a
  plain `UPDATE ... RETURNING`. One function in `mod.rs` turns Diesel's `UniqueViolation` from either
  into `Conflict("Grammar topic already exists: <name>")` and every other error into the usual
  `AppError`. Reason: a lookup first could lose a race, and `ON CONFLICT` exists only for inserts, so
  this is one mechanism for both. PostgreSQL's comparison is case-sensitive, as the spec wants.
- **Renaming a topic that is gone** updates no row, which the store returns as `None`. The handler
  answers with the new variant `AppError::Missing(&'static str)`: 404 with a message for the caller,
  here "Grammar topic not found". Reason: the spec fixes the text, and `NotFound` has none. Alternative:
  giving `NotFound` a message, rejected because every existing use would change for one route.
- **Order** is `ORDER BY name COLLATE "de-x-icu"`. The constant `GERMAN_ORDER` moves from
  `source_groups/store.rs` to `db.rs`, and both stores use it. Reason: it ignores case, puts "ä" with
  "a", and this is its second user. The client shows the order it receives, so only one place sorts.

### Client

- **`client/src/grammar-topics/api.ts`**: `GrammarTopic = { id: number; name: string }` and
  `useGrammarTopics()` (key `["grammar-topics"]`), `useAddGrammarTopic()`, `useRenameGrammarTopic()` and
  `useDeleteGrammarTopic()`. Each mutation returns the invalidation of the key, so it stays pending until
  the list is fresh: adding on success, renaming and deleting on settle. Reason: the pattern of the other
  features; after a refused rename or a deletion, topics that are gone leave the list.
- **`client/src/grammar-topics/GrammarTopicsPage.tsx`**: tab title through `pageTitle("Grammar Topics")`,
  `h1`, the description, then:
  - a `<form>` with the labelled `Input` "Topic name" (placeholder "Enter topic name",
    `maxLength={255}`) and a submit `Button` with the text "Add" and `aria-label="Add topic"`, disabled
    while the trimmed name is empty or adding is pending. The submit handler checks the same, so Enter
    adds nothing either. The field is read-only while adding and emptied only on success. Reason: text
    typed meanwhile would be lost when the field is emptied;
  - while loading, `<ul aria-label="Loading grammar topics" aria-busy="true">` with three pulsing
    `<li>` rows;
  - without topics, the shadcn `Empty` with "No grammar topics yet" and its hint;
  - otherwise `<ul aria-label="Grammar topics">`, each `<li>` with the name (which wraps) and two ghost
    icon buttons, "Edit <name>" and "Delete <name>".

  When loading fails, neither the list nor the empty state is shown; the notification reports it.
- **Button hints**: a small `TopicAction` component in the page file puts an icon button in the existing
  `Tooltip`, with "Edit topic" or "Delete topic" as its content. Reason: both buttons differ only in
  icon, name, hint and action.
- **`client/src/grammar-topics/EditGrammarTopicDialog.tsx`**: a shadcn `Dialog` titled "Edit Grammar
  Topic" (`showCloseButton={false}`) with a `<form>`: the labelled `Input` "Topic name", a `DialogClose`
  button "Cancel" and the submit button "Save". The form is mounted only while a topic is being edited,
  so it always starts with that topic's name. "Save" is disabled while the trimmed name is empty or the
  present name, and the submit handler checks the same. Saving hands the trimmed name to the page and
  closes at once.
- **The page holds the topic being edited, the one being deleted, and both mutations.** Reason: the
  dialogs close before their requests finish.
- **While a rename is pending, every edit button is disabled**, with `focusableWhenDisabled`. Reason: it
  is the simplest way to keep a second edit from starting, and keyboard focus can still return to the
  button when the dialog closes. The list shows the old name until the server has the new one, so a
  failure has nothing to undo. Deleting stays possible.
- **`ConfirmationDialog`** is used as it is, asking `Delete grammar topic "<name>"?`.
- **`settingsPages`** gets `{ path: "/settings/grammar-topics", label: "Grammar Topics" }` between
  "Source Groups" and "API Tokens". Reason: that list already gives the navigation, address and order.
- **No component shared with the other settings pages.** Reason: they look alike, but their texts,
  fields and entries differ and change separately (architecture skill, DRY).

### External services

- None. The test pod needs no new mock.

### Tests

- `test/db.ts` gets `createGrammarTopic(name)`, which returns the identifier, and `grammarTopics()`, which
  returns the names in the order the topics were added. `resetState()` already empties every table.
- Slow and failing requests are arranged with `page.route` on `/api/grammar-topics`: held until the test
  releases them, or answered with 503 and `{ "error": "Service unavailable" }`.

## Scenario coverage

`ui` tests are in `test/tests/grammar-topics.ui.test.ts` and `api` tests in
`test/tests/grammar-topics.api.test.ts`, unless a row names another file.

| Scenario | Test | Type |
| --- | --- | --- |
| Opening Grammar Topics from the settings | `settings.ui.test.ts`: "the settings navigation lists its pages from top to bottom and links to them" (extended) | ui |
| Opening the Grammar Topics page by its address | "opening the Grammar Topics page by its address shows its title, heading and description" | ui |
| Grammar Topics fits a phone screen | `settings.ui.test.ts`: "the Grammar Topics page and its dialog fit a phone screen" | ui |
| Placeholder rows while loading | "three placeholder rows stand in while the topics load" | ui |
| Grammar topics settings page displays empty state | "shows the empty state without grammar topics" | ui |
| Can add a grammar topic | "adds a grammar topic, then another one" | ui |
| Can add multiple grammar topics | "adds a grammar topic, then another one" | ui |
| Adding with Enter trims the name | "Enter adds the trimmed name and empties the field" | ui |
| Add is disabled without a name | "Add topic is enabled only with a name" | ui |
| Add is disabled while a topic is being added | "Add topic is disabled while a topic is being added" | ui |
| Enter with a blank name adds nothing | "Enter with a blank name adds nothing" | ui |
| A blank or too long name is refused when adding | "refuses to add a topic with a blank or too long name" | api (the page never sends it) |
| A blank or too long name is refused when renaming | "refuses to rename a topic to a blank or too long name" | api (the page never sends it) |
| The same name cannot be added twice | "the same name cannot be added twice" | ui |
| A topic cannot take the name of another | "a topic cannot take the name of another" | ui |
| Names differing in case are different topics | "names differing in case are different topics" | ui |
| Trying again after a failure | "a failed addition keeps the name for another try" | ui |
| Topics are listed by name | "lists topics by name regardless of case and umlauts, each with its two buttons" | ui |
| Pointing at the buttons explains them | "pointing at the buttons explains them" | ui |
| Can edit a grammar topic | "renames a grammar topic" | ui |
| Saving with Enter trims the name and moves the topic | "Enter saves the trimmed name and moves the topic to its place" | ui |
| Cancelling keeps the name | "Cancel or Escape keeps the name" | ui |
| Save is disabled without a new name | "Save is enabled only with a new name" | ui |
| No second edit while a rename is being saved | "no topic can be edited while a new name is being saved" | ui |
| A failed rename keeps the name | "a failed rename keeps the name" | ui |
| A topic deleted in another tab cannot be renamed | "a topic that another tab deleted cannot be renamed" | ui |
| Can delete a grammar topic | "deletes a grammar topic after confirmation" | ui |
| Only the chosen topic is deleted | "deletes only the chosen topic" | ui |
| Answering No or pressing Escape keeps the topic | "answering No or pressing Escape keeps the topic" | ui |
| A topic deleted in another tab | "deleting a topic that another tab already deleted shows no error" | ui |
| Renaming and deleting a topic leave cards unchanged | "renaming and deleting a topic leave its cards unchanged" | ui |
| Adding a topic requires permission to create decks | "refuses to add a topic without permission to create decks" | api (security) |
| Renaming and deleting a topic require permission to create decks | "refuses to delete a topic without permission to create decks" and "refuses to rename a topic without permission to create decks" | api (security) |
| Listing topics requires permission to read decks | "refuses to list topics without permission to read decks" | api (security) |

No unit tests: the feature has no complex utility.

## Risks / Trade-offs

- [The loading scenario asserts a loading state, which the testing skill avoids] → the test holds the
  answer until it has checked the rows, as the source groups' test does.
- [In the two-tab scenarios the second tab could refresh its list before the click] → the page refreshes
  only when its tab becomes visible again, and Playwright's pages stay visible. The tests first check
  that the second tab still shows "Akkusativ".
- [A rename stays pending until the list has been read again, a moment longer than saving takes] →
  accepted: the edit buttons come back together with the new name.

## Open questions

- **Reason shown for an invalid name**: the spec only says it is refused. The server answers "A grammar
  topic needs a name of 1 to 255 characters".
- **How length is counted**: in characters, after trimming, as for source groups. Both fields take at
  most 255.
- **Names that differ only in case** sort next to each other, in the order the German collation gives.
- **Clicking outside the edit dialog** closes it like "Cancel", as in the app's other dialogs.
- **A topic renamed in another tab while its dialog is open**: "Save" compares with the name the dialog
  opened with, and the last saved name wins.
- **Deleting a topic while its new name is being saved** is allowed. If the deletion comes first, the
  rename is refused as for any topic that is gone.
- **A learner who may only read decks** sees the same page; changes are refused by the server and
  reported by the notification, as on the other settings pages.
