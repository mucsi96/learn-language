# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Reading aloud.** `POST /api/voices/{id}/speech` has one of the learner's voices read one text. It logs the
  call, removes the silence and answers a WAV file, or 502 "Audio generation failed". It runs in a task of its
  own, so a call is logged even when the learner leaves. `makeSpeech` in `client/src/voices/api.ts` calls it.
- **Voices.** `GET /api/voices` lists the learner's voices in the order of the Voices page, with language,
  gender and whether they are enabled. It fails when ElevenLabs cannot be reached.
- **Cards** keep their content as JSON in `cards.data` and their readiness in a column. A vocabulary card's
  texts are `word`, `translation.hu`, and `de` and `translation.hu` of the example with `isSelected`.
- **Cards In Review page**: `CardsInReviewPage.tsx` with a row that stays at the top and holds the heading and
  the counter. Scrolling past a card saves or approves it.
- **Progress dialog**: `CompletionDialog.tsx` shows marks with hints, counts and "Close" for drafts.
- **Test pod**: `mock-ai` stands in for ElevenLabs, can refuse texts and can hold back a voice.

No audio is stored anywhere yet, and `schema.sql` has no table for it.

## Goals / Non-Goals

**Goals:** which texts of a card need audio is decided in one place, on the server, for counting and saving.

**Non-Goals:** no round-robin of voices and no sentence or grammar cards (F60), no joining of today's session
(F61), no playing or serving of stored audio (F74), no choice between several audios of a text (F75), no
configurable limits (F76), no deletion by the learner (F77).

## Decisions

### Who does what

- **The browser runs the work: it has each text read, then saves the card with all its new audio in one
  request.** Reasons: the speech route, its log and its failures exist; the limit of three, the order of the
  cards and both counts are then one queue in one place; leaving the page ends the work by itself; and a card
  that fails leaves nothing behind on the server. Alternatives:
  - *The server makes a card's audio in one request, as for drafts*: rejected, as the limit and the order span
    cards, so requests would have to wait for each other on the server.
  - *The server stores each text's audio as it is read*: rejected, as audio of failed and abandoned cards
    would stay behind.
- The cost is that audio travels to the browser and back, about 48 KB per second of sound. Accepted for one
  learner and a few seconds per text.

### Data model

New table `card_audio`, added to the `db` skill's `schema.sql` in the step that creates it, as that skill asks
for something new:

```sql
CREATE TABLE card_audio (
    id uuid NOT NULL,
    card_id character varying(255) NOT NULL,
    text text NOT NULL,
    language character varying(10) NOT NULL,
    voice_id character varying(255) NOT NULL,
    model character varying(255) NOT NULL,
    is_selected boolean DEFAULT false NOT NULL,
    data bytea NOT NULL,
    created_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT card_audio_pkey PRIMARY KEY (id)
);

CREATE INDEX card_audio_card_idx ON card_audio USING btree (card_id);

ALTER TABLE card_audio ADD CONSTRAINT card_audio_card_fkey FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE;
```

- **A table and not a key in `cards.data`.** Reasons: whether audio exists is asked for all cards at once
  without reading any sound, edits of the content cannot lose it, and it goes with its card.
- `voice_id` and `model` are the provider's names, copied from the voice. Reason: deleting a voice must not
  take away what is remembered about audio it made.
- `is_selected` marks the audio chosen for its text. Audio made by this change is always chosen.
- `data` is the WAV file as the speech route answers it, so no content type is stored.
- The migration `create_card_audio` has only `up.sql`, with `IF NOT EXISTS` and the foreign key inline;
  `schema.rs` is regenerated. No other table changes.

### API

Each route takes `CreateDeck` first.

| Route | Request | Answer |
| --- | --- | --- |
| `GET /api/cards/missing-audio` | | 200, the cards below, earliest due first, then by identifier; 403 |
| `POST /api/voices/{id}/speech` | `{ "text": "umfahren", "context": "Er hat das Schild umgefahren." }`; `context` is optional | as before |
| `POST /api/card/audio?sourceId=&id=` | `{ "audio": [{ "voiceId": 3, "text": "Haus", "data": "<Base64 WAV>" }] }` | 204; 400 for unreadable audio; 403; 409 with the reason; 413 over 32 MB |

```json
[{
  "id": "haus-haz", "sourceId": "goethe-a1", "word": "Haus",
  "languages": ["de", "hu"],
  "missing": [{ "text": "ház", "language": "hu", "context": "A ház nagy." }]
}]
```

- `languages` are those of every text needing audio, also of texts that have it. Reason: the learner needs a
  voice for each of them.
- `word` is the German word, or the card's identifier without one. Reason: a mark needs a name.
- `context` is `null` for sentences and without a chosen example's sentence in that language.
- `voiceId` is the stored voice's identifier; the server takes language, voice and model from it. Reason: the
  client cannot make the product remember a voice that does not exist.
- **Base64 in JSON** instead of a multipart form. Reason: `extract::Json` and the `base64` crate are there,
  and one format for bodies is simpler. Axum's limit of 2 MB is raised to 32 MB for this route only: two
  spoken sentences of a minute each are about 8 MB in Base64.

### Server: `server/src/cards/audio/`

- **`texts.rs`, pure**, with unit tests:
  - `needed(data) -> Vec<CardText>`, `CardText { text, language, context }`: the up to four texts in the order
    German word, Hungarian translation, German sentence, Hungarian sentence. It reads the JSON by key, as
    `completion/draft.rs` does, so a card without a word does not break the list. A text that is absent,
    `null` or blank is left out, and so is one that repeats an earlier text in the same language. The helper
    `given` moves from `draft.rs` to `cards/mod.rs`, so both use it.
  - `missing(needed, existing_texts) -> Vec<CardText>`: those whose exact text no audio reads, in any
    language. A text missing in both languages stays twice, once per language.
- **`store.rs`**:
  - `candidates` loads identifier, source and content of vocabulary cards that are `REVIEWED` or `READY`,
    ordered by `due` and identifier, and the texts of their audio in a second query, never the sound.
  - `complete(conn, source_id, id, audio, now)` is one transaction. It locks the card, works out `missing`
    again, stores the audio sent for exactly those texts and languages, deletes the card's audio that reads
    none of `needed`, and sets the readiness to `READY`. No other column is touched.
- **What `complete` refuses**, writing nothing, as `Conflict`:
  - "The card no longer exists";
  - "The card is no longer reviewed or ready", for a card moved back to draft or marked as known meanwhile;
  - "The card was changed meanwhile", when a text still misses audio after storing what was sent;
  - "The voice no longer exists".
- Audio sent for a text that has got its audio meanwhile, for example from another tab, is dropped. Reason:
  existing audio is kept.
- **`mod.rs`**: the two handlers. The request's audio is a type read with `try_from`: valid Base64 that begins
  as a WAV file. Reason: what is stored is later played as one.
- `voices` makes its lookup of a stored voice and `Language::parse` visible in the crate.

### Server: context for pronunciation

- `SpeechRequest` gets an optional `context`, where a blank one counts as none, and `AiClient::speak` passes it
  on.
- `VoiceModel` gets `takes_context`, true for `eleven_v4` and `eleven_turbo_v2_5`, not sent to the client.
  Reason: what a model can do is known where models are described, so the browser always sends the context.
- ElevenLabs gets it as `previous_text`, which its documentation describes as influencing the speech without
  being read. It does not support this for `eleven_v3`. Gemini's request does not change.
- The logged characters stay those of `text` alone.

### Client: making the audio

- **`useCardsMissingAudio()`** in the new `client/src/cards/card-audio.ts`: a query with
  `staleTime: Infinity` and `gcTime: 0`, as `useCardsInReview`. Its cards are `undefined` while it fetches,
  also again, and after a failure, so no outdated number is shown. The shared `QueryCache` reports failures.
- **`voiceFor(voices, language)`**: the first voice for the language that is enabled and has a gender. The
  order is that of `GET /api/voices`.
- **`useAudioMaking()`** in the new `client/src/cards/audio-making.ts` returns
  `{ progress, start(cards), close() }`. `progress` is `null` or `{ total, cards, finished }`, each card being
  `waiting`, `working` (step, texts being read, texts not started), `completed` or `failed` (reason). The
  numbers under "Audio API" are sums over the cards that are working.
  1. `start` shows every card as waiting and loads the voices with `fetchQuery`, always anew.
  2. When that fails, or a language of the cards has no voice, it takes the marks away, shows the message and
     is finished.
  3. Otherwise three workers take texts from one list, card by card. A card is in progress from its first
     text on. Reason: this alone gives the limit, the order and the waiting rule.
  4. When a text fails, the card's texts not yet started are skipped, as they would only cost money. The card
     fails once those being read have ended.
  5. A card whose texts are all read is saved at once, outside the three workers, as saving reads nothing.
  6. When all cards are finished it shows the messages and counts the missing audio again.
- **Requests are mutations**, one per text and one per save. Reason: rate-limited requests are retried as
  everywhere. Any failure of reading becomes the reason "Audio generation failed"; a failed save keeps its own.
- **Leaving** aborts the open requests, starts no more and shows no message. `makeSpeech` gets an optional
  context and signal.
- **Refreshing.** When the work ends, also by leaving, the lists of the cards' sources, `["sources"]` and
  `["study"]` are invalidated and the cached cards of these sources are forgotten. `["cards-in-review"]` is not
  touched, because reloading it would drop the learner's changes.

### Client: the page and the dialog

- **The button** is a `Button` that reads "Generate audio for N cards" and has the `aria-label` "Generate audio
  for cards". It is there when cards are counted and `progress` is `null`.
- **Layout.** From `sm` on, heading, button and counter share the row that stays at the top. On a phone all
  three do not fit one line, so the heading scrolls away and the row below it stays, with the button on the
  left and the counter on the right. The row is always there, 3.5rem high, with or without content. Reasons:
  the scroll margins of the fields stay right, and a button that appears later moves no card. A card moved out
  of view would be saved or approved.
- **`client/src/cards/progress-dialog.tsx`** gets the parts of `CompletionDialog.tsx` that both dialogs need:
  the dialog that cannot be closed before it is finished, scrolls inside and has a footer; the list of marks
  with count, looks and hints; and the line of running and waiting calls. Reason: how a mark tells its state
  has to stay the same in both. `CompletionDialog` keeps its texts, its failures and its link.
- **`client/src/cards/AudioDialog.tsx`**: title "Creating Audio", the heading "Audio" with "1 / 2" and the
  marks, the heading "Audio API" with "n active" and "n waiting", and "Close". Hints are
  "<word>: <step>"; a text is cut after 30 characters, counted as code points.
- Messages use `toast.success` and `toast.error` with `notice`, as elsewhere.

### Test pod and test helpers

- **`mock-ai`**: `/hold` and `/release` also apply to speech by the text to read. Reason: scenarios hold back
  one text of a voice. `holdSpeech` and `releaseSpeech` in `test/ai.ts` take a voice or a text.
- **`test/db.ts`**: `createCardAudio({ cardId, text, language, … })` and `cardAudio(cardId)`, which returns
  text, language, voice, model, whether it is chosen, and the sound.
- **`test/audio.ts`**: `wav(seconds)` for stored audio, and `playableSeconds(page, sound)`, which has the
  browser decode a sound. Reason: "playable" is what a browser says it is.
- What ElevenLabs was asked, with `previous_text`, is read with `aiRequests()`, which exists.
- Slow and failing saves and counts are arranged with `page.route`, slow and refused readings with the mock.

## Scenario coverage

`audio` is the new `test/tests/card-audio.ui.test.ts`, `audio api` the new `test/tests/card-audio.api.test.ts`.
All but the last are `ui` tests. What no page shows is read with `getCard`, `cardAudio`, `rememberedUsage` and
`aiRequests`.

| Scenario | Test |
| --- | --- |
| Only the chosen example is read | `audio`: "reads only the chosen example" |
| Missing and blank texts need no audio | `audio`: "missing and blank texts need no audio" |
| A changed text needs new audio | `audio`: "a changed text needs new audio" |
| Audio of the same text in the other language counts | `audio`: "audio of the same text in the other language counts" |
| Simple cards need no audio | `audio`: "simple cards need no audio" |
| The button appears when cards miss audio | `audio`: "offers to generate audio when cards miss it" |
| No button when all cards have audio | `audio`: "offers nothing when all cards have audio" |
| Only cards that miss audio are counted | `audio`: "counts only cards that miss audio" |
| Reviewed and ready cards of all sources are counted | `audio`: "counts reviewed and ready cards of all sources" |
| Drafts are left out | `audio`: "leaves out drafts" |
| Known cards are left out | `audio`: "leaves out known cards" |
| Cards waiting in review are left out | `audio`: "leaves out cards waiting in review" |
| A card just approved is counted when the page is opened again | `audio`: "counts a card just approved when the page is opened again" |
| Counting fails | `audio`: "reports that counting failed and keeps the page" |
| All four texts of a card get audio | `audio`: "all four texts of a card get audio" |
| Only the missing audio is made | `audio`: "makes only the missing audio" |
| The same text in both languages without audio | `audio`: "reads the same text in both languages" |
| Disabled voices and voices without a gender are passed over | `audio`: "passes over disabled voices and voices without a gender" |
| The sentence is given as context | `audio`: "gives the sentence as context for a word" |
| A word without a chosen example | `audio`: "reads a word without a chosen example without context" |
| Voice and model are remembered | `audio`: "remembers the voice and the model" |
| A reviewed card becomes ready | `audio`: "a reviewed card becomes ready" |
| A ready card keeps its progress | `audio`: "a ready card keeps its progress" |
| Another example was chosen | `audio`: "deletes audio the card no longer needs" |
| The dialog opens | `audio`: "opens the progress dialog" |
| Every card shows its own progress | `audio`: "shows the progress of every card" |
| Steps of a card | `audio`: "names the steps of a card" |
| A long text is cut | `audio`: "cuts a long text in the hint" |
| Running and waiting texts are counted | `audio`: "counts running and waiting texts" |
| The dialog stays until all cards are finished | `audio`: "the dialog stays until all cards are finished" |
| The button is gone after all audio was made | `audio`: "the button is gone after all audio was made" |
| One card fails and is tried again | `audio`: "a card that failed can be tried again" |
| A failed card keeps the audio it had | `audio`: "a failed card keeps the audio it had" |
| Cards that fail outside the voices | `audio`: "tells why cards could not be saved" |
| The Hungarian voice is disabled | `audio`: "makes nothing without a Hungarian voice" |
| No voices at all | `audio`: "makes nothing without any voice" |
| The language of a text that already has audio | `audio`: "needs a voice also for a text that has audio" |
| ElevenLabs cannot be reached when making audio starts | `audio`: "makes nothing when the voices cannot be loaded" |
| Reloading before a card is finished | `audio`: "reloading ends the work and keeps finished cards" |
| Audio calls appear in the usage log | `audio`: "shows the audio calls in the usage log" |
| A card that fails is logged for what was read | `audio`: "logs what was read for a card that failed" |
| Many cards on a phone-sized screen | `audio`: "many cards fit a phone screen" |
| Generating audio requires permission to create decks | `audio api`: "refuses to generate audio without permission to create decks" (api: the server's own check, for all three routes) |

Two more tests guard what no scenario names: `audio api` "refuses audio that is no sound file", as no page sends
one, and `audio` "gives no context to Eleven v3".

Unit tests (`cargo test`) of `texts.rs` cover what the scenarios leave out: `null` texts, a card without a word,
a word that is also its sentence, and spaces around a text.

## Risks / Trade-offs

- [`schema.sql` is the owner's contract and has no place for audio] → the table is added as the `db` skill
  allows. The pull request points it out, so the owner can correct it before it is built.
- [A card deleted or changed meanwhile is noticed only when it is saved, after its texts were paid for] →
  accepted; it is rare, and the list is as old as the page.
- [WAV files make the database grow by about 50 to 150 KB per text] → accepted for one learner. A compressed
  format would need an encoder and can replace it later.
- [Leaving while a card is being saved may still save it] → the transaction makes it complete or not at all.
- [Notifications can cover "Close" on a phone] → they go after 5 seconds. The step that adds the dialog checks
  both at desktop and phone size.

## Open questions

- **Notifications of failed requests.** `app-shell` asks for "An error occurred." with the reason for every
  failed request, and this change does not lift that. It is shown besides the messages of this change, for
  each failed request, as when completing drafts.
- **What the dialog shows when no audio can be made**: no marks, "0 / N", and "0 active" and "0 waiting".
- **Marks while the voices are loading**: all cards as waiting, with the hint "Queued".
- **A voice disabled or deleted during the work**: the choice is made once, at the start. A disabled voice
  goes on; a deleted one fails its remaining cards.
- **A voice whose model is not offered**: it is chosen like any other, and its texts fail with "Audio
  generation failed".
- **Spaces around a text**: they belong to the text, for reading and for comparing.
- **A word that is also its own sentence**: read once, with the sentence as its context.
- **Cards due at the same moment**: ordered by identifier.
- **A page left during the work**: no message, not even for the cards completed before.
