# Proposal

## Why

Migrate backlog item **F08 `card-study` (extend)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: study progress dots. Below the flashcard the learner sees
one small coloured, labelled dot per card still due in the session, in queue order, with the current
card highlighted. The dots stay inside a bounded strip even for large queues, follow the source when
the learner switches sources, and are gone once the last card is done.

## What Changes

- The "Due cards" dots become legacy's bounded grid: 20x20 px cells laid out left to right in as
  many columns as fit the strip's width, rows of 20 px, the strip at most 60 px high and scrolling
  vertically (never sideways) beyond that.
- The dots animate as in legacy: a dot moves to its new cell (450 ms), appears (350 ms, fade and
  grow from 30%) and disappears (350 ms, fade and shrink) when it enters or leaves the queue, and
  changes colour (450 ms) and the current card's highlight (350 ms) smoothly; with reduced motion
  the moves and colour changes are instant and the appear/disappear animations take 1 ms.
- A new study session holds at most the source's card limit (`sources.card_limit`) of its earliest
  due cards. The legacy test of a 100-card queue relies on it (the seeded goethe-a1 has limit 50).
  A card limit below one makes session creation fail, as in legacy. The new card limit and the
  dialog fields stay with F13.
- Ports the four legacy tests of the item.
- Left to later items: the new card limit and editing both limits (F13); partner sessions' dots
  (F38); celebration and stats after the last card (F09).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: the session's card limit, and the bounded, animated due cards dots with their
  behavior on source change and after the last card.

## Impact

- Legacy sources: `client/src/app/study/session-dots/session-dots.component.{ts,html,css}`,
  `client/src/app/study/learn-card/learn-card.component.{html,ts,css}` (`queue()`,
  `.grading-buttons-container`, `.stats-container`),
  `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  (`createSession`, `resolveSessionDueCards`, `assignCardsSolo`, `findNextCard`),
  `server/src/main/java/io/github/mucsi96/learnlanguage/model/StudySessionCardResponse.java`.
- Legacy tests: `test/tests/study-page.spec.ts` › "study grading area shows one labeled dot per due
  card in each state", "large study queues keep all dots within a bounded grading area", "study
  dots update after changing source", "study progress dots disappear when the last review card is
  completed".
- Target: `server/src/study/mod.rs` and `server/src/study/store.rs` (card limit at session
  creation), `client/src/study/QueueDots.tsx` (grid, positions, transitions), `client/src/index.css`
  (dot keyframes), `test/tests/study.api.test.ts`, `test/tests/study-page.ui.test.ts`. No schema
  change: `sources.card_limit` exists since F03.
