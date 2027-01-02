# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Data**: the `db` skill's `schema.sql` defines `word_import_candidates`, which no migration creates yet. Known words are stored trimmed and in lower case.
- **Server**: `sources/` has one `SourceContent` variant for each source type, and `SourceChanges::fitted_to` checks an edit against the type. `cards::word_id_prefix` is the rule for what a card's identifier begins with, and
  `cards::store::in_source_or_group` lists the identifiers of the cards that count. `photo_grammar` shows how rows that expire are deleted in the background.
- **Client**: `SourceForm` is the form of both source dialogs. `own-page.ts` decides where the actions menu and the header's switcher lead. `ImageDropzone` shows how a file is dropped or picked, and `card-import.ts` how JSON is checked.
- **Failures**: every failed query or mutation shows "An error occurred." with the server's reason.

## Goals / Non-Goals

**Goals:** the rules that sort out words are in one pure function on the server; the page needs one request to open and one to upload.

**Non-Goals:** no deciding on words, no list of all waiting words, no number of waiting words on the Sources page, no new crate, npm package, setting or container.

## Decisions

### Data model

- **`word_import_candidates` exactly as in `schema.sql`**, in the migration `create_word_import_candidates`: the table with its two constraints, the inline foreign key `word_import_candidate_source_fkey` (`ON DELETE CASCADE`), and the
  index on `source_id, status`; `schema.rs` regenerated. `schema.sql` does not change.
- A waiting word has the status `PENDING`. `card_id` and `known_word_created` stay empty: they are for decisions.
- `lemma` is the word as written, trimmed. `examples` is a JSON array of up to five strings. `created_at` is in UTC.
- **A word waits while `created_at` is less than 14 days ago.** Every query says so, so nothing depends on when expired rows are deleted.
- The unique pair of `source_id` and `lemma` tells upper from lower case, so it cannot enforce the rule about duplicates alone. Uploads to one source therefore run one after another, see below.

### Server: word triage sources (`sources/`)

- `SourceType::WordTriage` is stored and sent as `WORD_TRIAGE`. `SourceContent::WordTriage` is stored with start page 1 and no format type.
- **Creating** refuses, with 400, a PDF, a start page, a format type or card types other than exactly Vocabulary. Typing practice is turned off, as for every type but JSON.
- **Changing** refuses the same in `fitted_to`, and turns typing practice off.
- A taken identifier needs nothing new: `store::save` already replaces the settings and keeps what belongs to the source.
- `sources::is_word_triage(conn, id)` answers none for an unknown source, like `is_image_collection`. `sources::lock_word_triage(conn, id)` answers the same and locks the source until the transaction ends.

### Server: module `word_triage/`

One feature module, merged in `lib.rs`: `mod.rs` (routes, handlers, what a request may hold), `sorting.rs` (pure) and `store.rs` (the rows). Reason: it has its own data and life cycle, and F99 and F100 continue it.

| Route | Role | Answer |
| --- | --- | --- |
| `GET /api/word-triage?sourceId=` | `CreateDeck` | 200 with the queue |
| `POST /api/word-triage?sourceId=`, body `[{"lemma", "count", "sentences", "wordType"?, "article"?}]` | `CreateDeck` | 200 `{"summary": {"inFile", "toTriage", "known", "withCards", "duplicates"}, "queue": ...}` |

- **The queue** is `{"remaining": 3, "next": {"lemma": "sehen", "sentence": "Ich kann dich sehen."}}`. `next` is `null` when no words wait, `sentence` when the word has none. Reason: the page shows nothing else, and 15,000 words need
  not travel for it.
- **Both routes** answer 404 for an unknown source and 400 "Only a word triage source can import words" for another type.
- **The upload answers the queue, too**, read in the same transaction. Reason: the page then needs no second request, which could fail after the upload succeeded.
- **The body is the array itself**, and its limit is `documents::MAX_FILE_LEN`. What the client sends is then never longer than a file with the same words, so a file of 10 MB fits.
- **Checking the words** happens before the database is asked: 400 "A word list needs at least one word", "A word cannot be blank" or "A word, its type and its article can have at most 255 characters each". One bad word refuses the
  whole upload. `count` is read as `f64` and kept as `i32` with `as`, which drops a fraction and limits numbers that are too large or too small. A blank word type or article is none; the article is put in lower case; the first five
  sentences that are not blank are kept, trimmed.
- **Uploading is one transaction**: lock the source; delete its expired words, as they would still take part in the unique pair; read the waiting words, the known words and the identifiers of the cards of the source or its group; sort
  out; insert what is new; read the queue. Reason for the lock: a second upload waits and then sees the words of the first, and a source cannot be deleted in between.
- Rows are inserted 5,000 at a time, as one statement takes at most 65,535 values.

### Server: sorting out words (`sorting.rs`)

`sort_out(words, &known, &waiting, &card_ids) -> SortedWords { to_triage, known, with_cards, duplicates }`, with unit tests. Each word is compared in lower case and trimmed. The first rule that applies counts:

1. It was in the file before: a duplicate, whatever became of the first.
2. It is a known word: known.
3. It waits at the source: a duplicate, also when it has a card.
4. A card's identifier begins with `cards::word_id_prefix(word)`: it has a card.
5. Otherwise it is to triage.

For rule 4 every beginning of a card's identifier that ends in "-" goes into a set once, and each word is looked up there. Reason: a prefix always ends in "-", so this is the same as comparing each word with each card, without 15,000
passes over all cards.

### Server: which word is next

`ORDER BY occurrence_count DESC, lemma COLLATE "de-x-icu"`, first row. Reason: this is the alphabetical order of German ("Öl" next to "oben", no matter upper or lower case), and it does not depend on the database's own collation.
PostgreSQL brings this collation along, also in the image of the test pod. Diesel has no expression for it, so the order is a small `sql` fragment.

### Server: deleting expired words

`word_triage::delete_expired_words(pool)` is started in `main` as a background task: at once, then every 30 minutes, like `delete_expired_photos`. A failure is logged and waits for the next round. The loop is not shared yet: it is the
second of its kind, and short.

### Client: the word list (`word-triage/word-list.ts`)

`checkWordList(text)` is pure, with unit tests, and answers `{ kind: "invalid", problems: string[] }` or `{ kind: "valid", words }`. The problems are the lines to show, in order, cut to five and "… and N more problems.". The words have
only what the server takes: a `word_type` or `article` that is no text is left out. Blank ones are left to the server, which trims everything else too. Reason for checking in the client: the messages are about the file, which the
server never sees.

### Client: requests (`word-triage/api.ts`)

- **`useWordQueue(sourceId, enabled)`** has `gcTime: 0`, so a page opened again never starts with an old word, and `refetchOnWindowFocus: false`. Reason for the latter: a phone hides the page while a file is being picked, and the area
  must not go away under the choice.
- **`useUploadWords(sourceId)`** cancels a queue on its way and puts the answered one into the cache. It shows `toast.error("Could not stage the word list")` when it fails, next to the app's own notification, and "No new words to triage in
  this file" when `toTriage` is 0. Both are in the hook, so they also show when the learner has left the page.
- The address of the page is `/sources/<id>/words`, from `wordsPagePath(id)`.

### Client: screens

- **`WordTriagePage.tsx`**, added to `page()` in `App.tsx`, not to what has a switcher. It has the title, the link "Back to sources", the `h1` "Word triage" and the source's name, or its identifier until the source is known. Below is one of:

  | When | What |
  | --- | --- |
  | the source is of another type | `h2` "Word triage is not available here", the text, a second link |
  | there is a queue with words | the next word as `h2` with `lang="de"`, its first sentence, "Remaining: N" |
  | there is a queue without words | `WordListDropzone` |
  | the source or the queue could not be loaded | `h2` "Could not load the word queue", "Try again" |
  | otherwise | the `Spinner` "Loading word queue" |

  - `useSource` tells the type. The queue is asked for when the source is a word triage source, and also when there is no such source: its 404 then gives the error and the notification without a case of its own.
  - "Try again" asks again for the source and, unless the source itself could not be loaded, for the queue. Meanwhile the spinner shows.
- **The summary** is the data of the upload mutation, shown above the word or the area as `role="status"`. The page holds the mutation, so the summary is gone when the page is opened again. It is reset when another file is chosen.
- **`WordListDropzone.tsx`**: a `section` named by its `h2` "Drop a word list", the text, the button "Choose JSON file" over a hidden file field with `accept=".json,application/json"`, the file's name, the problems as paragraphs in one
  `role="alert"`, and the `Spinner` "Staging words". The button is disabled, and a drop ignored, from choosing a file until it is checked and uploaded. The field is emptied after each choice, so the same file can be picked again.
- It is not merged with `ImageDropzone`: texts, heading, states and the kinds of files differ, and only a few lines about dropping are alike.
- Long words and file names get `wrap-anywhere`, so nothing is wider than a phone.

### Client: sources

- **`own-page.ts`**: a word triage source leads to `wordsPagePath`. The actions menu names the entry "Import Words" for such a source and "Pages" for others. The switcher of both pages uses the same function, so it follows.
- **`SourceForm`**: the new type with its label and text. Choosing it sets the card types to Vocabulary only, and the checkboxes are disabled while it is chosen. Reason for setting instead of deriving: "Vocabulary" stays chosen when the
  learner changes to another type. Typing practice, start page and format type are already shown for other types only.
- **`EditSourceDialog`** accepts the stored type, and **`AddSourceDialog`** creates it like a JSON source.

### Test helpers

No external service is involved, so the mocks stay as they are.

- **`test/db.ts`**: `createWaitingWords(sourceId, words, uploadedAt?)` and `waitingWords(sourceId)`, which lists the word, type, article, count and sentences, also of expired ones, by identifier.
- **`test/word-triage.ts`**: `createWordTriageA1`, `wordsPage(id)`, locators of the page, `pickWordList(page, content, fileName?)` and `dropFiles`.
- The slow answer and the reason "Service unavailable" use `page.route`, as for page images. Words of 13 and 15 days ago are rows with these times. The list of 9 MB is made in the test.

## Scenario coverage

New tests in `test/tests/`: `sources` is `word-triage-sources.ui.test.ts`, `waiting` is `waiting-words.ui.test.ts`, `upload` is `word-list-upload.ui.test.ts`, `sorting` is `word-sorting.ui.test.ts`, and `api` is
`word-triage.api.test.ts`, for requests no UI can send. Existing files go by their names without the ending.

### word-triage

| Scenario | Test |
| --- | --- |
| Creates a word triage source restricted to vocabulary cards | sources: "creates a word triage source for vocabulary" |
| Typing practice chosen before is not kept | sources: "typing practice chosen before is not kept" |
| The source type decides the card type | sources: "the source type decides the card type" |
| No card type has to be chosen | sources: "Create needs no choice of a card type" |
| Word triage sources accept vocabulary cards only | api: "accepts vocabulary cards only" |
| The Edit Source dialog of a word triage source | sources: "the Edit Source dialog fixes the types, and renaming keeps the words" |
| A JSON source becomes a word triage source | sources: "a JSON source becomes a word triage source and keeps its cards" |
| A word triage source is added again | sources: "a source added again keeps its waiting words" |
| Word import is only offered for word triage sources | sources: "Import Words is only offered for word triage sources" |
| The page of a source without waiting words | upload: "the page of a source without waiting words" |
| Loading takes a while | waiting: "shows that the words are loading" |
| The page of a PDF source | waiting: "another kind of source has no word triage" |
| Trying again after a failure | waiting: "loading can be tried again" |
| An unknown source | waiting: "an unknown source is reported" |
| What the area shows | upload: "the page of a source without waiting words" |
| Dropping files | upload: "the first of several dropped files counts" |
| The same file again after correcting it | upload: "takes the same file again after it was corrected" |
| A list as the analyzer writes it | upload: "takes a list as the analyzer writes it" |
| Only an array, without the optional details | upload: "takes an array and ignores details that are no text" |
| Other files | upload: "explains why a file is no word list" |
| Rejects a file that does not match the word list schema | upload: "lists the problems of a word" |
| Many problems | upload: "lists five problems and counts the others" |
| Everything is new | sorting: "everything is new, and the summary is gone after a reload" |
| Skips words that are already known or already have a card | sorting: "skips words that are known or have a card" |
| How known words are compared | sorting: "known words are compared as a whole, whatever their case" |
| Any meaning counts, and articles and accents make no difference | sorting: "a card in any meaning counts" |
| Cards of the source's group count, cards of other sources do not | sorting: "the cards of the source's group count" |
| Repeated words in one file | sorting: "the first of repeated words counts" |
| The same list in a second tab | sorting: "a word that waits already is a duplicate" |
| The same word at another source | sorting: "words waiting at another source play no part" |
| Details of a word | upload: "remembers the details of a word" |
| The most frequent word is next | waiting: "the most frequent word is next" |
| Words that are equally frequent | upload: "the first in the alphabet comes first among equally frequent words" |
| A word that becomes known keeps waiting | waiting: "a word that becomes known keeps waiting" |
| A list of known words | sorting: "says when nothing is new" |
| The upload takes a while | upload: "shows that the words are being uploaded" |
| Trying again after a failed upload | upload: "a failed upload can be tried again" |
| A word that is too long | upload: "a word that is too long refuses the whole list" |
| The words of a whole novel | upload: "takes the words of a whole novel" |
| Words after 13 and after 15 days | sorting: "words wait for 14 days" |
| The source is deleted | sources: "a deleted source takes its words with it" |
| A long word on a phone | upload: "a long word fits a phone screen" |
| Word triage requires permission to create decks | api: "refuses both without permission to create decks" |
| Requests for sources that are not word triage sources are rejected | api: "refuses sources that are not for word triage" |
| Uploading nothing | api: "refuses to upload nothing" |

Further tests: api "deletes expired words when the service starts"; unit tests of `sort_out` (the order of the rules, beginnings of identifiers) and of `checkWordList` (each problem, the limit of five).

### source-management

| Scenario | Test |
| --- | --- |
| Creating a JSON source with simple cards | sources.ui: "creates a JSON source with simple cards and an identifier from its name" (exists) |
| Actions menu lists source actions | sources.ui: "the actions menu offers Cards, Pages, Edit and Delete in order and opens the Cards page" (exists) |
| Opening a new JSON source's page from the Sources table | sources.ui: "the actions menu opens a new JSON source's page" (exists) |
| Cards action navigates to cards table | sources.ui: "the actions menu offers Cards, Pages, Edit and Delete in order and opens the Cards page" (exists) |
| Actions of a PDF source | source-pages.ui: "Pages opens the last visited page with its controls" (exists) |
| Actions of a word triage source | sources: "Import Words is only offered for word triage sources" |
| All four card types are offered | sources.ui: "before a source type is chosen, offers all four card types and the introduction but no typing practice" (exists) |
| Creating a JSON source with vocabulary cards | json-card-import.ui: "creates a vocabulary source and imports a vocabulary card" (exists) |
| Creating a JSON source with several card types | sources.ui: "remembers several card types in the offered order" (exists) |
| Creating a PDF source | pdf-sources.ui: "creates a PDF source" (exists) |
| Options follow the source type | pdf-sources.ui: "the options follow the source type" (exists, gets the fourth type) |
| A source that starts on a later page | pdf-sources.ui: "a new source opens at its start page" (exists) |

### source-pages

| Scenario | Test |
| --- | --- |
| To a JSON source | page-viewer-switcher.ui: "opens the JSON page of a JSON source" (exists) |
| To the source of an e-book | page-viewer-switcher.ui: "opens the drafts of an e-book's source" (exists) |
| To an image collection and back | page-viewer-switcher.ui: "goes to an image collection and back" (exists) |
| To an image collection that was never opened | page-viewer-switcher.ui: "opens an image collection that was never opened at page 1" (exists) |
| To a word triage source | page-viewer-switcher.ui: "opens the Import Words page of a word triage source" |

### json-card-import

| Scenario | Test |
| --- | --- |
| From a JSON source to a PDF source | json-page-switcher.ui: "goes from a JSON source to a PDF source" (exists) |
| From one JSON source to another | json-page-switcher.ui: "goes from one JSON source to another" (exists) |
| Choosing the JSON source shown | json-page-switcher.ui: "choosing the source shown keeps its JSON page" (exists) |
| The switcher for an unknown JSON source | json-page-switcher.ui: "an unknown source reads Select source" (exists) |
| From a JSON source to an image collection | json-page-switcher.ui: "goes from a JSON source to an image collection" (exists) |
| From a JSON source to a word triage source | json-page-switcher.ui: "goes from a JSON source to a word triage source" |

## Risks / Trade-offs

- [The rule for cards drops all from a hyphen on, so "E-Mail" has a card as soon as any identifier begins with "e-"] → The spec chooses this rule, which all other places use too.
- [A list of 9 MB is checked in the browser's main thread and inserted in one transaction] → It is one file at a time and the lock is for one source only. The test with 15,000 words shows whether it stays within a few seconds.
- [Two tabs do not follow each other] → An upload in the second tab still sorts out against what waits by then, and shows the right word afterwards.

## Open questions

- **"Alphabetical order" of equally frequent words.** Chosen: that of German, with umlauts next to their vowels and no matter upper or lower case.
- **Files over 10 MB.** Chosen: the server refuses them, which shows as any failed upload.
- **A file that cannot be read**, such as a folder that was dropped. Chosen: "Invalid JSON: " with the browser's reason.
- **Counts that make little sense**, such as negative or huge ones. Chosen: kept as far as they fit, as the spec asks only for a number.
- **Another file while one is being uploaded.** Chosen: ignored, as the button is disabled then.
- **The summary of an earlier upload when the next file is no word list.** Chosen: it goes away, so that only the message about the new file shows.
- **A word triage source that becomes another type while words wait.** Chosen: the words are out of reach and expire by themselves.
- **The source's name while it is not known.** Chosen: its identifier, as on the JSON page.
