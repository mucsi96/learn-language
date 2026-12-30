# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Completing a draft** is one request per card, `POST /api/cards/complete`, answered as an event stream
  (`server/src/cards/completion/`). `mod.rs` asks the models step by step, `questions.rs` holds what they are asked and what
  counts as an answer, and `draft.rs` holds the pure rules of what a draft misses and what is stored.
  `chat_answers::best_answer` already asks every enabled model, picks the answer that counts and logs the calls.
- **Which texts need audio** is decided by `texts::needed` in `server/src/cards/audio/texts.rs`.
  `GET /api/cards/missing-audio` hands the missing ones to the page. The page (`client/src/cards/audio-making.ts`) chooses a
  voice for each text, has it read and saves the card.
- **A sentence's speaker** already has its place in a card's stored content: `speakerGender`, `"MALE"` or `"FEMALE"`, of an
  entry of `examples`, absent without one. Saving a sentence or grammar card keeps or drops it (`cards/edit.rs`). Nothing
  sets or uses it yet.

## Goals / Non-Goals

**Goals:** the speaker is one more question of completing and one more property of a text to read. Both use the paths that
exist.

**Non-Goals:** no field for the speaker on any page, no speakers for cards completed before, no change of `best_answer`, of
saving audio or of the preview.

## Decisions

### Data model

- **No migration.** The speaker is `speakerGender` of an example in `cards.data`, as above. Reason: the `db` skill keeps
  JSONB shapes as they are, and the note belongs to its sentence.
- **Not clear means that the key is absent.** Reason: reading and editing already treat it so.
- **`SpeakerGender { Male, Female }` in `cards/mod.rs`**, with Serde's `UPPERCASE`, is the one place that knows the stored
  values. Reason: completing writes them and the audio reads them.

### API

No new routes. Two answers get something new:

| Route | Change |
| --- | --- |
| `GET /api/cards/missing-audio` | each entry of `missing` gets `speaker`: `"male"`, `"female"` or `null` |
| `POST /api/cards/complete` | the `progress` event has the new step `"SPEAKERS"` |

- **`speaker` has the values of a voice's gender.** `texts.rs` turns the stored value into `voices::Gender`, which becomes
  visible to other modules. Reason: the page compares the two without knowing how a card is stored.
- **`POST /api/card/audio` stays as it is** and does not check a voice's gender. Reason: which voice reads is the page's
  choice today, and the text and language that are checked are what makes audio fit a card.

### Server: editing

- **`apply_vocabulary_edit` drops the speaker of an example whose German sentence changed**, with a small function that
  `edit_shown_sentence` uses, too. Reason: one rule for every kind of card.

### Server: which texts have a speaker

- **`CardText` gets `speaker`**, set for the German sentence and its Hungarian translation: of the chosen example of a
  vocabulary card, of the first sentence of a sentence or grammar card. A word and its translation have none. The tuple
  `StoredText` becomes a struct. Reason: a fourth unnamed value would be hard to read.

### Server: asking for the speakers

- **`questions::speaker(sentence)`** asks for one property, `speaker`: `MALE`, `FEMALE` or `UNCLEAR`. Its material is only
  `{ "sentence": ... }`, for a grammar card without the brackets of its gaps. The prompt states the rules of "What tells the
  speaker". Reason: without the translation or the word in the question, only the German sentence can tell the speaker.
- **`read_speaker` returns `Speaker`**, either `Unclear` or `Clear(SpeakerGender)`; anything else is no answer. Reason: "not
  clear" is an answer that counts, also when another model names a gender, and must not look like a failure.
- **`speakers(...)` in `mod.rs` tells the step `SPEAKERS` once and asks about all sentences of the card at the same time**,
  each with a `best_answer` of its own. It does nothing without sentences. Reason: the questions do not depend on each other,
  so a card with several examples does not take longer.
- **It waits for all answers, and a billing refusal is the failure that is reported**, as `translate_word` does. That part of
  `translate_word` becomes a function both use. Reason: the same rule for questions asked together.
- **`draft::note_speakers(completed, &speakers)`** sets or removes `speakerGender` of the n-th example, beside
  `replace_pictures` and with the same convention. Reason: `completed` already holds exactly the sentences that were asked
  about, in their order.
- **Order**: word type, gender, translations, speakers, pictures. The card is stored once at the end, so a failure leaves it
  unchanged.
- **A sentence or grammar card looks up the models of Classification only when its translations are there.** A vocabulary
  card looks them up first, as today. Reason: the specs have a card without them fail for a refused translation, and be
  translated before it fails for the missing model.
- **The limit of 1,000 characters** applies to every sentence that will be asked about, whatever it misses: in `WordDraft::read`
  to each example that stays, in `SentenceDraft::read` to the first sentence. A missing word is reported before a long
  sentence.
- **The card does not remember which model told the speaker.** Reason: "Models remembered with a completed card" names only
  translations and word type.

### Client

- **`voicesFor(voices, language, speaker?)`** in `voices/api.ts` also leaves out the voices of the other gender when a
  speaker is given. The turn stays the card's place in the dialog, taken modulo the voices that are left. Reason: that is
  exactly how the voices of a gender take turns, also past cards without a speaker.
- **`useAudioMaking` looks for a text without a voice in every card before it reads anything.** Such a card is shown as failed
  at once with the reason for its first such text, none of its texts is started, and it counts as failed in the message.
  Reason: reading is paid for. `missing` lists German before Hungarian among sentences, so German is named first.
- **The check for languages without any voice stays before it.** Reason: "A language without a voice" still stops everything.
- **`CompletionStep` gets `SPEAKERS`**, shown as "Identifying sentence voices...".

### External services and how the test pod mocks them

No new ones. `mock_ai` learns the new question:

- `answerDrafts` takes `speaker` by German sentence, such as `{ speaker: { "Ich bin Mutter.": "FEMALE" } }`. `holdAnswers` and
  `refuseWork` work with `speaker` and with a sentence, as for the other questions.
- `findNoSpeakers()` makes every model answer `UNCLEAR` for sentences without an arranged speaker. Reason: many scenarios say
  "finds no clear speaker in any sentence". Without it an unarranged question is still refused.
- `speakerRequests()` returns the sentence and the whole prompt of each question for a speaker.

`cards.ts` gets `speaker` for the examples of vocabulary, sentence and grammar cards.

## Scenario coverage

All tests are `ui` tests in `test/tests/`: `audio` is `card-audio.ui.test.ts`, `completion` is `draft-completion.ui.test.ts`,
`editing` is `card-editing.ui.test.ts`, `cards` is `cards.ui.test.ts`, `usage` is `ai-usage-tracking.ui.test.ts`, `billing` is
`provider-billing-alerts.ui.test.ts` and `dictionary` is `ebook-dictionary.ui.test.ts`. "exists" is a test that stays as it
is. "changed" is one that exists and gets the scenario's model for Classification, its speakers and its new counts of calls.

### `card-audio`

| Scenario | Test |
| --- | --- |
| Only the sentences of a vocabulary card follow the speaker | `audio`: "only the sentences of a vocabulary card follow the speaker" |
| Sentence and grammar cards follow the speaker | `audio`: "a <sentence or grammar> card follows the speaker", one test per kind |
| The speaker of another example does not matter | `audio`: "the speaker of another example does not matter" |
| Audio the sentence already has is kept | `audio`: "keeps a sentence's audio by a voice of the other gender" |
| Turns among the voices of a gender | `audio`: "the voices of the speaker's gender take turns" |
| The matching voice is disabled | `audio`: "a card fails while the voice of the speaker's gender is disabled" |
| Only the Hungarian voice is missing | `audio`: "a card without a Hungarian voice for its speaker fails before it is read" |
| Both languages lack a voice of the gender | `audio`: "names German when both languages lack a voice for the speaker" |
| A Hungarian voice of the gender is not needed while front audio is off | `audio`: "needs no Hungarian voice for the speaker while front audio is off" |
| Disabled voices and voices without a gender are passed over | `audio`: "passes over disabled voices and voices without a gender" (exists) |
| One voice per language within a card | `audio`: "one voice reads all texts of a language within a card" (exists) |
| Audio by another voice is kept | `audio`: "keeps audio by another voice" (exists) |

### `card-editing`

| Scenario | Test |
| --- | --- |
| Changing the German sentence | `editing`: "changing the German sentence drops its speaker gender" (exists) |
| Unchanged German sentence keeps its speaker | `editing`: "an unchanged German sentence keeps its speaker gender" (exists) |
| A grammar sentence keeps its speaker until its German sentence changes | `editing`: "a grammar sentence keeps its speaker until a gap is added" (exists) |
| An example of a vocabulary card keeps its speaker until its German sentence changes | `editing`: "an example keeps its speaker until its German sentence changes" |

### `draft-completion`

| Scenario | Test in `completion` |
| --- | --- |
| A complete sentence is asked about only for its speaker | "asks about a complete sentence only for its speaker" (takes the place of "completes a translated sentence without any model") |
| Speakers of grammar sentences | "notes the speakers of grammar sentences" |
| Speakers of sentence cards | "notes the speakers of sentence cards" |
| Every example of a vocabulary card has its own speaker | "notes the speaker of every example of a word" |
| The model knows what tells the speaker | "tells the model what tells the speaker" |
| Another model tells the speaker | "another model tells the speaker" |
| The primary model finds no clear speaker | "no speaker is noted when the primary model finds none" |
| No primary model to ask for the speaker | "a sentence fails without a primary model for Classification" |
| The speaker of one example cannot be determined | "a word fails when the speaker of one example cannot be determined" |
| A completed card is in review | "a completed card waits in review and is not studied" (changed) |
| Forms and pictures stay | "keeps a word's forms and a grammar card's pictures" (changed) |
| Imported vocabulary drafts keep their translations and get the missing ones | "completes imported vocabulary drafts" (changed) |
| Only the missing example translations are filled in | "asks only for the translations a word and its examples miss" (changed) |
| The first example is chosen | "chooses the first example and drops empty ones" (changed) |
| Imported sentence drafts keep their translations and get the missing ones | "completes imported sentence drafts" (changed) |
| A sentence without translations | "translates a sentence into Hungarian and English" (changed) |
| Only the first sentence stays | "keeps only the first sentence" (changed) |
| Imported grammar drafts keep their translation and get the missing one | "completes imported grammar drafts" (changed) |
| Gaps stay | "keeps the gaps of a grammar sentence" (changed) |
| The models know what the translation is for | "tells the models what a translation is for" (changed) |
| The primary model's answer is used | "uses the primary model's answer" (changed) |
| Each task asks its own models | "asks each task's own models" (exists) |
| Another model takes over | "another model takes over in the order of the Data Models page" (changed) |
| Unusable answers | "passes over unusable answers" (changed) |
| Nothing to work from | "cards without a usable German text fail without asking a model" (exists) |
| Long sentences that have their translations | "long sentences fail also when they have their translations" |
| Partly answered card stays unchanged | "a partly answered card stays unchanged and can be completed again" (changed) |
| Leaving before a card is finished | "a card stays a draft when the page is reloaded meanwhile" (exists) |
| Every card shows its own progress | "shows the progress of every card" (changed) |
| Steps of a vocabulary card | "names the steps of a vocabulary card" (exists) |
| Step of a grammar card | "names the steps of a grammar card" (changed, was "names the step of a grammar card") |
| Step while pictures are made | "names the step while pictures are made" (changed) |
| Cards that fail outside the models | "lists cards that cannot be saved or no longer exist" (changed) |
| No failures | "shows no failures when every card is completed" (exists) |
| The dialog stays until all cards are finished | "the dialog cannot be closed until all cards are finished" (changed) |
| Going on to review the completed cards | "goes on to review the completed cards" (exists) |
| Completing a noun is logged | "logs the calls that complete a noun" (exists) |
| A refused call is not logged | "does not log a refused call" (changed) |
| Pictures made while completing are logged | "logs the calls that illustrate a sentence" (changed) |
| Every example of a vocabulary card is illustrated | "illustrates every example of a word with every enabled model" (changed) |
| Models with the count zero make none | "models with the count zero make no pictures" (changed) |
| Only the sentence that stays is illustrated | "illustrates only the sentence that stays" (changed) |
| Grammar and simple cards get no pictures | "makes no pictures for grammar and simple cards" (changed) |
| No image model is enabled | "makes no pictures without an enabled image model" (changed) |
| A word without examples | "asks for no scene for a word without examples" (exists) |
| A new picture takes the place of the earlier one | "a new picture replaces the earlier favourite" (changed) |
| Earlier pictures are gone without new ones | "earlier pictures go also when none are made" (changed) |
| Each example gets its own scenes | "the primary model describes own scenes for each example" (changed) |
| No pictures for a card that fails | "a card that fails gets no pictures and keeps its own" (exists) |
| Leaving while pictures are made | "a card keeps its picture when the page is reloaded while new ones are made" (changed) |
| One image model fails | "leaves out the picture of a model that fails" (changed) |
| Scenes of one example cannot be described | "an example without usable scenes gets no pictures" (changed) |
| No primary model for Image Description | "completes without pictures when Image Description has no primary model" (changed) |
| The daily limit allows only some pictures | "leaves out the pictures beyond the daily limit" (changed) |
| The daily limit is already reached | "asks for no scene once the daily limit is reached" (changed) |
| Running image calls are counted | "counts the running image calls of all cards" (changed) |
| Completing without pictures | "shows no image calls when no pictures are made" (changed) |
| Pictures beyond the maximum of concurrent requests wait | "counts the pictures that wait for others" (changed) |
| Pictures beyond the limit per minute wait | "a picture waits for the next minute" (changed) |
| Leaving while pictures of drafts wait | "leaving gives up the pictures of drafts that wait" (changed) |

### Other capabilities

| Scenario | Test |
| --- | --- |
| Bulk completion moves simple draft cards straight to ready state | `cards`: "completing selected simple drafts makes them ready to study" (exists) |
| Completed cards leave the draft view and become ready | `cards`: "completed cards leave the draft view and become ready" (exists) |
| Only the selected drafts are completed | `cards`: "completes only the selected drafts" (exists) |
| Drafts of several card types are completed together | `completion`: "completes drafts of several card types together" (changed) |
| Two looked-up words are completed | `dictionary`: "completes two looked-up words" (changed) |
| Two models translate a sentence | `usage`: "compares the answers of two models that translate a sentence" (changed) |
| Each question is a request of its own | `usage`: "compares only answers to the same question" (exists) |
| The same answer written differently is identical | `usage`: "the same answer written differently is identical" (changed) |
| Answers that differ in one value | `usage`: "answers that differ in one value differ in one line" (changed) |
| A failed picture raises an alert that stays | `billing`: "an alert stays until it is resolved: <work>" (exists) |
| A later success does not hide the alert | `billing`: "a later success does not hide the alert" (changed) |
| Another model takes over | `billing`: "raises the alert when another model takes over" (changed) |
| A card is completed without its picture | `billing`: "raises the alert when a card is completed without its picture" (changed) |

- **Unit tests** extend those of the modules that already have them, as the place of these rules: `texts::needed` (which texts
  have a speaker), `apply_edit` (vocabulary examples), `read_speaker`, `note_speakers`, and the limit of 1,000 characters.
- "tells the model what tells the speaker" checks the material and the few phrases the scenario names, not the whole prompt.

## Risks / Trade-offs

- [A learner has voices of only one gender] → cards with a speaker of the other one fail until a voice is added or enabled.
  The specs want this, and the reason names the gender and the language.
- [A model names a speaker where the sentence leaves it open] → the prompt lists what does not count. Changing the German
  sentence or completing the card again changes the note.
- [Sentence and grammar drafts now need a model for Classification] → the failure names the task. Grammar, sentence and
  vocabulary cards change in steps of their own, so each step keeps the suite green.

## Open questions

- **A word that is also its card's sentence**, such as "Hallo!", is one text and is read once. It counts as the word and does
  not follow the speaker, as the word already comes first in `texts::needed`.
- **When a card without a fitting voice shows as failed**: at once, not when its turn comes. The specs only ask that none of
  its texts is read.
- **Whether such a card joins today's session**: by the existing rule, a card that was ready before joins beside one that got
  its audio.
- **A stored speaker other than male and female**: counts as none. The product never stores one.
- **How the 1,000 characters are counted**: as stored, for a grammar card with the brackets of its gaps, as today.
