## Context

The specs ask for:

- a study session that starts while its source has a learning partner to be studied together: its
  cards alternate between the learner (first, third, ...) and the partner (second, fourth, ...) in
  the session's order, decided once when the session starts and kept for the learner's day, whatever
  happens to the source's partner afterwards;
- a card keeping its person when it is skipped, graded Incorrect, graded while not new, or when the
  session is continued later, so the same person can have two turns in a row;
- a turn indicator, a polite status named "Current turn" in the header's navigation directly before
  the source switcher, showing the partner's name or the learner's first name (sign-in first name,
  else first word of the full name, else "Me"), visible while a card of a together session is shown
  (hidden or revealed), and not before the session is started or continued, not while the
  switcher's placeholder is shown, not on "All caught up!", and never for a session studied alone;
- every grading remembering who answered (the partner on the partner's turn, otherwise no partner);
- deleting a partner turning their cards of today's sessions into the learner's (the indicator
  still shown) and their past gradings into gradings without a partner.

What exists:

- `schema.sql` (db skill) already holds everything this needs: `study_sessions.study_mode
  varchar(50) DEFAULT 'SOLO'`, `study_session_cards.learning_partner_id` and
  `review_logs.learning_partner_id`, both with `ON DELETE SET NULL` foreign keys to
  `learning_partners` (added by the `create_learning_partners` migration), and
  `sources.learning_partner_id` (F22).
- `server/src/study/`: `store::start_session` (locks the source row, reads its limits, inserts the
  session and its cards from `session_cards::select`), `store::next_card` (`DueCard`),
  `store::move_to_back`, `store::skip`, `store::grade` (writes `NewReviewLog` with
  `learning_partner_id: None`), and the handlers in `mod.rs` (`StudyCard` wire enum).
- Client: `App.tsx` renders the header (`Learn language` link, `SourceSwitcher` on study pages,
  `ProfileMenu`) inside a plain `div`, and `StudyPage` in `<main>`; `StudyPage` holds the started
  or continued session in local state, and `StudySession` shows `useNextCard`'s card, the loading
  placeholder or `AllCaughtUp`. `SourceSwitcher` shows the "Loading sources" placeholder while
  `useDueCounts` is pending. `ProfileMenu` reads `/oauth2/userinfo` (query key `["profile"]`,
  `staleTime: Infinity`) through `profile/user.ts` (`UserInfo`, `displayedName`).
- Tests: `test/db.ts` (`createSource` with `learningPartnerId`, `createLearningPartner`,
  `createCard`, `getReviewLogs` returning `learningPartnerId`), `test/auth.ts` (`answerUserInfo`,
  `UserInfo`), the time-zone choice in the study tests that keeps the browser's day open for cards
  coming back the same day.

## Goals / Non-Goals

**Goals:** turns assigned at session start and kept for the day; the turn indicator; the partner
remembered on every grading; deleting a partner handing their turns and gradings to the learner.

**Non-Goals:** re-sharing cards after a grading to keep the turns even (F24), harder cards per
person (F25), per-person results (F27); any change to studying alone.

## Decisions

### Data model

- **No migration.** The session's mode goes in `study_sessions.study_mode`: `'SOLO'` (the
  column's default, studied alone) or `'WITH_PARTNER'` (studied together). Each card's person goes
  in `study_session_cards.learning_partner_id`: the partner's id for the partner's cards, `NULL` for
  the learner's. Each grading's person goes in `review_logs.learning_partner_id`. Reason: the
  columns exist in `schema.sql`; keeping the mode on the session (not derived from the cards) is what
  keeps the indicator after the partner is deleted and every card's partner becomes `NULL`.
- **Deleting a partner needs no code.** `study_session_cards_partner_fkey` and
  `review_log_learning_partner_fkey` are `ON DELETE SET NULL`, so the existing
  `DELETE /api/learning-partners/{id}` turns the partner's session cards and gradings into the
  learner's, keeping the rows. Reason: the schema already states the rule.
- `schema.sql` is unchanged; `'WITH_PARTNER'` is a new value of an existing status string column.

### Server (`server/src/study/`)

- **`StudyMode` enum** (`Solo`, `WithPartner`) with `as_str()` and `parse()`, next to
  `session_cards.rs`'s other session rules. Reason: one place for the stored strings, as
  `CardState` does for card states.
- **`session_cards::take_turns(held, partner: Option<i32>) -> Vec<(T, Option<i32>)>`**: pairs each
  held card, in the session's order, with its person: `None` (learner) at even positions, `partner`
  at odd ones; every card is the learner's without a partner. Pure; covered by the e2e scenarios
  (too small for a unit test).
- **`store::start_session`** reads `sources::learning_partner_id` in the same locked select as the
  limits, inserts the session with `study_mode` `WithPartner` when the source has a partner (else
  `Solo`), and inserts every session card with its `learning_partner_id` from `take_turns`. An
  existing session of the day is returned untouched. Reason: decided once, at start, under the
  source lock that already makes concurrent starts give one session; continuing never reads the
  source's partner, so later partner changes apply from the next session.
- **Skipping and grading keep the person**: `move_to_back` changes only `position`, so nothing
  changes there.
- **`store::next_card`** also left-joins `learning_partners` on the session card and joins
  `study_sessions`, selecting `study_mode`, and returns `DueCard { turn: Option<Turn>, .. }`, with
  `pub enum Turn { Learner, Partner(String) }`: `None` for a solo session, `Partner(name)` for a
  card whose partner still exists, `Learner` otherwise. An unknown stored mode is an error
  (`NextCardError::Mode`), like an unknown card type. Reason: the turn belongs to the card shown, so
  it travels with it in one request and can never disagree with it.
- **`GET /api/study/sessions/{session_id}/next-card`** (`ReadDecks`, unchanged otherwise) answers
  the card with one more field, `turn`, through a wire struct `NextCard { #[serde(flatten)] card:
  StudyCard, turn: Option<WireTurn> }`, where `WireTurn` is
  `#[serde(tag = "person", rename_all = "UPPERCASE")] enum { Learner, Partner { name } }`:
  - studied alone: `"turn": null`;
  - learner's turn: `"turn": { "person": "LEARNER" }`;
  - partner's turn: `"turn": { "person": "PARTNER", "name": "Alice" }`.
  `null` (no card left) stays `null`. Reason: flattening keeps the card's shape, so the client's card
  types and the flag mutation's cache update stay as they are; the tagged enum makes "a partner
  without a name" unrepresentable.
- **`store::grade`**: after `move_to_back` confirms the session holds the card, reads that session
  card's `learning_partner_id` and writes it as the review log's `learning_partner_id` (replacing
  the hard-coded `None`). Reason: the person of the card graded is the person who answered; the
  session card row is already locked by the move, so a concurrent partner deletion waits and then
  clears the new review log too.
- `POST /api/study/sessions`, `/today`, `/skips` and `/grades` keep their payloads and status codes.

### Client

- **Header navigation (`App.tsx`)**: the header's left group becomes `<nav aria-label="Main">`
  (the "Learn language" link, then on study pages the source switcher). Reason: the spec places the
  indicator "inside the header's navigation"; the group already is the app's navigation.
- **`client/src/study/turn.tsx`**:
  - `TurnSlotProvider` (in `App`, around header and main): a context holding the header element the
    turn indicator renders into, set through a callback ref.
  - `TurnSlot`: an empty `<span className="contents">` registering itself as that element. The
    `SourceSwitcher` renders it directly before its button, only once the sources are loaded.
    Reason: the indicator then exists only where the spec allows it, never next to the placeholder.
  - `TurnIndicator({ turn })`: `createPortal` into the slot (nothing when there is none) of
    `<p role="status" aria-live="polite" aria-label="Current turn">` showing the name, styled as a
    small `Badge`-like pill (`bg-secondary text-secondary-foreground`, truncating, `shrink-0` max
    width so the switcher still fits a 390 px screen). The name is `turn.name` on the partner's turn,
    else `useUserInfo(firstName)`'s data (empty while the profile loads).
  Reason: the session's state stays in `StudyPage`, which owns it; a portal is React's way to show a
  piece of a page in the layout's header without lifting that state into `App`.
- **`StudySession`** renders `<TurnIndicator turn={card.turn} />` next to `StudyTurn` when a card
  is shown and `card.turn` is not `null`. It is not rendered while the session is not started or
  continued (no `StudySession`), while the next card loads, or on "All caught up!". Reason: the
  indicator follows the card shown, so it stays while the answer is revealed and changes with each
  next card.
- **`client/src/study/api.ts`**: `Turn = { person: "LEARNER" } | { person: "PARTNER"; name: string }`
  and `NextCard = StudyCard & { turn: Turn | null }`; `useNextCard` returns `NextCard | null`.
- **`client/src/profile/user.ts`**: `UserInfo.additionalClaims` gains `given_name`; new pure
  `firstName(user)`: `given_name` trimmed when not blank, else the first word of the trimmed
  `name` when not blank, else `"Me"`. **`client/src/profile/api.ts`**: `useUserInfo(select)`
  (key `["profile"]`, `staleTime: Infinity`), now also used by `ProfileMenu` with
  `displayedName`. Reason: one query for the profile, two derived views; `given_name` is the
  standard OIDC claim for a first name, passed through like `name`.

### External services

- None new. The gateway stand-in in the tests answers the profile; `test/auth.ts`'s `UserInfo`
  gains `additionalClaims.given_name`. In production the gateway must pass the `given_name` claim
  through, as it does `name`; until it does, the first word of the full name is shown (see Open
  questions).

### Tests

- New `test/tests/taking-turns.ui.test.ts` for every scenario of this change, using the study tests'
  time-zone choice (cards graded today come back before the learner's midnight) and local
  `createVocabularyCard`, `turnIndicator(page) = page.getByRole("navigation", { name: "Main" })
  .getByRole("status", { name: "Current turn", exact: true })`, `switcher(page, name)`,
  `flashcard`/`cardHeading`, `startButton`, `continueButton`, `correctButton`, `incorrectButton`,
  `revealCard` helpers.
- "next to the button" is asserted by both being in the header's navigation and the indicator's
  bounding box ending at or before the switcher's start on the same row.
- Changing a source's partner is done through the Edit Source dialog on the Sources page; deleting
  through the Learning Partners page (both UI, as the scenarios say).
- `test/db.ts` already returns `learningPartnerId` from `getReviewLogs`; nothing to add there.

## Scenario coverage

All in `test/tests/taking-turns.ui.test.ts` (ui):

| Requirement | Scenario | Test title |
| --- | --- | --- |
| Studying together with the source's partner | Turns alternate between the learner and the partner | "turns alternate between the learner and the partner, also after a reload" |
| A card keeps its person | A card keeps its person, so a person can have two turns in a row | "a card keeps its person when skipped or graded Incorrect" |
| Turn indicator on the study page | Study page shows turn indicator when source has learning partner | "the turn indicator stands in the header's navigation before the source switcher" |
| Turn indicator on the study page | Study page keeps turn indicator visible when card is revealed | "the turn indicator stays while the answer is revealed" |
| When the turn indicator is hidden | No turn indicator before the session starts | "no turn indicator before the session starts" |
| When the turn indicator is hidden | The turn indicator disappears when everything is caught up | "the turn indicator disappears when everything is caught up" |
| No turn indicator when studying alone | Study page does not show turn indicator when source has no partner | "no turn indicator for a source without a partner" |
| Name shown for the learner's turn | The partner's turn shows the partner's name | "the partner's turn shows the partner's name" |
| Name shown for the learner's turn | The learner's turn shows their first name | "the learner's turn shows their first name, else the first word of their name, else Me" (three profiles via `answerUserInfo`, reloading and continuing between them) |
| Who answered each grading | Review log records learning partner when grading | "each grading remembers who answered" |
| Who answered each grading | Review log has null learning partner when source has no partner | "a grading without a partner remembers no partner" |
| A session keeps its partner for the day | Changing the source's partner does not change today's turns | "changing the source's partner does not change today's turns" |
| A session keeps its partner for the day | A partner given after the session started does not join it | "a partner given after the session started does not join it" |
| Deleting a partner who took turns | Deleting the partner hands their turns to the learner | "deleting the partner hands their turns and gradings to the learner" |

Gradings are read with `getReviewLogs` (`expect.poll`) and compared on `learningPartnerId` (the id
`createLearningPartner` returned, or `null`).

## Risks / Trade-offs

- The indicator is mounted anew for each card (it disappears while the next card loads), so some
  screen readers may not announce the new name as a change of a live region. Acceptable: the name is
  in a status, and the flashcard itself changes at the same time.
- `display: contents` on the slot keeps the indicator a direct flex item of the navigation; it has
  no role of its own, so the accessibility tree is unaffected.
- A together session started before this change does not exist (every stored session is `'SOLO'`),
  so no data needs converting.

## Open questions

- **Which sign-in field is the first name**: the OIDC `given_name` claim, read from the profile's
  `additionalClaims.given_name`. If the gateway does not provide it, the first word of the full name
  is shown, as the spec's fallback says.
- **Name while the profile is still loading**: the indicator is shown with no text until the profile
  answers; on a failed profile it shows "Me" (no first name, no full name).
- **Stored value for a together session**: `'WITH_PARTNER'` in `study_mode` (the schema names only
  the default `'SOLO'`).
- **Partner's name as added**: shown exactly as stored (already trimmed when added), truncated with
  an ellipsis only visually when too long for the header.
