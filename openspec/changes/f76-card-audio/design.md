# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Limits for pictures.** `server/src/image_limits/` keeps three limits in `rate_limit_settings`, offers them under
  `/api/image-limits`, and decides in `turns.rs` whether one more picture may be asked for: `Granted(Turn)`, `Wait` or
  `Refused(reason)`. The Image Models page shows them under "Rate Limit".
- **Audio for cards.** `client/src/cards/audio-making.ts` runs the work in the browser: three workers send one
  `POST /api/voices/{id}/speech` per text, and each card is saved once all its texts are read. The three are per window.
- **Previews and "Voice Selection"** use the same route through `useMadeSpeech`.
- **Counting.** `GET /api/cards/missing-audio` lists the cards with their missing texts each time they are counted.
- **The usage log** holds texts read and transcriptions alike as `AUDIO`, with the time the call began.
- **Event streams.** Completing a draft answers one, which is dropped with its work when the learner leaves.

## Goals / Non-Goals

**Goals:** the server alone decides when a text may be read, for all windows. The rules that pictures and audio share exist once.

**Non-Goals:** no change of what the limits do to pictures, no fair order between windows, no limits shared by several
server processes, no saving of cards by the server while it reads them.

## Decisions

### Data model

- **No migration.** `rate_limit_settings` exists as in the `db` skill's `schema.sql`. The keys are `audio-per-minute`,
  `audio-max-concurrent` and `audio-daily-limit`. Reason: limits already stored under these names are kept.
- **A missing row means 0, 3 and 0** in the code. Reason: "never set" stays visible as such, as for pictures.
- **Texts asked for in the last 60 seconds and texts being read are counted in memory**, as for pictures.
- **Today's audio calls are counted in `model_usage_logs`**: `model_type = 'AUDIO'` and `created_at` since midnight UTC.

### API

All routes are behind `CreateDeck`.

| Route | Answer |
| --- | --- |
| `GET /api/audio-limits` (new) | 200 `{ "perMinute": 0, "maxConcurrent": 3, "daily": 0 }` |
| `PUT /api/audio-limits` (new) with `{ "limit": "PER_MINUTE" \| "MAX_CONCURRENT" \| "DAILY", "value": 25 }` | 204; 400 for an unknown limit, or a value that is missing, negative or no whole number |
| `POST /api/voices/readings` (new) with `{ "texts": [{ "voiceId": 1, "text": "Haus", "context": null }] }`, the missing texts of one card | 200 with the event stream below; 400 for no texts or a blank one; 404 for an unknown voice; 502 for a voice whose model is not offered |
| `POST /api/voices/{id}/speech` (previews, "Voice Selection") | as before, and 409 "Daily audio generation limit of 3 reached" |
| `GET /api/cards/missing-audio` (changed) | 200 `{ "cards": [...], "today": { "calls": 2, "limit": 5 } }`; `cards` is the list as before, and `limit` 0 means none |
| `GET /api/image-limits/today` (changed) | `imageCalls` becomes `calls`. Reason: one type serves both kinds |

Events of a reading, each JSON with a `type`:

| Event | When |
| --- | --- |
| `progress { reading, unstarted }` | a text was started, has ended, or is given up; the first one tells that the card is in progress |
| `read { index, audio }` | the text at `index` of the request was read; `audio` is the WAV file in Base64 |
| `completed` | last event: every text was read |
| `failed { status, reason }` | last event: a text was not read; status and reason are those the failure has as an ordinary answer (402, 409 or 502) |

- **One request per card, not per text.** Reasons: only the server can keep a card's next text from being started in the
  moment another one fails; and browsers open at most six connections to a host over HTTP/1.1, which "6 active" would use up.
- **A stream, not repeated requests.** Reason: the page has to know when a text is started, and waiting ends by itself when
  the learner leaves, without a message on leaving that could get lost.
- **The room left comes with the missing cards.** Reason: both are checked at the same time and fail together, as the spec asks.

### Server: `usage_limits/` replaces `image_limits/`

- **`mod.rs`**: `enum Kind { Images, Audio }` gives the keys, the limits never set, the type of call counted and the reason
  told. `Limits`, `Today { calls, limit }` and the handlers take a `Kind`; each kind gets its routes under its own path.
  Reason: the spec has both follow the same rules, so they have to change together.
- **`turns.rs`**: `Turns`, one value in `AppState`, holds one tally per `Kind`. A caller names its work:

  | `Work` | Kind | Keeps to, and counts for, per minute and concurrent | Daily limit |
  | --- | --- | --- | --- |
  | `Picture` | `Images` | yes | yes |
  | `CardText` | `Audio` | yes | yes |
  | `Listening` (a preview or "Voice Selection") | `Audio` | no | yes |

  - `try_next(work, pool)` keeps its checks and their order. A tally counts all work being made, for the daily limit, and
    the work that is paced, for the maximum. Reason: a preview being read can still reach the daily limit.
  - **`wait_for(work, pool) -> Result<Turn, String>`** waits for a turn and fails only with the reason of the daily limit.
    It tries again when a `Turn` of the kind ends, and otherwise every second. Reason: with three texts at a time a pause of up to a second after
    each would make audio slower than now; the second is for the minute and for changed limits. A check that fails is
    logged and counts as waiting. It takes the place of `wait_for_turn` in `images/illustration.rs`.
  - The wake-up is a `tokio::sync::Notify`, whose `notified()` is created before each try. Reason: a turn that ends in
    between is not missed.
  - The minute stays 61 seconds from the turn on, for the reason given there. A refused text has had its turn, so it counts.
- **`model_usage::calls_since(conn, call_type, start)`** replaces `image_calls_since`.

### Server: `voices/`

- **`speech.rs`**: finding voice, model and language comes first and becomes a step of its own. `read_aloud` takes a `Turn` by
  value and logs the call before the turn ends. Reasons: no text can be read without a turn, and a voice that is not offered
  neither waits nor takes a turn.
- **Previews** wait for `Work::Listening` without a database connection, then read in a task of their own, as now. When the
  learner leaves while it waits, nothing is asked for.
- **`readings.rs`** (new) serves `POST /api/voices/readings`:
  - It prepares all texts before it answers. Reason: a card that cannot be read completely then costs nothing.
  - One loop takes a turn per text, in order. A granted text is read in a task of its own, which goes on and is logged when
    the learner leaves. The loop is owned by the stream, as in `cards/completion/mod.rs`, so leaving ends it.
  - The first text not read ends the loop, also while it waits. A text's task tells its failure before its `Turn` is dropped,
    and the loop looks at failures before turns. Reason: no further text of that card is then paid for.
  - The stream ends once no text is being read. Of several failures it tells the first that applies of billing, daily limit
    and any other.
- **Asking by voice** takes no turn and is only counted, as its call is in the log. Reason: it is never held back.
- **`cards/audio/mod.rs`**: `list_missing` adds `usage_limits::today(conn, Kind::Audio)`.

### Client: making audio

- **`audio-making.ts` opens the reading of one card after the other**, the next once the one before has nothing left to start
  or has failed. `textsAtOnce` and the workers go. Reason: this alone gives the order of the cards, and at most one card
  per window waits.
- **A card is in progress from its first `progress` on.** Until then its hint is "Queued". One refused before that fails directly.
- **`voices/api.ts`** gets `readTexts`, which reads the stream with `fetchEvents`, reports progress and texts through
  callbacks, and returns the sound files. A `failed` event is thrown as an `ApiError`. Reason: retries, notifications and
  billing alerts then work as for every request.
- **The reason of a failed card** is that of a 402 or a 409, else "Audio generation failed". The helper for this is shared with
  `filesOf` in `useMadeSpeech.ts`, which reports a billing refusal first, then the daily limit, then any other failure.
- **Leaving** aborts the open readings, as it aborts the requests now.
- **The browser still saves each card** when all its texts are there. Reason: nothing about saving changes.

### Client: screens

- **Voices page**: the section "Rate Limit" stands below the switch "Front audio" and above the voices. It is not shown while the
  limits load or when that fails. Its state is its own, so nothing else on the page waits for it.
- **`client/src/usage-limits/` replaces `image-limits/`**: `api.ts` with `useLimits(kind)` and `useSaveLimit(kind)`, and
  `RateLimits.tsx` with the heading and the three fields, used by both pages. Image names begin with "Image", audio names
  with "Audio". The check of today's pictures stays there. Reason: rules and labels are the same.
- **`NumberField` moves to `components/number-field.tsx`.** Reason: image counts use it, too.
- **Cards In Review**: `useCardsMissingAudio` also returns `today`. The button is `disabled` when `limit > 0` and
  `calls` plus the number of missing texts is more than `limit`. "Daily audio limit reached (2/5 used, 4 needed)" is then a
  paragraph directly below it, which the button names in `aria-describedby`.
  - The row at the top stays 3.5rem high on every screen: button and text are stacked, the button `h-8` while the text is
    there and the text one small line. Reasons: beside each other they do not fit a phone, and a row that grows would move
    cards, which can save or approve them.

### External services and how the test pod mocks them

- **`mock_ai` does not change.** Holding, refusing and releasing by voice or by text exist. For "Two windows share the
  maximum" the text is held first and the voice after it was asked for, so that releasing the text lets only the first window's go.
- **`db.ts`**: `setAudioLimits` beside `setImageLimits`. `imageLimits`, `forgetImageLimits` and `forgetImageLimitSetup`
  become `storedLimits`, `forgetLimits` and `forgetLimitSetup`, as they concern all limits. `audioCallTimes` and
  `rememberAudioCalls(count)` stand beside those for pictures.
- **`resetState` stores no audio limit.** Reason: without one nothing waits for a minute, and the maximum of 3 is what
  scenarios without limits mean.
- **Tests with a limit per minute call `restart("server")` first**, and the minutes really pass, as for pictures. Four
  tests wait one to two minutes. The time between calls is compared by `created_at` in the usage log. A refused text is not
  logged; there the time is taken when `aiRequests` first shows it, which the margin of a second allows.
- **Existing tests that wait for answers of `/speech` while cards are read** follow the new route: "tells any failure of reading
  alike", "names billing when another text of the card failed for an ordinary reason" and "reads no further texts of a card
  that failed". The latter two hold the first text back until all three are asked for. Reason: texts are now started one
  after the other. What they assert stays.

## Scenario coverage

`audio` is `test/tests/card-audio.ui.test.ts`, `audio api` is `test/tests/card-audio.api.test.ts`, `voices` is
`test/tests/voices.ui.test.ts`, `voices api` is `test/tests/voices.api.test.ts`, `preview` is `test/tests/voice-preview.ui.test.ts`,
`selection` is `test/tests/voice-selection.ui.test.ts` and `tutor` is `test/tests/card-tutor.ui.test.ts`. All but those in
`voices api` and `audio api` are `ui` tests.

| Scenario | Test |
| --- | --- |
| Displays the audio rate limit | `voices`: "shows the audio rate limit without voices" |
| Displays the audio max concurrent requests | `voices`: "shows the audio max concurrent requests above the voices" |
| Displays the audio daily limit | `voices`: "shows the audio daily limit" |
| The audio limits on a phone-sized screen | `voices`: "the audio limits fit a phone screen" |
| Audio limits of a newly set up product | `voices`: "a newly set up product reads three texts at a time" |
| Existing audio limits are kept at setup | `voices`: "setting up keeps the audio limits already stored" |
| The fields appear once the limits are known | `voices`: "the audio limits appear once they are known" |
| Loading the audio limits fails | `voices`: "audio limits that fail to load leave the voices alone" |
| Updates the audio rate limit | `voices`: "changes only the audio rate limit" |
| Updates the audio max concurrent requests | `voices`: "Enter saves the audio max concurrent requests" |
| Updates the audio daily limit | `voices`: "changes the audio daily limit" |
| Audio limits in quick succession | `voices`: "audio limits changed in quick succession all take effect" |
| An audio limit goes back when saving fails | `voices`: "an audio limit goes back when saving fails" |
| An empty or negative audio limit is not saved | `voices`: "an empty or negative audio limit goes back without being saved" |
| Decimals of an audio limit are dropped | `voices`: "decimals of an audio limit are dropped" |
| Invalid audio limits are refused | `voices api`: "refuses invalid audio limits" (the page never sends them) |
| Audio limits require permission to create decks | `voices api`: "refuses the audio limits to learners without permission to create decks" |
| The third card waits for the next minute | `audio`: "the third card waits for the next minute" |
| A text of a card waits for the next minute | `audio`: "a text of a card waits for the next minute" |
| A text that was refused counts for the minute | `audio`: "a refused text counts for the minute" |
| Reloading while a card waits for its turn | `audio`: "reloading gives up the cards that wait" |
| A preview is heard while cards wait | `audio`: "a preview is heard while cards wait" |
| A preview takes no turn from the cards | `audio`: "a preview takes no turn from the cards" |
| The limit is reached while making audio | `audio`: "a card beyond the daily limit fails" |
| A refused text leaves room for the next | `audio`: "a refused text leaves room in the daily limit" |
| Asking by voice goes on past the limit | `tutor`: "asks by voice past the daily audio limit" |
| The missing texts just fit | `audio`: "makes audio that just fits the daily limit" |
| One text too many | `audio`: "offers no audio when one text is too many" |
| Only texts that would be read are needed | `audio`: "needs room only for texts that would be read" |
| The audio day begins at midnight UTC | `audio`: "the daily limit counts audio calls since midnight UTC" |
| The notice on a phone-sized screen | `audio`, on a phone: "the daily limit's notice fits a phone screen" |
| The button after the limit was reached | `audio`: "checks the daily limit again after making audio" |
| Raising the audio limit or clearing the log makes room | `audio`: "<way> makes room for audio", one test per way |
| The room left cannot be checked | `audio`: "reports that counting failed and keeps the page" (extended with the daily limit) |
| Running and waiting texts are counted | `audio`: "counts running and waiting texts" (exists) |
| One text after the other | `audio`: "reads one text after the other" |
| No maximum of concurrent requests | `audio`: "reads all texts at once without a maximum" |
| Two windows share the maximum | `audio`: "two windows share the maximum" |
| One card fails and is tried again | `audio`: "a card that failed can be tried again" (exists) |
| A failed card keeps the audio it had | `audio`: "a failed card keeps the audio it had" (exists) |
| Cards that fail outside the voices | `audio`: "tells why cards could not be saved" (exists) |
| Audio is refused for billing reasons | `audio`: "names billing as the reason of a card's failure" (exists) |
| The provider refuses | `preview`: "reports that <provider> refused a text" (exists) |
| A model that is not offered | `preview`: "a model that is not offered fails without asking a provider" (exists) |
| A preview is refused for billing reasons | `preview`: "names billing as the reason of a refused preview" (exists) |
| A preview past the daily limit | `preview`: "a preview past the daily limit is refused" |
| The provider refuses the chosen voice | `selection`: "a refused voice is not chosen" (exists) |
| The chosen voice is refused for billing reasons | `selection`: "names billing as the reason" (exists) |
| Another voice past the daily limit | `selection`: "another voice past the daily limit is refused" |

- **Beyond the scenarios**, `audio api` "refuses to generate audio without permission to create decks" covers the new route, too.
- There are no unit tests. Reason: the decision in `try_next` is a few comparisons over what the database and other calls hold,
  and the scenarios cover each of them.

## Risks / Trade-offs

- [A connection that breaks during a long wait fails its card] → the stream sends keep-alives as when completing drafts; the
  learner can click again, and only that card's texts already read are paid for twice.
- [Without a maximum, over HTTP/1.1, a seventh card waits for one of the browser's six connections] → it is shown as
  waiting, which it is, and goes on by itself; over HTTP/2 there is no such limit.
- [A restart forgets the texts of the last 60 seconds, and two processes during a rolling deployment count on their own] →
  as for pictures; the daily limit is in the database and survives.
- [Replacing `image_limits` could change what pictures do] → its tests stay as they are but for renamed helpers, and run in the same step.
- [A sentence of a minute is about 4 MB of Base64 in one event] → the same size is sent back when the card is saved.
- [The notice has one line] → numbers of three digits still fit a phone; the step checks that at 390 pixels.

## Open questions

- **Order between windows**: whoever tries first when there is room. The spec orders only the cards of one click.
- **A voice whose model is not offered when the daily limit is reached, too**: "Audio generation failed", because no text could be read
  without the limit either. All texts of such a card stay unread.
- **A click whose texts no longer fit**, because audio was made elsewhere since counting: it starts, and the cards beyond the
  limit fail with the reason, as in "The limit is reached while making audio".
- **A text waiting while other texts could still reach the daily limit**: its card shows "Queued", or counts as waiting when in progress.
- **A text begun before midnight UTC and read after it**: counts for the day it was begun, as in the usage log.
- **A day that ends while the page is open**: the button follows the next time the cards are counted.
- **Notifications**: a card that fails reports one failed request besides the messages at the end, as `app-shell` asks.
- **The heading "Rate Limit" while the limits are not known**: not shown either, as it would head nothing.
