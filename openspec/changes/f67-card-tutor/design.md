# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **The chat.** `CardChat` holds the exchanges in its state and is rendered only while it is open. Callbacks passed to
  `mutate` do not run once it is gone, so nothing late is shown. `useAskAboutCard` sends a question with those before it.
- **Calls to providers.** `AiClient::post` sends JSON and reads JSON. `accepted` recognises a refusal for billing reasons
  and remembers it. `voices::speech` runs a paid call in a task of its own and logs it.
- **The usage log.** `log_audio` logs a text read by a voice. The task Transcription already exists in the log's filters
  on both sides, and nothing writes it yet. Audio calls have no response, so their rows open nothing.
- **Failures.** A failed mutation shows the "An error occurred." notification with the server's reason, and a 402 has the
  billing alerts checked at once. `reportFailure` shows the same notification for any other error.
- **OpenAI.** `POST /v1/audio/transcriptions` takes a multipart form with `file`, `model` and, for gpt-transcribe,
  `languages[]` (the singular `language` is for other models). It answers `{ "text": "...", "languages": [...] }`. It
  recognises the file by its name and content type.

## Goals / Non-Goals

**Goals:** one stateless route that turns a recording into text; everything about the microphone behind one small client
module; a spoken question that takes the same way as a typed one from the moment its text is known.

**Non-Goals:** no text while the learner still speaks, no choice of model or language, no stored recordings, no
recording outside the chat.

## Decisions

### Data model

- **No migration.** A transcription is a row of `model_usage_logs` as `schema.sql` defines it: `AUDIO`, `gpt-transcribe`,
  `TRANSCRIPTION`, its characters, a cost of 0 and no response. Reason: nothing else is remembered.

### API

`POST /api/transcription`, behind `ReadDecks`. The body is the recording itself.

| Status | When |
| --- | --- |
| 200 `{ "text": "..." }` | OpenAI transcribed it; the text as OpenAI gave it, which may be blank |
| 400 | there is no recording, or it is no WebM, MP4 or Ogg |
| 402 | OpenAI refused for billing reasons, with the reason of `provider-billing-alerts` |
| 403 | without the role `readDecks` |
| 413 | the body has more than 10 MB (10 × 1024 × 1024 bytes) |
| 502 "The speech could not be transcribed" | OpenAI refused, did not answer, or answered without a text |

- **The body is the file, not a form.** Reason: there is nothing to send besides it.
- **The format is recognised by the first bytes**: `1A 45 DF A3` for WebM, `ftyp` after four bytes for MP4, `OggS` for Ogg.
  Reasons: OpenAI is always told what the recording really is, a wrong content type cannot smuggle in anything else,
  and an empty body is refused by the same check. Saved WAV files are checked in the same way.
- **The address names no card**, because the text does not depend on one.

### Server

- **`card_tutor/speech.rs`** has the handler `transcribe` and its answer type; `card_tutor::routes` adds the route with
  `DefaultBodyLimit::max`. Reason: only the chat uses it.
- **`extract::Bytes`** is a new extractor in `extract.rs` for a raw body, written by hand because Axum's `Bytes` is no
  wrapper to derive from. `From<BytesRejection> for AppError` tells 413 from 400 as the one for JSON does.
- **`ai/transcription.rs`** has `Recording::read(bytes) -> Option<Recording>`, which recognises the format,
  `TRANSCRIPTION_MODEL` and `AiClient::transcribe(recording) -> Result<Option<String>, AiError>`. It sends
  `recording.webm`, `.mp4` or `.ogg` with the matching content type, the model, and `languages[]` = `hu`, and waits for at most
  one minute. Reason: what OpenAI's requests look like stays in `ai`.
- **`AiClient::post` is split** into building a request with the provider's key and getting the accepted JSON answer.
  `transcribe` uses both parts with a form in place of JSON. This needs reqwest's feature `multipart`. Reason: keys and
  billing refusals stay in one place.
- **`model_usage::log_transcription(conn, characters, time)`** shares with `log_audio` a private function that writes an
  audio call. Characters are counted as `chars` of the text before any trimming, 0 when there is none.
- **Transcribing and logging run in a task of their own**, as reading aloud does. Reason: a learner who closes the chat
  has still caused a call that is paid for.
- **A failure to log is only written to the server's log**, also when no database connection is free. Reason: the spec
  wants the text used all the same.

### Client: `client/src/card-tutor/`

- **`speech-recording.ts`** hides the browser's part behind one function:
  `startSpeechRecording(onRecorded: (recording: Blob) => void): Promise<{ stop: () => void; cancel: () => void }>`.
  - It takes the first of `audio/webm`, `audio/mp4` and `audio/ogg` that `MediaRecorder` supports, before it asks for the
    microphone, and then asks with `getUserMedia({ audio: true })`.
  - Whatever is missing or refused, it fails with "The microphone cannot be used". Reason: the learner is told the same.
  - `onRecorded` is called once, when the recorder has stopped, whoever stopped it. After `cancel` it is never called.
  - The microphone's tracks are stopped and the `AudioContext` closed in the same moment as the recorder.
- **When it ends**: every 50 ms an `AnalyserNode` gives the last 4,096 samples, whose root mean square is the level. A
  level above 0.02 is speech and notes the time. The recording stops when speech was noted more than 1.2 seconds ago, or
  15 seconds after it began. Reasons: the windows overlap at the usual 44.1 and 48 kHz, so no sound is missed; a timer
  also runs when the page is in the background, unlike animation frames. Times come from `performance.now()`.
- **`useSpeechRecording(onRecorded)`** in the same folder holds `"idle" | "opening" | "recording"`, starts and stops, reports a
  failure with `reportFailure`, and cancels when the chat closes, also when the microphone is allowed only afterwards.
  Reason: `CardChat` then knows nothing about microphones.
- **`api.ts`** gets `useTranscribe()`, a mutation that posts the recording and returns `{ text }`.
- **`CardChat.tsx`**:
  - The part of `send` that adds the exchange and asks becomes `ask(question)`. A typed question also empties the field; a
    spoken one leaves it alone.
  - `onRecorded` calls the transcribing mutation; its `onSuccess` trims the text and calls `ask` unless it is blank.
    Reason: the callback does not run once the chat is closed, which is all that closing needs.
  - `waiting` is true while either mutation is pending. It shows the one indicator and disables field, "Speak" and "Send".
  - "Send" is also disabled while the recording is opening or going on. Reason: Enter does not submit a form whose submit
    button is disabled, so nothing else is needed for it. "Speak" is `type="button"`.
  - While a recording is transcribed, the indicator is scrolled into view, as there is no new question to scroll to yet.
- **One button is "Speak" and "Stop recording"**, with a visible label and an icon: a microphone on `outline`, a stop sign on
  `destructive`. Reasons: the focus stays on it, and colour is not the only difference.
- **The focus** goes back to the field after a typed question only. "Speak" stays focusable while it is disabled and so
  keeps it after a spoken one. Reason: on a phone a focused field would open the keyboard that speaking avoids.
- **Layout**: on phones "Speak" and "Send" share a row below the field; from `sm` on all three are in one row.

### External services and how the tests stand in for them

- **OpenAI in `mock_ai/server.mjs`** gets `POST /openai/v1/audio/transcriptions`. Its form is read with Node's own
  `Response.formData()`, so the mock stays without dependencies. It records `model`, `languages[]` and of the file its name, content
  type and the format its first bytes tell, not the sound. `transcription` in `/control` sets the text; until then it
  refuses with 503. `/hold`, `/release` and refusals work with the name `gpt-transcribe`.
- **`ai.ts`** gets `answerTranscription(text)`, `transcriptionRequests()` and `transcribe(recording)`, which sends one as the app does.
  `prompts()` in the chat's tests looks at the requests for answers only.
- **The microphone is a device, so the tests stand in for it.** A new `test/microphone.ts` replaces, before the page
  loads, only what the browser gives to the app:
  - `getUserMedia` gives a real stream made with Web Audio, which follows a plan such as "silence 3 s, a tone at 10 percent
    2 s" from the moment the microphone is given. It can refuse with `NotAllowedError` or `NotFoundError` instead.
  - It notes when each microphone was given and released and when each recorder stopped, in seconds of the plan. Tests poll these
    notes, so they need no sleeps and do not depend on how fast the test runs.
  - `MediaRecorder.isTypeSupported` can be limited to one format. The tests' browser really records WebM and MP4. It cannot
    record Ogg, so for Ogg alone a small recorder stands in that gives bytes beginning with `OggS`.
- **`db.ts`** gets `whileCallsCannotBeLogged(type, action)`, which adds a check constraint against calls of that type and drops it in
  `finally`. Reason: the log then really fails for the transcription, while the answer is still logged.

## Scenario coverage

`ui` is `test/tests/card-tutor.ui.test.ts`, `api` is `test/tests/card-tutor.api.test.ts`.

| Scenario | Type | Test title |
| --- | --- | --- |
| A spoken question is transcribed and answered | ui | "answers a question spoken in WebM", "... in MP4" and "... in Ogg" |
| A spoken follow-up question | ui | "a spoken follow-up question comes with the conversation" |
| Recording is visible and leaves typed text alone | ui | "shows that it records and leaves typed text alone" |
| Silence after speech ends the recording | ui | "silence after speech ends the recording" |
| A recording lasts at most 15 seconds | ui | "a recording lasts at most 15 seconds" |
| The learner stops the recording | ui | "the learner stops the recording" |
| Faint noise is silence | ui | "faint noise does not keep a recording going" |
| Speaking Hungarian about a card of an English source | ui | "transcribes Hungarian for an English source" |
| Silence asks nothing | ui | "saying nothing asks nothing" |
| The microphone is refused or missing | ui | "tells that the microphone is refused", "... is missing" and "... cannot be recorded" |
| Speaking again after a failure | ui | "speaks again after a failed transcription" |
| Transcription is refused for billing reasons | ui | "tells of billing trouble with a transcription and raises the alert" |
| The billing alert of a transcription stays | ui | "the billing alert of a transcription stays after a reload" |
| A spoken question is two calls | ui | "logs a spoken question as two calls" |
| Silence and refusals in the log | ui | "logs an empty transcription but no refused one" |
| A transcription that cannot be logged | ui | "uses a transcription that cannot be logged" |
| Closing while recording | ui | "closing discards a recording" |
| Closing while the speech is transcribed | ui | "speech transcribed after closing asks nothing" |
| A spoken question is gone after closing | ui | "keeps neither the recording nor its text" |
| Transcribing requires permission to read decks | api | "refuses recordings of learners who may not read decks" (the server's own check) |
| A learner who may only read decks can speak | api | "transcribes for a learner who may only read decks" (the server's own check) |
| Unusable recordings are refused | api | "refuses unusable recordings" (the page never sends them) |
| One question at a time | ui | "takes one question at a time" (extended by "Speak") |
| Waiting for a spoken question | ui | "waits for a spoken question and its answer" |
| A long conversation on a phone | ui | "a long conversation scrolls inside the dialog on a phone" (extended by "Speak") |

- "closing discards a recording" plans sound for 5 seconds after Escape, waits until the plan is over, and then checks that nothing
  was sent or logged.
- "The microphone is no longer in use" is checked on the tracks the app was given: every one has ended.
- Tests that play 15 seconds or more call `test.slow()`.
- There are no unit tests. Reason: when a recording ends is two comparisons, which the tests above pin down with real sound.

## Risks / Trade-offs

- [The browser may raise a quiet microphone's volume by itself, and faint noise with it] → its usual processing stays on,
  because without it quiet speech could fall below the 2 percent; the 15 seconds and "Stop recording" end it in any case.
- [An `AudioContext` that the browser does not start measures only silence] → it is created in the click, and otherwise
  the recording still ends after 15 seconds and is transcribed.
- [Tests with real sound take real time, about a minute and a half in all] → accepted, as the suite runs in 8 shards.
- [A model may make up words for silence] → such a text is asked as any other; the learner sees it in the conversation.

## Open questions

- **While the browser asks for permission**: "Speak" and "Send" are unavailable and the field stays available. Reason: a
  recording then never begins while a question is being answered.
- **What "average level" means**: the root mean square, the usual measure of loudness, over about a tenth of a second.
- **An answer of OpenAI without a text**: logged with 0 characters, because it was answered, and reported as a failure.
- **Which of several formats is used**: the first supported one in the order WebM, MP4, Ogg.
- **The microphone is unplugged while recording**: the recorder stops by itself, and what was recorded is transcribed.
- **A failure that arrives after closing**: its notification is still shown, as for a typed question.
