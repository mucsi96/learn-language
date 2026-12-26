## Context

The specs ask for two things:

- **Starting a session applies the source's limits** (`card-study`). Of the ready cards due before
  the end of the learner's day, earliest due first, a session takes at most the card limit, and of
  those keeps every card that is not new and at most the new-card limit of new cards, the earliest
  due ones. With a new-card limit, the cards that are not new come first and the new cards after
  them, each group earliest due first. Without one, the order stays plain due order. The limits are
  read when the session starts, so later changes don't touch today's session.
- **The source dialog shows and saves both limits** (`source-management`). "Card Limit" and "New Card
  Limit" are number fields under "Study Settings", before "AI Interaction Language". They are preset
  to 50 when adding a source, and show the source's limits (50 for one it lacks) when editing. A
  value below 1 disables "Create" and "Update". An empty field means no limit on "Create" and the
  previous value on "Update".

What exists:

- `sources.card_limit` and `sources.new_card_limit` (`integer`, nullable) are already in the db
  skill's `schema.sql` and the first migration, and in `schema.rs`. `sources::store::save` writes
  them, and `NewSource` fixes both at 50. `SourceChanges` and `store::update` don't touch them, and
  `GET /api/source` doesn't return them.
- `study::store::start_session` loads every ready card due before `day_end` ordered by
  `(due, id)` and stores them as `study_session_cards` positions 0..n. `next_card` serves them by
  position, and grading or skipping moves a card behind the others. Neither changes here.
- `study::due_counts::DueCounts::before_session` already counts a source's cards before its session
  starts with the same card-limit-then-new-card-limit rule, for the home page. Its caller passes an
  unset limit as 50, as the `study-dashboard` spec says.
- `client/src/sources/SourceForm.tsx` is shared by `AddSourceDialog` and `EditSourceDialog`.
  `sources/api.ts` holds `NewSource`, `SourceChanges` and `SourceDetails`.
- `test/db.ts` already has `createSource({ cardLimit, newCardLimit })` (both nullable, 50 by
  default) and `getSource()` returning both limits.

## Goals / Non-Goals

**Goals:** limited and ordered session start, limits in both source dialogs with validation, the
limits saved on create and update, and one place for the rule that picks a session's cards.

**Non-Goals:** no change to the home page counts for sources without limits (see Open questions),
to `next_card`, grading, skipping, or to the stored order of a started session.

## Decisions

### Server: one pure selection rule, `study/session_cards.rs`

- New module `server/src/study/session_cards.rs` with a pure function
  `pub fn select<T>(due_order: impl IntoIterator<Item = (T, CardState)>, limits: Limits) -> Vec<(T, CardState)>`
  and `pub struct Limits { pub cards: Option<usize>, pub new_cards: Option<usize> }`. It takes the
  first `cards` items (all when `None`) and drops new cards beyond the first `new_cards` (none
  dropped when `None`). When `new_cards` is `Some`, it then stably puts the cards that are not new
  first and the new ones after them. Reason: the rule (card limit first, then new-card limit, then
  order) is domain logic with edge cases. It belongs in one pure, unit-tested function, as the
  architecture skill's functional core asks.
- `DueCounts::before_session(states, card_limit, new_card_limit)` becomes
  `DueCounts::tally(session_cards::select(states.map(|s| ((), s)), limits).map(|(_, s)| s))`, with
  the caller still passing `Some(limit(stored))` (50 when unset). Reason: DRY. The home page count
  and the session start must agree on which cards a session holds, so they share the rule. Its
  table-driven unit tests move with the rule into `session_cards.rs`, and new cases cover the
  `None` limits and the ordering.
- `study::store::start_session` reads the source's `(card_limit, new_card_limit)` in the existing
  `SELECT ... FOR UPDATE` on the source (instead of only `id`). It loads `(cards::id, cards::state)`
  of the qualifying cards in `(due, id)` order, parses the state with `CardState::parse`, and inserts
  the `select` result as positions 0..n. A stored limit maps with `usize::try_from` (`None` stays
  `None`, a negative one counts as 0). Reason: this extends the existing transaction. The limits
  are read once, when the session starts, which gives "changing them later does not change a
  started session" without further code.
- `start_session` returns a `StartSessionError` (`Database`, `State(String)` for an unknown stored
  state), mapped to `AppError::Internal` in the handler, like `DueCountsError`. Reason: the same
  error pattern as the module's other store functions.

### Server: limits in the sources API

- `GET /api/source?id=` (`SourceDetails`) gains `cardLimit: number | null` and
  `newCardLimit: number | null`, read from the stored columns. Reason: the Edit dialog shows them.
- `POST /api/sources` (`NewSourceInput`) gains `cardLimit` and `newCardLimit`, each `number | null`.
  `null` stores no limit. `NewSource` keeps `card_limit: Option<i32>` and
  `new_card_limit: Option<i32>` instead of the fixed 50s, and `SourceRow` stores them as given.
  Reason: the dialog sends what the learner entered. An empty field means no limit.
- `PUT /api/source?id=` (`SourceChangesInput`) gains `cardLimit` and `newCardLimit`, each
  `number | null`. `null` keeps the stored value. `store::update` builds its changeset with Diesel's
  `AsChangeset` struct whose `Option` fields are skipped when `None`. Reason: "Update with an empty
  field keeps the previous value" is then the default `AsChangeset` behaviour, with no branching.
- Validation in the existing `try_from` conversions: a limit that is present must be at least 1,
  else serde rejects the body and the `extract::Json` wrapper answers 400 `{"error": ...}` (message
  "a session limit must be at least 1"). A shared `validated_limit(Option<i32>)` sits next to
  `validated_name_and_card_types`. Reason: the server enforces the same rule as the dialog, and
  untrusted input is parsed with `try_from` (server-stack, `rust-serde`).
- Both fields are plain `Option<i32>`, so a missing key reads as `null`, as serde does for `Option`
  fields by default. `deny_unknown_fields` stays. Reason: this is the simplest form, and the dialog
  always sends both keys.
- No migration and no `schema.sql` change. The columns exist as the db skill defines them.

### Client

- `sources/api.ts`: `NewSource` gains `cardLimit: number | null` and `newCardLimit: number | null`.
  `SourceChanges` (an `Omit` of it) inherits them. `SourceDetails` gains both, nullable.
- `SourceForm.tsx`: `SourceFormValues` gains `cardLimit: string` and `newCardLimit: string` (the
  text of the number field). `emptySourceForm` presets both to `"50"`, and
  `EditSourceDialog.formValues` sets `String(source.cardLimit ?? 50)`. Under "Study Settings",
  before "AI Interaction Language", two shadcn `Field`s with `FieldLabel` "Card Limit" and "New Card
  Limit" and `<Input type="number" min={1} step={1} inputMode="numeric">`. Their role is
  `spinbutton`, named by the label. A small pure helper `parseLimit(text): number | null | "invalid"`
  returns `null` for an empty field, the number for an integer of at least 1, and `"invalid"`
  otherwise. `complete` also requires neither limit to be invalid, so a limit below 1 disables
  "Create" and "Update". `onSubmit` sends the parsed numbers or `null`. Reason: one form serves both
  dialogs. Keeping the text lets the field be empty, which the specs give a meaning.
- `EditSourceDialog` passes `cardLimit` and `newCardLimit` on to `onUpdate`. `AddSourceDialog`
  needs no change beyond the type.
- The study page is unchanged: it shows whatever the session's order gives.

### Tests

- E2E `ui` tests in `test/tests/card-study.ui.test.ts` and `test/tests/sources.ui.test.ts`, which
  arrange limits through `createSource({ cardLimit, newCardLimit })` and assert stored limits with
  `getSource()`.
- New `test/db.ts` helper `todaySessionCards(sourceId): Promise<string[]>` returns the card ids of
  the source's latest session in position order. Reason: "today's session holds exactly ..." is
  stored and not shown, so the testing skill reads it back from the database.
- A `tile`/`count` locator pair, as in `study-dashboard.ui.test.ts`, is added to
  `card-study.ui.test.ts` for the home page assertions.
- `api` tests in `test/tests/sources.api.test.ts` for limits below 1 on create and update, which
  the dialog can't send.
- Unit tests (`cargo test`) for `session_cards::select`, table-driven.

## Scenario coverage

| Spec | Scenario | Test (file - title) | Type |
| --- | --- | --- | --- |
| card-study | Study session respects source card limit | `card-study.ui.test.ts` - "a session holds at most the source's card limit" | ui |
| card-study | Study session respects source new card limit | `card-study.ui.test.ts` - "a session holds at most the source's new-card limit of new cards" | ui |
| card-study | The card limit is applied before the new-card limit | `card-study.ui.test.ts` - "the card limit is applied before the new-card limit" | ui |
| card-study | Changing the limits does not change a session already started | `card-study.ui.test.ts` - "changing the limits does not change today's started session" | ui |
| card-study | The earliest due card is shown first | `card-study.ui.test.ts` - "shows the earliest due card first" (exists) | ui |
| card-study | Draft cards are not studied | `card-study.ui.test.ts` - "does not study drafts" (exists) | ui |
| card-study | Cards with in review readiness not shown on study page | `card-study.ui.test.ts` - "does not study cards waiting in review" (exists) | ui |
| card-study | Cards due later today are included but cards due tomorrow are not | `card-study.ui.test.ts` - "at 10:00 in the learner's time zone › includes cards due later today but not tomorrow" (exists) | ui |
| card-study | Starting with nothing due shows the empty state | `card-study.ui.test.ts` - "starting with nothing due shows that all is caught up" (exists) | ui |
| card-study | Most recently reviewed card moves to back of queue | `card-study.ui.test.ts` - "the most recently graded card moves to the back" (exists) | ui |
| card-study | Card graded with Incorrect reappears after other due cards | `card-study.ui.test.ts` - "a card graded Incorrect comes back after the other due cards" (exists) | ui |
| card-study | Cards that are not new come before new cards | `card-study.ui.test.ts` - "cards that are not new come before new cards" | ui |
| source-management | Edit dialog shows card limit and new card limit fields with defaults | `sources.ui.test.ts` - "the Edit Source dialog shows the card limit and the new-card limit" | ui |
| source-management | Can edit card limit and new card limit | `sources.ui.test.ts` - "edits the card limit and the new-card limit" | ui |
| source-management | A new source can be created with its own limits | `sources.ui.test.ts` - "creates a source with its own limits" | ui |
| source-management | A limit must be at least 1 | `sources.ui.test.ts` - "Update is disabled while a limit is below 1" | ui |
| source-management | Create is disabled while a limit is invalid | `sources.ui.test.ts` - "Create is disabled while a limit is below 1" | ui |
| source-management | Update requires a name and a card type | `sources.ui.test.ts` - "Update is enabled only with a name and a card type" (exists) | ui |
| source-management | Saving other changes keeps the limits | `sources.ui.test.ts` - "saving other changes keeps the limits" | ui |

Extra tests for the rules without a scenario:

- `sources.ui.test.ts` - "creating with an empty limit leaves the source without it" and "updating
  with an empty limit keeps the stored one" (ui).
- `card-study.ui.test.ts` - "a source without limits studies every due card in due order" (ui), for
  a source with both limits unset (`null`).
- `sources.api.test.ts` - "refuses a source with a limit below 1" and "refuses to change a limit to
  below 1" (api).
- `session_cards.rs` unit tests: card limit only, new-card limit only, both, neither, and the order
  with and without a new-card limit.

## Risks / Trade-offs

- A session can hold fewer cards than the card limit while more are due, because dropped new cards
  aren't replaced. The spec asks for this.
- Loading every qualifying card's id and state, then limiting in Rust, reads more rows than a SQL
  `LIMIT`. A source's due cards are at most a few thousand, so this is fine. It keeps the rule in
  one pure function shared with the home page counts.

## Open questions

- **Unset limits on the home page versus the session.** `study-dashboard` counts an unset limit as
  50, while `card-study` and `source-management` say a source without a limit isn't limited by it
  when the session starts. For a source with unset limits and more than 50 due cards, the tile
  before the session can show fewer cards than the session then holds. Only sources created with an
  empty field (or arranged that way) have unset limits. The design implements both specs as written
  and keeps the dashboard's 50. The owner may want to align the dashboard spec later.
- **A limit that isn't a whole number** (such as "2.5") is treated like one below 1: the button is
  disabled, and the server refuses a non-integer through `i32` deserialization. This is the
  simplest rule consistent with "at least 1" for a count of cards.
- **An empty field on "Update"** sends `null`, and the server keeps the stored value. A source that
  lacks a limit and is updated with the shown "50" gets 50 stored, since the field holds 50.
- **Validation messages**: the specs only ask for disabled buttons. No inline error text is shown.
