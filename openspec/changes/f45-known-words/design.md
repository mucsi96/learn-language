# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** `schema.sql` defines `known_words` (`id`, `word`, `hungarian_translation`, unique
  `word`). No change has created it yet, and no other table refers to it.
- **Settings area.** `settingsPages` in `client/src/settings/SettingsPage.tsx` lists the pages in
  navigation order; the area's own address shows the first one.
- **The closest feature** is `source_groups`: a server module with list, add and an idempotent delete,
  a client folder with `api.ts` and one page, placeholder rows, an empty state and the shared
  `ConfirmationDialog`.
- **Failures.** The query client reports every failed query and mutation as "An error occurred."
  followed by the server's reason.

## Goals / Non-Goals

**Goals:** one table, one server module and one client folder; the server alone knows how pasted text
becomes known words.

**Non-Goals:** leaving known words out anywhere, reading them from other applications, editing a
translation, paging or searching the list.

## Decisions

### Data model

- **One migration, `create_known_words`**: `CREATE TABLE IF NOT EXISTS known_words` with the columns
  and constraints of `schema.sql`, verbatim; `schema.rs` is regenerated. Reason: the first change that
  uses a table creates it.

### Server

- **Module `server/src/known_words/`** with `mod.rs` (routes, handlers, reading the text) and `store.rs`
  (queries), merged into the `/api` router. Reason: a feature is a folder.
- **API**. Every route takes `CreateDeck`, before `DbConn`:

  | Route | Request | Answer |
  | --- | --- | --- |
  | `GET /api/known-words` | | 200 `[{ "id": 1, "word": "haus", "hungarianTranslation": "ház" }]`, `null` without a translation |
  | `POST /api/known-words` | `{ "text": "Haus, ház\nBaum, fa" }` | 200 `{ "imported": 2 }`; 400 for blank text or a word or translation over 255 characters |
  | `DELETE /api/known-words/{id}` | | 204, also when the word is gone |
  | `DELETE /api/known-words` | | 204 |

  The doc comment of `CreateDeck` ("needed for every change") also names the known words, the first
  read that needs it.
- **The text is sent as pasted and read on the server.** Reason: the rules (first comma, trimming,
  lowercase, length, repeated lines) live in one place, and the refusal of blank text holds for every
  caller. Alternative: parsing in the browser and sending rows, rejected because the server would have
  to check them all again.
- **A pure function reads the text**:
  `fn read_words(text: &str) -> Result<Vec<NewWord>, AppError>`. Blank text is
  `AppError::Invalid("An import needs at least one line of text")`. For each of `text.lines()`:
  - `split_once(',')`, or the whole line without a translation; both parts trimmed;
  - a line without a word is dropped; an empty translation is `None`;
  - the word goes through `to_lowercase()`, which covers umlauts;
  - a word or translation with more than 255 `chars()` fails the whole import with
    `AppError::Invalid("A known word and its translation can each have at most 255 characters")`.
    The word is measured in lowercase, as it is stored, and before repeated lines are dropped.

  Then only the first line of each word is kept, with a `HashSet`. Reason: "the first line counts" is
  then a rule in the code and does not depend on the order in which the database inserts rows. No unit
  test: the function is short, and the scenarios cover its rules.
- **`store::add`** inserts with `on_conflict_do_nothing()` in chunks of 10,000 words inside one
  `conn.transaction`, and returns the sum of the inserted row counts. Reasons: the unique constraint
  skips known words without a lookup that another tab could outdate; PostgreSQL accepts at most 65,535
  bind parameters per statement, and a pasted list within the 2 MB body limit can need more; the
  transaction makes it all or nothing.
- **Order**: `list` sorts by `word` in Rust, as the source list does by identifier. Comparing strings by
  code point puts ß, ä, ö and ü after z, whatever collation the database has.
- **Deleting by `id`**, not by word. Reason: words may contain "/", "%" and "?", which then never reach
  an address. Deleting nothing is a success, as for source groups.

### Client

- **`client/src/known-words/api.ts`**: `useKnownWords`, `useImportKnownWords`, `useDeleteKnownWord`,
  `useClearKnownWords`, with the query key `["known-words"]`. Importing returns the invalidation from
  `onSuccess`, so it stays pending until the list is refreshed: the message, the enabled button and the
  new rows appear together. Deleting and clearing invalidate in `onSettled`.
- **`client/src/known-words/KnownWordsPage.tsx`**, first in `settingsPages` as
  `/settings/known-words`, "Known Words". It holds `ImportForm` and `KnownWordList`; the import
  mutation lives in the page, because clearing the list resets it.
- **Headings**: a visually hidden `h1` "Known Words", as the study page has one, and an `h2` for each
  part. Reason: the page has two equal parts, and the outline still needs one top heading. The list's
  `h2` is "Known Words (N)" once the words are known, and "Known Words" before that or when loading
  failed, since no number is known then.
- **Import form**: a `Textarea` with the visible `Label` "Words to import (CSV)", `aria-label` "Words to
  import", the three example lines as placeholder, and `min-h-40 max-h-80`, because the shared textarea
  grows with its content. The submit button reads "Import" with `aria-label` "Import words", disabled
  while the text is blank or the import is pending. The field is read-only while pending, so nothing
  typed meanwhile is lost when success empties it.
- **Message**: a `<p role="status">` next to the button, always rendered, with "N new words imported"
  while the mutation has a result. TanStack Query drops the result when the next import starts and
  `reset()` drops it when the list is cleared, so it needs no state of its own.
- **List**: a `Table` named "Known words" with "German", "Hungarian" and a column with the visually
  hidden heading "Actions", as in the Sources table, holding an icon button "Delete word". The table is
  `table-fixed` and its cells wrap (`break-words whitespace-normal`), so a long word never pushes the
  button off a phone screen.
- **Loading**: the same column headings above ten placeholder rows, in a table named "Loading known
  words" with `aria-busy`. A failed load shows no table and no empty state, as on the other settings
  pages.
- **Clear all**: a button "Clear all known words" next to the list's heading, shown while there are
  words, with `ConfirmationDialog` asking "Delete all N known words?". "Yes" resets the import and
  clears. The button is disabled while an import is running. Reason: resetting a running import would
  lose its result and leave the field filled.
- **Layout**: one column, and from `lg` a grid of
  `minmax(0,1fr) minmax(0,2fr)`. Reason: below `lg` the settings navigation leaves too little width for
  two parts. The table sits in a container with `max-h-[70svh] overflow-y-auto`; with the header and the
  heading that stays below a screen 900 pixels high. Alternative: a settings page as high as the screen,
  like the study page, rejected because it would change every settings page.

### External services

- None. The test pod needs no new mock.

### Tests

- `test/db.ts` gets `createKnownWords(words)`, which inserts `{ word, hungarianTranslation? }` rows, and
  `knownWords()`, which returns `{ word, hungarianTranslation }` ordered by `word COLLATE "C"`.
- Slow and failing requests are arranged with `page.route`, as in `source-groups.ui.test.ts`.
- "Visible" in the long list is checked with `toBeInViewport`, which respects the scrolling container,
  and "the page has not scrolled" with `window.scrollY`.
- Existing tests that take "Learning Partners" for the first page change with it: three in
  `settings.ui.test.ts`, and the list of links in "the settings lead to Daily Sessions, which survives a
  reload" in `daily-sessions.ui.test.ts`.

## Scenario coverage

All are `ui` tests in `known-words.ui.test.ts` unless another file is named.

### app-shell

| Scenario | File | Test title |
| --- | --- | --- |
| Navigating to the settings from the profile menu | `settings.ui.test.ts` | "the profile menu leads to the Settings area" (existing, now opens on "Import Known Words") |
| The settings navigation links to Learning Partners | `settings.ui.test.ts` | "the settings navigation links to Learning Partners and survives a reload" (existing, now clicks the link) |

### known-words

| Scenario | Test title |
| --- | --- |
| Navigates to known words settings from settings page | `settings.ui.test.ts`: "the settings navigation links to Known Words above Learning Partners" |
| Opening the Known Words page by its address | "opening the Known Words page by its address shows its title and headings" |
| Known Words fits a phone screen | `settings.ui.test.ts`: "the Known Words page fits a phone screen" |
| A long list scrolls inside its own part | "a long list scrolls inside its own part" |
| Placeholder rows while loading | "ten placeholder rows stand in while the words load" |
| Displays empty state when no known words exist | "shows the empty state without known words" |
| The form explains what to paste | "the form explains what to paste" |
| Can import CSV with German words and Hungarian translations | "imports German words with Hungarian translations" |
| Can import words without Hungarian translations | "imports words without translations" |
| Clears the field after a successful import | "empties the field after an import" |
| Commas, spaces and incomplete lines | "reads commas, spaces and incomplete lines" |
| Normalizes German words to lowercase | "keeps words in lowercase" |
| Umlauts become lowercase and translations keep their case | "umlauts become lowercase and translations keep their case" |
| Skips duplicate words during import | "skips words that are already known" |
| The first of repeated lines counts | "the first of repeated lines counts" |
| Importing only words that are already known | "importing only known words adds nothing" |
| Import button is disabled when the field is empty | "Import is enabled only with text" |
| No second import while one is running | "Import is disabled while an import is running" |
| A blank import is refused | `known-words.api.test.ts`: "refuses a blank import" (api: the page never sends one) |
| A word that is too long stops the whole import | "a word that is too long stops the whole import" |
| Trying again after a failure | "a failed import keeps the text for another try" |
| Displays existing known words in table | "lists the known words with their translations" |
| Displays dash for missing Hungarian translation | "shows a dash for a missing translation" |
| Words starting with an umlaut come after z | "words starting with an umlaut come after z" |
| Can delete individual words from table | "deletes a single word" |
| Deleting the last word, which contains special characters | "deletes the last word with special characters" |
| A word deleted in another tab | "deleting a word that another tab already deleted shows no error" |
| Can clear all words | "clears all words after confirmation" |
| Clearing removes the message of the last import | "clearing removes the message of the last import" |
| Answering No or pressing Escape keeps the words | "answering No or pressing Escape keeps the words" |
| Known words require permission to create decks | `known-words.api.test.ts`: "refuses learners without permission to create decks" (api: the server's own check) |

## Risks / Trade-offs

- [Every row is rendered, so a list of many thousands of words may feel slow] → nothing measured asks
  for more yet; the container and the API leave room for rendering only visible rows.
- [A learner who may only read decks now opens the Settings area on a page that refuses them] → they see
  the error notification and can choose another page; the specs ask for both the order and the refusal.

## Open questions

- **An import with no word in it**, such as ", semmi", is not blank, so it succeeds with "0 new words
  imported".
- **A word that is too long but already repeated or known** still stops the import: the spec refuses any
  import with a longer one. A too long translation on a line without a word is skipped with its line.
- **Words that look the same but are encoded differently** (a letter with a combining umlaut) stay
  different words. The spec compares only after making them lowercase.
- **An import over 2 MB** is refused with "Request body too large" and handled like any other failure.
- **The message when clearing fails**: it goes away with "Yes", whether or not clearing succeeds.
- **The number while loading or after a failed load** is left out of the heading.
