# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Stored audio** is in `card_audio`: text, language, voice, model, `is_selected` and a WAV file per row. Only `server/src/cards/audio/` reads and writes it, and no route serves the sound yet.
- **The card being studied** comes from `GET /api/study/sessions/{id}/next-card`. `study/store.rs` reads it in one snapshot, and `study/mod.rs` turns it into the texts the page shows, with only the chosen example.
- **One showing of a card** is one mount of `StudyTurn` in `client/src/study/StudyPage.tsx`. A saved grading or skip resets the query of the next card, so the turn is unmounted even when the same card comes back. A failed one leaves it mounted.
- **Front audio** is served by `GET /api/front-audio`, which needs permission to create decks.
- **Playing** through Web Audio exists in `client/src/voices/useVoicePreview.ts`. `test/audio.ts` records what the browser plays there.

## Goals / Non-Goals

**Goals:** the server decides what each side reads and with which audio; the page only decides when. Whatever ends the showing of a card also silences it, without extra calls at each place.

**Non-Goals:** no control to replay or stop, no volume, no fetching ahead of the side shown, no change of how audio is made, chosen or previewed.

## Decisions

### Data model

- **No migration.** The change reads `card_audio`, `cards` and `audio_settings` as `schema.sql` defines them. Reason: everything needed is stored already.

### API

| Route | Access | Answer |
| --- | --- | --- |
| `GET /api/study/sessions/{id}/next-card` (extended) | `ReadDecks` | the card gets `audio: { front: [...], back: [...] }`, each entry `{ id, text }` in reading order |
| `GET /api/card-audio/{id}` (new) | `ReadDecks` | 200 with the bytes as `audio/wav`; 404 for an unknown id; 403 without permission |
| `GET /api/study/front-audio` (new) | `ReadDecks` | `{ isEnabled }` |

- **The card lists the audio of its sides, not the sound.** Reason: the card is shown without waiting, and each sound can be slow or fail by itself.
- **Only texts that have audio are listed.** Reason: "no audio" is then an empty list and never an error.
- **`text` is part of an entry.** Reason: whether a side was read last is decided by its texts.
- **The sound has a path of its own, like `/api/images/{id}`.** Reason: an audio never changes under its id, so the page can keep it.
- **`/api/study/front-audio` is separate from `/api/front-audio`.** Reason: the latter must stay refused to a learner who may only read decks. The choice is not part of the card either, because a slow or failed choice must not hold up the card.

### Server: what a side reads

- **`study/spoken.rs`** is a pure module: `spoken(content: &CardContent, audio: &[ChosenAudio]) -> SpokenSides`. Reason: the rules per card type are in one place and can be unit tested as a table.

  | Card | Front | Back |
  | --- | --- | --- |
  | Vocabulary | Hungarian translation, then the chosen example's Hungarian sentence | word, then the chosen example's German sentence |
  | Sentence | Hungarian translation of the chosen sentence | chosen German sentence |
  | Grammar | none | chosen German sentence with the words of its gaps in place |
  | Simple | none | none |

  A blank text counts as missing. Without its word or translation, a side of a vocabulary card is empty even when its sentence has audio.
- **It is not built on `texts::needed`.** Reason: that function says what audio to make. It takes the first sentence of a sentence or grammar card, chosen or not, while studying reads the chosen one.
- **`without_gaps` becomes visible to `study`**, as `blank_gaps` is. Reason: the text must equal the one the audio was made for.
- **Matching audio to a text**: among the card's chosen audio with exactly this text, the one in the side's language, else the other. Of several in the same language the newest counts. The voice is not looked up. Reason: disabled and deleted voices must stay audible.
- **`cards::audio` offers `chosen_for(conn, card_id)`**, returning id, text and language of the chosen audio, newest first, without the sound. `study/store.rs` calls it in the transaction of `next_card`. Reason: the table stays behind one module, and card and audio are of the same moment.
- **The route for the sound is in `cards/audio/`, and the one for the choice in `front_audio/`**, reusing its answer type. Reason: each module owns its data.

### Client

- **`lib/sound.ts`** takes over from `useVoicePreview` what both need: `useAudioOutput()`, which returns a function giving the page's one `AudioContext`, created and resumed on demand and closed on unmount, and `playSound(context, sound, signal)`. Reason: the same rules for phones and for silencing at once, now with a second user.
- **`StudyPage` owns the output and calls it in the clicks** on "Start study session", "Continue study session" and "Continue to study". Reason: phones allow sound only after a click that asked for it, and the first card appears later than that click.
- **`study/card-reading.ts` has the hook `useCardReading({ audio, revealed, frontAudio, output })`**, called once in `StudyTurn`. It holds the current reading (its texts and an `AbortController`) in a ref and follows this order whenever the side shown changes:
  1. A front that is off, not yet known to be on, or without audio changes nothing.
  2. A side with the texts of the last reading changes nothing, so it goes on or stays silent.
  3. A back without audio aborts the current reading, and forgets it if it was cut off.
  4. Otherwise the current reading is aborted and the side shown is read.

  Unmounting aborts it and forgets the last reading. Reason: grading, skipping, leaving and switching all unmount the turn, and a failed grading does not, so no caller has to silence anything.
- **A reading fetches all texts of the side at the same time and plays them in order**, waiting for each. A text that fails to load or decode is passed over. Reason: a slow word delays its sentence but never changes the order.
- **Sounds are fetched with `queryClient.fetchQuery`**, key `["card-audio", id]`, `staleTime: Infinity`, as a `Blob`. Reason: the app's query client already retries and reports failures, and a side turned back to is not fetched again. It is a `Blob` because decoding an `ArrayBuffer` takes its bytes away.
- **A sound that cannot be decoded is ignored where it is decoded**, outside the query. Reason: the specs want no message for it.
- **`useStudyFrontAudio()` in `voices/front-audio.ts`** is used in `StudySession`. It asks once per mount (`staleTime: Infinity`, `gcTime: 0`, no refetch on focus or reconnect) under its own key. Reason: a change applies to the next session started or continued, and not in the middle of one. While loading or failed it is `undefined`, which the hook treats as off; a failure is reported by the query client.
- **Nothing is done for the Pomodoro.** Reason: it only re-renders the page, and the hook reacts only to the side, the card's audio and the choice.

### External services and how the test pod mocks them

None are used, so `mock_ai` does not change. Slow and failed answers of our own routes are arranged with `page.route`, as in the existing tests. Test helpers:

- **`listen` in `test/audio.ts` also recognises `/api/card-audio/{id}`** and looks up the text, language and voice of that id in the database. It still tells sounds apart by their bytes.
- **`wav` takes a pitch**, and a helper `createSpokenAudio(cardId, texts)` gives each text its own. Reason: equal bytes could not be told apart. Long sounds are used where a test interrupts them.
- **`expectHeard`** moves from `voice-preview.ui.test.ts` to `test/audio.ts`.
- **"Nothing is heard" is checked against the next thing that is heard**: a wrong sound would be listed before it. Where nothing follows, the test first waits for the state that would have started the sound, such as the revealed answer.

## Scenario coverage

`ui` is the new file `test/tests/card-reading.ui.test.ts`, `api` is `test/tests/card-audio.api.test.ts`. All are e2e tests against the pod.

| Scenario | Test |
| --- | --- |
| Both sides of a vocabulary card are heard | `ui`: "reads both sides of a vocabulary card" |
| Revealing with a key | `ui`: "reads the back when revealed with a key" |
| The preview of new cards is silent | `ui`: "the preview of new cards is silent" |
| Only the chosen example is read | `ui`: "reads only the chosen example" |
| A card without a Hungarian translation | `ui`: "the front is silent without a Hungarian translation" |
| Both sides of a sentence card are heard | `ui`: "reads both sides of a sentence card" |
| A sentence that is not chosen is not read | `ui`: "does not read a sentence that is not chosen" |
| A grammar card is heard only after the reveal | `ui`: "reads a grammar card only after the reveal" |
| Studying a simple card | `ui`: "simple cards are silent" |
| The sentence waits for the word | `ui`: "the sentence waits for the word" |
| Only the chosen voice is heard | `ui`: "plays only the chosen audio, also of a disabled voice" |
| The same text in both languages | `ui`: "plays the audio in the language of the side" |
| Audio of the other language stands in | `ui`: "audio of the other language stands in" |
| Revealing silences the front | `ui`: "turning a card over silences the other side" |
| Hiding the answer of a grammar card | `ui`: "hiding the answer of a grammar card does not interrupt it" |
| Front and back are the same | `ui`: "does not repeat a text that is on both sides" |
| Revealing a grammar card a second time | `ui`: "does not read a grammar card twice" |
| The same card comes back | `ui`: "reads a card afresh when it comes back" |
| Grading while the card is read | `ui`: "moving on silences the card: <Correct or Skip Card>", one test per way |
| The last card is graded | `ui`: "nothing is heard after the last card" |
| Saving the grade fails | `ui`: "reads on when saving the grade fails" |
| Going home while the card is read | `ui`: "going home silences the card" |
| Switching to another source while the card is read | `ui`: "switching to another source silences the card" |
| Only the German side is heard | `ui`: "reads only the back while front audio is off" |
| The front of a sentence card | `ui`: "the front of a sentence card is silent while front audio is off" |
| Turning front audio on between sessions | `ui`: "front audio turned on applies to the session continued" |
| The choice takes a while to load | `ui`: "reads the front once the front audio choice has loaded" |
| The choice cannot be loaded | `ui`: "the front stays silent when the front audio choice cannot be loaded" |
| A vocabulary card without audio | `ui`: "studies a vocabulary card without audio" |
| A sentence card without audio | `ui`: "studies a sentence card without audio" |
| Only the word has audio | `ui`: "leaves out texts without audio" |
| Slow audio is read once it is there | `ui`: "reads slow audio in order once it is there" |
| The card is revealed before its audio is there | `ui`: "does not read a side that is gone" |
| One audio cannot be fetched | `ui`: "leaves out audio that cannot be fetched" |
| One audio cannot be played | `ui`: "leaves out audio that cannot be played" |
| Timer reset preserves the card's audio and the revealed answer | `ui`: "resetting the Pomodoro does not interrupt the card" |
| Pausing and resuming while a card is read | `ui`: "pausing and resuming the Pomodoro does not interrupt the card" |
| A learner who may only read decks hears cards | `ui`: "permission to read decks is enough to hear cards" |
| Hearing cards requires permission to read decks | `api`: "refuses a card's audio without permission to read decks" |

- **Unit tests** (`cargo test`) cover `study/spoken.rs`: blank and missing texts, no chosen example, gaps, and the choice between several audios. The client gets none: its order of steps is wiring that the tests above exercise.

## Risks / Trade-offs

- [Without fetching ahead, the back starts a moment after the reveal] → each sound is a few hundred kilobytes at most and is kept once fetched. Fetching ahead can be added if the delay is measured to matter.
- [A phone may still suspend the sound, for example after a call] → each reading resumes the output first, and a reveal is itself a tap.
- [The choice is asked for again at every session, so the first front waits for it] → it is one small request sent together with the one for the card.

## Open questions

- **A text on both sides with an audio of its own in each language and no sentences**: it is not read again on the back, because the specs compare texts. The German audio is then not heard. Noted in the pull request, as the owner may want it otherwise.
- **A word that is also its card's sentence**, such as "Hallo!": it is read as word and as sentence, so twice, as "What is read of a vocabulary card" says.
- **A back without any audio**: revealing silences the front, as turning over does. Hiding the answer then reads a front that was cut off from its beginning, and stays silent when the front had been read to its end.
- **A text that failed**: its side still counts as read. It is asked for again when its side is next read.
- **Front audio changed while its saving is still under way**: a session started in that moment may still follow the earlier choice. The next one follows the new one.
- **Asking AI, flagging and other windows**: none of them silences the card. Opening Edit Card leaves the study page and does.
