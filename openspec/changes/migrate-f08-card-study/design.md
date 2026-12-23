# Design

## Context

See proposal.md (Why) and `specs/card-study/spec.md` for the behavior. After F04-F07 the target
has `client/src/study/QueueDots.tsx`: the group "Due cards" (`max-h-[60px] min-w-0
overflow-y-auto`) with the list "Study queue" as a `flex flex-wrap` row of 20 px cells, each a
`listitem` (`aria-current="step"` and `title` for the current card) holding an 8 px `img` dot
labelled "State: …" in the `bg-card-state-*` colour, the current one `scale-150` with a ring.
`StudyPage.tsx` renders it in the grading row with `queue={current.data?.queue ?? []}` and
`activeId={card?.id}` in every started state (card, loading, "All caught up!"), placed
`col-span-full row-start-2 md:col-span-1 md:col-start-1 md:row-start-1`. `App.tsx` remounts
`StudyPage` with `key={sourceId}`, so a source switch starts from an empty queue. The server's
`create_session` (`server/src/study/mod.rs`, in one transaction) loads every due ready card through
`store::due_cards` and ignores `sources.card_limit`.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| Host `app-session-dots`: `role="group" aria-label="Due cards"`; CSS `display: block; min-width: 0; max-height: 60px; overflow-y: auto` | `client/src/app/study/session-dots/session-dots.component.{ts,css}` |
| `div.queue role="list" aria-label="Study queue"`, `position: relative`, `height = max(1, ceil(queue.length / columns)) * 20` px | `session-dots.component.{html,ts,css}` |
| `columns = max(1, floor(contentRect.width / 20))` from a `ResizeObserver` on the host (set after first render; starts at 1) | `session-dots.component.ts` |
| Per entry (`track card.id`) `div.position role="listitem"` with `data-card-id`, `aria-current="step"` when current, `title` = name + (" — Current card" when current), `position: absolute; 20x20; display: grid; place-items: center`, `transform: translate((index % columns) * 20px, floor(index / columns) * 20px)`, `transition: transform 450ms cubic-bezier(0.22, 1, 0.36, 1)`; `animate.enter="entering"` (`appear` 350 ms ease-out: from `opacity: 0; scale: 0.3`), `animate.leave="leaving"` (`disappear` 350 ms ease-in forwards: to `opacity: 0; scale: 0`) | same |
| `span.dot role="img" aria-label="State: <name>"` with `data-state`, 8x8 px round, colours NEW `#2196f3`, LEARNING `#4caf50`, REVIEW `#ffc107`, RELEARNING `#f44336`; `.active`: `scale: 1.5; box-shadow: 0 0 0 1px surface, 0 0 0 2px on-surface`; `transition: background-color 450ms ease, scale 350ms ease, box-shadow 350ms ease` | same |
| `prefers-reduced-motion: reduce`: `.position, .dot { transition: none }`, `.entering, .leaving { animation-duration: 1ms }` | `session-dots.component.css` |
| Names: NEW "New", LEARNING "Learning", REVIEW "Review", RELEARNING "Relearning" | `session-dots.component.ts` |
| `queue()` = `currentCardData.value()?.queue ?? []`; `<app-session-dots class="stats-container" [queue] [activeId]="card()?.id">` is in `.grading-buttons-container` in every started state, including "All caught up!" (current card `null` → empty queue) | `client/src/app/study/learn-card/learn-card.component.{html,ts}` |
| `.grading-buttons-container`: grid `minmax(0, 1fr) auto`, gap 0.5rem; `.stats-container` `grid-column: 1 / -1; grid-row: 2`; from 768 px: columns `calc(55% + 0.5rem) minmax(0, 1fr) auto`, `.stats-container` column 1, row 1 | `learn-card.component.css` |
| On a source change: `clearSession()` (queue empty) and a new session check | `learn-card.component.ts` |
| `queue` of `GET /api/source/{id}/study-session/current-card`: the session's cards still `READY` and due before the next day, by position, as `{id, state}` | `StudySessionService.findNextCard`, `StudySessionCardResponse.QueueCard` |
| Card limit at session creation: `resolveSessionDueCards` loads `isDueForSource` with `PageRequest.of(0, cardLimit, Sort.by("due"))` when `card_limit` is set, else all by due; `assignCardsSolo(dueCards, session, cardLimit ?? size, 0)` limits again. `PageRequest.of(0, n)` with `n < 1` throws `IllegalArgumentException` → `GlobalExceptionHandler` → `500` "Internal server error", and the `@Transactional` rollback keeps older sessions | `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`, `exception/GlobalExceptionHandler.java` |

Tables: `sources.card_limit` (`int`, nullable) is read at session creation; `study_sessions` and
`study_session_cards` are written as since F04 (positions 0.., version 0, `swap_applies` false). No
new column or format.

## Goals / Non-Goals

**Goals:** legacy's bounded dots grid with its transitions and reduced-motion rule; the card limit
cut at session creation; the four legacy tests ported.

**Non-Goals:** the new card limit (`sources.new_card_limit`) and the source dialog's limit fields
(F13); `addCardsToSessions` (cards added to today's session, later items); partner sessions and
their dots variants (F37, F38); confetti and stats (F09).

## Target design

### Server

- `server/src/study/store.rs`: `lock_source` returns the locked source's `card_limit`
  (`Option<Option<i32>>`: `None` = unknown source) instead of `bool`; `due_cards` takes
  `limit: Option<i64>` and adds `.limit(n)` when present (same filter and `ORDER BY due`).
- `server/src/study/mod.rs` `create_session`: after the lock, a `card_limit` below 1 returns
  `AppError::internal` (`500`, matching legacy's `IllegalArgumentException`); the transaction rolls
  back, so older sessions are not deleted either. Order kept as legacy: the limit is checked where
  legacy builds the page request, after deleting older sessions and after returning today's
  existing session (so an existing session of today is still returned with a limit of 0, as in
  legacy).

### Client

- `client/src/study/QueueDots.tsx` (same props, same roles, names, titles and colour classes):
  - `columns`: a `ResizeObserver` on the group element sets `max(1, floor(width / 20))` (starting
    at 1, as legacy); the list is `relative` with `height = max(1, ceil(entries / columns)) * 20`px.
  - Each list item is `absolute size-5 grid place-items-center` with `transform:
    translate(col * 20px, row * 20px)` and `transition-transform duration-[450ms]
    ease-[cubic-bezier(0.22,1,0.36,1)]`; the dot transitions `background-color` 450 ms and
    `scale`/`box-shadow` 350 ms; all are `motion-reduce:transition-none`.
  - Entering items get the `appear` animation (350 ms ease-out); entries that left `queue` stay
    rendered at their last cell with the `disappear` animation (350 ms ease-in forwards) and are
    dropped on `animationend` (legacy `animate.leave`). A small pure helper merges the previous and
    next entries (`{id, state, leaving}`) by id, keeping leaving entries at their old index. With
    reduced motion both animations last 1 ms.
  - Keyframes `queue-dot-appear` / `queue-dot-disappear` in `client/src/index.css` (`@theme`
    `--animate-*`), so no colour or size is hard-coded outside the theme tokens already used.
- `StudyPage.tsx`: unchanged placement (it already matches legacy's grid areas).

## Test port plan

| Legacy test (`test/tests/study-page.spec.ts`) | Target file | Data helpers |
| --- | --- | --- |
| "large study queues keep all dots within a bounded grading area" | `test/tests/study-page.ui.test.ts` | `createCardsWithStates` (exists), default sources (goethe-a1 `cardLimit: 50`, exists) |
| "study grading area shows one labeled dot per due card in each state" | same | `createCardsWithStates` |
| "study dots update after changing source" | same | `createCardsWithStates` on goethe-a1 and goethe-a2 |
| "study progress dots disappear when the last review card is completed" | same | `createCard` with `stability`, `difficulty`, `reps`, `lastReview` (exists) |

All four keep their titles, data and assertions unchanged; no locator change is expected (the
target already uses the legacy roles and names).

Target-only tests (spec scenarios without a legacy test), in `test/tests/study.api.test.ts`:
"Session holds at most the card limit" (sets `card_limit` 2 with `createSource` or an `UPDATE`),
"Card limit below one" (`card_limit` 0 → `500`, no `study_sessions` row for goethe-a1). In
`test/tests/study-page.ui.test.ts`: "Re-flow on a phone" (390x844, 30 NEW cards via
`createCardsWithStates`; the group is below the grading buttons, at most 60 px high, no sideways
scroll). "Reduced motion" (3 NEW and 2 LEARNING cards via `createCardsWithStates`;
`page.emulateMedia({ reducedMotion: 'reduce' })` before navigating; an init script records
`getComputedStyle(event.target).animationDuration` on every `animationstart` inside the group;
after the dots show and after the first card is graded Correct and its dot leaves, every list item
and dot of "Study queue" has computed `transition-property` `none`, and at least one enter and one
leave animation were recorded, each `0.001s`). The normal-motion animation timings ("Last dot
leaves") are not asserted by e2e tests (Playwright runs them to completion); they are checked in
review against legacy's CSS and shown in the screenshots. The merge
helper of the dots is small; it gets a Vitest unit test only if it grows beyond a plain id merge
(testing skill: unit tests for complex utilities only).

## Decisions

- **Card limit in F08, not F13**: the legacy large-queue test expects 50 dots from 100 due cards
  only because the seeded goethe-a1 has `card_limit` 50, so the port cannot pass without the cut.
  Only the `card_limit` part moves here (one `LIMIT` and one guard); F13 keeps the new card limit,
  the dialog fields and its tests. FEATURES.md's F13 note records this.
- **Absolute cells and measured columns, as legacy**: the flex-wrap row already bounds the strip,
  but cannot slide a dot from one cell to another when the queue reorders (after grading or skip).
  Positioning by index with a CSS `transform` transition reproduces legacy's movement without an
  animation library. Alternative: FLIP measuring with a library (`motion`) - rejected, a new
  dependency for one component.
- **Leaving entries kept until `animationend`**: React removes an element at once; keeping the
  removed entries for the 350 ms animation mirrors Angular's `animate.leave`. Alternative: no leave
  animation - rejected as a visible difference.
- **`StudyPage` remount on source change** (since F07) already gives the "dots follow the source"
  behavior; no extra state reset is needed.

## Risks / Trade-offs

- [Leaving dots stay in the accessibility tree for 350 ms, so a "first list item" or count assertion
  right after a card leaves could briefly see the old dot] → same as legacy; Playwright assertions
  retry, and with `animations: "disabled"` (screenshots) the animation ends at once.
- [`animationend` may not fire if the element is hidden] → leaving entries are also dropped on the
  next queue change, so none can accumulate.
- [Columns start at 1 until the observer reports] → legacy does the same for its first frame; the
  height assertion runs after the dots are counted.

## Observations

- Untested legacy behavior kept: the strip is at most 60 px high and scrolls inside itself; at
  first render the dots are in one column until the width is measured; a dot whose state changes
  (for example NEW → LEARNING after Correct) keeps its element and fades its colour; the reordering
  after grading or skip slides dots; the session's dot list shows only cards still due today, so a
  card graded into tomorrow leaves with the disappear animation.
- Suspected legacy quirks kept: a `card_limit` of 0 or below makes "Start study session" fail with
  `500` (the error notification) instead of an empty session; with today's session already
  existing, the limit is not checked. The card limit counts only the cut at creation; cards never
  join a running session here.
- The new card limit (`sources.new_card_limit`) is still ignored at session creation until F13;
  the default test sources have none.
- Left to later items: F09 (confetti and stats on the "All caught up!" state; the dots strip stays
  empty there),
  F13 (new card limit, limit fields), F38 (dots in partner sessions, `study-dots.spec.ts`).
