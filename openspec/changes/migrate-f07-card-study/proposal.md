# Proposal

## Why

Migrate backlog item **F07 `card-study` (extend)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: study shortcuts and the source selector. A learner can
study with the keyboard or a TV remote (Enter, h and l turn the card; j, k and the red and green
remote keys grade it once it is revealed), and can switch the study page to another source from the
header, seeing each source's due cards per state in the selector's menu.

## What Changes

- Keyboard shortcuts on the study page, listened to on the whole document while a card is shown
  and not loading or being graded: `Enter` (unless focus is on a button, link or form field), `h`
  and `l` toggle the card between front and back exactly as a click does; once the card is revealed
  `j` and the remote key `Red` grade it Incorrect (Again), `k` and the remote key `Green` grade it
  Correct (Good), exactly as the buttons do. Letters are case-insensitive. Keys with Ctrl, Alt or
  Meta, repeated keys, keys during text composition, keys already handled elsewhere and keys typed
  into a text field are ignored. Grading keys do nothing while the card is not revealed.
- A source selector in the header of the study page, before the profile menu: a button named by the
  current source's name ("Select source" when the source is not in the source list) opening a menu
  with one link per source (in the source list's order) to `/sources/{id}/study`, each showing the
  source's due count chips (titled "New", "Learning", "Review", "Relearning", text the count). While
  the source list or the due counts are (re)loading, a placeholder replaces the button. Choosing
  another source opens that source's study page in its start state, without a reload.
- The study page refreshes the source list, as legacy does, after starting a session, grading and
  skipping (the due counts were already refreshed since F04/F06).
- Ports the seven legacy tests of the item.
- Left to later items: the selector on the page viewer (F16), the cards table (F23) and the
  other source pages; the "Current turn" chip next to the selector in partner sessions (F37); the
  study dots' update after a source change (F08).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: keyboard and remote shortcuts for revealing and grading, and the header source
  selector of the study page with its due counts and source switching.

## Impact

- Legacy sources: `client/src/app/study/learn-card/learn-card.component.ts` (`handleKeydown`,
  `GRADE_BY_KEY`, `toggleReveal`), `client/src/app/shared/card-grading-buttons/` (`gradeCard`),
  `client/src/app/shared/source-selector/source-selector.component.{ts,html,css}`,
  `client/src/app/shared/state/state.component.{ts,html}`, `client/src/app/app.routes.ts` (the
  `source-selector` outlet of `sources/:sourceId/study` with `mode: 'study'`),
  `client/src/app/app.component.{html,css}` (header placement), `client/src/app/study-session.service.ts`
  (`refreshSession`), `client/src/app/due-cards.service.ts`, `client/src/app/sources.service.ts`.
- Legacy tests: `test/tests/study-page.spec.ts` › "Enter key reveals and unreveals card", "h and l
  toggle the card and j and k grade answers", "Green color key grades card as Correct when
  revealed", "all color keys map to correct grades", "color keys do not grade when card is not
  revealed", "source selector routing works", "source selector dropdown shows stats".
- Target: `client/src/study/StudyPage.tsx` (document key listener, sources invalidation), a new
  `client/src/study/shortcuts.ts` (the key-to-action rule) with its unit test, a new
  `client/src/sources/SourceSelector.tsx`, `client/src/App.tsx` (header placement on the study
  route), `test/tests/study-page.ui.test.ts`, `test/db.ts` (`getReviewLogs`). No server change, no
  schema change: `GET /api/sources` (F03) and `GET /api/sources/due-cards-count` (F05) exist.
