# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `sources.new_card_introduction` is in the database, `DIRECT` for every source. `server/src/sources/` writes it
  when a source is created (`enum NewCardIntroduction` has only `Direct`), and nothing reads it.
- `server/src/study/store.rs`: `queue()` gives the cards left in a session (ready, due before the end of the
  learner's day) in its order, with their state. `due_card()` reads one card's content by its type.
- `client/src/study/StudyPage.tsx`: "Start" runs `useStartSession`, "Continue" opens the known session at once. Both
  call `onSessionOpen`, which starts the Pomodoro, and mount `StudySession`, which asks for the next card. The time to
  reveal runs from the moment `StudyTurn` is mounted.
- `client/src/sources/SourceForm.tsx` is the form of both source dialogs.

## Goals / Non-Goals

**Goals:** one more step between opening a session and studying it, which only reads.

**Non-Goals:** any change to which cards a session holds, to grading, scheduling or the next-card route; remembering
that a preview was seen; refreshing a preview while it is read.

## Decisions

### Data model

- **No migration.** `sources.new_card_introduction` (`varchar(32) DEFAULT 'DIRECT' NOT NULL`) holds the setting, as the
  `db` skill's schema defines it. Reason: the column and its default are already there.
- **`TABLE` is stored for "Preview new cards in a table"**, `DIRECT` stays for "Start studying immediately".
  Reason: `schema.sql` names only the default, so the second value is chosen here (see Open questions).

### API

**`GET /api/study/sessions/{sessionId}/introduction?dueBefore=<end of the learner's day>`** (role `ReadDecks`) answers
200 with the new cards to preview, in the session's order:

```json
[
  { "type": "VOCABULARY", "id": "…", "word": "lernen", "hungarian": "tanulni", "english": "learn",
    "examples": [{ "german": "…", "hungarian": "…", "english": "…" }] },
  { "type": "SPEECH", "id": "…", "examples": [{ "german": "Guten Tag.", "hungarian": "Jó napot." }] },
  { "type": "GRAMMAR", "id": "…", "examples": [{ "german": "Heute [bin] ich müde.", "hungarian": "…" }] },
  { "type": "SIMPLE", "id": "…", "frontText": "Question", "backText": "Answer" }
]
```

- **`[]` when the source starts studying immediately, and when no new card is left.** 404 for an unknown session, 400
  for a missing `dueBefore`, 403 without the role. Missing translations are left out.
- **The server decides by the source's setting, in the same statement that reads the cards.** Reason: the setting
  that counts is the one at the start or continuation; a setting the client had cached could be outdated. The
  client then has one rule: preview what it gets, study when it gets nothing.
- **A route of its own, not part of the answer to starting a session.** Reason: continuing needs it too, and it starts
  nothing.
- **Only what the preview shows is sent.** Reason: no pictures, gender, forms, Swiss German, hint or topic can then
  appear by mistake.

**`/api/source` and `/api/sources`**: `newCardIntroduction` (`"DIRECT"` or `"TABLE"`) joins the answer to
`GET /api/source` and the bodies of `POST /api/sources` and `PUT /api/source`, where it is required like
`aiLanguage`. Anything else is 400. Reason: the form always sends its whole state, so nothing has to be kept on the
server's side.

### Server modules

- **`study/store.rs`: `introduction(conn, session_id, due_before)`** is one query over the session's cards, the cards,
  the session and its source: the filters of `queue()`, the state `NEW` and the setting `TABLE`, ordered by position.
  Reason: one statement is one snapshot, without a transaction.
- **The rule "ready and due before" moves into one function** used by `queue()`, `due_counts` and `introduction()`.
  Reason: this is its third use, and preview and studying must agree on it.
- **`CardContent::parse(card_type, data)`** is taken out of `due_card()`, with its own error type. Reason: both
  reads need it. `Translations` gains `en`.
- **`study/mod.rs`**: the handler, and `enum IntroducedCard`, tagged by type like `StudyCard`. Reason: a card type is
  told apart on the wire in the same way everywhere.
- **`sources/mod.rs`**: `NewCardIntroduction` gains `Table` and `Deserialize`, and becomes `pub(crate)` so the study
  query uses its stored value. `store::update` writes the column.

### Client: opening a session

- **`useOpenSession(sourceId)` replaces `useStartSession`** in `study/api.ts`: one mutation that takes the known session
  or `null`, starts one if needed and remembers it for the page, then reads the introduction. It gives
  `{ sessionId, newCards }`. Reason: starting and continuing become the same path with one pending state, which
  shows the loading placeholder as today. As a mutation it reads afresh on every press, is never served from a cache or
  refetched while it is read, and reports a failure like every other request.
- **`StudyPage` keeps the opened session and its `newCards`.** With new cards it shows `NewCardsPreview`; without, or
  after "Continue to study", it shows `StudySession`. Leaving the page drops both, so a return offers "Continue study
  session".
- **`onSessionOpen` is called when `StudySession` is about to be shown**: at once without new cards, else on "Continue
  to study". Reason: this alone gives the Pomodoro its new starting moment; `pomodoro.ts` stays as it is.
- **`StudySession` is mounted only then.** Reason: the study keys, the turn indicator, the dots, the next card and the
  time to reveal all begin with it, so during the preview there is nothing to switch off.

### Client: the preview (`client/src/study/NewCardsPreview.tsx`)

- **From top to bottom**: `h1` "Meet your new cards", the text, `h2` "Today's new cards (N)", the area with the table,
  "Continue to study". The table is named by the `h2` (`aria-labelledby`). Reason: the name stays in view while
  the table scrolls.
- **The area is a `role="region"` named "New cards preview" with `tabIndex={0}`**, a visible focus ring and
  `overflow-y-auto`. Reason: the browser then scrolls it by pointer and by keyboard without any code.
- **The page is a column as high as `main`, in which only the area shrinks**, to a minimum height; below that `main`
  scrolls. Reason: the button stays in view on usual screens and reachable on a phone held sideways.
- **shadcn `Table` with `table-fixed`, two equal columns, cells that wrap, break long words and align to the top.**
  Reason: `table-fixed` keeps the width of the screen whatever the texts are.
- **`CardRow` switches on the type.** A simple card uses `Markdown` on both sides, as the flashcard does. The others
  become a list of texts `{ german?, hungarian?, english? }`: a vocabulary card's word first, then every example.
  The first column shows the German texts, the second each text's Hungarian and English, one paragraph each, missing
  ones left out. The word is larger and semibold. Paragraphs carry `lang` (`de`, `hu`, `en`), so screen readers
  pronounce them right.
- **Grammar sentences are not passed through `gaps.ts`.** Reason: the preview shows them as written, with brackets.

### Client: the setting

- **`SourceForm` gets a `Select` "New card introduction"** as the first field of "Study Settings", outside the
  condition on the source type, with the help text as `FieldDescription` linked by `aria-describedby`.
  `emptySourceForm` presets `DIRECT`; `EditSourceDialog` fills it from the source and sends it. Reason: it is the same
  pattern as "AI Interaction Language".

### External services and tests

- No external service is involved, and no new mock.
- **New `test/tests/new-card-introduction.ui.test.ts`**; the other tests join the files of their capability.
- **`db.ts`**: `createSource` takes `newCardIntroduction`, `DIRECT` by default. **`cards.ts`**: a vocabulary card's
  `hungarian` becomes optional, examples and grammar cards take `english`.
- **Cells are compared as lines** with `textLines` (`app.ts`), which checks texts and their order; whole tables with
  `tableData`.
- **Who starts a session studied together is drawn at random.** The preview does not show it, so the test removes
  and starts the session until the database names the wanted starter, as `startSessionWith` does by the indicator.
- **Time** uses Playwright's clock: a fixed time for the time to reveal, `fastForward` for the Pomodoro.
- **API tests** cover only what no page sends: reading the introduction without the role, and an unknown setting.
- No unit tests: nothing here is a complex utility.

## Scenario coverage

`intro` is `test/tests/new-card-introduction.ui.test.ts`, `pomodoro` is `test/tests/study-pomodoro.ui.test.ts`,
`sources` is `test/tests/sources.ui.test.ts`, `study` is `test/tests/card-study.ui.test.ts`. All are `ui` tests.

| Scenario | File | Test title |
| --- | --- | --- |
| Only the session's new cards are previewed before studying | intro | "previews only the session's new cards before studying" |
| Default introduction starts studying directly | intro | "a source starts studying directly by default" |
| A session with only review cards skips the preview | intro | "a session with only review cards skips the preview" |
| A session without cards skips the preview | intro | "a session without cards skips the preview" |
| New cards are listed in the session's order | intro | "lists new cards in the session's order" |
| Drafts and cards due tomorrow are not previewed | intro | "does not preview drafts and cards due tomorrow" |
| Studying together previews both people's new cards | intro | "studying together previews both people's new cards: [starter] starting", one each |
| Continuing previews the remaining new cards | intro | "continuing previews the remaining new cards" |
| A skipped new card is still previewed | intro | "a skipped new card is still previewed" |
| Reloading during the preview | intro | "reloading during the preview offers to continue" |
| Switching sources during the preview | intro | "switching sources during the preview keeps the session" |
| Changing the setting during the day | intro | "changing the introduction applies to today's session" |
| Columns and count | intro | "the preview table has two columns and counts its cards" |
| A vocabulary card with two examples | intro | "previews a vocabulary card with all its examples" |
| Preview supports every card type | intro | "previews every card type" |
| The words to practise in a grammar sentence can be read | intro | "previews a grammar sentence with its words to practise" |
| A formatted simple card | intro | "previews a formatted simple card" |
| A word without translation or examples | intro | "previews a word without translation or examples" |
| Study keys do nothing during the preview | intro | "study keys do nothing during the preview" |
| Reading time does not count for the first card | intro | "reading the preview does not count as time to reveal" |
| Many new cards on a phone and on a desktop | intro | "many new cards fit the screen: [width] by [height]", one per screen, scrolling by pointer and by keyboard |
| The Pomodoro starts after the preview of new cards | pomodoro | "the Pomodoro starts after the preview of new cards" |
| A running Pomodoro runs on during the preview | pomodoro | "a running Pomodoro runs on during the preview" |
| A finished Pomodoro starts afresh only after the preview | pomodoro | "a finished Pomodoro starts afresh only after the preview" |
| Studying goes on after the preview when the Pomodoro cannot be saved | pomodoro | "studying goes on after the preview when the Pomodoro cannot be saved" |
| Starting a study session starts the Pomodoro | pomodoro | "starting a study session starts the Pomodoro" (exists) |
| Continuing a study session starts the Pomodoro when none is running | pomodoro | "continuing a study session starts the Pomodoro when none is running" (exists) |
| Studying again after the time is up starts a fresh Pomodoro | pomodoro | "studying again after the time is up starts a fresh Pomodoro" (exists) |
| The choice is offered when adding a source, on a desktop and on a phone | sources | "adding a source offers the new card introduction: [width] by [height]", one per screen |
| The choice is offered before a source type is chosen | sources | "the new card introduction is offered before a source type is chosen" |
| The preview setting persists | sources | "the preview setting persists" |
| New source saves the introduction selected in its creation dialog | sources | "creates a source that previews its new cards" |
| The preview can be turned off again, on a desktop and on a phone | sources | "the preview can be turned off again: [width] by [height]", one per screen |
| Saving other changes keeps the introduction | sources | "saving other changes keeps the introduction" |
| Cancelling keeps the introduction | sources | "cancelling keeps the introduction" |
| Creating a JSON source with simple cards | sources | "creates a JSON source with simple cards" (exists) |
| The earliest due card is shown first | study | "shows the earliest due card first" (exists) |
| Draft cards are not studied | study | "does not study drafts" (exists) |
| Cards with in review readiness not shown on study page | study | "does not study cards waiting in review" (exists) |
| Cards due later today are included but cards due tomorrow are not | study | "includes cards due later today but not tomorrow" (exists) |
| Starting with nothing due shows the empty state | study | "starting with nothing due shows that all is caught up" (exists) |
| Several gaps in one sentence | study | "a grammar sentence hides several gaps and fills them in on the back" (exists) |
| A sentence without gaps is shown whole on both faces | study | "a grammar sentence without gaps is shown whole on both faces" (exists) |

Beyond the scenarios, two `api` tests: "refuses the introduction without permission to read decks"
(`card-study.api.test.ts`) and "refuses an unknown new card introduction" (`sources.api.test.ts`).

## Risks / Trade-offs

- [Every start and continuation makes one more request, also for sources without a preview] → it is one small query,
  hidden by the placeholder that is shown anyway.
- [Continuing now waits for that request before the Pomodoro starts] → the existing Pomodoro tests stay green
  unchanged.
- [The preview is a snapshot: a card graded in another window stays listed] → studying asks for the next card
  afresh, and the next continuation previews what is then left.

## Open questions

What the specs leave open, and the simplest choice made:

- **The stored value of the preview setting** is `TABLE`. The schema only defines `DIRECT`. If the owner's database
  uses another word, only `NewCardIntroduction` and its wire value change.
- **When the new cards cannot be loaded**, the failure is reported like every failed request and the page offers
  "Continue study session", since the session has started. Studying does not begin without the preview.
- **A card whose stored content is unreadable** fails the preview, as it fails studying.
- **Adding a source under a taken identifier** replaces its introduction too, as the spec says for study settings.
- **Where the focus goes** when the preview appears or is left: it is not moved, as when a session opens today.
- **A Markdown table or a wide code block in a simple card** scrolls sideways inside its cell, as on the flashcard.
