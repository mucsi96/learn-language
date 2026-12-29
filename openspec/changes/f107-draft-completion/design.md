# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Completing.** `POST /api/cards/complete` (`server/src/cards/completion/`) streams the events of one card and
  owns the work: when the learner leaves, the stream is dropped and nothing is saved. `draft.rs` works out the
  content to store, and `cards::store::complete` saves it once at the end, only if the draft is unchanged.
- **Making pictures.** `server/src/images/generation.rs` makes pictures for the Edit Card page as jobs: it asks
  the primary Image Description model for the scenes, then draws all pictures at the same time and logs every
  call. `scenes.rs` has the question and checks the answer. `AiClient::draw` gives up after 10 minutes.
- **Pictures of a card** are in each example's `images` in `cards.data`:
  `[{ "id", "isFavorite", "model"? }]`. The bytes are in `example_images`.
- **Progress.** `useDraftCompletion` completes four cards at a time; `CompletionDialog` shows marks and failures.
- **Test pod.** `mock-ai` answers every question for scenes with the same text and draws one picture per model.

## Goals / Non-Goals

**Goals:** scenes and pictures are asked for and logged by the same code on the Edit Card page and here.

**Non-Goals:** no limit on image calls (F71), no removal of pictures that no card uses any more (F80), and no
change to how the Edit Card page makes pictures.

## Decisions

### Data model

- **No migration and no new key.** `image_model_settings`, `chat_model_settings`, `example_images`,
  `model_usage_logs` and `cards` are used as they are. A new picture is stored as on the Edit Card page:
  `{ "id": "<uuid>", "isFavorite": false, "model": "GPT Image 2.6 Flare" }`.
- **No rows in `image_generation_jobs`.** Reason: a job is what a page polls for, and here the open stream tells
  how far the work is.
- **An example without new pictures loses the key `images`.** Reason: this is how a card without pictures is
  stored when it is imported.
- The bytes of replaced pictures stay in `example_images`. Reason: removing what no card uses is F80.

### API

`POST /api/cards/complete` keeps its request, role and answers. Its `progress` event changes:

```json
{ "type": "progress", "text": "Guten Tag!", "step": "IMAGES", "activeImages": 3 }
```

- **`step` has the new value `IMAGES`**, sent only when there are pictures to make. It is sent once when the
  scenes are asked for, with 0, and again whenever the number of running image calls changes.
- **`activeImages`** is how many pictures of this card are being drawn; it is 0 in every other step. Reason: the
  client only has to add up the cards, and one event keeps the step and its number together.
- **No number of waiting calls.** Reason: a picture is asked for as soon as its scene is known, so none ever
  waits and the dialog can say "0 waiting" by itself. F71 adds the number together with the limit that makes
  calls wait.

### Server: making the pictures (`server/src/images/`)

- **New `illustration.rs`** holds what the jobs and the completion share, moved out of `generation.rs`:
  - `describe_scenes`, unchanged;
  - `draw`, which draws one scene with one model, logs the call and returns the `Picture`. Storing it stays with
    the caller.
- **`images::pictures_to_make(conn) -> Vec<&'static ImageModel>`**: the enabled models in the page's order, each
  as often as its image count says. The jobs use it too. Reason: the rule for number and order is in one place.
- **`images::illustrate(ai, pool, chat_model, models, sentence, active) -> Vec<NewPicture>`** makes the pictures
  of one sentence, the n-th model's from the n-th scene, in that order. `NewPicture` is
  `{ id, model, picture }`.
  - It returns no error. A failed picture is missing, and without usable scenes the list is empty. Each failure
    goes to the server's log. Reason: by the spec none of them keeps the card from being completed, so a caller
    cannot get that wrong.
  - `active` is a `tokio::sync::watch::Sender<usize>` that all sentences of a card share: raised when the drawings
    of a sentence start, lowered as each ends, however it ends. Reason: only the latest number matters.
  - **The request for scenes and each drawing run in their own spawned task**, as in `best_answer`. Reason: when
    the learner leaves, calls already made are paid for and have to be logged, but no further one is made. If the
    scenes are still being described then, nothing is drawn from them.
- **`images::add(conn, &[NewPicture])`** stores the bytes under the pictures' identifiers. `complete_job` uses the
  same insert.

### Server: completing a card (`server/src/cards/completion/`)

- **Pictures are made after the content to store is known and before it is saved**, in `mod.rs`:
  1. Only for a vocabulary card with examples (`WordDraft::examples`) and a sentence card
     (`SentenceDraft::sentence`). Grammar and simple cards skip all of this.
  2. Read `pictures_to_make` and the primary model of Image Description, then give the connection back. With no
     picture to make, or no primary model, nothing is asked; the missing model is logged as a warning.
  3. Tell the step `IMAGES` and run `illustrate` for all sentences at the same time, while a second future turns
     each change of `active` into an event. Reason for all at once: every picture is to be asked for as soon as
     its scene is known.
  4. Put the pictures into the content and save.
- **`draft::replace_pictures(completed, pictures)`**, pure: the n-th example gets the n-th list of pictures as its
  `images`, or loses the key. It is called for every vocabulary and sentence card, also when nothing was made.
  `completed` of both drafts stays as it is. Reason: replacing is one rule for both card types, and at this point
  the stored examples are exactly the illustrated ones, in the same order.
- **`cards::store::complete` also takes the new pictures** and adds them in its transaction. Reasons: a card never
  refers to a picture that is not stored, and a card that is not saved leaves none behind. Alternative: store each
  picture when it is ready, as the jobs do; rejected, as leaving would then leave unused pictures.
- A failure to read the settings or to save fails the card, as every database failure does.

### Client

- **`draft-completion.ts`**: the step `IMAGES`; the state `working` gets `activeImages` from the event.
- **`CompletionDialog.tsx`**:
  - the hint of `IMAGES` is "Generating images...";
  - below the marks and above the failures, a section with the heading "Image API" and, as plain text,
    "<n> active" and "0 waiting". The number is the sum over the cards in the state `working`, so finished and
    failed cards count nothing. It is always there. The section is labelled by its heading, like "Cards";
  - the numbers are no live region. Reason: they change often, and each mark already describes its step;
  - it follows the layout of "Cards": the heading left, the numbers right, in `tabular-nums`, wrapping on a phone.
- Nothing else changes: the cached card is already forgotten after completing, so the Edit Card page shows the new
  pictures.

### Test pod and test helpers

- **`mock-ai`** can tell sentences and scenes apart, as the scenarios have different ones per example:
  - scenes arranged for a sentence answer the question whose last line quotes that sentence; other questions for
    scenes get the text arranged for all, as now;
  - a picture arranged for a scene is drawn by any model asked for that scene; otherwise the model's own picture
    is drawn, as now. A model with neither fails.
- **`test/ai.ts`**: `answerScenes(scenes, sentence?)` and `drawScene(scene, picture)`. `holdPictures`,
  `releasePictures`, `holdAnswers`, `answerDrafts` and `aiRequests` serve as they are.
- **`test/cards.ts`**: a grammar card can have pictures.

## Scenario coverage

All tests are `ui` tests in the existing `test/tests/draft-completion.ui.test.ts`. The remembered card is read with
`getCard`, remembered calls with `rememberedCalls`, and requests with `aiRequests`. Tests marked "existing" stay
unchanged and must stay green.

| Scenario | Test |
| --- | --- |
| A completed card is in review | existing: "a completed card waits in review and is not studied" |
| Forms and pictures stay | "keeps a word's forms and a grammar card's pictures", in place of "keeps a word's forms and pictures" |
| A complete sentence needs no model | existing: "completes a translated sentence without any model" |
| The primary model's answer is used | existing: "uses the primary model's answer" |
| Each task asks its own models | existing: "asks each task's own models" |
| No primary model | existing: "a card fails without a primary model for Translation" |
| No primary model for Classification | existing: "a word fails without a primary model for Classification" |
| Every model fails | existing: "a card fails when every model fails" |
| Steps of a vocabulary card | existing: "names the steps of a vocabulary card" |
| Step of a grammar card | existing: "names the step of a grammar card" |
| Step while pictures are made | "names the step while pictures are made" |
| Completing a noun is logged | existing: "logs the calls that complete a noun" |
| A refused call is not logged | existing: "does not log a refused call" |
| Pictures made while completing are logged | "logs the calls that illustrate a sentence" |
| Every example of a vocabulary card is illustrated | "illustrates every example of a word with every enabled model" |
| Models with the count zero make none | "models with the count zero make no pictures" |
| Only the sentence that stays is illustrated | "illustrates only the sentence that stays" |
| Grammar and simple cards get no pictures | "makes no pictures for grammar and simple cards" |
| No image model is enabled | "makes no pictures without an enabled image model" |
| A word without examples | "asks for no scene for a word without examples" |
| A new picture takes the place of the earlier one | "a new picture replaces the earlier favourite" |
| Earlier pictures are gone without new ones | "earlier pictures go also when none are made" |
| Each example gets its own scenes | "the primary model describes own scenes for each example" |
| No pictures for a card that fails | "a card that fails gets no pictures and keeps its own" |
| Leaving while pictures are made | "a card keeps its picture when the page is reloaded while new ones are made" |
| One image model fails | "leaves out the picture of a model that fails" |
| Scenes of one example cannot be described | "an example without usable scenes gets no pictures" |
| No primary model for Image Description | "completes without pictures when Image Description has no primary model" |
| Running image calls are counted | "counts the running image calls of all cards" |
| Completing without pictures | "shows no image calls when no pictures are made" |

A unit test (`cargo test`) covers `replace_pictures` for what the scenarios leave out: other keys of an example
stay, and lists of different lengths, one of them empty, go to the right examples.

The 10 minutes a picture may take are the limit `AiClient::draw` already has. No scenario waits for it, and a test
would have to last as long.

## Risks / Trade-offs

- [One slow picture delays its card, and with it the cards that wait for one of the four places] → the spec
  completes a card only when all its pictures are finished; the dialog shows the step and the running calls.
- [A stream can stay open for 15 minutes longer] → its keep-alive is sent every 15 seconds as before. If the
  connection breaks, the card stays a draft and can be completed again.
- [Pictures paid for are lost when the learner leaves or the card was changed meanwhile] → the spec wants the draft
  unchanged; the calls are still logged.
- [High image counts start many paid calls at once, for up to four cards] → the counts are the learner's own; F71
  adds limits. Pictures that a provider refuses are left out.
- [Pictures are held in memory until their card is saved] → they are compressed and belong to at most four cards per
  open page.

## Open questions

- **When image counts and the primary model are read**: when the pictures of the card begin, not when the learner
  clicks. A change made meanwhile counts for the cards that have not got that far.
- **The step when nothing is made**: "Generating images..." is not shown, as no picture is being made.
- **What the learner is told about a missing primary model of Image Description or failed pictures**: nothing, as
  the spec asks for no failure. The server's log has the reason.
- **Image calls of a card that ends early**, such as when the connection breaks: they no longer count as active.
- **Length of a sentence to illustrate**: not limited, as on the Edit Card page.
