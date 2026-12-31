# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Stored audio** is in `card_audio`, one row per sound with text, language, voice, model, `is_selected` and the WAV file. Only `server/src/cards/audio/` reads and writes it. `texts::needed(type, data, front_audio)` tells which texts of a card are read, in which language and in which order.
- **The learner's voices** are in `voice_configurations`. Their names come from ElevenLabs and the list of Gemini voices, in `server/src/voices/`. `POST /api/voices/{id}/speech` has a voice read a text and logs the call.
- **One showing of a card** is one mount of `StudyTurn` in `client/src/study/StudyPage.tsx`. Resetting the query of the next card ends it, even when the same card comes back.
- **Playing**: `useAudioOutput` and `playSound` in `lib/sound.ts`, `useCardReading` for the card being studied, and `useVoicePreview`, which has one voice at a time read texts on the Voices page.
- **Dialogs over the study page**: `CardChat` shows the pattern, which includes switching the study keys off.

## Goals / Non-Goals

**Goals:** the server decides which voices are offered, which texts they read and which are selected. What was only tried stays in the open dialog, so closing it needs no cleaning up.

**Non-Goals:** no change of how audio is made or logged, of the voices' turns when audio is generated for many cards, or of the Voices page as the learner sees it.

## Decisions

### Data model

- **No migration.** The change reads and writes `card_audio` and reads `cards` and `voice_configurations` as `schema.sql` defines them. Reason: a choice is nothing but the audio chosen for each text.

### API

| Route | Access | Answer |
| --- | --- | --- |
| `GET /api/card/voices?sourceId&id` (new) | `CreateDeck` | 200 with the voices per language, see below; 404 for an unknown card; 503 or 402 when ElevenLabs does not list its voices, as for `GET /api/voices` |
| `PUT /api/card/voices?sourceId&id` (new) | `CreateDeck` | 204; 400 for two voices of one language or audio that is no WAV file; 409 with the reason when the card or a voice is gone or changed |
| `GET /api/study/sessions/{id}/next-card` (extended) | `ReadDecks` | the card gets `hasSpokenText` |

- **`GET` answers a list of languages**, Hungarian before German, without those that have no text or no voice:

  ```json
  [{ "language": "de",
     "texts": [{ "text": "Haus", "context": "Das Haus ist groß." }],
     "voices": [{ "id": 2, "name": "Voice B", "model": "eleven_v3", "isSelected": false,
                  "audio": [{ "id": "<uuid>", "text": "Haus" }] }] }]
  ```

  Reason: one request with everything the dialog shows, so it is loading, failed or complete as a whole. `GET /api/voices` is not extended, as it knows no card and gives the label of a model instead of its identifier.
- **`PUT` takes `{ "voiceIds": [2], "audio": [{ "voiceId": 2, "text": "Haus", "data": "<Base64>" }] }`**: at most one voice per language, and what the voices read in the dialog. It has the body limit of `POST /api/card/audio` and reuses its `Recording`. Reason: saving is one transaction, and the server keeps no audio that was only tried.
- **An empty `voiceIds` changes nothing and answers 204.** Reason: "Save" then always does the same.
- **`hasSpokenText`** is whether `texts::needed` finds any text with front audio on. Reason: the menu offers the dialog only for cards with a text to read, and that rule stays on the server.

### Server

- **`cards/audio/voice_selection.rs`** holds both handlers and the pure function that builds the answer of `GET` from the card's texts, its audio (without the sound) and the usable voices. Queries are added to `cards/audio/store.rs`. Reason: the table stays behind one module.
- **The texts are `needed(type, data, true)`**, those of a language in their order. Reason: this is the list the specs name, whatever front audio is set to.
- **Audio counts as a voice's own** when voice, model, language and text are all equal. Of several, a chosen one goes before others, then the newest. `isSelected` is true when any of the voice's own audio of these texts is chosen. Reason: the same voice can be added with two models and for both languages.
- **`voices` offers the voices that may be used** (enabled and with a gender) and the name of a stored voice in the catalogue, which `Voice::new` then uses too. Reason: both rules exist once. The connection is returned before ElevenLabs is asked, as in `voices::list`.
- **Saving is one transaction** that locks the card and then, per chosen voice:
  1. refuses with 409 when the voice is gone or may no longer be used, or when the card has no text in its language;
  2. takes, for each text, the voice's own audio, else the recording sent for it, else refuses with 409 "The card was changed meanwhile";
  3. marks the audio kept as chosen, inserts the recordings as chosen, and deletes all other audio of the card in this language.

  Recordings that are not needed are dropped. Nothing is written to `cards`. Reason: the card is read by the chosen voice completely or not changed at all.

### Client

- **`client/src/card-voices/`** is the new feature folder: `api.ts` (types and `useCardVoices`), `useVoiceSelection.ts` (state) and `VoiceSelectionDialog.tsx`.
- **`useCardVoices`** asks once per opening: `gcTime: 0`, `staleTime: Infinity`, no refetch on focus or reconnect. It sorts the voices of a language by name with `Intl.Collator("de")`; equal names stay in the order the voices were added. Reason: the choice must not change under the learner, and the browser knows alphabetical order.
- **`StudyTurn` opens the dialog and owns the saving.** `useSaveCardVoices` is in `study/api.ts` next to `useSkipCard`. "Save" closes the dialog and starts it; while it runs the turn is `busy`. Success resets the query of the next card, which starts the card anew; failure leaves the turn as it is. Reason: this is how skipping works, and the dialog is gone before saving ends.
- **The study keys are off while the dialog is open**, as for the chat.
- **`voices/useMadeSpeech.ts`** takes over from `useVoicePreview` how audio is made: `make(voiceId, texts)` returns the WAV files, asks for every text once per mount, also when it is still being made, forgets failed ones, and reports one failure per call, a billing refusal first. It also tells which voices have audio being made. Reason: the dialog needs the same rules to hear and to choose, and the files to save. The cache now holds the files and not the decoded sounds, and texts can have a `context`.
- **`useVoicePreview` keeps the course of playing** and gets the output and, at `start`, a function that loads the files. Reason: one voice at a time, silence at once and nothing after leaving are the same on both pages. The Voices page behaves as before, which `voice-preview.ui.test.ts` checks unchanged.
- **Hearing a voice** loads the audio the card has through the query `["card-audio", id]` that `useCardReading` uses, moved to `cards/card-audio.ts`, and makes the rest. The first click on a voice also silences the card if it is still being read: `useCardReading` returns `silence`. Reason: only the voice clicked last may be heard. The dialog uses the page's audio output.
- **`useVoiceSelection` keeps, per language, the chosen voice and the awaited one.** Choosing a voice whose audio is complete makes it the chosen one. Otherwise it becomes the awaited one, in place of any other, and is chosen when its audio is ready, but only if it is still awaited. A failure ends the waiting. "Save" is unavailable while any language has an awaited voice. Reason: the last choice wins and saving waits, without comparing times.
- **The files made** are kept by voice in the state of the same hook. They decide between "Click to play" and "Click to preview" and are what is sent for the chosen voices.
- **A language is sent only when its chosen voice is not the only one that was selected on opening.** Reason: going back to the first voice is no change, so its audio stays untouched.
- **Markup**: a heading and a list per language. A list item has two buttons side by side, since a button cannot hold another: the voice, named "Voice: …" and described by its model and state, and the choice, named by its hint "Selected" or "Select this voice" and described by the voice's name. Hints are tooltips, which must not keep Escape from closing the dialog.
- **Layout**: the dialog is a column no higher than the screen, in which only the lists scroll and long names wrap. It has no "Close" icon, as "Cancel" is there.
- **Texts of our own**: "Making audio…" and "Playing" while a voice is being made or heard, and the placeholder is a status named "Loading voices".

### External services and how the test pod mocks them

ElevenLabs and Gemini are used as before and `mock_ai` does not change. `answerSpeech`, `holdSpeech`, `refuseSpeech`, `refuseWork`, `failVoices` and `offerVoices` of `test/ai.ts` arrange every case. Slow loading and the failed saving are arranged with `page.route` on our own route, by method. `listen` in `test/audio.ts` already recognises both a voice's reading and a card's audio. A stored sound has the same bytes as the reading it was made from, so after saving `listen` names both by the stored audio; tests compare text and voice accordingly.

## Scenario coverage

`ui` is the new file `test/tests/voice-selection.ui.test.ts`, `api` is `test/tests/card-audio.api.test.ts`. All are e2e tests against the pod.

| Scenario | Test |
| --- | --- |
| Opening the dialog | `ui`: "opens from the card actions" |
| Simple cards have no voice to choose | `ui`: "a simple card has no voice to choose" |
| Only enabled voices are offered | `ui`: "offers only enabled voices, grouped by language" |
| Order, and voices without a gender | `ui`: "orders voices by name and leaves out those without a gender" |
| A grammar card is read only in German | `ui`: "offers only German voices for a grammar card" |
| The model of each voice | `ui`: "shows the model of each voice" |
| Voices without a display name and with audio | `ui`: "names voices without a display name and tells which have audio" |
| The learner has no voices | `ui`: "lists nothing without voices" |
| Placeholders while loading | `ui`: "placeholders stand in while the voices load" |
| ElevenLabs cannot be reached while choosing a voice | `ui`: "tells that the voices cannot be loaded and tries again" |
| Hearing a voice that has not read the card | `ui`: "a voice that has not read the card is heard" |
| Hearing the voice the card already has | `ui`: "the card's own voice is heard without an AI call" |
| The gap of a grammar card is read without brackets | `ui`: "reads a grammar card without brackets" |
| Waiting, hearing and stopping | `ui`: "waits for all texts and stops at once" |
| Another voice takes over | `ui`: "another voice takes over" |
| Closing the dialog silences the voice | `ui`: "closing silences the voice", which also closes while audio is being made |
| Choosing another German voice | `ui`: "choosing a voice leaves the other language" |
| The same voice with two models | `ui`: "marks the voice with the model that read the card" |
| Word and sentence are read by different voices | `ui`: "marks every voice that reads the card" |
| Audio is made for the chosen voice | `ui`: "makes the audio of the chosen voice without playing it" |
| The voice chosen last wins | `ui`: "the voice chosen last wins" |
| The provider refuses the chosen voice | `ui`: "a refused voice is not chosen" |
| The chosen voice is refused for billing reasons | `ui`: "names billing as the reason" |
| Saving another German voice | `ui`: "saving replaces the voice of one language of this card" |
| Choosing a voice for a card without audio | `ui`: "chooses a voice for a card without audio" |
| The noted speaker does not limit the choice | `ui`: "the noted speaker does not limit the choice" |
| Cancelling keeps the card's voice | `ui`: "closing without saving keeps the voice: <Cancel, Escape or click outside>", one test per way |
| Saving after only listening | `ui`: "saving after only listening changes nothing: <haus or hund>", one test per card |
| The new voice is heard at once | `ui`: "the card starts anew with the chosen voice" |
| Saving fails | `ui`: "keeps the voice when saving fails" |
| Pressing study keys in the dialog | `ui`: "study keys do nothing in the dialog" |
| Many voices on a phone | `ui`: "many voices scroll inside the dialog on a phone" |
| Choosing a voice requires permission to create decks | `api`: "refuses to choose a card's voice without permission to create decks" |
| Ask AI is offered for a revealed card (`card-tutor`) | `card-tutor.ui.test.ts`: "offers Ask AI before Edit Card", with the new order |
| The chat starts empty (`card-tutor`, unchanged) | `card-tutor.ui.test.ts`: "the chat starts empty and asks no model", unchanged |

- **Beyond the scenarios**, `api` gets "refuses a voice that no longer fits the card" for the reasons of 409 and for two voices of one language, which no page sends.
- **Unit tests** (`cargo test`): a table for the pure function of `voice_selection.rs`, for what the scenarios leave out: the same text in both languages, one voice in both languages, several audios of a text and audio that is not chosen.

## Risks / Trade-offs

- [A voice's names need ElevenLabs, so the dialog fails without it even for Gemini voices] → required by the specs, and the same as on the Voices page.
- [Saving sends the audio back that the server has just made] → a card has at most two texts per language, far below the body limit. Keeping tried audio on the server would need cleaning up.
- [Moving parts of `useVoicePreview` could change the Voices page] → its tests stay as they are and run in the same step.

## Open questions

- **A sentence or grammar card with several sentences**: studying reads the chosen sentence, but the texts the specs name are those of the first. The dialog follows the specs, so saving also deletes German audio of a chosen sentence that is not the first. Noted in the pull request.
- **A word that is also its card's sentence**, such as "Hallo!", is read once in the dialog, as it needs only one audio.
- **"Save" without another voice chosen** also shows the card anew with its answer hidden, as "The card after saving its voices" does not tell the cases apart.
- **Choosing another voice and then the first one again** counts as no other voice chosen. Audio made meanwhile for a text the first voice had not read is then not kept.
- **Clicking a voice whose audio is being made because it was chosen**: it is heard once the audio is ready, without another call.
- **A failure after the dialog was closed** is still reported, as the learner asked for the audio.
- **A learner who may only read decks** sees "Voice Selection" like the other actions; the dialog then shows that the voices cannot be loaded.
