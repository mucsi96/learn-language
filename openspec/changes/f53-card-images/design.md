# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Pictures.** `example_images` (`id`, `content_type`, `data`, `created_at`) holds the bytes and
  `GET /api/images/{id}` serves them (`server/src/images/`). A card's `data` refers to them in each
  example's `images`: `[{ "id", "isFavorite"? }]`. Studying shows those with `isFavorite`.
- **Edit Card page.** `GET /api/card` answers each example's `pictureIds`; `PUT /api/card` takes the
  same content without pictures, and `apply_edit` (`server/src/cards/edit.rs`) keeps the stored ones.
  On the client, `useCardEditor` holds the draft and saves it for the sentence, simple and grammar
  editors. `VocabularyEditor` does the same with a reducer of its own.
- **Model choices.** `chat_model_settings` knows the 19 chat models, their provider and which is
  primary for a task; `image_model_settings` knows the four image models, their labels and counts.
- **Usage log.** `model_usage` reads `model_usage_logs`; nothing writes it yet.
- **Schema.** `schema.sql` defines `image_generation_jobs` (`id`, `status`, `model`, `error`,
  `created_at`). No migration has created it yet.
- **No AI provider is called yet**: there are no keys, no client and no mock in the test pod.

## Goals / Non-Goals

**Goals:** one place that talks to the AI providers and one that prices and logs a call, both usable by
later features; a picture that was paid for is logged even when the learner has left.

**Non-Goals:** no limit on the number of pictures (F71), no wish in the learner's words (F70), no removal
of pictures no card uses (F80), no retry of a failed AI call.

## Decisions

### Data model

- **Migration `create_image_generation_jobs`**: table and index from `schema.sql`, verbatim, with
  `IF NOT EXISTS`; `schema.rs` is regenerated. Reason: the first change that uses a table creates it.
- **One job per picture to come.** `model` is the image model's full name, `status` is `PENDING`,
  `COMPLETED` or `FAILED`, and `error` the reason shown to the learner. The finished picture gets the
  job's `id` in `example_images`. Reason: no column is needed to link the two.
- **A stored picture may have the key `model`**, the label of the model that made it, such as
  `"GPT Image 2.6 Flare"`: `{ "id", "isFavorite", "model"? }`. Reason: the name must stay when a model
  is no longer offered, so it is stored as shown.
- `model_usage_logs`: an image call stores its text and image input tokens together in `input_tokens`,
  and `image_count` 1. `operation_id` stays empty; nothing needs it.

### Server: talking to the providers

- **New module `server/src/ai/`**: `mod.rs` (`AiClient` with one `reqwest::Client`, the endpoints and
  `AiError`), `chat.rs` and `image.rs`. `AiClient` joins `AppState`. Its whole interface:
  - `ask(model: &ChatModel, prompt, schema) -> Result<ChatAnswer, AiError>`, with
    `ChatAnswer { text: Option<String>, tokens: Option<Tokens> }`;
  - `draw(model: &ImageModel, prompt) -> Result<Drawing, AiError>`, with
    `Drawing { picture: Option<Picture>, tokens: Option<ImageTokens> }`.

  `Ok` means that the provider answered with success and JSON; what the answer lacks is `None`. Any other
  status, a time-out or a broken connection is an `AiError`. Reason: this is the line the spec draws
  between calls that are logged and calls that are not.
- **Plain HTTP with the `reqwest` that is already there**, no provider SDKs. Reason: two calls in three
  small JSON shapes; four client crates would weigh more.
- **Chat requests** ask for JSON by a schema, so every provider's own structured output is used:

  | Provider | Request | Text | Output tokens |
  | --- | --- | --- | --- |
  | OpenAI | `POST /v1/responses`, bearer key; `model`, `input`, `store: false`, `text.format` = `{ type: "json_schema", name: "answer", strict: true, schema }` | the `output_text` parts of the `message` items in `output` | `usage.total_tokens - usage.input_tokens` |
  | xAI | the same without `strict` | the same | the same |
  | Anthropic | `POST /v1/messages`, `x-api-key`, `anthropic-version: 2026-10-21`; `model`, `max_tokens: 16000`, `messages`, `output_config.format` = `{ type: "json_schema", schema }` | the `text` blocks of `content` | `usage.output_tokens` |
  | Google | `POST /v1beta/models/{model}:generateContent`, `x-goog-api-key`; `contents`, `generationConfig.responseFormat.text` = `{ mimeType: "APPLICATION_JSON", schema }` | the `parts` of the first candidate that are no thoughts | `candidatesTokenCount + thoughtsTokenCount` |

  Reasons: thinking has to be counted. xAI's documented example has 32 input, 9 output and 110 reasoning
  tokens and a total of 151, so its `output_tokens` leave thinking out, while OpenAI's include it; total
  minus input is right for both. Input tokens include cached ones at all of them, as Anthropic only
  caches on request and the app does not ask for it. `store: false` keeps the learner's sentences from
  being stored for later retrieval.
- **Picture requests**: OpenAI `POST /v1/images/generations` with `model`, `prompt`,
  `size: "1024x1024"`, `quality: "medium"`, `output_format: "webp"` and `output_compression: 80`; the
  bytes come from `data[0].b64_json`, the media type from the answer's `output_format` (`webp` if absent)
  and the tokens from `usage.input_tokens_details` and `usage.output_tokens`. Reason: WebP keeps the
  database and a phone's downloads small.
- **Time limits**: 5 minutes for a chat call, 10 minutes for a picture. The second is the spec's; the
  first leaves room for models that think.
- **Settings.** `Config` gets, per provider, a key and a base URL. In the pod they are the required
  variables `OPENAI_API_KEY`, `OPENAI_BASE_URL` and the same for `ANTHROPIC`, `XAI` and `GEMINI`. With Key
  Vault the keys are the secrets `openai-api-key`, `anthropic-api-key`, `xai-api-key` and
  `gemini-api-key`, and the base URLs are constants: `https://api.openai.com`,
  `https://api.anthropic.com`, `https://api.grok.com`, `https://generativelanguage.googleapis.com`.
  Reason: as for the other settings, a missing one stops the server at its start, and a test pod can
  never reach a real provider by accident. Each step adds the settings of the providers it adds.

### Server: what the models are

- `chat_model_settings::models::MODELS` becomes a list of `ChatModel { name, provider, price }`, with
  `TokenPrice { input, output }` in cents per million tokens. Reason: a new model stays a change in one
  line, and every price in the spec is a whole number of cents.
- `chat_model_settings::primary_model(conn, ChatTask) -> Option<&'static ChatModel>`: the enabled primary
  model, if it is still offered.
- `image_model_settings::MODELS` becomes a list of `ImageModel { name, label, provider_model }`, such as
  `gpt-image-2.6-flare-medium`, "GPT Image 2.6 Flare" and `gpt-image-2.6-flare`.
  `enabled_models(conn)` answers those with a count above 0, in the page's order, with their counts.

### Server: logging and cost

- **`model_usage` gets `log_chat` and `log_image`**, which work out the cost and insert one row with the
  time the call began and how long it took. Callers hand over what was used, never a cost. A call without
  reported tokens is logged with tokens and cost not known.
- **`model_usage/cost.rs`** is pure integer arithmetic: tokens times cents per million is a number of
  hundredths of a millionth of a dollar, rounded with `(n + 50) / 100`. For a chat call each part is
  rounded and then added; for a picture the three parts are added and then rounded. Reason: exact, and
  the two rounding rules of the spec are visible side by side. The picture prices (500, 800 and 3,000
  cents) are constants there, as all four models share them.

### Server: making pictures

- **In `server/src/images/`**: `generation.rs` (routes, the work in the background), `scenes.rs` (the
  prompt, the schema and `parse_scenes`), and the job queries in `store.rs`. Reason: the module already
  is the one for examples' pictures.
- **API.** Both routes take `CreateDeck`, before `DbConn`.

  | Route | Request | Answer |
  | --- | --- | --- |
  | `POST /api/image-generation-jobs` | `{ "sentence": "Wann fährt der Zug ab?" }` | 201 `[{ "id": "<uuid>", "model": "GPT Image 2.6 Flare" }]`, one per picture to come, in order; `[]` when no image model is enabled; 409 "No primary chat model configured for Image Description"; 400 for a blank sentence; 403 without the role |
  | `GET /api/image-generation-jobs?id=<uuid>&id=<uuid>` | | 200 `[{ "id", "status": "PENDING" \| "COMPLETED" \| "FAILED", "error"? }]` |

  Reason for jobs and polling: a picture can take 10 minutes, which no request should stay open for
  through the gateway, and the schema has the table for it. Alternative: a stream of events, rejected
  because it needs a connection that lives as long.
- **The `POST`** reads the counts, answers `[]` if all are 0, looks up the primary model, inserts all jobs
  in one statement and starts one `tokio::spawn`ed task. The task asks for the scenes once, then draws all
  pictures at the same time in a `JoinSet`, the n-th job from the n-th scene. Reasons: the counts and the
  model are those of the click; the task goes on when the learner leaves, so every answered call is
  logged; the client never sends a prompt.
- **The task takes a pooled connection only for each write**, never while it waits for a provider.
- **After each answer** the call is logged first. A picture is then stored and its job completed in one
  transaction. Any failure sets the job to `FAILED` with "Image generation failed", and is written to the
  server's log with its source. When the scenes fail, all jobs of the click fail with "Image description
  failed".
- **A `PENDING` job older than 16 minutes is answered as `FAILED`** ("Image generation failed"). Reason:
  a restart of the server ends the task, and this is longer than both time limits together.
- **Scenes.** The schema is `{ "scenes": string[] }`. The prompt names the number of scenes, quotes the
  German sentence and asks for different, concrete scenes in English that show its meaning without any
  writing in them. `parse_scenes(text, count)` trims each scene and accepts exactly `count`, none empty,
  no two equal when case is ignored. The count is checked here, as Anthropic's schemas cannot state it.
- **Which response is logged**: the answered text if it holds a list of scenes, even one of the wrong
  length or with equal ones, else an empty response.
- **The picture's prompt** is a fixed instruction (photorealistic, no text, letters or signs) followed by
  the scene.

### Server: saving pictures with a card

- **`pictureIds` becomes `pictures`**: `[{ "id", "isFavorite", "model"? }]`, in the answer of
  `GET /api/card` and, for each example or the sentence, in the body of `PUT /api/card` (and in the edit
  that "Remove flag" sends). Required, with `deny_unknown_fields`; `id` is parsed as a UUID.
- **`apply_edit` merges by `id`**: a stored picture stays where it is with every key it has and takes the
  mark of the edit; one the edit does not name stays unchanged; the edit's others are added at the end
  with `id`, `isFavorite` and `model`. Reasons: saving never loses a picture, so two examples saved one
  right after the other, or a page open in a second tab, cannot undo each other. The existing unit
  tests of `apply_edit` get cases for it.

### Client

- **`VocabularyEditor` uses `useCardEditor`** like the other editors: `change` also accepts a function of
  the current draft, and `vocabulary-edit.ts` keeps `applyAction`, `hasWord`, `vocabularyEdit` and the
  conversion into a draft. Reason: saving after pictures are made is then written once, not twice.
- **`edit-state.ts` gets a mark `saveDue`.** `useCardEditor` returns `finishPictures(change)`, which
  applies the change (none when no picture was made) and sets the mark; an effect clears it and calls the
  same `save` as "Update". Reasons: the save sees every change made while the pictures were on their way,
  two examples that finish together cause one save, and nothing happens once the page is left. An empty
  German word needs no extra code: the last version that can be saved is saved, as with "Update".
- **`useUpdateCard` and `useRemoveFlag` share a mutation `scope` per card.** Reason: a save that starts by
  itself can meet another one, and they must reach the server in order.
- **`client/src/cards/picture-making.ts`**, `usePictureMaking({ sentence, onFinished })`, returns
  `{ start, busy, slots, toggleFavourite }` for one example:
  - `start` does nothing for a blank sentence, else posts the job and keeps the answered list. A failed
    post is reported by the query client as always, and nothing is saved.
  - A query asks for the jobs' state every second until all are finished, also in a hidden tab. A failed
    read is retried every second for up to 30 times, then reported once and the run ends without saving.
  - `slots` are the placeholders and the pictures ready so far, which can already be marked. They stay out
    of the draft until all are finished. Reason: an "Update" in between must not save half a click.
  - When all are finished, an effect calls `onFinished` with the pictures made if there are any, or if
    there were no jobs. If any job failed, `reportFailure` (exported from `lib/query-client.ts`) shows one
    notification with the first failed job's reason.

  The run lives in the component's state, so leaving the page forgets it.
- **`client/src/cards/PictureEditor.tsx`** takes the pictures, the sentence as their name, the button's
  name and the callbacks, and is used by both editors in place of `ExamplePictures`, which goes
  (`ExamplePicture` stays):
  - a grid of `<figure>`s, one column on a phone and two from `sm`, each with the square picture and a
    `<figcaption>` with the model name, if any, and the "Toggle favorite" button;
  - a placeholder is a `<figure>` with a `Spinner` named "Making picture" in the square and the model name
    below, without the button;
  - "Toggle favorite" is an icon `Button` with `aria-pressed`, a filled star in the accent colour when on
    and an outlined one when off, 44 pixels wide and high. Reason: the state is visible by shape as well
    as colour, and the name stays the same;
  - "Add example image" or "Add image" is an outline `Button` below the grid, `disabled` while busy.
- **Sentence card**: `Section` "Images" below the fields, always shown.

### External services and the test pod

- **One mock for all four providers: `test/mock_ai/server.mjs`**, mounted into the stock
  `docker.io/library/node:24-alpine` in a new container `mock-ai` on port 8154. The base URLs in
  `test-pod.yaml` are `http://localhost:8154/openai`, `/anthropic`, `/xai` and `/gemini`. Reason: one
  dependency-free file needs no image build, so `pod_up.sh` only publishes the port and writes `AI_URL`,
  and `pipeline.yml` stays as it is.
- It answers in each provider's shape and is told by the tests what to say: `POST /reset`,
  `POST /control` (the chat answer's text, tokens per call with thinking apart, and per image model its
  picture, a failure or being held back), `POST /release` (lets held answers go) and `GET /requests`.
  Pictures are the PNGs of `test/pictures.ts`, sent with `output_format: "png"`. `/reset` answers held
  requests with 503, so a call left over from one test is never logged in the next.
- **`test/ai.ts`** wraps that: `resetAi`, `answerScenes`, `answerText`, `useTokens`, `drawPicture`,
  `failPictures`, `holdPictures`, `releasePictures`, `aiRequests`, and `makePictures(sentence)`, which
  posts to the app's API as the learner for tests that need calls but not the page. `resetState()` calls
  `resetAi()`.

### Tests

- `test/db.ts`: `rememberedCalls()` stays; `rememberedUsage()` adds image count, tokens, cost and response.
- The cost scenarios speak of remembered costs, which no page shows, so those are `api` tests.
- Existing tests that arrange pictures keep working: `isFavorite` and `model` may be missing.

## Scenario coverage

`images` is the new `test/tests/card-images.ui.test.ts`, `usage` is `ai-usage-tracking.ui.test.ts`,
`usage api` is `ai-usage-tracking.api.test.ts` and `editing` is `card-editing.ui.test.ts`. All but those
marked api are `ui` tests.

### card-images

| Scenario | Test |
| --- | --- |
| Every example has its own button | `images`: "every example has its own button" |
| Only cards with pictures offer to make them | `images`: "only sentence cards show Images, grammar and simple cards offer no pictures" |
| Example image addition | `images`: "adds pictures of every enabled model after the existing one" |
| Generates an image with GPT Image 2.6 Flare only | `images`: "makes one picture with GPT Image 2.6 Flare only" |
| Generates images with both models of a version | `images`: "makes pictures with both models of version <version>", one test per version |
| Making a picture for a sentence card | `images`: "makes a picture for a sentence card" |
| Every picture shows its own scene | `images`: "the primary model describes one scene per picture" |
| The sentence as it reads on the page is illustrated | `images`: "illustrates the sentence as typed" |
| Placeholders until the pictures are ready | `images`: "placeholders stand in until the pictures are ready" |
| Two examples at the same time | `images`: "makes pictures for two examples at the same time" |
| New pictures and other changes are saved together | `images`: "saves new pictures together with the other changes" |
| Saving the new pictures fails | `images`: "keeps new pictures on the page when saving fails" |
| New pictures wait for the German word | `images`: "new pictures wait for the German word" |
| Leaving before the picture is ready | `images`: "leaving before the picture is ready adds none" |
| No image model is enabled | `images`: "without an enabled image model the card is only saved" |
| The example has no sentence | `images`: "an example without a sentence gets no picture" |
| No primary model for Image Description | `images`: "reports a missing primary model and saves nothing" |
| Too few or equal scenes | `images`: "refuses <answer>", one test per answer |
| One of two models fails | `images`: "keeps the picture of the model that did not fail" |
| Every model fails | `images`: "reports once when every picture fails" |
| Image model name displayed below image | `images`: "shows the model name below each picture" |
| Favourite pictures are saved | `images`: "saves favourite marks" |
| Favourite toggle on a newly generated image | `images`: "marks a new picture as favourite" |
| Marks are not saved without Update | `images`: "a mark made by keyboard is not saved without Update" |
| A new favourite is shown while studying | `images`: "a new favourite is shown while studying" |
| Pictures on a phone-sized screen | `images`: "making pictures fits a phone screen" |
| Making pictures requires permission to create decks | new `card-images.api.test.ts`: "refuses learners without permission to create decks" (api: the server's own check) |

### card-editing

| Scenario | Test |
| --- | --- |
| Card edits stored locally until save | `editing`, existing: "changes are saved only on Update" |
| Leaving without Update discards the changes | `editing`, existing: "leaving without Update discards the changes" |
| Saving keeps the learning progress | `editing`, existing: "saving keeps the learning progress" |
| Saving a simple card keeps the learning progress | `editing`, existing: "saving a simple card keeps the learning progress" |
| The studied card shows the saved content | `editing`, existing: "the studied flashcard shows the saved translation" |
| Leaving a grammar card without Update discards the changes | `editing`, existing: "leaving a grammar card without Update discards the new gap" |
| Saving changed translations of a sentence card | `editing`, existing: "saves a sentence card's changed translations and keeps its picture" |
| Saving makes the sentence the chosen one | `editing`, existing: "saving makes the sentence the one studied" |
| Saving removes the Swiss German translation of the sentence | `editing`, existing: "saving a sentence card removes its Swiss German translation" |
| Saving a changed favourite mark of a sentence card | `editing`: "saves a sentence card's changed favourite marks" |
| Update again without a change saves nothing | `editing`, existing: "Update again without a change saves nothing" |
| A changed favourite mark can be saved again | `editing`: "a changed favourite mark can be saved again" |

### ai-usage-tracking

| Scenario | Test |
| --- | --- |
| Remembered calls survive a restart | `usage`, existing: "remembered calls survive a restart" |
| Making pictures is logged | `usage`: "logs the calls that make pictures with version <version>", one test per version |
| An answer that cannot be read | `usage`: "logs an unreadable answer with an empty response" |
| A refused image call is not logged | `usage`: "does not log a refused image call" |
| Prices of the chat models | `usage api`: "prices a call by <model>", one test per model (api: the cost is not shown) |
| Each part of the cost is rounded | `usage api`: "rounds each part of a chat call's cost" (api: the same) |
| Cost of a picture | `usage`: "shows and remembers the cost of a picture" |
| Image input tokens have their own price | `usage api`: "prices image input tokens on their own" (api: the same) |

The mock splits the 500 output tokens of the price tests into answer and thinking, in each provider's own
way, so they also prove that thinking is counted.

## Risks / Trade-offs

- [`claude-sonnet-4-5` is offered, but its provider retired it on 30 November 2026] → a click with it as
  the primary model ends in "Image description failed", as for any model that fails. The learner can
  choose another; taking it off the list is a change of `ai-model-settings` for the owner to decide.
- [The server does not start in production without the four new Key Vault secrets] → deployment is
  switched off; the plan's pull request names the secrets to create first.
- [A high image count starts that many paid calls at once] → the count is the learner's own; F71 adds
  limits.
- [A restart while pictures are being made loses them, and their placeholders stay for up to 16 minutes]
  → rare in a single-user app, and the button works again after a reload.
- [Pictures nobody waited for stay in the database] → F80 removes unused pictures.
- [Finished jobs stay in their table] → a small row per picture.

## Open questions

- **What the learner is told when the scenes fail**: the spec asks for the error notification without
  giving a reason; it says "Image description failed".
- **Response of an answer with too few or equal scenes**: it can be read as scenes, so it is logged as
  answered; only an answer that is no list of scenes is logged as empty.
- **"Different" scenes**: compared without surrounding spaces and without regard to case, as the scenario
  shows; otherwise word for word.
- **Clicking again with no enabled image model and nothing changed**: as with "Update", nothing is saved
  and no message is shown.
- **Marking a picture while others of the same click are still being made**: possible; the mark is saved
  with the pictures at the end.
- **"Update" while pictures are being made**: saves the rest of the card; the new pictures follow by
  themselves.
- **An image call without reported tokens**: logged with its cost not known, which the Model Usage page
  shows as 0.
- **Input tokens of an image call**: text and image input tokens are remembered as one number, as the
  spec names only input and output tokens.
