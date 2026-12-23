# Proposal

## Why

Migrate backlog item **F10 `card-study` (extend)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: the responsive vocabulary study layout. On phones and
tablets (including an installed web app under a notch or home indicator), the study page fits the
safe viewport, so the header, the flashcard and the grading buttons are on screen without the page
scrolling, and a long vocabulary card scrolls inside the card while keeping its image.

## What Changes

- While the study page is shown, the application fills exactly the dynamic viewport height: the
  header stays at the top, the page area takes the rest and the document itself never scrolls
  (neither by wheel nor by touch); only the page area or the flashcard scrolls.
- The header keeps clear of the top safe-area inset (status bar, notch) and the side insets; on the
  study page the page area keeps clear of the bottom and side insets, so the grading buttons stay
  above the home indicator.
- The vocabulary flashcard keeps its image at least `min(10rem, 25dvh)` high below 768 px, with its
  texts below; a long card scrolls inside the card (the image scrolls with it and can be scrolled
  back into view), while the header and the grading buttons stay put. From 768 px the image takes
  55 % of the card's width beside the texts, which scroll on their own.
- Ports `test/tests/study-layout.spec.ts` › "long mobile vocabulary cards retain their image while
  scrolling", and adds a target-only test with every layout assertion of "vocabulary study fits the
  safe viewport at ${width}x${height}", plus target-only tests for the card layouts, the tablet
  text column's own scrolling and the study page's states without a card (start, loading, "All
  caught up!"), which the legacy suite does not check.
- Backlog split (recorded in FEATURES.md): the legacy test "vocabulary study fits the safe viewport
  at ${width}x${height}" ends by opening the profile menu and expecting its "Settings" item, which
  the target shows only once the settings page exists (F31). That test is ported with F31, which
  then replaces the target-only test.
- Left to later items: the layout of the other card types (F83), the Pomodoro bar in the header
  (F89) and the provider billing alert between header and page (F58).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: the study page's safe-viewport layout and the vocabulary card's responsive layout
  and in-card scrolling.

## Impact

- Legacy sources: `client/src/app/app.component.{html,css}` (`:host:has(app-learn-card)` full
  viewport layout, header and page safe-area insets), `client/src/index.html`
  (`viewport-fit=cover`), `client/src/styles.scss` (`html, body { height: 100% }`),
  `client/src/app/study/learn-card/learn-card.component.css` (`.learn-card-container`,
  `.learn-card`, `.grading-buttons-container`), `client/src/app/study/image-card.css`,
  `client/src/app/study/learn-vocabulary-card/learn-vocabulary-card.component.{html,css}`.
- Legacy tests: `test/tests/study-layout.spec.ts` › "long mobile vocabulary cards retain their image
  while scrolling" (ported); "vocabulary study fits the safe viewport at ${width}x${height}"
  (specified here, ported with F31).
- Target: `client/src/App.tsx` (shell and header), `client/src/study/StudyPage.tsx`
  (`StudyContainer`, `CardSurface`, `CardSkeleton`), `client/src/study/VocabularyCard.tsx`, new
  `test/tests/study-layout.ui.test.ts`, `openspec/migration/FEATURES.md` (F10, F31). No server or
  database change.
