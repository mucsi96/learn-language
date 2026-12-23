# Proposal

## Why

Migrate backlog item **F06 `card-study` (extend)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: study queue order, skip and continue. A learner who
returns to the study page on the same day is welcomed back and continues the session of the day;
a card can be skipped to the back of the queue without grading; and the queue order rules that F04
built (cards due later today included, in-review cards left out, the graded card moved behind the
other due cards) get the legacy E2E tests that prove them.

## What Changes

- The study page first checks whether the source already has a study session today (a card
  placeholder is shown while it checks). Without one it shows the F04 start state ("Ready to
  study?", "Start study session"). With one it shows a heading "Welcome back!", the text "You have
  an ongoing study session from today." and a button named "Continue study session" (visible text
  "Continue"), which continues the session of the day exactly as "Start" does. The check is made
  again on every visit of the page and for every source.
- New endpoint `GET /api/source/{sourceId}/study-session` (role `readDecks`, required
  `X-Timezone`): `200` `{"sessionId": "<uuid>"}` with the source's session of the caller's day, or
  `204` without one. It never creates or deletes sessions.
- The grading row gets a "Card actions" menu button, hidden together with the grading buttons until
  the card is revealed. Its menu holds "Skip Card", which moves the current card to the back of the
  session without grading it (no review log, scheduling unchanged) and loads the next card.
- New endpoint `POST /api/source/{sourceId}/study-session/skip-card/{cardId}` (role `readDecks`,
  required `X-Timezone`): moves the card's entry of the source's session of the caller's day behind
  every other entry (position = highest + 1, version + 1), as grading already does, and answers
  `204` with no body, also when there is no such session or entry.
- Ports the six legacy tests of the item. The queue order tests ("cards due later today …",
  "most recently reviewed card …", "card graded with Incorrect …", "cards with in review
  readiness …") exercise behavior that F04 already built; they are added to the spec as scenarios.
- Left to later items: the card actions menu's "Flag Card"/"Remove Flag" (F14), "Edit Card" (F19),
  "Voice Selection" (with audio, F64) and "Ask AI" (F86); "Export struggled cards" on the welcome
  back state (F88); the new card introduction before studying (F98); keyboard shortcuts (F07);
  session card limits (F13); the dots' layout and transitions (F08, F38).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: the welcome back state and the session existence API, the card actions menu with
  Skip Card and the skip API, and scenarios for the queue order rules; the access and time zone
  requirements cover the two new endpoints.

## Impact

- Legacy sources: `client/src/app/study/learn-card/learn-card.component.{ts,html,css}`,
  `client/src/app/study-session.service.ts` (`checkExistingSession`, `createSession`, `skipCard`,
  `refreshSession`, `clearSession`), `client/src/app/shared/card-actions/`,
  `server/src/main/java/io/github/mucsi96/learnlanguage/controller/StudySessionController.java`
  (`getExistingSession`, `skipCard`),
  `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  (`getExistingSession`, `moveCardToBack`, `findNextCard`, `resolveSessionDueCards`).
- Legacy tests: `test/tests/study-page.spec.ts` › "study session shows continue button when
  returning same day", "cards due later today are included but cards due tomorrow are not", "most
  recently reviewed card moves to back of queue", "card graded with Incorrect reappears after other
  due cards", "skip button moves card to back without grading", "cards with in review readiness not
  shown on study page".
- Target: `server/src/study/mod.rs` (two routes reusing `session_of_day` and `move_card_to_back`),
  `client/src/study/StudyPage.tsx` (session check, welcome back state, skip), a new
  `client/src/study/CardActions.tsx`, `test/tests/study-page.ui.test.ts`,
  `test/tests/study.api.test.ts`. No schema change: `study_sessions` and `study_session_cards`
  exist since F04.
