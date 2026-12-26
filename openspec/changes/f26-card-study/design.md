# Design

## Context

See `proposal.md` for the motivation and `specs/card-study/spec.md` for the behavior. What exists:

- `GET /api/study/sessions/{session_id}/next-card?dueBefore=` returns the first card, by
  `study_session_cards.position`, that is ready to study and due before the end of the learner's
  day, with its `turn`, or `null` (`server/src/study/store.rs`, `next_card`). The cards passing
  that filter, in that order, are exactly the ones that need a dot. Grading and skipping already
  move a card to the last position, and a session studied together already stores its cards in the
  order of the turns.
- `client/src/study/StudyPage.tsx`: `StudySession` shows `LoadingCard`, `AllCaughtUp` or a
  `StudyTurn` keyed by the card. `StudyTurn` renders the flashcard and, once revealed, the grading
  buttons, so it unmounts while the next card is fetched. `useGradeCard` and `useSkipCard` reset
  the next-card query, which drops its data and shows the placeholder.
- `client/src/study/DueCountBadges.tsx` holds each learning state's label and colour for the home
  tiles and the source switcher.

## Goals / Non-Goals

**Goals:** the dots always describe the same moment as the card shown; one place for the states'
labels and colours; dots that keep their identity from one card to the next, so they can move.

**Non-Goals:** any change to which cards a session holds, their order, grading or scheduling; a new
route, table or column; fitting the rest of the study page to small screens.

## Decisions

### API

- **`next-card` also returns the queue.** A card's answer gains
  `"queue": [{ "id": "…", "state": "new" | "learning" | "review" | "relearning" }]`: every card left
  in the session in its order, the returned card first. `null` still means nothing is left. Route,
  query, status codes and the `ReadDecks` role stay. Reason: one answer changes the card and the
  dots together; a separate queue request could arrive before or after the card and show dots that
  don't match it.
- **The states are written in lower case**, as the due counts already name them, so the client's
  `LearningState` type fits as it is. `CardState` derives `Serialize` with
  `#[serde(rename_all(serialize = "lowercase", deserialize = "SCREAMING_SNAKE_CASE"))]`, leaving how
  it is read unchanged.

### Server (`server/src/study/`)

- **`store::next_card`** first loads `(cards::id, cards::state)` of all cards passing today's filter,
  ordered by position, then the content of the first one with the select it has now. Both run in
  `conn.build_transaction().read_only().repeatable_read()`, so they see the same data even when a
  card is changed in between. Reason: the queue needs no card content, and an unlimited session
  would otherwise read all of it.
- **`store::DueCard` gains `queue: Vec<QueuedCard>`** (`QueuedCard { id: String, state: CardState }`),
  mapped into `NextCard` in `mod.rs`. An unknown stored state is a new `NextCardError::State`,
  reported as an internal error like the module's other unknown stored values.

### Data model

- None. Position, state, readiness and due time are already stored (`db` skill's `schema.sql`).

### Client (`client/src/study/`)

- **`learningStates.ts`** takes the `learningStates` list out of `DueCountBadges.tsx`, with the fill
  (`bg-primary`, `bg-success`, `bg-warn`, `bg-destructive`) apart from the badge's text colour.
  Reason: the spec asks for the home page's colours, so both read the same list.
- **`StudyQueue.tsx`**, `StudyQueue({ queue })`: `<div role="group" aria-label="Due cards">` holding
  `<ul aria-label="Study queue">` with one empty `<li>` per card, keyed by card id.
  - Each `<li>` has `aria-label="State: New"` (or its state), `title="New"`, and its state's fill.
    Reason: the badges name themselves the same way, and `title` is the browser's own hover text.
  - The first is the card shown: `aria-current="step"`, title "New — Current card", `size-4.5`
    (18 px) instead of `size-3` (12 px), and a 2 px outline drawn inside the dot
    (`outline-2 -outline-offset-2 outline-strong-foreground`). Reason: an inner outline is never cut
    off by the scrolling area, so the area needs no padding and its first dot is exactly at the left
    edge.
  - The list is `flex flex-wrap items-center gap-1.5`; the group is
    `max-h-15 overflow-x-hidden overflow-y-auto` (60 px). Fifty dots take three rows (54 px) beside
    the buttons at 768 px.
- **`api.ts`**: `QueuedCard = { id: string; state: LearningState }`, and `NextCard` gains
  `queue: QueuedCard[]`. Flagging copies the cached card, so its queue stays.
- **`StudySession` keeps the last known queue** in state, set while rendering when a card with
  another queue arrives, and shows `StudyQueue` from it next to whichever of `LoadingCard` or
  `StudyTurn` is shown. The dots therefore stay mounted and unchanged while a grading is saved and
  the next card fetched. `AllCaughtUp` replaces everything. The state lives inside the started
  session, so an unstarted session and another source have no dots. Alternative: invalidating
  instead of resetting the query would keep the data, but would also bring an already graded card
  back when fetching the next one fails.
- **One grid for the card and the grading area**, on `StudySession`; `StudyTurn` stays a fragment, so
  its flashcard and buttons are grid items beside the dots.
  - Phone: one column with the card, the buttons, then the dots over the full width.
  - From `md` (768 px): two equal columns. The card spans both; the dots are in the left column and
    the buttons in the right one, on the same row, `justify-end`.
  - The buttons' row is at least a button high (`minmax(--spacing(10),auto)`) also while the answer
    is hidden, and the columns don't depend on their content. Reason: the dots neither move nor wrap
    differently when the card is revealed.
- **Movement with the `motion` package** (`motion/react`, version 15, MIT, supports React 19): each
  dot is a `motion.li` with `layout="position"` and `layoutDependency={queue}`, inside
  `<AnimatePresence initial={false} mode="popLayout">` with `exit={{ opacity: 0 }}`, all 300 ms. The
  group is a `motion.div layoutScroll` so a scrolled area is measured correctly. Size and colour
  change through CSS transitions of the same length (`motion-reduce:transition-none`).
  With `useReducedMotion()`, `layout` is off and there is no `exit`, so the list just re-renders.
  Reason: gliding between wrapped rows and keeping a leaving dot until it has faded need measuring
  and delayed removal, which a maintained library does better than our own code. The implementer
  reads the package's current documentation before using it.

### External services and test pod

- None involved, so no mock changes.

### Tests

- New `test/tests/study-queue.ui.test.ts`, all `ui`: every behavior is visible in the app. No `api`
  test, and no unit test, since there is no complex utility.
- Locators: `dueCards = page.getByRole("group", { name: "Due cards", exact: true })` and
  `dots = dueCards.getByRole("list", { name: "Study queue", exact: true }).getByRole("listitem")`.
  Order and labels are compared with an `expect.poll` over the dots' `aria-label`s, the current one
  with `toHaveAttribute("aria-current", "step")`, colours with `themeColor()`, places and sizes with
  `boundingBox()` once they have settled. The grading area's edges are the flashcard's, which spans
  the same grid.
- The browser's time zone is chosen as in `card-study.ui.test.ts`, so graded cards stay due before
  the learner's midnight.
- Slow answers and failed gradings use `page.route`, as the existing study tests do. "At no time in
  between" and the movement tests sample the list on every animation frame inside the page, from
  before the grading until the dots have settled.
- Hover is tested by pointing at the dot and reading its `title`: the browser draws that text
  outside the page, where a test can't see it.

## Scenario coverage

All in `test/tests/study-queue.ui.test.ts`, type `ui`.

| Scenario | Test title |
| --- | --- |
| One labelled dot per due card in each state | "shows one labelled dot per due card in each state" |
| The dots are shown before and after the answer is revealed | "the dots stay in place when the answer is revealed" |
| Cards left out of the session or no longer ready have no dot | "cards left out of the session or no longer ready have no dot" |
| Each state has its own colour | "each state has its own colour" |
| Pointing at a dot names its state | "pointing at a dot names its state" |
| The dots are in the order of the session | "the dots are in the order of the session" |
| Only the current card's dot is larger and marked | "only the current card's dot is larger and marked" |
| Dots follow a session studied alone through grading, skipping and continuing | "the dots follow a session studied alone" |
| Dots follow a session studied together through both people's turns | "the dots follow a session studied together: Test starting" and "...: Dot partner starting" |
| A failed grading leaves the dots unchanged | "a failed grading leaves the dots unchanged" |
| No dots before the session starts | "no dots before the session starts" |
| The dots disappear when the last review card is completed | "the dots disappear when the last card is completed" |
| The dots change with the source | "the dots change with the source" |
| Dots stay in place while the next card is fetched | "the dots stay while the next card is fetched" |
| A graded card's dot glides to the end | "a graded card's dot glides to the end" |
| Reduced motion changes the dots at once | "reduced motion changes the dots at once" |
| Fifty dots stay within a bounded area | "fifty dots stay within a bounded area" |
| More dots than fit are reached by scrolling the area | "more dots than fit are reached by scrolling" |
| Dots are beside the buttons on a tablet or desktop | "the dots are beside the buttons on a tablet and a desktop" |
| Dots are below the buttons on a phone | "the dots are below the buttons on a phone" |

## Risks / Trade-offs

- [`motion` adds to the client's download] → only the study page's dots use it; it loads its layout
  code on demand.
- [Every next-card answer lists the whole queue] → an id and a state per card, a few kilobytes for a
  hundred cards.
- [Frame sampling can be uneven on a busy CI machine] → the movement test asks for at least one
  position and colour strictly between start and end, not for a particular course.
- [Beside the buttons, dots come first on screen but after them in the document] → the dots aren't
  controls, and one document order can't match both layouts.

## Open questions

What the specs leave open, and the simplest choice made:

- **Fetching the next card fails after a saved grading**: the dots stay as they were, since the next
  card isn't known. The failure is reported as a notification, as today.
- **The very last dot**: "All caught up!" replaces the whole grading area at once, so this dot
  doesn't fade first.
- **Empty space while the answer is hidden**: the buttons' row keeps its height, so the dots stay in
  place on phones too.
- **A card that becomes ready again during the session**: its dot appears without an effect of its
  own, with the next card fetched.
