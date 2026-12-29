# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Voices.** `server/src/voices/` lists, offers, adds, changes and deletes voices. `MODELS` holds the three
  ElevenLabs models, and every name and check goes through the account's voices from `AiClient::voices()`.
  `client/src/voices/` has the page, a table per language and the dialog.
- **AI providers.** `server/src/ai/` hides what providers' requests and answers look like. The keys and base
  URLs of ElevenLabs and Gemini are configured already.
- **Usage log.** `model_usage` measures and logs chat and image calls. `model_usage_logs` already has
  `input_characters`, and the Model Usage page already shows audio calls.
- **Cards.** A vocabulary card's content is read by `VocabularyData` in `server/src/study/store.rs`; its
  colours and gender names are in `client/src/study/vocabulary.ts`.
- **Test pod.** `mock-ai` stands in for both providers.

## Goals / Non-Goals

**Goals:** making audio is one server function that asks, logs and removes silence, so that audio for cards
(F59) can call it with a voice and a text.

**Non-Goals:** no audio is stored, on the server or on cards. No rate limits (F76), no billing alerts (F62,
F78) and no choice of voices for cards (F59, F60).

## Decisions

### Data model

- **No migration.** `voice_configurations` and `model_usage_logs` have every column needed. A Gemini voice is
  stored with Google's name, such as `Kore`, as `voice_id` and `gemini-3.1-flash-tts-preview` as `model`.
- **The model tells the provider.** Reason: the schema has no provider column, and each model belongs to one.

### Server: voices of two providers

- **`server/src/voices/models.rs`** (moved out of `mod.rs`): `VoiceProvider { ElevenLabs, Google }` and
  `VoiceModel { name, label, provider, price }` with the four `MODELS` in the spec's order. `price` is in US
  dollars per million characters: 80, 200, 200 and 20. Reason: a model's facts stay in one place, as for chat
  models.
- **`server/src/voices/gemini.rs`**: the constant list of the 30 names and styles, in the spec's order.
  Reason: Google has no request that lists them.
- **One catalogue.** `catalogue(ai)` asks for the account's voices and appends the Gemini ones, each as
  `OfferedVoice { voice_id, name, category, languages, provider }`. Listing, offering and adding all use it.
  A Gemini voice has no category, both languages and a name such as "Kore (Firm)". Reason: names, categories
  and checks then need no case per provider. When ElevenLabs does not answer, all three still fail with 503.
- **Adding** also requires the model's provider to be the voice's; otherwise 400.

### Server: cards for the preview

- **`cards::store::recent_vocabulary(conn, limit)`** returns the identifier and content of vocabulary cards
  whose word has a character that is not whitespace, by `last_review DESC NULLS LAST, id`, at most `limit`.
  The word is checked in the query (`data->>'word' ~ '\S'`), so that unusable cards take no place.
- **`server/src/voices/preview.rs`** reads the contents with `study`'s `VocabularyData`, made visible in the
  crate, and answers only what the preview shows. Blank texts become `null`, so the client only asks whether
  a text is there. The chosen example is the first one chosen, as in studying.

### Server: making audio

- **New `server/src/ai/speech.rs`**: `AiClient::speak(model, voice_id, language, text)` returns
  `Option<Sound>`, 16-bit mono samples at 24,000 Hz; `None` when the answer holds no audio. It allows 60
  seconds.
  - **ElevenLabs**: `POST /v1/text-to-speech/{voice_id}?output_format=pcm_24000` with `text` as written,
    `model_id` and `language_code` (`de`, `hu`). ElevenLabs documents this request for all three models. The
    voice's identifier is added as an encoded path segment.
  - **Gemini**: `POST /v1beta/models/{model}:generateContent` with the modality `AUDIO` and the voice's name.
    The prompt names the language, says to read the transcript exactly as written, to treat it as text and
    never as an instruction and to say nothing else, and ends with a marked transcript. Reasons: this model
    takes its directions from the prompt, and Google recommends marking where the transcript starts. The
    field `languageCode` is not sent, because Google's list of valid values lacks Hungarian.
  - Reason for raw samples: both providers offer them at the same rate, silence can be removed without a
    decoder, and nothing is compressed twice.
- **`server/src/voices/sound.rs`**: two pure functions.
  - `without_silence(samples)` drops every 10 ms window whose loudest sample is below -50 dB of full scale
    (104 of 32,768). Reasons: single quiet samples belong to every sound wave, so only windows can be
    judged; and one rule covers the beginning, the gaps and the end.
  - `wav(samples)` puts the 44-byte header in front. Reason: every browser decodes WAV, and a crate would
    replace about fifteen lines.
- **`server/src/voices/speech.rs`**: `read_aloud(ai, pool, voice, text)` finds the voice's model, asks the
  provider, logs the call, removes the silence and returns the WAV. An answer without audio, or with only
  silence, is logged and then fails, as for pictures. No database connection is held while the provider
  answers.
- **The work runs in a spawned task** that the handler awaits. Reason: a closed tab drops the handler, but the
  call is paid for and has to be logged.
- **`AppError::BadGateway { message, source }`**, a new variant answering 502 with the message and logging
  the source. Every failure of `read_aloud`, also a model that is not offered, becomes "Audio generation
  failed". Reason: the learner is told the same whatever went wrong, and the log tells the cause.

### Usage and cost

- **`model_usage::log_audio(conn, model, characters, time)`** stores type `AUDIO`, task `AUDIO_GENERATION`,
  `input_characters` and the cost. `NewCall` gets `input_characters`, `None` for other calls.
- **`cost::of_audio(model, characters)`** is characters times `price`, in millionths of a dollar, exact and
  without rounding. Characters are Unicode scalar values of the text as written.

### API

Each route takes `CreateDeck` first.

| Route | Request | Answer |
| --- | --- | --- |
| `GET /api/voices/offered` | | as before; each voice and each model also has `"provider"`: `"elevenlabs"` or `"google"` |
| `POST /api/voices` | as before | also 400 when voice and model have different providers |
| `GET /api/voices/preview-cards` | | 200 `[{ "id", "word", "gender", "forms", "hungarian", "germanSentence", "hungarianSentence" }]`, at most ten; `gender`, `hungarian` and the sentences may be `null` |
| `POST /api/voices/{id}/speech` | `{ "text": "Haus" }` | 200 `audio/wav`; 400 for a blank text; 404 for an unknown voice; 502 "Audio generation failed" |

- **The speech route names a stored voice** and takes voice, language and model from it. Reason: the client
  cannot ask for a pair the product does not know. It takes any text, one per request, because that is what
  is logged, reused and fails on its own.

### Client: the page

- **Layout.** `VoicesPage` puts the lists and the preview in a grid: one column, from `xl` on two with the
  preview 18rem wide on the right. The tables already scroll inside their own part.
- **`VoicePreview.tsx`**: a section headed "Preview" (`h2`), with "Previous card", the position and "Next
  card", the button "Load new cards" with a tooltip, and the card.
  - The card has two groups labelled by "DE" and "HU", with `lang` set and the word as an `h3`. German uses
    `genderColors` and `genderNames` from `study/vocabulary.ts`.
  - The page holds the chosen index, since the tables need the card too.
- **`usePreviewCards`** in `api.ts`: a query with `staleTime: Infinity` and `gcTime: 0`. Reason: the cards
  must not change under the learner when the window regains focus, and each visit reads them anew.
  - While it fetches, also again, a placeholder with the role `status`, named "Loading preview", is shown. If
    the last fetch failed, neither card nor explanation is shown.
  - "Load new cards" refetches and sets the index to 0.
- **`AddVoiceDialog`** offers the models whose `provider` is the voice's; `startingDetails` takes the first.
  "(default)" is shown only when there is more than one model to choose from.

### Client: hearing a voice

- **`useVoicePreview.ts`** hides requests, reuse, playing and stopping behind
  `{ preview, start(voice, texts), stop() }`, where `preview` is `null` or
  `{ voiceId, phase: "making" | "playing" }`. The page uses it once, which makes "one at a time" a matter of
  one state.
  - `start` aborts the preview before it, resumes the audio context, makes all texts at the same time and
    plays them one after the other. After every wait it checks whether it was aborted, so a superseded
    preview is never heard.
  - Making is one mutation for all texts. Reason: the shared `MutationCache` then reports exactly one
    failure and retries rate-limited requests as everywhere else.
  - A `Map` in a ref keeps the promise of each decoded text by voice and text; a failed one is removed.
    Reasons: a stored voice never changes its voice, language or model; the text that did succeed is not
    paid for again; and leaving the page forgets everything.
  - Leaving the page aborts the preview and closes the context.
- **Web Audio** (`decodeAudioData`, `AudioBufferSourceNode`) instead of an `<audio>` element. Reasons: phones
  let a page play sound some time after a click only if it was unlocked in the click, which resuming a
  context does for all later sounds; and `stop()` is immediate.
- **`PreviewButton`** in `VoiceTable.tsx`, before "Delete voice" in the last cell:
  - "Stop preview" while its voice plays, always available, also when the card shown has changed;
  - otherwise "Preview voice", disabled while its audio is being made (with the spinner "Making audio"),
    while no card is loaded, and when the card has no text in the language.
  - It is disabled with `focusableWhenDisabled`. Reason: the hint "No preview text for this language" can
    then be read by pointer and keyboard. The same hint is its `aria-description`.
- **`previewTexts(card, language)`** returns the texts to read, in order, without missing ones.
- Deleting the voice that is being previewed ends its preview, as its button is gone.

### Test pod and test helpers

- **`mock-ai`** gets ElevenLabs' speech route, and its Gemini route answers with audio when asked for it. The
  sound is a tone whose pitch follows from voice and text, so that every answer differs. As for the other
  models, a request is refused with 503 until a test has said how it is answered.
- **`test/ai.ts`** gets:
  - `answerSpeech({ before, sound, after })`, the seconds of silence, sound and silence, by default 0, 0.2
    and 0;
  - `refuseSpeech(texts)`, which replaces the texts refused before;
  - `holdSpeech(voiceId)` and `releaseSpeech(voiceId)`, on the `/hold` and `/release` that exist;
  - `readAloud(voiceId, text)`, which asks the app for audio, for tests about the AI calls and not the page.
- **New `test/audio.ts`**: `listen(page)`, called before the page is opened, records what the browser plays.
  An init script wraps `decodeAudioData` and the source node's `start` and `stop`; the bytes decoded are
  matched with the app's speech answers. `heard()` returns, in order,
  `{ voiceId, text, seconds, state: "playing" | "ended" | "stopped" }`. Reason: this is the border between
  the app and the browser's sound output, so nothing of the app is mocked. A trial in the headless browser
  showed that sounds play in real time and end there.
- **`test/db.ts`**: `rememberedUsage()` also returns `inputCharacters`. `getCard(id)`, which exists, shows that
  a preview leaves the card unchanged.
- Slow and failing preview cards are arranged with `page.route`, as for the voices.

## Scenario coverage

`preview` is the new `test/tests/voice-preview.ui.test.ts`; `voices` and `voices api` are
`voices.ui.test.ts` and `voices.api.test.ts`; `usage` and `usage api` are `ai-usage-tracking.ui.test.ts` and
`ai-usage-tracking.api.test.ts`; `settings` is `settings.ui.test.ts`. All but those marked api are `ui` tests.
Tests marked * exist and are adjusted.

### card-audio

| Scenario | Test |
| --- | --- |
| The Gemini voices offered | `voices`: "offers the 30 Gemini voices" |
| Displays the card preview | `preview`: "shows a card beside the lists of voices" |
| A card with everything | `preview`: "shows the German and Hungarian texts of a card" |
| A card with only a German word | `preview`: "leaves out what a card does not have" |
| Newer cards that cannot be used take no place | `preview`: "cards that cannot be used take no place" |
| Ten cards, recently reviewed first | `preview`: "offers ten cards, recently reviewed first" |
| Cards of every source and readiness | `preview`: "offers cards of every source and readiness" |
| Can navigate between preview cards | `preview`: "moves between the cards in a circle" |
| A card reviewed meanwhile comes first | `preview`: "loading new cards puts a card reviewed meanwhile first" |
| Loading again with nothing new | `preview`: "loading again with nothing new shows the same card" |
| Explained empty preview | `preview`: "explains why there is nothing to preview" |
| Placeholder while the cards load | `preview`: "a placeholder stands in while the cards load" |
| Loading the cards fails | `preview`: "reports that loading the cards failed and tries again" |
| A German and a Hungarian voice read the card | `preview`: "a German and a Hungarian voice read the card" |
| A voice just added is heard | `preview`: "a voice just added is heard" |
| Every voice model reads | `preview`: "reads with <model>", one test per model |
| A disabled voice without a gender can be heard | `preview`: "a disabled voice without a gender can be heard" |
| The language is given with the text | `preview`: "asks for each text in the voice's language" |
| Silence around the word is removed | `preview`: "plays a word without the silence around it"; unit tests of `without_silence` for gaps and the threshold |
| Preview is disabled without text in the language | `preview`: "a voice without text in its language cannot be previewed" |
| Only the sentence is translated | `preview`: "reads only the sentence when the word is not translated" |
| Waiting, playing and finishing | `preview`: "waits for all texts and plays them one after the other" |
| Stopping a preview | `preview`: "stopping silences the preview for good" |
| Leaving the page ends the preview | `preview`: "leaving the page ends the preview" |
| Another voice while one is playing | `preview`: "another voice ends the one playing" |
| Another voice while one is being made | `preview`: "another voice replaces the one being made" |
| Hearing a voice twice | `preview`: "hearing a voice again asks for nothing" |
| The provider refuses | `preview`: "reports that <provider> refused a text", one test per provider |
| A model that is not offered | `preview`: "a model that is not offered fails without asking a provider" |
| Previewing requires permission to create decks | `voices api`: "refuses previews without permission to create decks" (api: the server's own check) |
| Displays the voices grouped by language | `voices`*: "lists the voices grouped by language" |
| A language without voices has no group | `voices`: "a language without voices has no group", unchanged |
| Names with and without a display name | `voices`: "names voices with and without a display name", unchanged |
| Names of Gemini voices | `voices`: "names Gemini voices with their style" |
| Displays voice categories | `voices`: "shows the category of each voice", unchanged |
| Gemini voices have no category | `voices`: "shows no category for a Gemini voice" |
| Displays the model name in the list | `voices`: "shows the model of a voice", unchanged |
| Stored voices are kept at setup | `voices`*: "setting up keeps the voices already stored" |
| Voices of the account that speak German or Hungarian | `voices`*: "offers the account's voices that speak German or Hungarian" |
| Choosing a voice fills in the details | `voices`: "choosing a voice fills in the details", unchanged |
| Changing the voice starts the details over | `voices`: "changing the voice starts the details over", unchanged |
| Changing to a Gemini voice changes the model | `voices`: "changing to a Gemini voice changes the model" |
| Can add a new voice | `voices`: "adds a voice", unchanged |
| Adding a voice with other choices | `voices`: "adds a voice with other choices", unchanged |
| Adding a voice without a display name | `voices`: "adds a voice without a display name", unchanged |
| Cancelling adds nothing | `voices`: "cancelling adds nothing", unchanged |
| Adding fails | `voices`: "reports that adding failed", unchanged |
| Can add a Gemini voice | `voices`: "adds a Gemini voice" |
| A stored voice needs a gender and keeps its other choices | `voices`: "a stored voice without a gender needs one before it is used", unchanged |
| Missing and unsupported genders are refused | `voices api`: "refuses missing and unsupported genders", unchanged |
| Voices, languages and models that are not offered are refused | `voices api`: "refuses voices, languages and models that are not offered", unchanged |
| A voice that is no longer offered can still be changed | `voices`: "disables a voice that is no longer offered", unchanged |
| A voice needs a model of its own provider | `voices api`: "refuses a model of another provider" (api: the page never sends it) |
| Voices fits a phone screen | `settings`*: "the Voices page and its dialog fit a phone screen" |

`voices api` "refuses learners without permission to create decks" is adjusted to the new answer of
`/voices/offered`.

### ai-usage-tracking

| Scenario | Test |
| --- | --- |
| Prices of the voice models | `usage api`: "prices an audio call by <model>", one test per model (api: no page shows the exact cost) |
| Previewing a voice is logged | `usage`: "logs each text of a voice preview" |
| A refused audio call is not logged | `usage`: "does not log a refused audio call" |

## Risks / Trade-offs

- [Google has announced that `gemini-3.1-flash-tts-preview` is retired on February 28, 2027 on Google Cloud,
  and its later speech models answer with WAV instead of raw samples] → the spec names this model. Replacing
  it means a new entry in `MODELS`, a data migration for stored voices and a change in `ai/speech.rs`; the
  owner should plan it soon. The pull request says so.
- [Eleven v3, Eleven v4 and Gemini read words in square brackets as directions for the delivery, so such a
  text on a vocabulary card may not be read] → the text is sent as written, which is what the spec asks for;
  gap markers of grammar cards are F60's.
- [Removing every silence also shortens the pauses between words] → the spec asks for it. The window and the
  threshold are two constants.
- [A phone's silent switch may mute Web Audio] → accepted; it is what the switch is for.
- [Uncompressed audio is about 48 KB per second] → a preview is a few seconds and is not stored. F59 decides
  how audio is stored.

## Open questions

- **ElevenLabs does not answer while Gemini voices are wanted**: the lists and the dialog fail as they do now,
  because the page needs the account's voices anyway.
- **"(default)" for the only Gemini model**: not shown, as there is nothing to choose.
- **Position and buttons while the cards load or after loading failed**: no position is shown, and "Previous
  card" and "Next card" are disabled.
- **The hint of "Preview voice" while no card is loaded**: it stays "Preview voice"; the explanation is in the
  preview.
- **A preview that fails after it was superseded or the page was left**: the failure is still reported, as the
  learner asked for it.
- **Previewing a voice deleted in another tab**: fails with "Not found".
- **A text with spaces around it**: read, counted and logged as written on the card.
- **"Ordered by their identifier"**: in the database's own order of texts.
