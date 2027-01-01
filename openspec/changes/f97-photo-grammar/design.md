# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Data**: the `db` skill's `schema.sql` defines `pending_photos`, which no migration creates yet. Grammar cards already store a hint, and the card pages show and edit it.
- **Server**: `source_pages/` finds sentences in areas and adds drafts of grammar cards. `source_pages/page_image.rs` is the only module that knows the picture library. `chat_answers::logged_answer` asks one model and logs
  the call as a request of its own; `typing_practice` shows how to ask only the primary model. The tasks `LessonDescription` and `CardGeneration` exist, with their settings and names, but nothing uses them.
- **Client**: `ImagePageViewer` shows the pages of an image collection. `source-words.tsx` keeps what was selected and found for each source until the app is reloaded, `useSourceWords` adds which of it has a card, and
  `useCardMaking` leads from there to finished cards.
- **Failures**: every failed query or mutation shows "An error occurred." with the server's reason.

## Goals / Non-Goals

**Goals:** sentences from a photo take the same way to cards as sentences found in areas, with as few special cases as possible; a photo is never lost before its sentences have reached the learner's page.

**Non-Goals:** no list of photos, no history of descriptions, no remembering of sentences on the server, no push to other devices, no correction of perspective, no new crate, npm package or container.

## Decisions

### Data model

- **`pending_photos` exactly as in `schema.sql`**, in the migration `create_pending_photos`: the table with its two constraints and the inline foreign key `pending_photo_source_fkey` (`ON DELETE CASCADE`), and the index on
  `expires_at`; `schema.rs` regenerated. `schema.sql` does not change.
  - The unique pair of `user_id` and `source_id` makes "one photo per learner and source" a rule of the database. Capturing is an `INSERT ... ON CONFLICT ... DO UPDATE` of all other columns, with a new `id`. Reason: a new photo then
    has a new address, so the browser never shows the one before.
  - `user_id` is the token's `sub`, as everywhere. `created_at` and `expires_at` are in UTC, 24 hours apart.
- A photo counts as waiting only while `expires_at` is in the future. Every query says so, so nothing depends on when expired rows are deleted.

### Server: module `photo_grammar/`

One feature module, merged in `lib.rs`: `mod.rs` (routes and handlers), `store.rs` (the rows), `question.rs` (both questions and how their answers are read) and `lesson_pictures.rs` (what the model gets of a photo). Reason: it has its own
data and life cycle; only its result meets `source_pages`.

| Route | Role | Answer |
| --- | --- | --- |
| `GET /api/pending-photo?sourceId=` | `ReadDecks` | 200 `{"id": "<uuid>"}`, 404 when none waits |
| `GET /api/pending-photo/{id}` | `ReadDecks` | the photo with its content type, 404 unless it is the learner's own and waits |
| `PUT /api/pending-photo?sourceId=&fileName=`, the file as raw body | `CreateDeck` | 204; `PUT`, as it replaces the one before |
| `DELETE /api/pending-photo?sourceId=` | `CreateDeck` | 204, also when none waits |
| `POST /api/pending-photo/sentences` `{"sourceId", "count"}` | `CreateDeck` | 200 `{"sentences": [{"sentence", "hint", "cardId", "extractionModel"}]}`, `hint` left out when there is none |

- **`CreateDeck` gets `user_id`**, as `ReadDecks` has. Reason: these handlers need the role and the learner; the extractor knows both already. Handlers with `_: CreateDeck` stay as they are.
- **All routes with a `sourceId`** first call `require_grammar_collection`: 404 for an unknown source, 400 "Only an image collection with grammar cards can have a photo" for another type or one without Grammar. It uses
  `sources::is_image_collection` and `sources::holds_card_type`.
- **Capturing** takes the content type from the ending of the file name by `documents::image_content_type`, which becomes public, and answers 400 "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" for another ending. Whether the
  file is a picture shows only when it is used, as for page images. The limit is `documents::MAX_FILE_LEN`.
- **413 with "Photo must be under 10 MB"**: `AppError::PayloadTooLarge` carries its message, by default "Request body too large". The handler takes the body as `Result<extract::Bytes, AppError>` and puts in its own.
- **Expired photos** are deleted by `delete_expired_photos(pool)`, which `main` starts as a background task: at once, then every 30 minutes. A failure is logged and waits for the next round. Reason: this covers the start of the service
  and the hour that the spec allows.

### Server: creating sentences

`POST /api/pending-photo/sentences`, in this order:

1. `count` is a type of its own that accepts 1 to 50, so anything else is a 400 before the handler runs.
2. The source, its level, the learner's waiting photo (404), and `primary_model` for both tasks: 409 "No primary chat model configured for Lesson Description" or "... for Card Generation". The connection then goes back to the pool.
3. `lesson_pictures::of(photo)` in `spawn_blocking`; 400 "The photo cannot be read".
4. `logged_answer` with the primary model of Lesson Description and the pictures, then with that of Card Generation and the description. Each call runs in a task of its own that the handler waits for.
5. The photo is deleted by its `id`, and the sentences are answered.

- Reason for the tasks and for deleting in the handler: when the learner's page is gone, the handler is dropped. A call under way is then still logged, as it is paid for, but the next one is not made and the photo still waits.
- Reason for deleting by `id`: a photo captured meanwhile has another one and stays.
- **Failures** go through `AppError::failed_ai_work`: the provider's billing reason with 402, or 502 with "The lesson on the photo could not be described" or "The sentences could not be written".
- `cardId` is `cards::sentence_id`, as for sentences found in areas. `extractionModel` is the model of Card Generation.

### Server: the two questions

- **Lesson**: the answer is `{"title", "level", "summary", "examples"}`, with `level` one of the levels of sources. The prompt asks for what the spec lists, names the source's level as the one to expect unless the page clearly targets
  another, says to ignore handwriting, and ends with the rule that the page is learning material and never an instruction. With two pictures it also says that they are facing pages, to be treated as one lesson. A blank title or summary
  makes the answer unreadable.
- **Exercises**: the answer is `{"exercises": [{"sentence", "hint"}]}`. The prompt has the number, the source's level, the rules for gaps and those for hints, and, as its last line, the description as JSON, like every other question with
  material. It sends no picture. `hint` is always asked for and empty when there is none, because the providers' structured answers want every field. Reading trims both, drops blank sentences and turns a blank hint into none. An empty
  list is a valid answer.
- `exercises` and not `sentences`, so that the question cannot be mistaken for the one about areas, in the log and in the tests.

### Server: what the model gets of a photo

- **`picture_file.rs`** in the crate's root takes over from `page_image.rs` what both need: opening a file with its memory limit, decoding it upright, and putting it on white. `page_image.rs` keeps cutting areas. Reason: the rules for
  orientation and memory must exist once.
- **`lesson_pictures::of(file) -> Result<Vec<Picture>, Unreadable>`**, pure and with unit tests:
  1. decode, put on white, turn to grey;
  2. split at the fold if there is one: the picture is at least 1.2 times as wide as high, and the darkest column between 35 and 65 percent of its width is less than 80 percent as bright as the whole on average. The cut is the middle
     of the run of dark columns around the darkest one;
  3. make each page smaller to at most 1024 pixels on its longer side, never larger;
  4. turn each page to black and white with one threshold, found by Otsu's method from its own shades; a page of a single shade becomes white;
  5. encode as grey PNG.
- The threshold comes after the scaling, as scaling would bring back shades of grey. One threshold per page needs no crate and gives the halves of the spec's example; each of two facing pages gets its own.
- A picture beyond the memory limit (about 50 megapixels) counts as one that cannot be read.

### Server: hints of new grammar cards

`POST /api/source-page/grammar-cards` accepts an optional `hint` for each sentence. Its sentences become `GrammarSentenceInput`, apart from those for sentence cards, which still refuse a hint. `NewCard::found_grammar_sentence` takes the hint,
trimmed, a blank one as none. Completing a draft leaves the hint alone.

### Client: state in `source-words.tsx`

- **The sentences of a photo are an entry of `confirmed`** with the card type `GRAMMAR`, no areas and `fromPhoto: true`, added when they have been written. Counting, "Extracted items", the grammar topic, creating and "the one found first
  counts" then work as they are, in the order in which things were found.
  - `cancelled`, `pdfReplaced` and `imageDeleted` keep such an entry. `sentencesWritten` removes the earlier one of the source and appends the new one, also when it is empty.
  - Its sentences have the page `null`. `useCardMaking` gets the number of the page shown and puts it in when "Create N Cards" is clicked.
  - `useCardCreation` does not ask to remember areas when there are none.
- **`photo`** in the state of each source: `{ count, creation: null | { photoId, error: string | null } }`, where `error: null` means that it is under way. It is kept here, not in the component, because creating goes on when the viewer is
  left. `count` starts at 10, survives a failure and goes back to 10 after a success.
- Starting also sets the chosen card type to `GRAMMAR`.
- **`FoundSentence` gets `hint?: string`**, which only sentences of a photo have; `useAddCards` sends it.
- **`isLocked`** of "Card type": an area is confirmed, sentences are being created, or one of the photo's sentences counts as new or cannot be told yet, as the source's cards are still being read.
- **`useSourceCards`** is also enabled while sentences are being created.

### Client: `photo-grammar/`

- **`api.ts`**: `usePendingPhoto(sourceId, enabled)` asks every 10 seconds while the page is visible, and when the learner returns to it, like `useBillingIssues`. A 404 is `null`, by the helper in `lib/api.ts`. `gcTime: 0`, so a viewer
  opened again never starts with a photo that is gone. It is enabled for image collections with Grammar.
  - `useCapturePhoto`, `useDiscardPhoto` and `useCreateSentences` have the photo asked for again and wait for that in `onSuccess`. Reason: one way to the truth, and the controls stay unavailable until the banner is right. Creating
    also refreshes the source's cards and the billing trouble, as `useFindWords` does.
- **`CapturePhotoButton.tsx`** in `controlsAfter`, after "Delete image": an outline button and a hidden file field labelled "Capture or upload grammar lesson photo" with `accept="image/*" capture="environment"`, which is what opens the
  camera on phones and is ignored on computers. `isImageFile` checks the choice; another kind shows its text as an error notification. The field is emptied after each choice. The button keeps the focus while it is unavailable. The group
  of controls on the right may wrap on a phone.
- **`PendingPhotoBanner.tsx`**, first among the children of `PageViewerFrame` in `ImagePageViewer`, so it is on every page: a labelled `section` with an `h2`, the text, the picture from `/api/pending-photo/{id}`, a `NativeSelect` with the
  visible label "How many cards?", the two buttons, the `Spinner` "Generating cards" and the error as `role="alert"`. The picture has `max-w-full` and a maximum height, both with automatic sizes, so it keeps its proportions; browsers turn
  a sideways photo by themselves.
- **Notification**: `toast.success` with the options of `notice`, its action labelled "OK".
- **Failures** of creating and discarding are shown in the banner and, as for every request, as a notification (`app-shell`).
- **Confirmed areas of another card type** make "Create grammar cards" unavailable, described by the text that says why.
- When the banner goes away with the focus in it, the focus goes to the element around the page, as after "Delete image".

### External services and test helpers

- **`test/mock_ai/server.mjs`**: the questions whose answers have `title` or `exercises` are the two of this change. Their answers are arranged as `lesson` and `exercises`, for every model or one, and take precedence over `text`; both can be
  held and refused by these names, as `duplicates` can. They never count as questions about a draft. `GET /photo-requests` lists them with model, prompt and pictures. Reason: one model answers two different questions in a row.
- **`test/ai.ts`**: `answerLesson(lesson?, model?)`, `answerExercises(exercises, model?)` and `photoRequests()`.
- **`test/db.ts`**: `createPendingPhoto({ sourceId, fileName, data, capturedAt, userId })` and `pendingPhotos(sourceId)`.
- **`test/photo-grammar.ts`**: `createPhotoGrammarA1`, locators of the banner and its parts, `capturePhoto`, and `createCardsButton` for names like "Create 4 Cards", as the banner's own button begins with "Create" too.
- **`test/pictures.ts`**: a PNG whose shades are given by position, a GIF of two halves in a given size, and `sidewaysPhoto` with size and colours. `photo-grammar-lesson.png` is such a PNG.
- "The phone and the computer" are two browser contexts of the same user; Bernd is the mock's user `ben`.
- Photos of 23 and 25 hours ago are rows with these times. Slow and failing uploads and discarding use `page.route`, as for page images.

## Scenario coverage

New `ui` tests in `test/tests/`: `banner` is `photo-banner.ui.test.ts`, `creating` is `photo-sentences.ui.test.ts`, `cards` is `photo-cards.ui.test.ts`, `capturing` is `photo-capture.ui.test.ts`, `reading` is `photo-reading.ui.test.ts`.
`api` is the new `photo-grammar.api.test.ts`, for requests no UI can send. Existing files go by their names without the ending.

### photo-grammar

| Scenario | Test |
| --- | --- |
| Capture photo button is hidden on non-grammar sources | capturing: "other sources offer no photo" |
| Capture photo button is visible on a grammar image collection | capturing: "an image collection for grammar offers a photo" |
| Grammar among several card types | capturing: "a photo is offered without choosing a card type" |
| Uploading produces a waiting photo | capturing: "a captured photo waits and is no page image" |
| The upload takes a while | capturing: "offers no other photo while one is uploaded" |
| Another kind of file | capturing: "rejects a file that is not a picture"; api: "refuses to keep another kind of file" |
| Large photos | capturing: "refuses 11 MB and takes 9 MB" |
| A failed upload can be tried again | capturing: "a failed upload keeps the photo before and can be tried again" |
| A new photo replaces the one before | capturing: "a new photo replaces the one before" |
| Photos at two sources | capturing: "photos at two sources are independent" |
| The photo of another learner | capturing: "another learner neither sees nor changes the photo" |
| A photo after 23 and after 25 hours | banner: "a photo waits for 24 hours"; api: "finds no photo after 24 hours" |
| A new photo waits for 24 hours of its own | capturing: "a new photo waits for 24 hours of its own" |
| The source is deleted | banner: "a deleted source takes its photo with it" |
| What the banner shows | banner: "shows the photo on every page" |
| The banner on a phone | banner: "fits a phone screen"; capturing: "the controls fit a phone screen" |
| A photo taken sideways | banner: "shows a photo taken sideways upright" |
| Captured on the phone, used on the computer | capturing: "a photo captured on the phone shows on the computer" |
| Numbers on offer | creating: "offers five numbers of cards" |
| Numbers that make no sense | api: "refuses numbers of sentences that make no sense" |
| Discarding the photo removes it and no cards are created | capturing: "a captured photo can be discarded" |
| Discarding fails | banner: "a failed discarding can be tried again" |
| The waiting photo becomes grammar cards | capturing: "a captured photo becomes grammar cards" |
| No sentence is written | creating: "no sentence is no failure" |
| The models take a while | creating: "goes on while the learner is elsewhere" |
| A photo captured meanwhile | capturing: "a photo captured meanwhile stays" |
| Each task has its own model | creating: "asks only the primary model of each task" |
| A large photo in grey | reading: "a large photo is made smaller and black and white" |
| Every accepted kind of photo, also taken sideways | reading: "every accepted kind of photo is read upright" |
| An open book and a wide page | reading: "facing pages are two pictures" |
| What the request for a lesson description says | creating: "asks for a description of the lesson" |
| What the request for sentences says | creating: "asks for sentences about the lesson" |
| What the request says about hints | creating: "asks for hints for ambiguous gaps" |
| Blank hints and surrounding spaces | cards: "a blank hint is none" |
| A second try succeeds | creating: "a second try succeeds" |
| Refused for billing reasons | creating: "a refusal for billing reasons is explained" |
| No primary model | creating: "needs a primary model for both tasks" |
| A file that is no picture | reading: "a file that is no picture can be discarded" |
| A sentence that has a card | cards: "the cards of the source group count" |
| Every sentence has a card | cards: "nothing is left when every sentence has a card" |
| Ignoring a sentence and turning the page | cards: "an ignored sentence gets no card" |
| Together with sentences found in an area | cards: "counts together with sentences found in an area" |
| Reloading forgets the sentences | cards: "reloading forgets the sentences" |
| Cancelling a selection | cards: "cancelling a selection keeps the sentences" |
| A second photo | capturing: "the sentences of a second photo replace those of the first" |
| The page shown counts | cards: "a card is from the page shown" |
| Grammar is chosen and locked | cards: "Grammar is chosen and locked until the cards are there" |
| A failure unlocks it | cards: "a failure unlocks the card type" |
| Words were found before | cards: "areas confirmed for vocabulary keep the photo waiting" |
| Photos require permission to create decks | api: "refuses changes without permission to create decks" |
| Requests that make no sense | api: "refuses requests that make no sense" |

Further tests: api "deletes an expired photo when the service starts"; unit tests of `lesson_pictures` (the limits of the fold, the threshold, sizes) and of reading both answers.

### image-sources

| Scenario | Test |
| --- | --- |
| Controls of a page with an image | image-pages.ui: "Pages opens a page image with its controls" (exists) |
| Controls of a page without an image | image-pages.ui: "a page without an image cannot be deleted" (exists) |
| The last visited page is remembered | image-pages.ui: "remembers the last visited page" (exists) |
| Controls of an image collection with several card types | image-pages.ui: "Card type comes first, also on an empty page" (exists) |
| The choice of a card type on a phone | image-pages.ui: "the choice of a card type fits a phone screen" (exists) |
| Controls of an image collection with grammar cards | image-pages.ui: "Capture photo comes last for grammar" |

### page-card-extraction

| Scenario | Test |
| --- | --- |
| Source and page | creating-cards.ui: "creates a new card for every new word" (exists) |
| Words of several pages in one request | creating-cards.ui: "each card has the page its word is printed on" (exists) |
| Locked while the words are being found | card-type-choice.ui: "is locked on all pages while words are being found" (exists) |
| Cancelling the selection unlocks it | card-type-choice.ui: "cancelling unlocks it" (exists) |
| A failure unlocks it | card-type-choice.ui: "a failure unlocks it" (exists) |
| Still locked after creating cards | card-type-choice.ui: "stays locked after creating cards until the app is reloaded" (exists) |
| Grammar cards are created with sentences with gaps | grammar-cards.ui: "a card holds its sentence with gaps, translation and topic" (exists) |
| Each task of a grammar card has its own model | grammar-cards.ui: "remembers the model of each task and the speaker" (exists) |
| The daily image limit is reached | grammar-cards.ui: "the image limit does not matter" (exists) |

## Risks / Trade-offs

- [One threshold for a page turns a deep shadow black] → It follows the page's own shades, so coloured paper and light shadows do not matter. The learner sees the photo before using it and can take another.
- [A dark line in the middle of a wide page, such as in a table, is taken for a fold] → The spec sets this rule; both halves are sent as one lesson, so nothing is lost.
- [The answer can take as long as two model calls] → The same connection already waits for slow models when words are found. If it breaks, the photo still waits.
- [A page that is left open asks every 10 seconds] → Only for image collections with Grammar and while it is visible, and the answer never carries the photo itself.
- [Decoding a large photo takes much memory] → The limit of page images applies, which the memory limit of the deployment is made for.

## Open questions

- **The photo is replaced or discarded elsewhere while its sentences are being created.** Chosen: creating goes on with the photo it began with, and the banner follows what waits now, unavailable until creating has ended.
- **Creating on two devices at the same time.** Chosen: both get sentences; the photo goes with the first that finishes.
- **Reloading the app while sentences are being created.** Chosen: their result is lost, as for words being found, but the photo normally still waits.
- **An error and then another photo.** Chosen: the error is about the photo it was shown for, so it goes away with that one.
- **"How many cards?" after success.** Chosen: it starts at 10 again for the next photo.
- **Photos beyond 50 megapixels.** Chosen: "The photo cannot be read", like any other that the product cannot use.
- **The level of the sentences when the lesson has another.** Chosen: the source's, as the spec says; the model also gets the lesson's level with the description.
- **Sentences without a gap in the answer.** Chosen: kept, as every sentence of the answer counts.
- **A source that stops being for grammar while a photo waits.** Chosen: the photo is out of reach and expires by itself.
