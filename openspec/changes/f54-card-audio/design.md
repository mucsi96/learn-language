# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** `schema.sql` defines `voice_configurations`: `voice_id`, `model`, `language`,
  `display_name`, `is_enabled` and `gender` (`male`, `female` or empty), unique per voice, language and
  model. No migration has created it yet.
- **AI providers.** `server/src/ai/` holds the one HTTP client and every provider's endpoint; `Config`
  reads their keys and base URLs. The container `mock-ai` stands in for them in the test pod.
- **Settings area.** `settingsPages` in `client/src/settings/SettingsPage.tsx` lists the pages in order,
  and the area's own address shows the first. A new first entry is all the navigation needs.
- **Settings that save at once.** `client/src/image-model-settings/api.ts` shows a change while it is being
  saved, saves in order, and lets a failed one go back by itself.
- **Shared parts.** `ConfirmationDialog`, `Table`, `Select`, `Switch`, `Tooltip`, `Empty` and `Field`; the
  query client reports every failed request as "An error occurred." followed by the server's reason.

## Goals / Non-Goals

**Goals:** ElevenLabs is asked only by the server and only where its answer is needed: to list, offer and
add voices, never to change or delete one.

**Non-Goals:** no audio is made and no server function picks usable voices; the first item that makes
audio adds it. No previews and no other voice provider (F55).

## Decisions

### Data model

- **Migration `create_voice_configurations`**: `CREATE TABLE IF NOT EXISTS` with the columns and
  constraints of `schema.sql`, verbatim; `schema.rs` is regenerated. It inserts and changes nothing.
  Reason: the first change that uses a table creates it, and stored voices stay as they are.
- **Stored values**: `language` is `de` or `hu`, the codes ElevenLabs uses; `model` is ElevenLabs' own
  model name, such as `eleven_v4`; `gender` is `male`, `female` or null. An empty display name is null.
- **"In the order they were added"** is ascending `id`.

### Server: asking ElevenLabs

- **New file `server/src/ai/voice.rs`** with `AiClient::voices() -> Result<Vec<AccountVoice>, AiError>` and
  `AccountVoice { id, name, category, languages }`, where `languages` holds the codes of its verified
  languages and of its `language` label. Reason: `ai/` is the place that knows providers' requests and
  answers, and making audio will need the same endpoint.
- **Request**: `GET /v2/voices?page_size=100&include_total_count=false` with the header `xi-api-key`,
  repeated with `next_page_token` while `has_more` is true. Reason: that is the documented list of all
  voices of an account, and it answers at most 100 at a time. The URL is built with the `url` crate that is
  already there, since `reqwest`'s own query support is a feature the server does not enable.
- **Time limit** of 10 seconds per request. A refusal, a time-out or an unreadable answer is an `AiError`,
  which the routes turn into 503 "Service unavailable". Reason: a page should not wait longer.
- **No cache.** Reason: only opening the page, opening the dialog and adding a voice ask for the list.
- **`Endpoints` gets `elevenlabs`.** In the pod it comes from the required variables `ELEVENLABS_API_KEY`
  and `ELEVENLABS_BASE_URL`; with Key Vault the key is the secret `elevenlabs-api-key` and the base URL the
  constant `https://api.elevenlabs.io`. The chat models' `Provider` stays as it is, as ElevenLabs has none.

### Server: voices

- **Module `server/src/voices/`** with `mod.rs` (routes, handlers, `Language`, `Gender`, the offered models)
  and `store.rs` (`list`, `find`, `add`, `set_enabled`, `set_gender`, `delete`), merged into the `/api`
  router. Reason: a feature is a folder.
- **API.** Every route takes `CreateDeck`, before `DbConn`; its doc comment gets "the voices".

  | Route | Request | Answer |
  | --- | --- | --- |
  | `GET /api/voices` | | 200 `[Voice]` in the order added; 503 when ElevenLabs does not answer |
  | `GET /api/voices/offered` | | 200 `{ "voices": [{ "voiceId", "name", "category", "languages": ["de", "hu"] }], "models": [{ "name": "eleven_v4", "label": "Eleven v4" }] }`; 503 as above |
  | `POST /api/voices` | `{ "voiceId", "language", "model", "gender", "displayName", "isEnabled" }` | 201 `Voice`; 400 for anything invalid or not offered; 409 "This voice has already been added for this language and model"; 503 as above |
  | `PATCH /api/voices/{id}` | either `{ "gender": "female" }` or `{ "isEnabled": false }` | 204; 400 for any other body, or for `isEnabled` while the voice has no gender; 404 for an unknown voice |
  | `DELETE /api/voices/{id}` | | 204, also when there is no such voice |

  `Voice` is `{ "id", "language", "name", "category", "model", "gender", "isEnabled" }`: `name` is already
  the display name, ElevenLabs' name or its identifier, whichever comes first, `category` is ElevenLabs' own
  word or null, `model` is the label or, for a model not offered, the stored name, and `gender` may be null.
  Reason: the rules for names live in one place.
- **A change holds exactly one of its two parts**, an untagged enum with unknown fields denied. Reasons: it
  cannot overwrite the other part with what an outdated tab still shows, and an absent or empty gender is
  refused while the body is read. Alternative: a `PUT` of both parts, rejected for the first reason.
- **`MODELS`** is a constant list of names and labels; the first is the default. The client reads it from
  `/voices/offered`. Reason: the server validates the names anyway, so a new model is a change in one place.
- **Adding** checks the voice and its language against `voices()`, then inserts with
  `ON CONFLICT DO NOTHING`; no returned row means 409. Reason: the unique constraint decides, so two tabs
  adding at once cannot both succeed.
- **`displayName`** is trimmed, empty means none, and more than 255 characters are refused.
- **The list reads the stored voices, returns its connection to the pool and then asks ElevenLabs**, also
  when nothing is stored. Reason: no connection waits on another service, and the spec shows the empty
  state only when loading succeeded.

### Client

- **`client/src/voices/api.ts`**: the types and the hooks `useVoices`, `useOfferedVoices`, `useAddVoice`,
  `useChangeVoice` and `useDeleteVoice`.
  - `useVoices` shows the query's data with the pending changes applied on top, by one pure function
    `withChange(voices, change)`.
  - Changes and deletions share one mutation `scope`, so they reach the server in order.
  - A successful addition, change or deletion is written into the query's data after `cancelQueries`.
    Reasons: an earlier read cannot undo it, and the list needs no second call to ElevenLabs. All three do
    it the same way, so no change can cancel a read that another one relies on.
- **`VoicesPage.tsx`**, first in `settingsPages` as `/settings/voices`, "Voices"; title
  `pageTitle("Voice Settings")`, `h1` "Voice".
  - "Add voice" is an icon button with a tooltip next to the heading, disabled until the list has loaded.
    Reason: there is then always a list to add to.
  - Loading: a `<ul aria-label="Loading voices" aria-busy>` with three pulsing rows, as on the Learning
    Partners page. A failed load shows neither list nor empty state.
  - Empty: the shared `Empty` with the text and the button "Add Voice".
  - The page holds the requests for adding and deleting, as both dialogs close before those finish.
- **`VoiceTable.tsx`**: a section per language with an `h2` and a `Table` labelled by it.
  - The five columns of the spec and a sixth for "Delete voice", whose heading "Actions" is visually hidden,
    as in the sources table.
  - "Voice gender" is a `Select` with that `aria-label`. Without a gender, "Select before generating audio"
    stands below it, linked with `aria-describedby`, and the row's switch is `disabled`.
  - The switch's `aria-label` is "Disable voice" or "Enable voice".
  - The shared `Table` already scrolls sideways inside its own container.
- **`AddVoiceDialog.tsx`**: laid out like the Add Source dialog, whose fields scroll on a low screen. Its
  content is rendered only while open, so it always starts empty.
  - Its state is `null` or one object with every detail; choosing a voice replaces it with
    `startingDetails(voice, models)`. Reason: "starts over" then needs no reset of single fields.
  - "Voice" is a `Select`, disabled with the placeholder "Loading voices" until the offer is there, and
    with "No voices for German or Hungarian" when it is empty. An option shows the name, "default" or
    "favorite", and the languages in brackets.
  - "Add" calls the page's request and closes the dialog at once, as the spec says.
- **Categories** are worded in the client: "premade" is "default" in the list; in the dialog "premade" is
  "default", "cloned" is "favorite" and any other shows nothing.

### External services and the test pod

- **`mock-ai` also stands in for ElevenLabs**, under `/elevenlabs`, with the key `test-elevenlabs-key`. It
  answers `GET /v2/voices` in the documented shape, in pages of at most two voices. Reasons: no new
  container, port or address; and small pages prove in every test that all pages are read.
- After `/reset` the account has no voices. Reason: most tests open the settings without needing any, and
  must not see an error. Tests set the account's voices, or make the list fail, through `/control`. These
  requests are not recorded, so `aiRequests()` keeps its meaning.
- **`test/ai.ts`** gets `offerVoices(voices)` and `failVoices()`; the new `test/voices.ts` holds the spec's
  five account voices, such as `testVoiceDe`.

### Tests

- `test/db.ts` gets:
  - `createVoices([...])`, by default German, `eleven_v3`, male and enabled;
  - `rememberedVoices()`, every stored voice in the order added;
  - `voicesForAudio()`, those that are enabled and have a gender;
  - `forgetVoiceSetup()`, which makes the next start run the migration again, as for the image counts.
- Failing and slow requests are arranged with `page.route` on `/api/voices`, told apart by method; a failure
  answers 503 with `{ "error": "Service unavailable" }`. Only "ElevenLabs cannot be reached" uses
  `failVoices()`.
- Existing tests that change because "Voices" comes first: in `settings.ui.test.ts` "the profile menu leads
  to the Settings area" and "the settings navigation links to Source Groups between Learning Partners and
  Daily Sessions"; in `daily-sessions.ui.test.ts` "the settings lead to Daily Sessions, which survives a
  reload".

## Scenario coverage

`voices` is the new `test/tests/voices.ui.test.ts`, `voices api` the new `test/tests/voices.api.test.ts`
and `settings` is `settings.ui.test.ts`. All but those marked api are `ui` tests.

### card-audio

| Scenario | Test |
| --- | --- |
| Navigates to the voices from the profile menu | `voices`: "the profile menu's Settings lead to the voices" |
| The settings navigation links to Voices and Data Models | `settings`: "the settings navigation starts with Voices and Data Models" |
| Opening the Voices page by its address | `voices`: "opening the Voices page by its address survives a reload" |
| Displays the empty state | `voices`: "without voices the page offers to add one" |
| Displays the voices grouped by language | `voices`: "lists the voices grouped by language" |
| A language without voices has no group | `voices`: "a language without voices has no group" |
| Names with and without a display name | `voices`: "names voices with and without a display name" |
| Displays voice categories | `voices`: "shows the category of each voice" |
| Displays the model name in the list | `voices`: "shows the model of a voice" |
| Stored voices are kept at setup | `voices`: "setting up keeps the voices already stored" |
| Placeholder rows while loading | `voices`: "placeholder rows stand in while the voices load" |
| ElevenLabs cannot be reached | `voices`: "reports that ElevenLabs cannot be reached, on this page only" |
| Voices of the account that speak German or Hungarian | `voices`: "offers the account's voices that speak German or Hungarian" |
| Choosing a voice fills in the details | `voices`: "choosing a voice fills in the details" |
| Changing the voice starts the details over | `voices`: "changing the voice starts the details over" |
| Can add a new voice | `voices`: "adds a voice" |
| Adding a voice with other choices | `voices`: "adds a voice with other choices" |
| Adding a voice without a display name | `voices`: "adds a voice without a display name" |
| Cancelling adds nothing | `voices`: "cancelling adds nothing" |
| Adding fails | `voices`: "reports that adding failed" |
| The same voice twice | `voices`: "refuses the same voice for the same language and model" |
| The same voice with another model | `voices`: "adds the same voice with another model" |
| Can disable and enable a voice | `voices`: "disables and enables a voice" |
| The switch goes back when saving fails | `voices`: "the switch goes back when saving fails" |
| Can change the gender in the list | `voices`: "changes the gender of a voice" |
| The gender goes back when saving fails | `voices`: "the gender goes back when saving fails" |
| A stored voice needs a gender and keeps its other choices | `voices`: "a stored voice without a gender needs one before it is used" |
| Can delete a voice | `voices`: "deletes a voice" |
| Answering No keeps the voice | `voices`: "answering No keeps the voice" |
| A voice already deleted in another tab | `voices`: "deleting a voice already deleted in another tab is no error" |
| Deleting fails | `voices`: "a voice stays when deleting fails" |
| Missing and unsupported genders are refused | `voices api`: "refuses missing and unsupported genders" (api: the page never sends them) |
| Voices, languages and models that are not offered are refused | `voices api`: "refuses voices, languages and models that are not offered" (api: the same) |
| A voice that is no longer offered can still be changed | `voices`: "disables a voice that is no longer offered" |
| Voices fits a phone screen | `settings`: "the Voices page and its dialog fit a phone screen" |
| Voices require permission to create decks | `voices api`: "refuses learners without permission to create decks" (api: the server's own check) |

### app-shell

| Scenario | Test |
| --- | --- |
| Navigating to the settings from the profile menu | `settings`, existing: "the profile menu leads to the Settings area", now ending on "Voices" |

## Risks / Trade-offs

- [The server does not start in production without the new Key Vault secret `elevenlabs-api-key`] →
  deployment is switched off; the pull requests name the secret to create first.
- [ElevenLabs lists `eleven_turbo_v2_5` as deprecated and suggests `eleven_flash_v2_5`] → the spec offers it
  and it still works; replacing it is one line in `MODELS` once the owner decides so.
- [ElevenLabs' documentation says Eleven v4 is available through its Text to Dialogue API] → no effect here,
  as no audio is made; F59 has to choose the request for each model.
- [Every visit to the page waits for ElevenLabs] → placeholder rows show meanwhile, and changes do not wait
  for it.

## Open questions

- **Changing a voice that was deleted in another tab**: the change fails with "Not found" and goes back; the
  row disappears with the next read, at the latest when the learner returns to the tab.
- **A stored voice in a language other than German or Hungarian**: it is kept but left out of the list, as
  the page has no group for it.
- **Enabling or disabling a voice without a gender, even when asked to without the page**: refused as
  invalid, like the disabled switch.
- **How a voice's label names its language**: read as a language code, such as "de", like the verified
  languages. A label in any other form is ignored.
- **The rule that only enabled voices with a gender are used**: nothing uses voices yet, so its test applies
  the rule to what the product remembers.
- **The reason given when something is refused as invalid**: the general "Bad request".
- **"Add voice" while the list is loading or after it failed to load**: shown but disabled.
