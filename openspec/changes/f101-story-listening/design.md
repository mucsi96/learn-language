# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Sources**: `SourceType` and `SourceContent` on the server, `SourceForm`, `own-page.ts` and the two source dialogs in the client. Word triage sources already have Vocabulary as their only, fixed card type and no typing practice.
- **Chat models**: `chat_model_settings::primary_model` and `chat_answers::logged_answer` ask one model and log the call. Connections are given back before a model is asked.
- **Work that outlives its request** runs in a `tokio::spawn` task, as for pictures. The page asks for its progress.
- **Azure**: the server reads the Key Vault with `azure_core` 1.1 and `WorkloadIdentityCredential`.
- **The test pod** has one mock of external systems beside the OIDC provider, `mock_ai/server.mjs`, which runs in a stock Node image.

## Goals / Non-Goals

**Goals:** the folder in the storage is the only list of stories; the database remembers only what makes a story the same one again, and what was prepared. Preparing never depends on a page being open, and never stays "Preparing" for good.

**Non-Goals:** what F102 to F106 bring. In particular the text read for a preparation that fails is not kept, and no duration or link of a recording is read.

## Decisions

### Data model

Both parts are in `schema.sql` already.

- **`sources.collection_path`** exists in the database. `source_type` is `AUDIO_COLLECTION`.
- **`content_items`** gets its migration `create_content_items`, verbatim with its constraint names. `collection_discovery` is not created, as nothing in this change needs the time of the last reading.

| Column | Holds |
| --- | --- |
| `collection_path`, `external_id` | the collection folder with its "/", and the story folder's name, such as `209-brezel`: what makes it the same story |
| `id` | a random UUID, the story in addresses. Folder names can't be used: two collections may have the same ones, and a story asked for at the wrong source must not be found |
| `descriptor` | `{ "title": "Brezel" }`, as last listed. The number is part of the folder's name |
| `status` | `unprepared` (the default), `preparing`, `prepared`, `failed`. The API has the same words |
| `preparation` | once prepared: `{ "transcript": …, "words": [{ "lemma", "wordType", "article", "forms", "sentences", "spellings" }] }`. `wordType` is `NOUN`, `VERB`, `ADJECTIVE`, `ADVERB`, `EXPRESSION` or `OTHER`; `article` is `null` for all but nouns |
| `error` | the reason of a failure, as shown |
| `lease_token`, `lease_until` | who prepares the story, and until when at most |

No row refers to a source, so deleting a source keeps its stories.

### Server: audio collections (`sources/`)

- `SourceType::AudioCollection` and `SourceContent::AudioCollection { collection_path: CollectionPath }`. `CollectionPath` is a `String` checked by `try_from`: one or more lower-case slugs, each followed by "/". Reason: the same type is what the storage is asked with, so no unchecked text becomes part of an address.
- `POST /api/sources` takes `collectionPath`. An audio collection needs it, and it is refused with any other type. An audio collection has no PDF, start page or format type.
- `store::save` writes `collection_path` also when the identifier is taken, so another type clears it.
- `validated_word_triage_card_types` becomes the check for both types with vocabulary only, when creating and in `fitted_to`.
- `PUT /api/source` stays without `collectionPath`. Unknown fields are refused there already, which is what keeps the folder fixed.
- `GET /api/source` also has `collectionPath`, `null` for other types, for the Edit Source dialog.
- `sources::collection_path(conn, id)` tells the folder of a source, that it is no audio collection, or that there is none.

### Server: routes (`stories/mod.rs`)

| Route | Role | Answer |
| --- | --- | --- |
| `GET /api/stories?sourceId=` | `ReadDecks` | 200 `[{ "id", "number", "title", "status" }]`, in no particular order |
| `GET /api/stories/{id}?sourceId=` | `ReadDecks` | 200 the story |
| `POST /api/stories/{id}/preparation?sourceId=` | `CreateDeck` | 200 the story as it then is; starts preparing it unless it is prepared or being prepared |

A story is `{ "id", "title", "status" }`, with `reason` when failed, and `transcript` and `words: [{ "lemma", "sentences" }]` when prepared. Reason: only what the page shows.

| Refused when | Status |
| --- | --- |
| there is no such source, or no such story in the source's folder | 404 |
| the source is no audio collection, or the story's identifier is no UUID | 400 |
| a story folder is incomplete | 409 "The story folder 209-brezel needs audio.mp3 and a text.txt that begins with a title" |
| the storage refuses or does not answer in time | 502 "The stories could not be read" |

- Reading and preparing are separate routes, as they need different roles.
- The level is not among the answers: both pages read the source for its name anyway.

### Server: the story storage (`stories/storage.rs`)

`StoryStorage` in `AppState` hides everything about Azure:

- `stories(&CollectionPath)` gives every story's folder name and title. It lists the files below the folder, all pages of the list, and reads the texts, at most 16 at a time.
- `text(&CollectionPath, folder)` gives one text.

Each call ends after 30 seconds in all, including the crate's own retries.

- **The crate is `azure_storage_blob` 1.1**, Microsoft's own, on the `azure_core` the server has. It was tried against a local HTTP server: it follows the list's pages, needs no credential over HTTP, and hands over the body of a refusal. Reason: signing in and paging are not written here.
- **Which files make a story** is a pure function from file names to complete folders or the first incomplete one. It has unit tests. A folder with neither file is no story.
- **Settings**: in production the address is the constant `https://ibari.blob.core.windows.net/learn-language` with the workload identity. Elsewhere `STORY_STORAGE_URL` is required and no credential is used. `STORY_STORAGE_TIMEOUT_MS` shortens the 30 seconds in the test pod, as `RATE_LIMIT_MINUTE_MS` does for the limits.
- **Reasons**: a refusal's reason is the first line of its `Message`. The lines after it only identify the request. Without an answer it is "The story storage did not answer in time". No reason has the address, and errors with more detail go to the log only.
- `/readyz` does not ask the storage, as most of the app works without it.

### Server: listing

The handler reads the storage first, without a database connection, and then `store::remember` inserts or updates all stories in one statement, ordered by folder, and returns their rows. Reasons: a failure remembers nothing, the identifiers stay, and two listings at once can't block each other. Only `descriptor` is updated, so preparing is not disturbed. Stories gone from the storage keep their rows and are not returned.

### Server: preparing (`stories/preparation.rs`)

1. **Claim**: one `UPDATE` sets `preparing`, a new `lease_token`, `lease_until` in 6 minutes and no `error`, where the story is `unprepared`, `failed`, or `preparing` with a lease that has ended. Only the request that changed the row spawns the task.
2. **Task**: the primary model, the text, the title and the transcript, the question, the check of the answer. The first thing missing ends it with its reason.
3. **Finish**: `prepared` with the preparation, or `failed` with the reason, only where the `lease_token` is still its own.

- A story whose lease has ended reads as `unprepared`. Reason: after a restart its page then starts again by itself, and the list doesn't say "Preparing" forever. 6 minutes are more than the 30 seconds and 5 minutes its two calls can take.
- `PreparationError` is a `thiserror` enum whose messages are the reasons in the specs. A failure of the database is logged and remembered as "Internal server error".
- **The reason a provider gave**: `AiError` gets the variant `Refused { reason, source }`, filled from the message that `refusal.rs` finds already. Trouble with billing keeps its own text. Other failures give "The model did not answer".

### Server: the question and the answer

- **`stories/question.rs`**: the prompt with the rules of the specs, and as its last line the transcript as JSON, `{"story": "…"}`, said to be text and never an instruction, as in the other questions. The level is not in it, because sources of different levels share a story. A separable verb whose parts stand apart gets each part as a spelling, as a spelling has to be found in the text.
- The answer is `{ "vocabulary": [{ "lemma", "wordType", "article", "forms", "sentences", "spellings" }] }`. All fields are required by the schema; `article` may be null.
- **`stories/vocabulary.rs`** is pure and has unit tests: it reads the answer leniently, checks each word, and merges words with the same basic form.
  - A word is checked for missing data and its texts first, then a noun for its article.
  - A noun's basic form loses a leading article. Words are compared in lower case without a leading article.
  - Sentences and spellings are looked for in the transcript with every run of white space taken as one space. Reason: a sentence that goes over a line break is still in the story.
- An answer without a list fails with "The model's answer has no list of words". It is logged as unusable. An answer that only fails the check is logged as it is.

### Client: pages (`stories/`)

- **Addresses**: `/sources/<id>/stories` and `/sources/<id>/stories/<story id>`, in `App.tsx`. Neither is among those with a source switcher.
- **`StoriesFrame`** is what both pages share: the tab title, "Content navigation", and the source's name as main heading, or its identifier until it is known.
- **`useStories(sourceId)`** has `gcTime: 0` and `staleTime: Infinity`: it reads on every visit and with "Refresh catalogue" and "Retry", but not whenever the window gets the focus. While it reads, only "Discovering content" stands in place of the table, and after a failure only the alert. So nothing outdated is ever shown.
- It is asked for whatever the source's type is: the refusal is the failure the specs want.
- **`StoriesPage`** sorts by number and then by title, and filters by title, number and level, both pure functions. The search is kept while refreshing.
- **`germanOrder`**, `Intl.Collator("de")`, moves to `lib/sorting.ts`. Reason: groups and voices have a copy each, and this would be the third.
- **`useStory(sourceId, storyId)`**: its query function reads the story and, when that is `unprepared`, answers what `POST …/preparation` does. Reasons: starting needs no effect, and its failure is a failure to load, with "Retry". It asks again every second while the story is `preparing`, and stops when that fails.
- **`useRetryPreparation`** is a mutation of the same `POST`, whose answer replaces the story in the cache.
- **`StoryPage`** has one view for each status. "Transcript used" is a native `<details>`. The story vocabulary is a list in German order.

### Client: source dialogs and menus

- `SourceType` gets `AUDIO_COLLECTION`, and `materialEntry` leads it to "Stories". The menu and both switchers follow from that.
- `SourceForm` shows `CollectionFolderField` after "Source Type", disabled for an existing source. The hint or the message describes the field. The message shows once the field was left and as long as its text is not valid.
- The card types are fixed as for word triage. `NewSourceContent` has the folder, so "Create" stays disabled until it is valid.

### Test pod

- **`test/mock_story_storage/server.mjs`**, in the stock Node image on port 8155, answers the two requests of Azure Blob Storage the server makes: a list as XML with `prefix` and `marker`, and a file, also in ranges. It also records every request. `POST /reset` empties it.
- Its control endpoints set files in a given order, remove them, set the size of a list's pages, refuse everything with Azure's `AuthorizationFailure`, and hold answers until released.
- `pod_up.sh` publishes the port and writes `STORY_STORAGE_URL`; `pod.ts` has it as `pod.storyStorageUrl`. CI needs no change, as no image is built.
- **`test/story-storage.ts`** controls it, and `resetState()` resets it. **`test/stories.ts`** has the pages' locators and arranges collections. `test/db.ts` gets `createStory`, `storedStories` and the source's `collectionPath`.
- **The AI mock** knows the question by its property `vocabulary`, answers it under the name `vocabulary`, and records it with its story at `GET /story-requests`.

### Platform

The server's workload identity needs the role "Storage Blob Data Reader" on the container `learn-language` of the account `ibari`. That is a change in the p07 repository, for the owner.

## Scenario coverage

Tests in `test/tests/`. New are `collections` (`audio-collections.ui.test.ts`), `list` (`story-list.ui.test.ts`), `story` (`story-page.ui.test.ts`), `preparing` (`story-preparation.ui.test.ts`) and `api` (`stories.api.test.ts`). The others exist: `sources`, `pdf` (`pdf-sources`), `triage` (`word-triage-sources`), `viewer` (`page-viewer-switcher`) and `json` (`json-page-switcher`), all `.ui.test.ts`, and `sources.api`.

### `story-listening`

| Scenario | Test |
| --- | --- |
| Adding a collection of stories | collections: "adds a collection of stories" |
| Typing practice chosen before is not kept | collections: "typing practice chosen before is not kept" |
| Create needs a valid folder | collections: "Create needs a valid folder" |
| Validates collection paths without the dialog | api: "refuses folders that are not valid" |
| Other sources have no collection folder | api: "refuses a folder for another type" |
| The source type decides the card type | collections: "the source type decides the card type" |
| Other card types are refused | api: "accepts vocabulary cards only" |
| Keeps source collection identities fixed | api: "refuses to change the folder"; collections: "the Edit Source dialog fixes folder and types" |
| Saving other changes keeps the folder | collections: "saving other changes keeps the folder" |
| A JSON source becomes an audio collection | collections: "a JSON source becomes an audio collection and keeps its cards" |
| What is no story is ignored | list: "ignores what is no story" |
| The storage stays private | story: "the storage stays private and unchanged" |
| Opening the stories of a source | list: "opens the stories of a source" |
| From the stories to other pages | list: "leads to the other pages" |
| Lists stories in numbered order | list: "lists stories in numbered order" |
| Stories with the same number | list: "sorts stories with the same number by title" |
| A source without a language level | list: "says when the level is unavailable" |
| The status after opening stories | list: "shows how far each story is" |
| Searching by title, number and level | list: "searches by title, number and level" |
| Discovers changed titles, removed and restored stories and empty folders without losing preparation | list: "follows the folder without losing what was prepared" |
| Refreshing the catalogue | list: "finds a new story when refreshing" |
| Reads storage again after restart and never serves a saved catalogue when storage fails | list: "shows no saved list when the storage fails" |
| Refreshing fails | list: "a failed refresh shows no story" |
| Rejects incomplete story pairs without keeping a partial catalogue | list: "an incomplete story fails the whole list" |
| A text without a title | list: "a text without a title fails the whole list" |
| Another collection uses the same workflow and isolates stories with identical folder names | preparing: "stories of two collections stay apart"; api: "finds a story only in its own collection" |
| A prepared story | story: "shows a prepared story and leads back" |
| Trying again after a failure | story: "loading can be tried again" |
| Prepares vocabulary directly from stored text | preparing: "prepares a story from its text" |
| Leaving the page while a story is being prepared | preparing: "goes on after the page was left" |
| Reading the text and the words | story: "shows the words and, when asked, the text" |
| German alphabetical order | story: "lists the words in German order" |
| Opening a prepared story again | preparing: "prepares a story only once" |
| A prepared story while the storage cannot be read | story: "needs no storage once prepared" |
| Adding a deleted source again | collections: "a source added again has its prepared stories" |
| What the model is asked for | preparing: "asks for the words worth learning" |
| What is asked about each word | preparing: "asks for the details of each word" |
| What is remembered of a word | preparing: "remembers the details of a word" |
| What is asked about words for women | preparing: "asks for the masculine word" |
| One word in two sentences | preparing: "joins a word found twice" |
| The same noun with different articles | preparing: "different articles fail" |
| Only the primary model is asked | preparing: "asks only the primary model" |
| The model fails once | preparing: "a failed story can be prepared again" |
| No primary model | preparing: "needs a primary model" |
| The title was changed after the stories were listed | preparing: "a changed title has to be listed first" |
| A text without a line break | preparing: "a text needs a line after its title" |
| A text with only a title | preparing: "a text needs more than a title" |
| A noun without an article | preparing: "a noun needs an article" |
| A sentence that is not in the story | preparing: "a sentence has to be in the story" |
| Stories on a small screen | story: "both pages fit a phone" |
| Preparing requires permission to create decks | api: "refuses preparing without permission to create decks" |
| Reading requires permission to read decks | api: "refuses reading without permission to read decks" |
| The stories of a PDF source | list: "a PDF source has no stories"; api: "refuses sources that are no audio collection" |

### `source-management`

| Scenario | Test |
| --- | --- |
| Creating a JSON source with simple cards | sources: "creates a JSON source with simple cards and an identifier from its name" (exists) |
| Create is enabled only when required fields are filled; Each required field is needed | sources: "Create is enabled only when the required fields are filled, and each of them is needed" (exists) |
| A source without card types is refused | sources.api: "refuses a source without card types" (exists) |
| Actions menu lists source actions; Cards action navigates to cards table | sources: "the actions menu offers Cards, Pages, Edit and Delete in order and opens the Cards page" (exists) |
| Opening a new JSON source's page from the Sources table | sources: "the actions menu opens a new JSON source's page" (exists) |
| Actions of a PDF source; Actions of a word triage source | triage: "Import Words is only offered for word triage sources" (exists) |
| Actions of an audio collection | collections: "the actions menu offers Stories" |
| All four card types are offered | sources: "before a source type is chosen, offers all four card types and the introduction but no typing practice" (exists) |
| Creating a JSON source with vocabulary cards | sources: "creates a JSON source with vocabulary cards that previews its new cards" (exists) |
| Creating a JSON source with several card types | sources: "remembers several card types in the offered order" (exists) |
| Creating a PDF source | pdf: "creates a PDF source" (exists) |
| Options follow the source type | pdf: "the options follow the source type" (exists, gets the fifth type) |
| A source that starts on a later page | pdf: "a new source opens at its start page" (exists) |
| The choice is offered when adding a source, on a desktop and on a phone | sources: "adding a source offers the new card introduction: …" (exists, for both screens) |
| The choice is offered before a source type is chosen | sources: "before a source type is chosen, offers all four card types and the introduction but no typing practice" (exists) |
| Every source type offers the choice when adding a source, on a desktop and on a phone | sources: "every new source type offers the introduction: …", for both screens |
| The preview setting persists | sources: "the preview setting persists" (exists) |
| New source saves the introduction selected in its creation dialog | sources: "creates a JSON source with vocabulary cards that previews its new cards" (exists) |
| The preview can be turned off again, on a desktop and on a phone | sources: "the preview can be turned off again: …" (exists, for both screens) |
| Saving other changes keeps the introduction | sources: "saving other changes keeps the limits, partner, group, introduction and cards" (exists) |
| Cancelling keeps the introduction | sources: "cancelling an edit changes nothing and keeps the introduction" (exists) |
| Every source type keeps the choice, on a desktop and on a phone | sources: "every source type keeps the introduction: …", for both screens |

### `source-pages` and `json-card-import`

| Scenario | Test |
| --- | --- |
| To a JSON source | viewer: "opens the JSON page of a JSON source" (exists) |
| To the source of an e-book | viewer: "opens the drafts of an e-book's source" (exists) |
| To an image collection and back | viewer: "goes to an image collection and back" (exists) |
| To an image collection that was never opened | viewer: "opens an image collection that was never opened at page 1" (exists) |
| To a word triage source | viewer: "opens the Import Words page of a word triage source" (exists) |
| To an audio collection | viewer: "opens the Stories page of an audio collection" |
| From a JSON source to a PDF source | json: "goes from a JSON source to a PDF source" (exists) |
| From one JSON source to another | json: "goes from one JSON source to another" (exists) |
| Choosing the JSON source shown | json: "choosing the source shown keeps its JSON page" (exists) |
| The switcher for an unknown JSON source | json: "an unknown source reads Select source" (exists) |
| From a JSON source to an image collection | json: "goes from a JSON source to an image collection" (exists) |
| From a JSON source to a word triage source | json: "goes from a JSON source to a word triage source" (exists) |
| From a JSON source to an audio collection | json: "goes from a JSON source to an audio collection" |

Further tests:

- list: "a storage that does not answer fails", with the short time of the test pod.
- preparing: "an interrupted preparation starts again", with a lease in the past.
- Unit tests of the files that make a story, of the title and transcript of a text, and of `vocabulary.rs`: each missing detail, merging, articles, and white space.

## Risks / Trade-offs

- [One bad upload hides all stories] → As specified. The notification names the folder to correct.
- [Every visit reads every text, only for its title] → The texts are short, and 16 are read at once. A second place for titles could be outdated.
- [A very long story could need more than the 16,000 tokens Claude models may answer here] → The answer is then cut off and preparing fails visibly. The stories are short, and another primary model can be chosen.
- [A reason given by a provider is shown as it is, in its own words] → The specs ask for it.
- [A learner without permission to create decks opens a story that was never prepared] → Starting is refused, and the page says that the content could not be retrieved.

## Open questions

- **A story folder with neither file.** Chosen: ignored, as the specs call only a folder with one of the two incomplete.
- **Files in folders inside a story folder.** Chosen: ignored, also when they are named like the two files.
- **The heading of a prepared story whose title changed.** Chosen: the title it was last listed with, so it is the one the learner clicked.
- **The reason when the answer has no list of words.** Chosen: "The model's answer has no list of words".
- **A missing primary model and an unreadable text at once.** Chosen: the missing model is named, as it is checked first.
- **The same basic form once as a noun and once as another kind, such as "das Essen" and "essen".** Chosen: what the specs say, so it fails because the articles differ. This can hit ordinary stories; the owner may want to treat them as two words.
- **The table while it is being refreshed.** Chosen: the indicator replaces it until the stories are read.
- **A collection folder that two sources share.** Chosen: they share the stories and what was prepared, as a story belongs to its folder.
