# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **One function decides which texts need audio**: `texts::needed(card_type, data)` in `server/src/cards/audio/texts.rs`. It
  has two callers. `GET /api/cards/missing-audio` counts the cards, and tells the page which texts to have read and which
  languages need a voice. `POST /api/card/audio` checks and stores what was read, and deletes the audio of all other texts.
- **The Cards In Review page counts anew each time it is opened** (`useCardsMissingAudio`, `gcTime: 0`), also within the app.
- **The Voices page** (`client/src/voices/VoicesPage.tsx`) shows a switch per voice, which changes at once and goes back when
  saving fails. The preview makes its texts from the card on the page and never asks which texts need audio.

## Goals / Non-Goals

**Goals:** every rule about texts needing audio follows the choice through the one function that already decides it.

**Non-Goals:** no module for further audio settings, no change of the preview, of making audio on the client or of studying
(F74).

## Decisions

### Data model

- **`audio_settings`**, exactly as in the `db` skill's `schema.sql`, created with `CREATE TABLE IF NOT EXISTS` by the
  migration `create_audio_settings`. Reason: a choice already stored there is kept.
- **The choice is the row `front-disabled`**: 1 is off, 0 is on, and no row is on. Reason: the spec gives the name and the
  values. The migration adds no row, so "never changed" needs no setup.

### API

Both routes are behind `CreateDeck`. Reason: the spec, and it is the permission of the whole Voices page.

| Route | Answer |
| --- | --- |
| `GET /api/front-audio` | 200 `{ "isEnabled": true }` |
| `PUT /api/front-audio` with `{ "isEnabled": false }` | 204; 400 when `isEnabled` is missing or no boolean, or with any other field |

- **The API says "enabled", only the stored value says "disabled".** Reason: page and rules are about front audio being on,
  so the negation stays in one place, the store.
- **A route of its own instead of a field of `GET /api/voices`.** Reason: that one asks ElevenLabs and fails with it, and the
  switch and the lists must not affect each other.
- **`GET /api/cards/missing-audio` and `POST /api/card/audio` keep their shapes.**

### Server

- **New module `server/src/front_audio/`**: `mod.rs` with the two routes, `store.rs` with `is_enabled(conn)` and
  `set_enabled(conn, bool)` (an upsert). `front_audio::is_enabled` is what other modules use. Reason: both the Voices page and
  the cards' audio need it, and neither owns it.
- **`texts::needed` gets a third argument, `front_audio: bool`.** Without it, Hungarian texts are left out. Reason: the front
  of a card is what is Hungarian, except for a grammar card's sentence, which is German and is still read. Leaving them out
  here covers the count, the languages, the texts to read and what is deleted.
- **`list_missing` reads the choice once per request, `store::complete` within its transaction.** Reason: what is stored and
  deleted follows the choice at that moment, whatever the page was told when it counted.

### Client

- **New `client/src/voices/front-audio.ts`**: `useFrontAudio()` returns whether front audio is on, or `undefined` until it is
  known and when loading failed; `useChangeFrontAudio()` saves it. As for voices, a change being saved shows over the loaded
  choice, changes are saved one at a time (`scope`), and a failed one no longer shows and is reported by the app's
  `QueryClient`.
  - Query key `["front-audio"]`. Reason: reads below `["voices"]` are cancelled when a voice changes.
  - `gcTime: 0`. Reason: a page opened later must not first show an outdated choice.
  - A saved change cancels a read under way and then sets the choice, also when none was loaded. Reason: that read may have
    been answered before the change.
- **New `client/src/voices/FrontAudioSwitch.tsx`**: a horizontal `Field` with a `Switch` and the `FieldLabel` "Front audio", as
  "Enabled" in the add dialog. Without a known choice it renders nothing. `VoicesPage` puts it above `VoiceGroups` in the same
  column, whatever that shows. Reason: the visible label is the name, and the row fits any screen.
- **Nothing tells the Cards In Review page about a change.** Reason: it counts anew when it is opened.

### External services and how the test pod mocks them

No new ones: `mock_ai` reads texts as before. Loading and saving that fail or take a while are arranged with `page.route`, as
in the other tests of the page. `db.ts` gets:

- `setFrontAudio(isEnabled)` stores the row, and `rememberedFrontAudio()` returns the stored value, or `undefined` without one;
- `forgetFrontAudioSetup()` has the next start of the server run the migration again.

`resetState` already empties every table, so each test starts with front audio on.

## Scenario coverage

`voices` is `test/tests/voices.ui.test.ts`, `voices api` is `test/tests/voices.api.test.ts`, `audio` is
`test/tests/card-audio.ui.test.ts` and `preview` is `test/tests/voice-preview.ui.test.ts`. All but those in `voices api` are
`ui` tests.

| Scenario | Test |
| --- | --- |
| Displays the front audio switch | `voices`: "front audio is on until it is turned off" |
| The switch shows that front audio is off | `voices`: "shows above the voices that front audio is off" |
| The switch on a phone-sized screen | `voices`: "the front audio switch fits a phone screen" |
| Front audio stays off | `voices`: "front audio stays off" |
| Front audio is turned on again | `voices`: "turns front audio on again" |
| Voices and audio stay as they are | `voices`: "turning front audio off changes no voice, card or audio" |
| The switch goes back when saving fails | `voices`: "the front audio switch goes back when saving fails" |
| The switch appears once the choice is known | `voices`: "the front audio switch appears once the choice is known" |
| Loading the choice fails | `voices`: "a front audio choice that fails to load leaves the voices" |
| A stored choice is kept | `voices`: "setting up keeps front audio <off or on>", one test per value |
| Only front-side audio is missing | `audio`: "misses no front-side audio while front audio is off" |
| All audio is there | `audio`: "keeps front-side audio while front audio is off" |
| Front-side texts are not read | `audio`: "reads no front-side texts while front audio is off" |
| Sentence and grammar cards without a Hungarian voice | `audio`: "needs no Hungarian voice while front audio is off" |
| Front-side audio is deleted when other audio is made | `audio`: "deletes front-side audio when other audio is made" |
| Turning the switch changes which cards are counted | `audio`: "turning front audio off and on changes which cards are counted" |
| A Hungarian voice is previewed | `preview`: "a Hungarian voice is heard while front audio is off" |
| Front audio requires permission to create decks | `voices api`: "refuses front audio without permission to create decks" |
| A change without a choice is refused | `voices api`: "refuses a change of front audio without a choice" (the page never sends one) |
| Only the chosen example is read | `audio`: "reads only the chosen example" (exists) |
| Missing and blank texts need no audio | `audio`: "missing and blank texts need no audio" (exists) |
| A changed text needs new audio | `audio`: "a changed text needs new audio" (exists) |
| Audio of the same text in the other language counts | `audio`: "audio of the same text in the other language counts" (exists) |
| Simple cards need no audio | `audio`: "simple cards need no audio" (exists) |
| A sentence card gets audio | `audio`: "a sentence card gets audio" (exists) |
| A sentence card without a Hungarian translation | `audio`: "a sentence card without a Hungarian translation needs only German audio" (exists) |
| Only the first of several sentences | `audio`: "reads only the first of several sentences" (exists) |

- **Unit tests**: the existing ones of `texts::needed` pass `true`, and "needs only the German texts without front audio" adds
  a table of one card per kind. Reason: that function is already unit tested as the place of these rules.
- "turning front audio off and on changes which cards are counted" waits until each choice is stored before it opens the Cards
  In Review page, which it does within the app, and for the count to be answered before it expects no button.

## Risks / Trade-offs

- [The Cards In Review page is opened in the instant before a change is saved, so it counts with the choice before it] → the
  next opening counts right. Audio made until then is stored by the choice at that moment, so nothing wrong is kept.
- [Front audio is turned off in another tab while audio is being made] → Hungarian texts already read are paid for but not
  stored.
- [Front audio is turned on in another tab while audio is being made] → cards counted without their Hungarian texts fail with
  "The card was changed meanwhile", keep what they had and are counted again when the work ends.

## Open questions

- **Where exactly the switch is**: in the column of the lists, below the page's heading. The spec asks only for "above the lists
  of voices".
- **Whether something stands in for the switch while it loads**: nothing does. The spec asks only that no switch is shown.
- **A choice that was loaded and then fails to be refreshed in the background**: the switch stays, as the voices do, and the
  failure is reported.
- **A stored value other than 0 and 1**: counts as on. The product never stores one.
