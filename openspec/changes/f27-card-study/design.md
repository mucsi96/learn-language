# Design

## Context

See `proposal.md` for the motivation and `specs/card-study/spec.md` for the behavior. What exists:

- `client/src/study/StudyPage.tsx`: `StudySession` shows `AllCaughtUp` when `next-card` answers
  `null`. A grading is saved before the next card is fetched, so all gradings are stored by then.
  `StudyPage` is keyed by the source, so switching sources unmounts everything on it.
- `review_logs` holds every grading: rating, `review` (the moment, in UTC), `review_duration`
  (milliseconds to reveal, or null) and `learning_partner_id` (null for the learner, and set to null
  when the partner is deleted). `study_session_cards` holds the session's cards, also those that have
  left the queue, and `study_sessions.study_mode` says whether it is studied together.
- `store::Turn` and `WireTurn` (`server/src/study/`) name the learner or a partner, and
  `TurnIndicator` (`client/src/study/turn.tsx`) turns that into the name shown.

## Goals / Non-Goals

**Goals:** all rules about results in one pure server function; a celebration that never depends on
the statistics.

**Non-Goals:** remembering anything new; statistics over several days or sources; any change to
which cards a session holds, their order, grading or scheduling.

## Decisions

### API

- **`GET /api/study/sessions/{session_id}/statistics?dayStart=<ISO 8601>`**, role `ReadDecks`,
  answers 200 with one entry per block of figures, in the order they are shown:

  ```json
  [{ "who": null, "totalTimeMs": 12000, "averageTimeMs": 6000, "good": 1, "struggled": 1, "accuracy": 50 }]
  ```

  `who` is `null` for the whole session, else a `WireTurn` (`{"person":"LEARNER"}` or
  `{"person":"PARTNER","name":"Alice"}`). There is always at least one entry. Reason: the server
  knows the study mode and who graded, so the client only renders the list.
- **A route of its own**, not part of the `next-card` answer. Reason: failed statistics must leave
  "All caught up!" in place, and most `next-card` answers don't need them.
- Errors follow the module: 400 for a missing or malformed `dayStart`, 401, 403 without the role,
  404 for an unknown session. The start of the day comes from the client, as for the other study
  routes, because only the browser knows the learner's time zone.

### Server (`server/src/study/`)

- **New `statistics.rs`**, pure, no I/O. From the day's gradings, earliest first, each with card,
  person (`Option<i32>`), `Rating` and optional milliseconds, it gives `Figures { total_time_ms,
  average_time_ms, good, struggled, accuracy }`, either for the whole session or per person.
  - A result is all gradings with the same card and person, also in the whole session's figures.
    Its time is its first grading's, 0 when none is remembered; it is struggled when any rating is
    `Again` or `Hard`.
  - Results are kept in a `BTreeMap` keyed by `(person, card)`. Reason: `None` sorts first, so the
    learner comes first and partners follow in the order they were added.
  - Integers only. The average rounds down to a millisecond, which never changes the whole second
    shown; the accuracy rounds half up, `(200 * good + n) / (2 * n)`. Without results all are 0.
- **`store::session_statistics(conn, session_id, day_start)`** reads the session's `study_mode`
  (`None` when there is no such session), then in one query the `review_logs` with
  `review >= day_start` whose `card_id` is in the session's `study_session_cards`, left joined to
  `learning_partners` for the name, ordered by `(review, id)`. A session studied together with at
  least one grading gives the figures per person, any other the whole session's.
  An unknown stored mode or rating is an internal error, as in the module's other queries.
- **Handler `session_statistics`** in `mod.rs` maps the result to the wire type, reusing `WireTurn`.

### Data model

- None. `review_logs`, `study_sessions`, `study_session_cards` and `learning_partners` are used as
  the `db` skill's `schema.sql` defines them, and `review_logs_card_review_idx` serves the query.

### Client (`client/src/study/`)

- **`AllCaughtUp`** moves from `StudyPage.tsx` to its own file and takes the source and session. It
  shows `Confetti`, the texts as they are, and `SessionStatistics` below them. Reason: it is mounted
  each time the page comes to show "All caught up!" and only then, which is when both are wanted.
- **`Confetti.tsx`** with CSS keyframes in `index.css`:
  - A layer `fixed inset-0 z-50 overflow-hidden pointer-events-none`, so it covers the visible page
    including the header, takes no clicks and adds no scrolling.
  - About 80 small pieces with random place, size, turn, delay and duration, drawn once in a
    `useState` initializer, in the theme's primary, success, warn and destructive colours.
  - All pieces have landed after at most 4.5 s. The layer's own animation then fades it out, and its
    `animationend` (ignoring those bubbling up from pieces) removes it, at 5 s at the latest.
    Reason: WCAG 2.2.2 asks for a way to stop movement that lasts longer.
  - `aria-hidden="true"` with `role="img"` and `aria-label="Confetti"`. Reason: assistive technology
    skips it, while tests find it by role and name with `includeHidden`.
  - With `motion-reduce`, the pieces stand still, spread over the page, and only fade.
  - Alternatives: `canvas-confetti` is one more dependency and needs colours as hex values instead of
    theme variables; `motion` would run 80 animations from script where CSS is enough.
- **`useSessionStatistics(sourceId, sessionId)`** in `api.ts`, with `gcTime: 0` and
  `staleTime: Infinity`. Reason: the figures are fetched afresh each time the page is shown, never
  from an earlier visit, and don't change while they are on screen. The query client already reports
  a failure as a notification.
- **`SessionStatistics.tsx`**: nothing while loading or after a failure, else
  `<section aria-label="Session statistics">` with one block per entry.
  - A figure is `role="group"` with its name as `aria-label`, holding the value and the visible
    label.
  - "Accuracy" also holds the bar: a `role="meter"` named "Accuracy" with `aria-valuenow`,
    `aria-valuemin`, `aria-valuemax`, whose only child is the fill, as wide as the percentage.
  - A person's block is `role="group"` named "<name> statistics", with the name as an `h3` under the
    page's `h2` "All caught up!". Long names wrap.
  - The figures are in two columns, the accuracy over both. People's blocks are one below the other,
    and side by side from `sm` (640 px).
  - `formatTime(ms)` is a small function in this file: `Math.round(ms / 1000)` seconds, then "45s"
    or "2m 5s".
- **`usePersonName(turn)`** is taken out of `TurnIndicator` in `turn.tsx`, with the "Me" fallback;
  it gives `undefined` while the profile loads, and a person's block waits for it. Reason: the
  specs ask for the name the turn indicator shows, so there is one place for that rule.

### External services and test pod

- None involved, so no mock changes.

### Tests

- New `test/tests/session-statistics.ui.test.ts` for everything visible, and one refusal in
  `test/tests/card-study.api.test.ts`, which no UI can show.
- `statistics.rs` gets table-driven unit tests for what the app can't produce or the scenarios don't
  pin down: a Hard and an Easy grade, a grading without a time, an accuracy of 12.5% giving 13%,
  three people in order. Reason: it is the change's one complex utility.
- `db.ts`: `createReviewLog` gains `reviewDuration` (null by default) and `createStudySession` gains
  `studyMode` (`SOLO` by default), to arrange sessions already finished today.
- Locators: `confetti = page.getByRole("img", { name: "Confetti", exact: true, includeHidden: true })`,
  `statistics = page.getByRole("region", { name: "Session statistics", exact: true })`, and figures
  as `getByRole("group", { name, exact: true })` inside the region or a person's group.
- The bar's fill is measured as the width of the meter's child over the meter's own width.
- Seconds to reveal are set with `page.clock.setFixedTime`, as the existing reveal test does. It
  doesn't affect CSS animations.
- The test that uses the page while confetti falls pauses the page's animations first
  (`document.getAnimations()`), so the confetti can't end on its own before the source is switched.
- The browser's time zone is chosen as in `card-study.ui.test.ts`. Gradings arranged for today are
  dated now, so they never fall before the learner's midnight.
- Who starts a session studied together is random: tests whose outcome depends on it run once per
  starter, restarting the session until that person starts, as in `taking-turns.ui.test.ts`.

## Scenario coverage

In `test/tests/session-statistics.ui.test.ts`, type `ui`, unless another file is named.

| Scenario | Test title |
| --- | --- |
| Confetti celebration appears when all cards are caught up | "confetti falls once all cards are caught up" |
| The page can be used while the confetti falls | "the page can be used while the confetti falls" |
| Session statistics appear after completing all cards | "session statistics appear after the last card" |
| The statistics are shown again when returning the same day | "the statistics are shown again when returning the same day" |
| Statistics of a session in which nothing was graded | "a session without gradings shows zeros" |
| Each figure has its label | "each figure has its label" |
| Only today's gradings of the session's cards count | "only today's gradings of the session's cards count" |
| A card graded several times counts once | "a card graded several times counts once" |
| One wrong answer makes a card struggled | "one wrong answer makes a card struggled" |
| Accuracy is rounded to a whole percent | "the accuracy is rounded to a whole percent" |
| Only the first time a card is answered counts | "only the first time a card is answered counts" |
| Times of a minute or more show minutes and seconds | "times of a minute or more show minutes and seconds" |
| Full minutes and more than an hour | "full minutes and more than an hour are written in minutes" |
| Session statistics show each person when studying with a partner | "each person has their own statistics: Test starting" and "...: Alice starting" |
| A card that changed hands counts for both people | "a card that changed hands counts for both: Test starting" and "...: Alice starting" |
| A person who graded nothing has no figures | "a person who graded nothing has no figures: Test starting" and "...: Alice starting" |
| Nobody graded a card in a session studied together | "a session studied together without gradings shows the whole session" |
| A deleted partner's results count for the learner | "a deleted partner's results count for the learner" |
| Each person's figures carry their name | "each person's figures carry their name" |
| Two people's statistics on a desktop and on a phone | "two people's statistics are side by side on a desktop and stacked on a phone" |
| Failed statistics leave the celebration in place | "failed statistics leave the celebration in place" |
| Session statistics require permission to read decks | `card-study.api.test.ts` (`api`): "refuses session statistics without permission to read decks" |

The confetti test also checks that the layer covers the viewport, is not found without
`includeHidden`, and is gone in the end. One more test, "with reduced motion the confetti stands
still", covers the choice made below.

## Risks / Trade-offs

- [Confetti lasts only seconds, so a slow CI machine could miss it] → tests look for it right after
  "All caught up!", and pause animations where they need it for longer.
- [The statistics arrive after the texts] → they are the last thing on the page, so nothing moves.
- [The confetti layer is above menus and dialogs] → it takes no clicks and is gone within 5 s.

## Open questions

What the specs leave open, and the simplest choice made:

- **Reduced motion**: the specs ask for confetti without exception. It is still shown, but stands
  still and fades, as the accessibility rules ask.
- **While the statistics load**: nothing is shown in their place; the celebration is there already.
- **A session finished after midnight**: the day is the one at the moment the statistics are
  fetched, so gradings made before midnight don't count, as the spec says for other days.
- **More than one partner in a session**, possible when the source's partner is changed during the
  day: each has a block, after the learner's, in the order the partners were added.
- **A card graded by both the learner and a partner deleted since**: its gradings are all the
  learner's now, so they are one result.
- **An accuracy exactly between two percents** is rounded up, as times are.
