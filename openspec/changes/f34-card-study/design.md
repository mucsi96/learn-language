# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `server/src/study/store.rs`: `start_session()` builds a session from the cards due now, with the source's limits and
  partner of that moment, unless the source has a session today. `due_counts()` counts a source without a session today
  by its limits. `session_statistics()` counts every grading of the day of a session's cards, whichever session it was
  made in. So once a session's row is gone, "Starting again after the cleanup", "Results of today after starting again"
  and the home page's counts hold without any change to these functions.
- `grade()` answers 404 when the session does not exist, and takes the person who answered from the session's card.
  Both stand in the way of "Cleanup while a card is being studied elsewhere".
- Deleting a `study_sessions` row deletes its `study_session_cards` (`ON DELETE CASCADE`). Cards, `review_logs` and
  `pomodoro_timers` do not refer to sessions.
- `client/src/study/api.ts`: today's session of a source, its next card and its statistics are cached under
  `["study", sourceId, "session", ...]`, the due counts under `["study", "due-counts"]`. The Pomodoro has its own key.
- `client/src/settings/SettingsPage.tsx`: `settingsPages` gives the navigation, the addresses and the pages in order.
- `DeleteSourceDialog` and `DeleteLearningPartnerDialog` are the same "Confirmation" dialog with different texts: "Yes"
  acts and closes at once.

## Goals / Non-Goals

**Goals:** one route that deletes every session, one settings page, and a study page that copes with its session being
gone.

**Non-Goals:** telling other open pages about the cleanup, remembering discarded sessions, choosing sources, any change
to how sessions, limits, turns or statistics are worked out.

## Decisions

### Data model

- **No migration.** The change deletes from `study_sessions`, as the `db` skill's `schema.sql` defines it. Reason: the
  foreign keys already remove a session's cards and nothing else.

### API

| Route | Role | Answer |
| --- | --- | --- |
| `DELETE /api/study/sessions` (new) | `CreateDeck` | 204, also when there was no session; 401 / 403 without a valid token / the role |
| `POST /api/study/sessions/{sessionId}/grades` (changed) | `CreateDeck` | 204, now also when the session does not exist; 404 when the card is unknown or not ready, or the session exists and does not hold it |
| `GET /api/study/sessions/{sessionId}/next-card` (changed) | `ReadDecks` | as before; a partner's `turn` also has the partner's `id` |

- **`DELETE` on the existing collection**, without a body or a date. Reason: the spec discards every session, of every
  source and day, so there is nothing to choose.
- **A grading may name `learningPartnerId`**, the person whose turn the page showed (missing or `null`: the learner).
  It is used only when the session no longer exists; otherwise the session decides, as today. Reason: every grading
  remembers who answered it ("Who answered each grading" in `learning-partners`), and after the cleanup only the page
  still knows. Names are not unique, so `turn` carries the identifier.
- **Reading a session that does not exist stays 404** (next card, statistics). Reason: that is what it is; what the
  page shows then is the client's decision.

### Server (all in `server/src/study/`)

- **`store::discard_sessions(conn)`** is one `DELETE` without a filter. Reason: one statement is all or nothing.
- **`store::grade()` without a session.** The function that locks the session is taken out of `move_to_back()`. In its
  transaction `grade()` locks the card, then the session, as today. With a session everything stays as it is. Without
  one it does not move the card or change its hands, and the person is the named partner if that partner still exists,
  else the learner. It then schedules the card and records the grading as always. Reason: a deleted partner's gradings
  are the learner's everywhere else too, and the foreign key would refuse the record.
- **Concurrency.** `DELETE` waits for a grading that holds the session's lock, so that grading is saved completely
  first. A grading that waits for the `DELETE` finds no session and is saved without one. Neither is lost, and both
  take the session before its cards, so they cannot block each other for good.
- **`Turn::Partner { id, name }`** replaces `Turn::Partner(name)`, in `store.rs` and on the wire. Reason: one type for a
  person; the queries that build it already have the identifier at hand or join the table that holds it.

### Client

- **`DailySessionsPage`** (`client/src/study/DailySessionsPage.tsx`) has the title, heading, text, button and dialog. It
  is appended to `settingsPages` as `/settings/daily-sessions`, "Daily Sessions". Reason: the list already gives the
  order, the navigation, the current mark and the direct address; the page belongs to studying, as
  `LearningPartnersPage` belongs to its feature.
- **`ConfirmationDialog`** (`client/src/components/confirmation-dialog.tsx`), with `open`, `onClose`, `onConfirm` and the
  question as `children`, is taken out of the two existing dialogs, which then use it. Reason: this is the third dialog
  of exactly this behavior. The Edit Card page's dialog stays open while deleting, so it is left alone.
- **`useDiscardSessions()`** in `study/api.ts` is a mutation that sends the `DELETE` and, on success, calls
  `resetQueries({ queryKey: ["study"] })`. Reason: this forgets every source's session and all due counts at once, so
  no page shows "Welcome back!" or an outdated count even for a moment, and a page already open asks afresh.
  Invalidating would show the outdated answer first.
- **The button is disabled while the mutation is pending**; the mutation lives in the page, not in the dialog, which
  closes at once. A failure is reported by the query client, and nothing is reset.
- **A session that is gone has no card left and no statistics.** `useNextCard` gives `null` and `useSessionStatistics` an
  empty list when the answer is 404. `SessionStatistics` shows nothing for an empty list; `ExportStruggledCards` already
  does. The study page then shows "All caught up!" by its existing rule, without an error. Reason: no new state on the
  page.
- **`fetchFound(path)`** in `lib/api.ts` is `fetchApi` with `null` for 404. `useSource` uses it too. Reason: third use of
  the same `catch`.
- **`useGradeCard` sends `learningPartnerId`** from the shown card's `turn`.

### External services and tests

- No external service is involved, and no new mock.
- New files `test/tests/daily-sessions.ui.test.ts` and `test/tests/daily-sessions.api.test.ts`. Reason: one file per page.
- **`discardSessions(page)`** in the `ui` file opens the page, presses the button, confirms and waits until the button is
  enabled again. Scenarios that say "without reloading" get there and back by links in the app.
- **Sessions of the GIVENs** are started through the study page where the scenario grades or depends on what the session
  took in, else added with `createStudySession`. "Remembers no study session" is `studySessionCount(sourceId)`, new in
  `test/db.ts`, being 0, since `todaySession` cannot tell an empty session from none.
- **Time of day**: the browser's time zone is chosen as in `card-study.ui.test.ts`, so the learner's day has at least an
  hour left.
- **Slow and failed answers** come from `page.route` on `DELETE **/api/study/sessions`: held until the test releases it,
  or 503 with `{ "error": "Service unavailable" }`.
- **The second tab** is a second page of the same browser context.
- **No unit tests**: nothing here is a complex utility.

## Scenario coverage

`ui` is `test/tests/daily-sessions.ui.test.ts` and `api` is `test/tests/daily-sessions.api.test.ts`; `card-study` is the
existing `test/tests/card-study.ui.test.ts`, whose three tests stay as they are. All but `api` are Playwright `ui` tests.

| Scenario | File | Test title |
| --- | --- | --- |
| Opening Daily Sessions from the settings | ui | "the settings lead to Daily Sessions, which survives a reload" |
| Daily Sessions fits a phone screen | ui | "Daily Sessions and its confirmation fit a phone screen" |
| Answering No keeps the sessions | ui | "answering No keeps the sessions" |
| Escape keeps the sessions | ui | "Escape keeps the sessions" |
| Cleanup removes all study sessions | ui | "the cleanup removes the study sessions and keeps the cards" |
| Every source can be started again | ui | "every source can be started again after the cleanup" |
| The home page counts as before the session | ui | "the home page counts as before the session after the cleanup" |
| Cleanup without any session | ui | "the cleanup succeeds without any session" |
| Gradings and schedules are kept | ui | "the cleanup keeps gradings, schedules and the Pomodoro" |
| A changed card limit applies on the same day | ui | "a changed card limit applies after the cleanup" |
| The new-card limit counts afresh | ui | "the new-card limit counts afresh after the cleanup" |
| A partner chosen today joins after the cleanup | ui | "a partner chosen today joins after the cleanup" |
| Statistics after starting again | ui | "the statistics count today's gradings from before the cleanup" |
| Grading the shown card after the cleanup in another tab | ui | "a card graded after the cleanup in another tab is saved" |
| The button is disabled while discarding | ui | "the button is disabled while the sessions are discarded" |
| A failed cleanup keeps the sessions | ui | "a failed cleanup is reported and keeps the sessions" |
| Discarding requires permission to create decks | api | "refuses to discard the sessions without permission to create decks" |
| Continuing resumes the session where it was left | card-study | "continuing resumes the session where it was left" |
| Sessions of different sources are independent | card-study | "sessions of different sources are independent" |
| A card made ready after the session started does not join it | card-study | "a card made ready after the start does not join the session" |

One more test, in `test/tests/taking-turns.ui.test.ts`, covers a rule of `learning-partners` that this change could break:
"a partner's grading is still theirs after the session was discarded".

## Risks / Trade-offs

- [The server cannot tell a discarded session from one that never existed, so a grading with a made-up session
  identifier is saved] → only a learner allowed to grade can send it, and it does what grading the card does.
- [After the cleanup the server trusts the page about whose turn it was] → the same learner's page, and it only decides
  whose name the grading carries.
- [`["study"]` also resets what an open study page shows] → only a page in the same tab, and the settings page has
  replaced it by then.

## Open questions

What the specs leave open, and the simplest choice made:

- **Grading in a discarded session after a new one was started**: the grading is saved and schedules the card. The new
  session is not touched, so the card keeps its place there while it is still due.
- **Skipping in a discarded session** is refused as not found and reported, and the card stays. There is no order left to
  change. Reloading offers "Start study session".
- **"Continue study session" pressed on a page left open during the cleanup** is reported as a failed request, unless the
  page has noticed first: it asks again whenever its tab is shown again.
- **Export pressed on an "All caught up!" page left open during the cleanup** is reported as a failed request, since the
  session no longer exists.
- **A page left open past midnight whose session was replaced by a new day's** behaves like one whose session was
  discarded: the grading is saved. The server sees no difference.
- **Pressing "Yes" twice** is not possible: the dialog closes with the first press.
