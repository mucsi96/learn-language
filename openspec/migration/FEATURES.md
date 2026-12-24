# Migration backlog

Each item is one small, releasable increment and becomes one OpenSpec change
(`migrate-<id>-<capability-path with / replaced by ->`) that creates or extends a capability.
The factory processes items strictly top to bottom.

Status: `[ ]` todo · `[~]` in progress · `[x]` archived · `[-]` skipped (reason given)

## Milestone 1 - Study vocabulary cards (core loop)

- [x] **F01 `app-shell` (new)** - App shell, profile menu and client telemetry: the header links home, shows the signed-in user's initials and name, the home page welcomes the user, and the client sends Faro telemetry to the app origin.
  - Scope: Header title link, profile menu (initials, name), document title "Learn language", welcome heading, Faro collector at `/_telemetry/collect` with build-time config, `/api/environment` without client auth fields. Profile menu links other than the ones whose pages exist come with those pages.
  - Tests: `test/tests/profile.spec.ts` › "title", "shows user initials in header", "shows user name in popup"; `test/tests/page-titles.spec.ts` › "home page title"; `test/tests/gateway-auth.spec.ts` › "Faro uses build-time configuration and the app origin"; `test/tests/home-page.spec.ts` › "displays welcome message"
  - Sources: `client/src/app/app.component.html`, `client/src/app/header/`, `client/src/app/user-profile.service.ts`, `client/src/app/utils/faro.ts`, `client/src/app/utils/app-title.strategy.ts`, `client/src/main.ts`, `client/src/app/home/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/EnvironmentController.java`
  - Notes: Depends on: walking skeleton. Mostly present in the walking skeleton; this item specifies and ports the tests. Data: none.
- [x] **F02 `app-hosting` (new)** - Static asset caching: index.html, SPA fallback routes and the web manifest are served no-cache; hashed bundles are immutable and long-lived.
  - Scope: Cache headers of the client server and the PWA manifest. Readiness probing comes with F60 later.
  - Tests: `test/tests/caching.spec.ts` › "serves index.html with no-cache so new deployments are picked up", "serves SPA fallback routes with no-cache", "serves web manifest with no-cache", "serves hashed bundles with long-lived immutable caching"
  - Sources: `client/nginx.conf`, `client/public/manifest.webmanifest`, `client/src/index.html`, `test/traefik-routes.yaml`
  - Notes: Depends on: walking skeleton. Data: none.
- [x] **F03 `source-management` (new)** - Sources list: the Sources page lists every source as a table row, with an empty state, reachable from the profile menu.
  - Scope: Read-only list of the seeded sources (`GET /api/sources`), heading, empty state, page title "Sources". Create, edit, delete, counts and groups come later.
  - Tests: `test/tests/sources.spec.ts` › "displays sources", "displays empty state when no sources exist"; `test/tests/page-titles.spec.ts` › "sources page title"; `test/tests/profile.spec.ts` › "navigates to sources from popup"
  - Sources: `client/src/app/admin/`, `client/src/app/sources.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceService.java`, `server/src/main/resources/db/changelog/db.changelog-master.yaml`
  - Notes: Depends on: F01. Data: reads `sources`. The test fixture seeds goethe-a1/a2/b1, speech-a1, grammar-a1 by SQL, so the full `sources` table (all columns) must exist from this item on.
- [x] **F99 `app-shell` (extend)** - API error notification: every failed API request shows the notification "An error occurred. " followed by the request's error message, with a Dismiss button.
  - Scope: The global HTTP error interceptor and its notification (text "An error occurred. " + the Angular `HttpErrorResponse` message, e.g. "Http failure response for <url>: 503 Service Unavailable"; look and duration of `NotificationsService.error` from `@mucsi96/angular-material-theme`). The 429 retry interceptor stays with F58.
  - Tests: none in the legacy suite (target-only tests, e.g. the F03 Sources page with `GET /api/sources` failing).
  - Sources: `client/src/app/utils/error.interceptor.ts`, `client/src/app/app.config.ts`
  - Notes: Depends on: F03 (first page whose failing request shows it; verified on the legacy test pod during the F03 plan). Data: none.
- [x] **F04 `card-study` (new)** - Study and grade a vocabulary card: starting a study session shows a vocabulary flashcard (Hungarian front, German back with image), reveal it, grade Correct/Incorrect with FSRS-6 scheduling, store the card and a review log, and show the empty state when nothing is due.
  - Scope: Day-based study session creation, current card, reveal, two grading buttons, ts-fsrs v6 compatible scheduling, review log, empty state, card images served from storage. Queue order, skip, keyboard, dots, celebration and other card types come later.
  - Tests: `test/tests/study-page.spec.ts` › "v6 scheduling preserves stored ${state} progress when grading ${button}", "study page shows start button initially", "study page initial state", "study page revealed state", "grading buttons visibility after reveal", "incorrect button functionality", "correct button functionality", "grading card updates database", "grading card creates review log", "grading with no next card shows empty state"
  - Sources: `client/src/app/study/learn-card/`, `client/src/app/study/learn-vocabulary-card/`, `client/src/app/shared/card-grading-buttons/`, `client/src/app/fsrs-grading.service.ts`, `client/src/app/study-session.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/StudySessionController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ImageController.java`
  - Notes: Depends on: F03. Data: `cards`, `review_logs`, `study_sessions`, `study_session_cards`, `card_view` (materialized view, refreshed after writes). Requires the `X-Timezone` header semantics. FSRS runs on the client in the legacy app (PUT `/api/card/{id}` carries the new state); the design decides where it runs but the stored values must match.
- [x] **F05 `home-dashboard` (new)** - Home page with due card counts: the home page lists the sources with their due card counts per FSRS state, capped at 50, independent per source, counting cards due later today and ignoring in-review cards.
  - Scope: Source tiles linking to study, `GET /api/sources/due-cards-count`. Grouping by source group comes with source groups; listening links with audio collections.
  - Tests: `test/tests/home-page.spec.ts` › "displays source list", "due cards count by state", "due cards limited to max 50", "due cards limited to max 50 mixed states", "due card counts are independent per source when study session exists", "cards due later today are counted regardless of time of day", "in review cards not on home page"
  - Sources: `client/src/app/home/`, `client/src/app/due-cards.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  - Notes: Depends on: F04. Data: reads `cards`, `study_sessions`, `study_session_cards`.
- [x] **F06 `card-study` (extend)** - Study queue order, skip and continue: the session continues on the same day, includes cards due later today, moves the last reviewed and incorrectly graded cards behind other due cards, skip moves a card to the back without grading, and in-review cards are excluded.
  - Scope: Session ordering rules, `POST .../skip-card/{cardId}`, "Welcome back!" continue state. Card limits come with F13.
  - Tests: `test/tests/study-page.spec.ts` › "study session shows continue button when returning same day", "cards due later today are included but cards due tomorrow are not", "most recently reviewed card moves to back of queue", "card graded with Incorrect reappears after other due cards", "skip button moves card to back without grading", "cards with in review readiness not shown on study page"
  - Sources: `client/src/app/study/learn-card/`, `client/src/app/study-session.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  - Notes: Depends on: F04. Data: `study_sessions` (unique per source and day), `study_session_cards` (position, version).
- [x] **F07 `card-study` (extend)** - Study shortcuts and source selector: Enter, h and l reveal the card, j, k and the remote color keys grade only when revealed, and the header source selector switches the study page between sources with stats.
  - Scope: Keyboard handling and the selector in study mode.
  - Tests: `test/tests/study-page.spec.ts` › "Enter key reveals and unreveals card", "h and l toggle the card and j and k grade answers", "Green color key grades card as Correct when revealed", "all color keys map to correct grades", "color keys do not grade when card is not revealed", "source selector routing works", "source selector dropdown shows stats"
  - Sources: `client/src/app/study/learn-card/learn-card.component.ts`, `client/src/app/shared/source-selector/`, `client/src/app/app.routes.ts`
  - Notes: Depends on: F04, F05. Data: reads `sources`, due counts.
- [x] **F08 `card-study` (extend)** - Study progress dots: the grading area shows one labeled dot per due card in each state, bounded for large queues, updated on source change and gone after the last card.
  - Scope: Session dots component and its data.
  - Tests: `test/tests/study-page.spec.ts` › "study grading area shows one labeled dot per due card in each state", "large study queues keep all dots within a bounded grading area", "study dots update after changing source", "study progress dots disappear when the last review card is completed"
  - Sources: `client/src/app/study/session-dots/`, `client/src/app/study/learn-card/`
  - Notes: Depends on: F06, F07. Data: none new. The study-dots.spec tests come with F38 because one variant needs a learning partner.
- [x] **F09 `card-study` (extend)** - Session celebration and stats: finishing all due cards shows confetti, session stats, and offers to mark the suggested well-known words as known.
  - Scope: Celebration page, `GET .../study-session/stats`, mark-suggested-known (`PUT /api/cards/mark-known`). Per-partner stats and struggled-cards PDF come later.
  - Tests: `test/tests/study-page.spec.ts` › "confetti celebration appears when all cards are caught up", "session stats appear on celebration page after completing all cards", "celebration marks all suggested words as known"
  - Sources: `client/src/app/study/confetti/`, `client/src/app/study/session-stats/`, `client/src/app/study/stats-grid/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/StudySessionController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`
  - Notes: Depends on: F06. Data: `cards.readiness` KNOWN, `review_logs`.
- [x] **F10 `card-study` (extend)** - Responsive vocabulary study layout: vocabulary study fits the safe viewport on phones and long cards keep their image while scrolling.
  - Scope: Layout only; other card types' layout comes with F83.
  - Tests: `test/tests/study-layout.spec.ts` › "long mobile vocabulary cards retain their image while scrolling"
  - Sources: `client/src/app/study/learn-vocabulary-card/`, `client/src/app/study/image-card.css`
  - Notes: Depends on: F04. Data: none. "vocabulary study fits the safe viewport at ${width}x${height}" ends by opening the profile menu and expecting its "Settings" item, which only arrives with the settings page, so that test is ported with F31; until then a target-only test holds its layout assertions (F31 replaces it).
- [~] **F11 `source-management` (extend)** - Create a PDF source: the Add Source dialog creates a PDF source with a name, uploaded document, level and format, validates required fields and can be cancelled.
  - Scope: Source dialog for the PDF type with one card type (vocabulary); PDF upload to storage (`POST /api/source/upload`). Other source types, multiple card types, groups, partners and limits come later.
  - Tests: `test/tests/sources.spec.ts` › "can create a new source", "can cancel source creation", "validates required fields when creating source"
  - Sources: `client/src/app/shared/source-dialog/`, `client/src/app/admin/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/FileStorageService.java`
  - Notes: Depends on: F03. Data: `sources`, `documents`; files under `${STORAGE_DIRECTORY}/sources`. F03 shows the "Add Source" button disabled; this item enables it and opens the dialog.
- [ ] **F12 `source-management` (extend)** - Edit and delete a source: a source can be edited and deleted (with its cards) from its actions menu.
  - Scope: Edit and Delete actions with confirmation. The full actions menu assertion comes with F23.
  - Tests: `test/tests/sources.spec.ts` › "can edit an existing source", "can delete a source and its cards"
  - Sources: `client/src/app/admin/`, `client/src/app/shared/source-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`
  - Notes: Depends on: F11. Data: `sources`, cascading `cards`, `documents`.
- [ ] **F13 `card-study` (extend)** - Session card limits: a study session holds at most the source's card limit and new-card limit, both editable in the source dialog with defaults.
  - Scope: Card limit and new card limit fields and their effect on session creation.
  - Tests: `test/tests/study-page.spec.ts` › "study session respects source card limit", "study session respects source new card limit"; `test/tests/sources.spec.ts` › "edit dialog shows card limit and new card limit fields with defaults", "can edit card limit and new card limit"
  - Sources: `client/src/app/shared/source-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  - Notes: Depends on: F12, F06. Data: `sources.card_limit`, `sources.new_card_limit`. The `card_limit` cut at session creation already arrives with F08 (its large queue test needs it); this item adds the new card limit, the dialog fields and the tests.
- [ ] **F14 `card-study` (extend)** - Flag a card while studying: the study card context menu flags and unflags the current card.
  - Scope: Flag/unflag menu items. The Edit menu item comes with F19.
  - Tests: `test/tests/study-page.spec.ts` › "flag card menu item visible in context menu", "flag card sets flagged in database", "unflag card via context menu"
  - Sources: `client/src/app/shared/card-actions/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`
  - Notes: Depends on: F04. Data: `cards.flagged`.

## Milestone 2 - Browse PDF pages and edit cards

- [ ] **F15 `source-pages` (new)** - PDF page viewer: the Pages action opens the source's bookmarked page, showing the page's words and content with previous/next navigation disabled at the ends.
  - Scope: Server-side PDF page rendering into positioned words (`GET /api/source/{id}/page/{n}`), page title "<n> / <sourceId>". Bookmarking and selector come next; multiple documents later.
  - Tests: `test/tests/sources-page.spec.ts` › "displays current page", "displays page content", "previous page", "disables previous page button on page 1", "disables next page button on last page", "next page"; `test/tests/page-titles.spec.ts` › "source page title"; `test/tests/sources.spec.ts` › "pages action navigates to page viewer"
  - Sources: `client/src/app/parser/page/`, `client/src/app/page.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/DocumentProcessorService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SpanExtractor.java`
  - Notes: Depends on: F12. Data: `sources.start_page`, `documents`. PDF fixtures in `test/*.pdf`.
- [ ] **F16 `source-pages` (extend)** - Page bookmark and source selector: the last visited page is bookmarked and the header source selector switches the page viewer between sources.
  - Scope: Bookmark persistence and selector in page mode.
  - Tests: `test/tests/sources-page.spec.ts` › "bookmarks last visited page", "source selector routing works", "source selector dropdown content"
  - Sources: `client/src/app/parser/page/`, `client/src/app/shared/source-selector/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceService.java`
  - Notes: Depends on: F15, F07. Data: `sources.bookmarked_page`.
- [ ] **F17 `source-pages` (extend)** - Multiple PDF documents per source: a source can hold several PDFs, chosen in a document selector that resets the page and bookmark and remembers the last used document; more PDFs can be uploaded.
  - Scope: Document selector, `POST /api/source/{id}/documents`, per-document bookmark.
  - Tests: `test/tests/sources-page.spec.ts` › "displays document selector with multiple PDFs", "switches between documents using dropdown", "resets page to 1 when switching documents", "resets bookmarked page when switching documents", "preserves last used document on revisit", "does not show document selector with single PDF", "uploads additional PDF document to source"
  - Sources: `client/src/app/parser/page/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceService.java`
  - Notes: Depends on: F16. Data: `documents`, `sources.bookmarked_document_id` (no FK).
- [ ] **F18 `page-word-selection` (new)** - Select words on a page: dragging a region over a page highlights the words in it, marking words that already have cards and matching words, across several regions.
  - Scope: Selection rectangle, word span extraction for vocabulary (`POST /api/source/{id}/extract/words` uses an AI chat model), existing-card matching within the source. Shared-group matching, duplicates and bulk creation come later.
  - Tests: `test/tests/sources-page.spec.ts` › "drag to select words highlights existing cards", "drag to select words highlights matching words", "drag to select multiple regions highlights matching words"
  - Sources: `client/src/app/parser/selection-rectangle/`, `client/src/app/parser/span/`, `client/src/app/draggable-selection.directive.ts`, `client/src/app/selection-state.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AreaWordsService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ChatService.java`
  - Notes: Depends on: F15. Data: reads `cards`, `chat_model_settings` (seeded by SQL in tests). External: mock OpenAI/Anthropic/Google chat. Model usage logging is written from here on (`model_usage_logs`) but only tested from F68.
- [ ] **F19 `card-editing` (new)** - Edit a vocabulary card: clicking an existing card's word on a page, or Edit in the study menu, opens the card editor; word, type, gender, translations and examples are saved to the database, and the card can be deleted.
  - Scope: Edit card page for vocabulary cards, page title "Edit Card", save and delete. Forms list, local draft storage, images and other card types come later.
  - Tests: `test/tests/edit-card-page.spec.ts` › "card editing page", "card editing in db", "word type editing", "card deletion"; `test/tests/page-titles.spec.ts` › "card page title"; `test/tests/study-page.spec.ts` › "edit card menu item visible in context menu", "edit card button navigation"
  - Sources: `client/src/app/parser/edit-card/`, `client/src/app/parser/edit-card/edit-vocabulary-card/`, `client/src/app/shared/card-actions/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/CardService.java`
  - Notes: Depends on: F18, F14. Data: `cards.data` JSON (word, type, gender, forms, translation{en,hu,ch}, examples[]); keep the exact JSON shape.
- [ ] **F20 `card-editing` (extend)** - Forms list, unsaved edits and flag removal: verb/noun forms can be added, inserted and removed; edits stay local until saved; a flagged card can be unflagged from the editor.
  - Scope: Forms list editing, local edit persistence, Remove flag button.
  - Tests: `test/tests/edit-card-page.spec.ts` › "forms list editing - add, insert and remove", "card edits stored locally until save", "remove flag button is visible for flagged card", "remove flag button is not visible for unflagged card", "remove flag unflags card in database"
  - Sources: `client/src/app/parser/edit-card/`
  - Notes: Depends on: F19. Data: `cards.data.forms`, `cards.flagged`.
- [ ] **F21 `card-images` (new)** - Generate and favorite example images: the card editor generates an image for an example sentence, shows the model name under it, and marks an image as favorite.
  - Scope: Image generation with the default image models (`POST /api/image`, async jobs with status polling), webp storage, favorite flag. Model-specific variants and context prompts come next.
  - Tests: `test/tests/edit-card-page.spec.ts` › "example image addition", "favorite image in db", "favorite toggle on newly generated image", "image model name displayed below image"
  - Sources: `client/src/app/shared/image-carousel/`, `client/src/app/shared/image-model-badge/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ImageController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ImageService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AsyncImageGenerationService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ImageGenerationJobService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/GoogleImageService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/OpenAIImageService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/IdeogramImageService.java`
  - Notes: Depends on: F19. Data: `cards.data.examples[].images[]` ({id, isFavorite, model}), `image_model_settings` (seeded by SQL), image files in storage. Hourly job cleanup of in-memory jobs (the table was dropped).
- [ ] **F22 `card-images` (extend)** - Image model variants and context: images can be generated with OpenAI Flare and each GPT Image version, and with a user-given context that replaces the German sentence, planning several images as distinct scenes.
  - Scope: Model-specific request parameters and costs, image context dialog, `POST /api/image/descriptions`.
  - Tests: `test/tests/edit-card-page.spec.ts` › "generates image with OpenAI Flare model", "generates image with OpenAI ${version} models", "add image with context dialog", "image generation uses context instead of German sentence", "image generation plans distinct scenes together and uses each description once"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/OpenAIImageService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/model/ImageGenerationModel.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/config/ModelPricingConfig.java`, `client/src/app/shared/image-context-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ImagePromptBuilder.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ImageController.java`
  - Notes: Depends on: F21. Data: `model_usage_logs.cost_usd` per model.

## Milestone 3 - Manage cards

- [ ] **F23 `card-management` (new)** - Cards table: the Cards action and the page viewer's "View all cards" link open a grid of the source's cards with review information; clicking a row opens the editor.
  - Scope: Cards grid with columns, page title "Cards", row navigation, source actions menu. Filters, sorting, selection and drafts come next.
  - Tests: `test/tests/cards-table-page.spec.ts` › "displays cards in table", "page title shows Cards", "navigates to card editing on row click", "displays review information in table", "navigates to cards table from page view", "delete image button shows as text button"; `test/tests/sources.spec.ts` › "cards action navigates to cards table", "actions menu lists source actions"
  - Sources: `client/src/app/cards-table/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`
  - Notes: Depends on: F19. Data: `card_view`. Source selector in cards mode.
- [ ] **F24 `card-management` (extend)** - Filter, select and delete cards: the cards table filters by state, readiness, last review time and ID; cards are selected one by one or all filtered at once, selection resets with the filter, and selected cards are deleted after confirmation.
  - Scope: Column filters, selection model, bulk delete (`DELETE /api/cards`).
  - Tests: `test/tests/cards-table-page.spec.ts` › "filters cards by state", "filters cards by readiness", "filters cards by last review time", "filters cards by ID", "selects all filtered cards with header checkbox", "deselects all cards with header checkbox", "select all respects current filter", "changing filter resets selection", "deletes selected cards with confirmation", "cancels card deletion on dialog dismissal"
  - Sources: `client/src/app/cards-table/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`
  - Notes: Depends on: F23. Data: `card_view`. `cards`.
- [ ] **F25 `card-management` (extend)** - Sort cards, streaks and review score: the cards table sorts by reviews count, state and last review, shows the correct-answer streak, and shows, filters and sorts by a review score computed from the review logs.
  - Scope: Sorting, streak and review score columns.
  - Tests: `test/tests/cards-table-page.spec.ts` › "sorts cards by reviews count", "sorts cards by state", "sorts cards by last review", "displays streak of 0 when last review is incorrect", "displays correct streak count for multiple consecutive correct reviews", "displays review score in table", "displays review score for mixed reviews", "filters cards by review score", "sorts cards by review score"
  - Sources: `client/src/app/cards-table/`, `server/src/main/resources/db/changelog/db.changelog-master.yaml`
  - Notes: Depends on: F23. Data: `card_view.correct_streak`. `card_view.review_score`.
- [ ] **F26 `card-management` (extend)** - Mark known, back to draft and quick filters: selected cards can be marked known or moved back to draft with FSRS state reset; quick filters show suggested-known or flagged cards and survive a reload.
  - Scope: `PUT /api/cards/mark-known`, `PUT /api/cards/mark-draft`, quick filter bar (suggested known, flagged). Draft and unhealthy filters follow.
  - Tests: `test/tests/cards-table-page.spec.ts` › "marks selected cards as known", "moves selected ready cards back to draft and resets FSRS state", "quick filter suggested known shows only cards meeting criteria", "quick filter flagged shows only flagged cards", "quick filter persists on page reload"
  - Sources: `client/src/app/cards-table/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`
  - Notes: Depends on: F24, F09. Data: `cards.readiness`, FSRS columns. `cards.flagged`.
- [ ] **F27 `card-management` (extend)** - Unhealthy vocabulary cards filter: the unhealthy filter lists vocabulary cards missing translations, word type or (for nouns) gender, and hides healthy ones.
  - Scope: Health rule for vocabulary cards. Speech and grammar rules come with those card types.
  - Tests: `test/tests/unhealthy-cards.spec.ts` › "unhealthy filter shows cards with missing translations", "unhealthy filter shows cards with missing gender", "unhealthy filter shows cards with missing word type", "unhealthy filter does not show non-noun vocabulary cards without gender", "unhealthy filter does not show healthy cards"
  - Sources: `client/src/app/cards-table/`, `server/src/main/resources/db/changelog/speech-card-health.yaml`, `server/src/main/resources/db/changelog/db.changelog-master.yaml`
  - Notes: Depends on: F26. Data: health flag of `card_view` (the view must be reproduced exactly).
- [ ] **F28 `card-management` (extend)** - Draft cards in the cards table: draft cards are hidden by default, shown by the draft query parameter and quick filter, and do not open the editor on row click.
  - Scope: Draft mode of the table. Completing drafts comes with F55.
  - Tests: `test/tests/cards-table-page.spec.ts` › "draft cards are hidden by default", "draft query parameter shows only draft cards", "quick filter draft shows only draft cards", "draft cards do not navigate on row click"
  - Sources: `client/src/app/cards-table/`
  - Notes: Depends on: F26. Data: `cards.readiness = DRAFT`.
- [ ] **F29 `source-management` (extend)** - Card counts and attention per source: the sources table shows card counts (excluding drafts), ready-card state counts, a readiness breakdown and flagged/unhealthy badges linking to prefiltered cards, with an "all clear" state and a needs-attention filter.
  - Scope: Count columns, attention badge and filter.
  - Tests: `test/tests/sources.spec.ts` › "displays card counts excluding drafts", "displays card count for sources", "displays card state counts only for ready cards", "displays readiness breakdown for sources", "displays flagged and unhealthy card counts", "attention badge links to prefiltered cards page", "shows all clear when a source needs no attention", "needs attention only filter hides clear sources", "needs attention only filter shows a message when nothing matches"
  - Sources: `client/src/app/admin/`, `client/src/app/source-card-count.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`
  - Notes: Depends on: F28, F27. Data: reads `card_view`.
- [ ] **F30 `in-review-cards` (new)** - Cards in review page: the "Review cards" page lists every in-review card inline with its edit form and a remaining count; a card with a favorite image can be marked reviewed (saving its edits) and stays highlighted; cards can be deleted.
  - Scope: Page, title "Cards In Review", progress indicator, mark reviewed, delete.
  - Tests: `test/tests/in-review-cards-page.spec.ts` › "displays in review cards inline with edit forms", "displays empty state when no cards in review", "page title", "delete card removes it from the page", "progress indicator shows remaining count", "progress indicator hidden when all reviewed", "mark as reviewed button disabled when no favorite image", "mark as reviewed button enabled when conditions met", "mark as reviewed updates readiness in database", "mark as reviewed saves card data changes", "reviewed card is visually highlighted and stays on page", "mark as reviewed button enabled after toggling favorite"
  - Sources: `client/src/app/in-review-cards/`, `client/src/app/in-review-cards.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`, `client/src/app/in-review-cards/review-card-item/`
  - Notes: Depends on: F21. Data: `cards.readiness = IN_REVIEW`. `cards.readiness = REVIEWED`.

## Milestone 4 - Settings, source groups, partners and the cluster contract

- [ ] **F31 `known-words` (new)** - Known words: the Known Words settings page imports German words (lowercased, deduplicated, with optional Hungarian translations) as CSV text, lists them and deletes one or all.
  - Scope: Settings shell with left navigation (only the pages that exist), known words import, table, delete one, clear all.
  - Tests: `test/tests/known-words.spec.ts` › "navigates to known words settings from settings page", "displays empty state when no known words exist", "can import CSV with German words and Hungarian translations", "can import words without Hungarian translations", "displays existing known words in table", "displays dash for missing Hungarian translation", "import button is disabled when textarea is empty", "clears textarea after successful import", "settings navigation shows known words link", "skips duplicate words during CSV import", "normalizes German words to lowercase", "can delete individual words from table", "can clear all words"; `test/tests/study-layout.spec.ts` › "vocabulary study fits the safe viewport at ${width}x${height}"
  - Sources: `client/src/app/settings/`, `client/src/app/known-words/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/KnownWordController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/KnownWordService.java`
  - Notes: Depends on: F01, F10. Data: `known_words`. The settings route redirects to voices in the legacy app; until voices exist the design picks the first existing page and records it. `known_words` (word unique). The profile menu gains its "Settings" item here, so this item also ports the F10 layout test that ends on it and removes F10's target-only stand-in.
- [ ] **F32 `gateway-auth` (new)** - Gateway authentication and mutation origin checks: deep links work without browser OAuth tokens and clear stale `oidc.*` storage, while the API rejects missing or invalid JWTs and mutations from a foreign Origin.
  - Scope: JWT validation behind the gateway, Origin check on mutations, client cleanup of old OIDC storage.
  - Tests: `test/tests/gateway-auth.spec.ts` › "deep links and profile work without browser OAuth tokens", "API keeps JWT and mutation-origin checks behind the gateway"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/config/SecurityConfiguration.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/config/MutationOriginFilter.java`, `client/src/main.ts`
  - Notes: Depends on: F31. Data: none. Roles `readDecks`/`createDeck` and scope `api-access` as in the legacy app.
- [ ] **F33 `source-groups` (new)** - Source groups settings: source groups are added (with a slug id that never overwrites an existing group), listed and deleted on a settings page.
  - Scope: Settings page and CRUD.
  - Tests: `test/tests/source-groups.spec.ts` › "navigates to source groups settings from settings page", "source groups settings page displays empty state", "can add a source group", "can add multiple source groups", "does not overwrite an existing group when a new name slugifies to the same id", "can delete a source group", "add button is disabled when group name is empty"
  - Sources: `client/src/app/source-groups/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceGroupController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceGroupService.java`
  - Notes: Depends on: F31. Data: `source_groups` (varchar id slug).
- [ ] **F34 `source-groups` (extend)** - Assign sources to groups: the source dialog assigns or removes a group (creating one with a readable slug); the sources and home pages show a section per group with ungrouped sources below; page words count as existing when a source in the same group has the card.
  - Scope: Group field, grouped sources and home pages, group-wide existing-card matching.
  - Tests: `test/tests/sources.spec.ts` › "can assign a source to a group", "can remove a source from a group", "creates a source group with a readable slug id", "groups sources into a table per source group", "shows ungrouped sources in a table below the groups", "shows no group headings when no sources are grouped"; `test/tests/home-page.spec.ts` › "groups sources into a section per source group", "shows ungrouped sources in a section below the groups", "shows no group headings when no sources are grouped"; `test/tests/sources-page.spec.ts` › "cards from other sources are not marked existing without a shared group", "cards from sources in the same group are marked existing"
  - Sources: `client/src/app/shared/source-dialog/`, `client/src/app/admin/`, `client/src/app/home/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AreaWordsService.java`
  - Notes: Depends on: F33, F29, F18. Data: `sources.group_id`.
- [ ] **F35 `known-lemmas` (new)** - Internal known lemmas and word sources endpoints: `GET /internal/known-lemmas` returns the lowercase match keys of known words and of group cards of a card type, and `GET /internal/word-sources` lists source groups and card types, both unauthenticated and outside `/api`.
  - Scope: Frozen film-tracker contract, reuses the legacy `openspec/specs/known-lemmas` requirements.
  - Tests: `test/tests/known-lemmas.spec.ts` › "lists known words and the group cards of the type in any state as match keys", "ignores cards outside the groups and cards of other types", "combines several groups", "lists a word that is both known and on a card once", "rejects a request without a group or a card type", "is not served under the public api path"; `test/tests/word-sources.spec.ts` › "lists the source groups by name and the card types", "is not served under the public api path"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/controller/InternalController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/KnownLemmaService.java`, `openspec/specs/known-lemmas/spec.md`
  - Notes: Depends on: F33, F31. Data: reads `known_words`, `cards`, `sources`. Never route `/internal` publicly. reads `source_groups`.
- [ ] **F36 `learning-partners` (new)** - Learning partners: learning partners are managed on a settings page and assigned to or removed from a source.
  - Scope: Settings CRUD and the partner field in the source dialog.
  - Tests: `test/tests/learning-partners.spec.ts` › "learning partners settings page displays empty state", "can add a learning partner", "can add multiple learning partners", "can delete a learning partner"; `test/tests/sources.spec.ts` › "can assign a learning partner to a source", "can remove a learning partner from a source"
  - Sources: `client/src/app/learning-partners/`, `client/src/app/shared/source-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/LearningPartnerController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/LearningPartnerService.java`
  - Notes: Depends on: F31, F12. Data: `learning_partners`, `sources.learning_partner_id`.
- [ ] **F37 `learning-partners` (extend)** - Study turns with a partner: when a source has a partner the study page shows whose turn it is, alternates turns, records the partner in the review log and splits session stats per person.
  - Scope: Turn indicator, review log partner, per-person stats. Smart assignment comes next.
  - Tests: `test/tests/learning-partners.spec.ts` › "study page shows turn indicator when source has learning partner", "study page keeps turn indicator visible when card is revealed", "study page alternates between user and source partner", "study page does not show turn indicator when source has no partner", "review log records learning partner when grading", "review log has null learning partner when source has no partner"; `test/tests/study-page.spec.ts` › "session stats show per-person breakdown when studying with partner"
  - Sources: `client/src/app/study/learn-card/`, `client/src/app/study/session-stats/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  - Notes: Depends on: F36, F09. Data: `review_logs.learning_partner_id`, `study_session_cards.learning_partner_id`, `study_sessions.study_mode`.
- [ ] **F38 `card-study` (extend)** - Study dots through solo and partner queues: the dots follow the solo and the partner queue through grading, skipping and resume (without transitions under reduced motion) and keep their identity while the next card loads.
  - Scope: Dot identity and animation across queue changes.
  - Tests: `test/tests/study-dots.spec.ts` › "study dots follow the ${mode} queue through grading, skipping and resume", "study dots retain their identity while the next card is fetched"
  - Sources: `client/src/app/study/session-dots/`
  - Notes: Depends on: F08, F37. Data: none new.
- [ ] **F39 `smart-card-assignment` (new)** - Even card distribution between learners: a partner session splits cards evenly, the starter gets the odd card, either learner may start, new cards are spread evenly, and the session honours the card limit.
  - Scope: Primary distribution rule only.
  - Tests: `test/tests/smart-card-assignment.spec.ts` › "smart assignment: equal distribution between user and partner", "smart assignment: odd number of cards gives extra card to the starter", "smart assignment: either learner starts and the other gets the second card", "smart assignment: no partner means no smart assignment", "smart assignment: new cards without reviews distributed evenly", "smart assignment: single card goes to either learner", "smart assignment: session limited to configured card limit"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  - Notes: Depends on: F37, F13. Data: `study_session_cards`.
- [ ] **F40 `smart-card-assignment` (extend)** - Complexity-based assignment and swaps: cards go to the learner who finds them harder (first grading of the day, elapsed days), hardest first, without breaking the even split; new-card assignees swap after a positive grade only, learning cards never.
  - Scope: Secondary preference rule, queue order and swap rules (`study_session_cards.swap_applies`, `version`).
  - Tests: `test/tests/smart-card-assignment.spec.ts` › "smart assignment: card with higher user complexity assigned to user", "smart assignment: card reviewed only by user assigned to partner", "smart assignment: elapsed days increases complexity", "smart assignment: primary rule (equal distribution) overrides secondary preference", "smart assignment: complexity combines rating and elapsed days", "smart assignment: hardest cards for each person at front of their queue", "smart assignment: uses first grading of the day instead of last corrected review", "smart assignment: new card assignee swaps after grading", "smart assignment: new card assignee does not swap after negative grading", "smart assignment: learning card assignee does not swap after grading"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  - Notes: Depends on: F39. Data: reads `review_logs`. `study_session_cards`.
- [ ] **F41 `study-session-cleanup` (new)** - Clean up daily study sessions: a settings page removes every study session after confirmation.
  - Scope: `DELETE /api/study-sessions`.
  - Tests: `test/tests/daily-sessions.spec.ts` › "navigates to daily sessions settings from settings page", "cleanup daily sessions button removes all study sessions", "cancelling the confirmation dialog keeps sessions intact"
  - Sources: `client/src/app/daily-sessions/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/StudySessionController.java`
  - Notes: Depends on: F31, F06. Data: `study_sessions`, `study_session_cards`.

## Milestone 5 - AI model settings and external API contracts

- [ ] **F42 `ai-model-settings` (new)** - Data model settings: the Data Models settings page shows chat models by operation type, toggles them optimistically, enables all for an operation, and makes an enabled model the primary one.
  - Scope: Matrix, toggles, enable-all, primary radio and indicator.
  - Tests: `test/tests/chat-model-settings.spec.ts` › "navigates to data model settings from settings page", "displays matrix with all chat models and operation types", "can toggle model setting", "displays existing enabled settings from database", "can enable all models for an operation type", "toggle performs optimistic update", "settings page shows data models link in navigation", "can enable ${modelName} as the primary translation model", "can set primary model for operation type", "primary radio is disabled when model is not enabled", "shows primary model indicator for enabled model"
  - Sources: `client/src/app/chat-model-settings/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ChatModelSettingController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ChatModelSettingService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/model/ChatModel.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/model/OperationType.java`
  - Notes: Depends on: F31. Data: `chat_model_settings` (seeded by several Liquibase changesets). `chat_model_settings.is_primary`.
- [ ] **F43 `dictionary-lookup` (new)** - API tokens and KOReader dictionary lookup: a dictionary-purpose API token generated on the API Tokens page lets `POST /api/dictionary` translate a highlighted word to Hungarian or English as plain text; missing, invalid or deleted tokens get 401.
  - Scope: API Tokens settings page (purpose required), AES-encrypted token storage, frozen KOReader contract (`{bookTitle, author, targetLanguage, sentence, highlightedWord}` → text/plain). Ebook sources and drafts come next.
  - Tests: `test/tests/dictionary.spec.ts` › "token generation requires an explicitly selected purpose", "dictionary endpoint translates a word to Hungarian", "dictionary endpoint translates a word to English", "dictionary endpoint returns 401 without authorization header", "dictionary endpoint returns 401 with invalid token", "dictionary endpoint returns 401 after token is deleted"
  - Sources: `client/src/app/api-tokens/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ApiTokenController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ApiTokenService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/TokenEncryptionService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/DictionaryController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/DictionaryService.java`, `koreader-plugin/ai-dictionary.koplugin/main.lua`
  - Notes: Depends on: F31, F42. Data: `api_tokens.encrypted_token` must stay decryptable with the legacy key and algorithm (existing KOReader tokens keep working). `api_tokens`, `model_usage_logs`. Endpoint stays outside the gateway session and Origin checks.
- [ ] **F44 `dictionary-lookup` (extend)** - Ebook sources and draft cards from lookups: a lookup creates or reuses an ebook dictionary source for the book (requiring a configured level), and creates a draft card once, including adjective comparison degrees.
  - Scope: Ebook source creation, level rule, async draft card creation.
  - Tests: `test/tests/dictionary.spec.ts` › "ebook lookup creates an A2 source and uses the user-adjusted source level on later lookups", "ebook lookup does not silently replace a missing configured source level with a default", "adjective lookup displays comparison degrees and persists them on the draft card"; `test/tests/cards-table-page.spec.ts` › "dictionary lookup creates draft card visible on cards page", "dictionary lookup does not duplicate draft cards"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/DraftCardService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AdjectiveFormsPrompt.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/DictionaryService.java`
  - Notes: Depends on: F43, F28. Data: `sources` (source_type ebookDictionary), `cards` (DRAFT).
- [ ] **F45 `known-cards-export` (new)** - Known cards export: `GET /api/known-cards` with an export-scoped token returns the normal-form words of the selected groups plus known words, deduplicated; tokens are scope-checked both ways.
  - Scope: Token scopes (401/403) and the export contract.
  - Tests: `test/tests/extract-known-cards.spec.ts` › "export endpoint returns 401 without a token", "export endpoint returns 403 for a dictionary-scoped token", "dictionary endpoint returns 403 for a known-cards export token", "export returns normal-form words for the selected group plus known words", "export can filter across multiple groups", "export without a group returns words from all sources plus known words", "export returns only known words for an unknown group", "export deduplicates card words already in the known words table"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/controller/KnownCardsExportController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ApiTokenService.java`
  - Notes: Depends on: F43, F33, F31. Data: reads `cards`, `known_words`, `sources.group_id`.

## Milestone 6 - AI-assisted card creation from PDF pages

- [ ] **F46 `bulk-card-creation` (new)** - Create cards from selected words: after selecting words without cards a floating button drafts cards for them in a progress dialog that shows each word's progress, stores the cards with their word data and refreshes the page and cards table.
  - Scope: Vocabulary only, single region, single card type, AI translation/classification/word id/type/gender pipeline. Details, multi-region, duplicates, card types and failures come next.
  - Tests: `test/tests/bulk-card-creation.spec.ts` › "bulk create fab appears when words without cards selected", "bulk create fab hides when all words have cards", "bulk card creation opens progress dialog", "bulk card creation shows individual progress", "bulk card creation creates cards in database", "bulk card creation includes word data", "bulk card creation updates ui after completion"; `test/tests/cards-table-page.spec.ts` › "bulk card creation produces cards visible on cards page"
  - Sources: `client/src/app/bulk-card-creation-fab/`, `client/src/app/bulk-card-creation.service.ts`, `client/src/app/bulk-creation-progress-dialog/`, `client/src/app/card-candidates.service.ts`, `client/src/app/utils/processing-pipeline.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/TranslationController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/WordIdController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/WordTypeController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/GenderController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`
  - Notes: Depends on: F18, F42, F23, F21. Data: `cards`, images in storage, `model_usage_logs`. Uses image generation for new cards.
- [ ] **F47 `bulk-card-creation` (extend)** - Created card details and translation failures: created cards carry FSRS attributes, source metadata and learning parameters, the dialog links to the review page, and a failed Hungarian translation is shown on the word spans.
  - Scope: Card attributes and error display.
  - Tests: `test/tests/bulk-card-creation.spec.ts` › "bulk card creation dialog shows review cards link", "bulk card creation fsrs attributes", "bulk card creation source metadata", "bulk card creation learning parameters and review state", "hungarian translation failure shows error on word spans"
  - Sources: `client/src/app/bulk-card-creation.service.ts`, `client/src/app/parser/span/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/HungarianTranslationPrompt.java`
  - Notes: Depends on: F46, F30. Data: `cards` FSRS columns, `source_page_number`.
- [ ] **F48 `bulk-card-creation` (extend)** - Persisted extraction regions: regions used for creation are stored per document and shown again on reload and on returning to the page.
  - Scope: `POST /api/source/{id}/extraction-regions`.
  - Tests: `test/tests/bulk-card-creation.spec.ts` › "bulk card creation persists extraction regions", "persisted extraction regions are shown on page reload", "persisted extraction regions are shown when navigating back to page"; `test/tests/sources-page.spec.ts` › "extraction regions are scoped to document"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`, `client/src/app/parser/page/`
  - Notes: Depends on: F46, F17. Data: `extraction_regions` (double x/y/width/height, document_id).
- [ ] **F49 `bulk-card-creation` (extend)** - Duplicate detection: possible duplicates are highlighted with a warning and can be removed via the context menu; an AI duplicate review dialog before creation lets the user skip a card or cancel.
  - Scope: `POST /api/duplicate-detection`, duplicate review dialog.
  - Tests: `test/tests/bulk-card-creation.spec.ts` › "ai duplicate detection dialog opens before bulk creation", "ai duplicate detection skip excludes card from creation", "ai duplicate detection cancel aborts bulk creation"; `test/tests/sources-page.spec.ts` › "drag to select words highlights possible duplicates with warning", "removing a warning span via context menu excludes it from bulk creation"
  - Sources: `client/src/app/duplicate-detection.service.ts`, `client/src/app/duplicate-review-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/DuplicateDetectionController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/DuplicateDetectionService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/WordNormalizationController.java`
  - Notes: Depends on: F46. Data: reads `cards`.
- [ ] **F50 `bulk-card-creation` (extend)** - Sources with several card types: a source can have several card types (at least one); drafting then asks for the card type, and the server rejects card types the source does not allow.
  - Scope: Card types field in the source dialog, card type selector on the page, server validation. Only vocabulary behaviour exists so far; other types reuse this.
  - Tests: `test/tests/bulk-card-creation.spec.ts` › "sources with multiple card types require selecting a card type before drafting", "sources with a single card type do not show a card type selector", "card creation rejects a card type not allowed by the source"; `test/tests/sources.spec.ts` › "can create a source with multiple card types", "can add a card type to an existing source", "source creation and update reject empty card types"
  - Sources: `client/src/app/shared/source-dialog/`, `client/src/app/cardTypes/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/CardService.java`
  - Notes: Depends on: F46. Data: `sources.card_types` (format as stored by legacy).
- [ ] **F51 `bulk-card-creation` (extend)** - Select regions across pages: several regions, also on different pages, are collected and extracted together; selections, confirmed regions, candidate counts and the chosen card type survive page navigation (rescaled), can be cancelled, and existing-card buttons keep the page typography.
  - Scope: Multi-region selection state across pages.
  - Tests: `test/tests/bulk-card-creation.spec.ts` › "multiple regions can be selected before confirmation", "selections persist across page navigation", "regions from different pages are combined into single extraction", "cancel selection clears all selections"; `test/tests/page-selection.spec.ts` › "confirmed regions and candidate counts persist when extracting on the next page", "page navigation preserves the chosen card type and rescales selections to the new page", "existing-card word buttons keep the page text typography and dimensions"
  - Sources: `client/src/app/selection-state.service.ts`, `client/src/app/selection-actions/`, `client/src/app/parser/page/`
  - Notes: Depends on: F46, F50. Data: none persisted.
- [ ] **F52 `ai-model-settings` (extend)** - Only enabled models are used: word extraction, classification and translation call only the models enabled for each operation type.
  - Scope: Model selection per operation (multi-model fan-out).
  - Tests: `test/tests/enabled-models-filtering.spec.ts` › "word extraction only uses enabled models for extraction operation", "bulk card creation only uses enabled models for classification operation", "bulk card creation only uses enabled models for translation operations", "different operation types can have different enabled models"
  - Sources: `client/src/app/multi-model.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ChatModelSettingService.java`
  - Notes: Depends on: F46. Data: `chat_model_settings`.
- [ ] **F53 `image-model-settings` (new)** - Image model settings: the Image Models settings page lists the four OpenAI image models and sets how many images each generates; zero skips generation.
  - Scope: Settings page, image counts.
  - Tests: `test/tests/image-model-settings.spec.ts` › "navigates to image model settings from settings page", "displays only four OpenAI image models without quality labels", "preserves and updates GPT Image ${version} ${name} image count"; `test/tests/bulk-card-creation.spec.ts` › "bulk card creation skips image generation for models with zero image count"
  - Sources: `client/src/app/image-model-settings/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ImageModelSettingController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ImageModelSettingService.java`
  - Notes: Depends on: F46, F42. Data: `image_model_settings`.
- [ ] **F54 `generation-rate-limits` (new)** - Image generation limits: the image models page shows and updates the image rate limit, max concurrent requests and daily limit.
  - Scope: Image limits; audio limits come with voices.
  - Tests: `test/tests/rate-limit-settings.spec.ts` › "displays image rate limit from database on image models settings page", "can update image rate limit", "displays image max concurrent requests from database on image models settings page", "can update image max concurrent requests", "displays image daily limit from database on image models settings page", "can update image daily limit"
  - Sources: `client/src/app/image-model-settings/`, `client/src/app/rate-limit-token.service.ts`, `client/src/app/daily-usage.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/RateLimitSettingController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/RateLimitSettingService.java`
  - Notes: Depends on: F53. Data: `rate_limit_settings` (key/value). Restore `setupTestRateLimits()` in the Arrange step of the F03 port of `sources.spec.ts` › "displays empty state when no sources exist" (left out until this table exists).
- [ ] **F55 `card-management` (extend)** - Complete draft cards: selected draft cards are completed (missing data filled by AI) from the cards table; the Complete button appears only for drafts.
  - Scope: Draft completion through the bulk pipeline.
  - Tests: `test/tests/cards-table-page.spec.ts` › "completes selected draft cards from cards table", "complete draft cards button only visible in draft mode", "complete button visible for draft cards in non-draft mode"
  - Sources: `client/src/app/cards-table/`, `client/src/app/bulk-card-creation.service.ts`
  - Notes: Depends on: F46, F28. Data: `cards.readiness` DRAFT -> IN_REVIEW.
- [ ] **F56 `model-usage` (new)** - Model usage logs: the Model Usage page (from the profile menu) lists chat, image and audio usage logs, expands a chat response, shows a per-model summary and clears the logs.
  - Scope: Logs grid and summary tab. Rating and grouping come next.
  - Tests: `test/tests/model-usage-page.spec.ts` › "page title", "navigates to model usage from profile menu", "displays chat model usage logs", "displays image model usage logs", "displays audio model usage logs", "expands chat log to show response", "displays model summary tab", "clears logs when clicking delete button"
  - Sources: `client/src/app/model-usage-logs/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ModelUsageLogController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ModelUsageLoggingService.java`
  - Notes: Depends on: F01. Data: `model_usage_logs` (cost_usd numeric(10,6)).
- [ ] **F57 `model-usage` (extend)** - Rate and compare model responses: chat logs can be rated with stars (identical responses share the rating; image and audio logs have none), and logs of one operation are grouped with the fastest model as primary, diffs, identical labels and a copy button.
  - Scope: `PATCH /api/model-usage-logs/{id}/rating`, grouping by `operation_id` (`X-Operation-ID`).
  - Tests: `test/tests/model-usage-page.spec.ts` › "allows rating usage logs", "auto-rates duplicate logs with same response content", "allows clearing rating by clicking the same star", "does not show rating for image models", "does not show rating for audio models", "groups logs with same operation id and shows diff summary", "shows primary badge on fastest model in group", "shows diff view in expanded state for non-primary logs", "shows copy to clipboard button in expanded state", "shows identical label when grouped logs have same response"
  - Sources: `client/src/app/model-usage-logs/`, `server/src/main/java/io/github/mucsi96/learnlanguage/config/OperationIdFilter.java`
  - Notes: Depends on: F56. Data: `model_usage_logs.rating`. `model_usage_logs.operation_id`.
- [ ] **F58 `provider-billing-alerts` (new)** - Provider billing alerts: a provider out-of-credit failure in image generation or translation shows a persistent alert banner with a resolution link, separate from temporary rate limiting, and resolving it never hides newer failures.
  - Scope: Error classification, `provider_billing_issues`, banner polling and resolve. Per-provider integration checks come later.
  - Tests: `test/tests/provider-billing-alert.spec.ts` › "image failure at ${path} shows a persistent billing alert with a resolution link", "failed card translation records billing trouble, and a later success does not hide it", "temporary rate limiting is not reported as exhausted credits", "card creation explains the credit problem in its progress dialog and the app banner", "resolving an older occurrence does not erase a newly reported failure"
  - Sources: `client/src/app/provider-billing-alert/`, `client/src/app/utils/provider-billing-error.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/ProviderBillingIssueController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ProviderBillingIssueService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ProviderBillingErrorClassifier.java`
  - Notes: Depends on: F47. Data: `provider_billing_issues` (provider PK, occurrence_id uuid). Client 429 retry interceptor belongs here.

## Milestone 7 - Audio

- [ ] **F59 `voice-configuration` (new)** - Voice configurations: the Voices settings page (the default settings page) lists ElevenLabs and Gemini TTS voice configurations by language with tags and model, and adds, enables/disables and deletes them.
  - Scope: Voices settings page, default settings route, skeleton loading. Preview comes next.
  - Tests: `test/tests/voice-config.spec.ts` › "navigates to voice configuration from profile menu", "displays empty state when no configurations exist", "displays existing voice configurations grouped by language", "can add a new voice configuration", "can toggle voice configuration enabled state", "can delete a voice configuration", "shows skeleton loader while loading configurations", "settings page has left navigation with voices and data models links", "can add a Gemini TTS voice configuration", "displays voice category tags", "displays model name in configuration list"
  - Sources: `client/src/app/voice-config/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/VoiceConfigurationController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/VoiceConfigurationService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ElevenLabsAudioService.java`, `client/src/app/voice-config/add-voice-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/GeminiAudioService.java`
  - Notes: Depends on: F42. Data: `voice_configurations` (gender CHECK male|female, unique voice_id+language+model). `voice_configurations.model`.
- [ ] **F60 `app-hosting` (extend)** - Bootstrap readiness: readiness reports DOWN while the app bootstrap (environment with provider voice lists) fails and recovers, without failing liveness.
  - Scope: Readiness/liveness endpoints with a bootstrap probe every 15 s and a 45 s staleness window.
  - Tests: `test/tests/bootstrap-health.spec.ts` › "readiness detects bootstrap provider failures and recovers without failing liveness"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/config/BootstrapHealthIndicator.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/EnvironmentController.java`
  - Notes: Depends on: F59, F02. The legacy paths are `/actuator/health/readiness` and `/liveness`; the target health routes from the scaffold must answer the test's URLs or the design records the mapping. Data: none.
- [ ] **F61 `voice-configuration` (extend)** - Voice preview on sample cards: the voices page previews each voice on sample cards, navigates between them, disables preview for missing text and explains empty decks.
  - Scope: `GET /api/cards/sample`, preview audio generation.
  - Tests: `test/tests/voice-config.spec.ts` › "displays card preview section", "previews vocabulary audio when newer cards cannot be used for voice previews", "shows an actionable empty preview for decks without vocabulary text", "disables voice preview when the card has no text in that language", "can navigate between preview cards"
  - Sources: `client/src/app/voice-config/card-preview/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/AudioController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AudioService.java`
  - Notes: Depends on: F59. Data: reads `cards`.
- [ ] **F62 `card-audio` (new)** - Generate missing audio in bulk: a floating button counts ready and reviewed cards lacking audio (not drafts or known cards) and generates it in a progress dialog, storing the audio, completing partially voiced cards and moving reviewed cards to ready; the review page offers it once all are reviewed.
  - Scope: Bulk audio for vocabulary cards, `GET /api/cards/missing-audio`, `POST /api/audio`. Voice rules, sessions and front audio come next.
  - Tests: `test/tests/bulk-audio-creation.spec.ts` › "bulk audio fab appears when cards without audio exist", "bulk audio fab hides when all cards have audio", "bulk audio fab shows partial count for mixed cards", "bulk audio creation opens progress dialog", "bulk audio creation shows individual progress", "bulk audio creation creates audio in database", "bulk audio creation updates card readiness to ready", "bulk audio creation excludes draft cards", "bulk audio creation updates ui after completion", "bulk audio creation partial audio generation", "bulk audio fab hides for cards with known readiness"; `test/tests/in-review-cards-page.spec.ts` › "audio fab appears after reviewing all cards"
  - Sources: `client/src/app/batch-audio-creation-fab/`, `client/src/app/batch-audio-creation-dialog/`, `client/src/app/batch-audio-creation.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/AudioController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AudioService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ElevenLabsAudioService.java`, `client/src/app/in-review-cards/`
  - Notes: Depends on: F59, F30. Data: `cards.data` audio entries, mp3 files in storage, `model_usage_logs`. `cards.readiness` REVIEWED -> READY.
- [ ] **F63 `card-audio` (extend)** - Voice assignment and session refill: bulk audio uses only enabled voices of every model, one voice per language within a card and rotating across cards, and newly ready cards join today's study session up to its card limit.
  - Scope: Voice selection rules, `POST /api/study-sessions/add-cards`.
  - Tests: `test/tests/bulk-audio-creation.spec.ts` › "bulk audio creation uses only enabled voice configurations", "bulk audio creation succeeds with all enabled voice configurations (${model})", "bulk audio creation succeeds with Gemini TTS voice configurations", "bulk audio creation assigns same voice per language within a card", "bulk audio creation assigns voices in round-robin per card", "bulk audio creation adds cards to existing study session", "bulk audio creation respects session card limit", "bulk audio creation does not fail when no session exists"
  - Sources: `client/src/app/batch-audio-creation.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/GeminiAudioService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/StudySessionController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionService.java`
  - Notes: Depends on: F62, F59, F13. Data: audio entries' voice and model. `study_session_cards`.
- [ ] **F64 `card-audio` (extend)** - Audio playback and voice selection: card audio plays sequentially while studying, and a voice selection dialog lists the enabled voices with their models to regenerate audio.
  - Scope: Audio playback service, voice selection dialog.
  - Tests: `test/tests/audio-sequencing.spec.ts` › "audio plays sequentially", "voice selection dialog audio", "voice selection dialog shows only enabled voice configurations", "voice selection dialog shows no voices when no configurations exist", "voice selection dialog displays model for each voice configuration"
  - Sources: `client/src/app/shared/services/audio-playback.service.ts`, `client/src/app/shared/voice-selection-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/AudioController.java`
  - Notes: Depends on: F62. Data: `cards.data` selected audio (`PUT /api/card/{id}/audio/{audioId}/select`).
- [ ] **F65 `card-management` (extend)** - Delete card audio: audio of selected cards is deleted after confirmation; drafts offer neither audio deletion nor mark as known.
  - Scope: `DELETE /api/cards/audio`.
  - Tests: `test/tests/cards-table-page.spec.ts` › "deletes audio for selected cards with confirmation", "draft cards hide delete audio and mark as known actions"
  - Sources: `client/src/app/cards-table/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardController.java`
  - Notes: Depends on: F62, F26. Data: audio entries and files.
- [ ] **F66 `generation-rate-limits` (extend)** - Audio generation limits: the voices page shows and updates the audio rate limit, max concurrent requests and daily limit.
  - Scope: Audio limits.
  - Tests: `test/tests/rate-limit-settings.spec.ts` › "displays audio rate limit from database on voices settings page", "can update audio rate limit", "displays audio max concurrent requests from database on voices settings page", "can update audio max concurrent requests", "displays audio daily limit from database on voices settings page", "can update audio daily limit"
  - Sources: `client/src/app/voice-config/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/RateLimitSettingController.java`
  - Notes: Depends on: F59, F54. Data: `rate_limit_settings`.
- [ ] **F67 `card-audio` (extend)** - Disable front audio: a setting turns off front (Hungarian) audio, which then is neither counted as missing nor generated.
  - Scope: `PUT /api/voice-configurations/front-audio`, effect on bulk audio.
  - Tests: `test/tests/voice-config.spec.ts` › "displays front audio toggle in settings", "front audio toggle persists when disabled", "front audio toggle reflects disabled state from server"; `test/tests/bulk-audio-creation.spec.ts` › "bulk audio fab hides when front audio disabled and only front audio missing", "bulk audio creation skips front audio when front audio disabled", "bulk audio creation hides generate button when front audio disabled and card has all back audio"
  - Sources: `client/src/app/voice-config/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AudioSettingService.java`
  - Notes: Depends on: F62. Data: `audio_settings`.
- [ ] **F68 `model-usage` (extend)** - Usage logged by card and audio creation: bulk card creation logs chat and image usage and bulk audio creation logs audio usage.
  - Scope: End-to-end logging check.
  - Tests: `test/tests/model-usage-page.spec.ts` › "creates chat model usage logs when using bulk card creation", "creates image model usage logs when using bulk card creation", "creates audio model usage logs when using bulk audio creation"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/ModelUsageLoggingService.java`
  - Notes: Depends on: F57, F62. Data: `model_usage_logs`.

## Milestone 8 - Speech, image collection and grammar sources

- [ ] **F69 `speech-cards` (new)** - Study speech cards: a speech card shows the Hungarian sentence on the front and the German sentence when revealed, and is graded like other cards.
  - Scope: Speech card strategy on the study page.
  - Tests: `test/tests/study-page.spec.ts` › "speech card study page initial state shows Hungarian translation", "speech card study page revealed state shows German sentence", "speech card grading functionality"
  - Sources: `client/src/app/study/learn-speech-card/`, `client/src/app/cardTypes/`
  - Notes: Depends on: F04. Data: speech `cards.data` JSON shape.
- [ ] **F70 `image-sources` (new)** - Image collection sources: an image collection source takes uploaded images from the page view (fixed type when editing); words extracted from a region appear as chips whose menu adds a word to known words or ignores it once.
  - Scope: IMAGES source type, image documents, OCR extraction, chip context menu.
  - Tests: `test/tests/image-sources.spec.ts` › "can create an image source", "image source shows empty dropzone initially", "can upload image to image source from page view", "can delete image from image source", "image source shows source type in create dialog is disabled during edit", "Extracted items appear as chips for flowing text format after selection", "can add word to known words from chip context menu", "can ignore word once from chip context menu"
  - Sources: `client/src/app/parser/page/`, `client/src/app/shared/source-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceController.java`, `client/src/app/parser/span/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AreaWordsService.java`
  - Notes: Depends on: F17, F31, F46. Data: `documents`, images under storage `sources`. `known_words`.
- [ ] **F71 `speech-cards` (extend)** - Create speech cards from images: a speech source with an image collection extracts sentences from a region and bulk creates speech cards with sentence data.
  - Scope: Sentence extraction (`/extract/sentences`), sentence translation and id.
  - Tests: `test/tests/sources.spec.ts` › "can create a speech source with image collection"; `test/tests/sources-page.spec.ts` › "speech source page sentence extraction", "speech source selector routing works"; `test/tests/bulk-card-creation.spec.ts` › "bulk speech card creation includes sentence data"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/AreaSentenceService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SentenceTranslationController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SentenceIdController.java`
  - Notes: Depends on: F69, F70, F50. Data: speech `cards`.
- [ ] **F72 `speech-cards` (extend)** - Edit speech cards, their audio and health: the editor and the review page show and save a speech card's sentence and translations; bulk audio covers speech cards and plays on the study page; the unhealthy filter applies speech rules.
  - Scope: Speech edit form, audio, health rule.
  - Tests: `test/tests/edit-card-page.spec.ts` › "speech card editing page displays sentence and translations", "speech card editing updates sentence in database"; `test/tests/in-review-cards-page.spec.ts` › "displays speech cards in review with inline form"; `test/tests/bulk-audio-creation.spec.ts` › "bulk audio creation for speech cards"; `test/tests/audio-sequencing.spec.ts` › "speech card audio plays on study page"; `test/tests/unhealthy-cards.spec.ts` › "unhealthy filter does not show speech cards missing gender or word type", "unhealthy filter shows speech cards with ${language} ${JSON.stringify(value)}"
  - Sources: `client/src/app/parser/edit-card/edit-speech-card/`, `client/src/app/batch-audio-creation.service.ts`, `server/src/main/resources/db/changelog/speech-card-health.yaml`
  - Notes: Depends on: F71, F30, F64, F27. Data: speech `cards.data`. `card_view` health.
- [ ] **F73 `grammar-cards` (new)** - Study grammar cards: a grammar card shows the Hungarian translation and the sentence with gaps (and an optional hint) on the front and the full sentence when revealed, keeping the image-card size.
  - Scope: Grammar strategy on the study page. Topics come next.
  - Tests: `test/tests/study-page.spec.ts` › "grammar card study shows sentence with gaps on front, full sentence on reveal", "grammar card shows Hungarian translation above the sentence on both sides", "grammar card study shows German hint on front when present", "grammar card study omits hint element when card has no hint", "grammar card grading functionality", "grammar card without image keeps the same size as image cards", "grammar card shows hint above the sentence"
  - Sources: `client/src/app/study/learn-grammar-card/`
  - Notes: Depends on: F04. Data: grammar `cards.data` (gaps, hint, grammarTopicId).
- [ ] **F74 `grammar-topics` (new)** - Grammar topics: grammar topics are managed on a settings page and a grammar card shows its topic name as a chip on both sides.
  - Scope: Topics CRUD and study chip.
  - Tests: `test/tests/grammar-topics.spec.ts` › "grammar topics settings page displays empty state", "can add a grammar topic", "can add multiple grammar topics", "can edit a grammar topic", "can delete a grammar topic"; `test/tests/study-page.spec.ts` › "grammar card shows grammar topic name on both sides", "grammar card without grammar topic hides the topic chip"
  - Sources: `client/src/app/grammar-topics/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/GrammarTopicController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/GrammarTopicService.java`
  - Notes: Depends on: F73, F31. Data: `grammar_topics`.
- [ ] **F75 `grammar-cards` (extend)** - Create grammar cards from images: a grammar source with an image collection extracts sentences with gaps from a region into grammar cards.
  - Scope: Grammar extraction (`/extract/grammar`), topic picker.
  - Tests: `test/tests/sources.spec.ts` › "can create a grammar source with image collection"; `test/tests/bulk-card-creation.spec.ts` › "bulk grammar card creation extracts sentences with gaps"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/AreaGrammarService.java`, `client/src/app/grammar-topic-picker-dialog/`
  - Notes: Depends on: F74, F70, F50. Data: grammar `cards`.
- [ ] **F76 `grammar-cards` (extend)** - Edit grammar cards, their audio and health: the editor shows the complete sentence with gaps, adds and removes gaps and edits the hint; bulk audio strips gap markers; the unhealthy filter flags grammar cards without a Hungarian translation.
  - Scope: Grammar edit form, audio text, health rule.
  - Tests: `test/tests/edit-card-page.spec.ts` › "grammar card editing shows complete sentence and gaps", "grammar card editing allows adding gaps from selection", "grammar card editing allows removing gaps", "grammar card editing saves gaps to database", "grammar card editing displays existing hint and saves edits to database", "grammar card editing allows adding a hint to a card without one"; `test/tests/bulk-audio-creation.spec.ts` › "bulk audio creation strips grammar gap markers from audio text"; `test/tests/unhealthy-cards.spec.ts` › "unhealthy filter shows grammar cards missing hungarian translation", "unhealthy filter does not show grammar cards with hungarian translation"
  - Sources: `client/src/app/parser/edit-card/edit-grammar-card/`, `client/src/app/cardTypes/`, `server/src/main/resources/db/changelog/db.changelog-master.yaml`
  - Notes: Depends on: F75, F62, F27. Data: grammar `cards.data`. `card_view` health.
- [ ] **F77 `photo-grammar` (new)** - Grammar cards from a phone photo: grammar image sources offer a photo capture; the pending photo banner turns the photo into grammar cards or discards it.
  - Scope: Pending photo (per user and source, expiring hourly cleanup), consume and discard.
  - Tests: `test/tests/photo-grammar.spec.ts` › "capture photo button is hidden on non-grammar sources", "capture photo button is visible on grammar IMAGES source and uploading produces a pending photo", "pending photo banner consumes photo and creates grammar cards", "discarding the pending photo banner removes the photo and no cards are created"
  - Sources: `client/src/app/photo-grammar-banner/`, `client/src/app/pending-photo.service.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/PendingPhotoService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/PhotoGrammarConceptService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/PhotoPreprocessingService.java`
  - Notes: Depends on: F75. Data: `pending_photos` (bytea, expires_at).
- [ ] **F78 `card-audio` (extend)** - Voice gender and speaker hints: voices require an explicit gender; card completion records explicit speaker gender hints per sentence, and bulk audio honours them or fails when no matching voice is enabled.
  - Scope: `POST /api/voice-gender`, gender validation, hint handling for vocabulary, speech and grammar.
  - Tests: `test/tests/voice-gender.spec.ts` › "legacy voice requires an explicit gender and retains its configuration", "voice API rejects missing and unsupported genders on create and update", "${type} completion persists explicit speaker hints and removes ambiguous hints", "${type} bulk audio honors sentence hints without changing word voices", "bulk audio fails when matching voices are disabled instead of ignoring a hint"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/controller/VoiceGenderController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/VoiceGenderService.java`, `server/src/main/resources/db/changelog/voice-gender.yaml`
  - Notes: Depends on: F76, F72, F63, F55. Data: `voice_configurations.gender`, `cards.data.examples[].voiceGenderHint`.

## Milestone 9 - JSON sources and simple cards

- [ ] **F79 `json-sources` (new)** - JSON sources with simple cards: a JSON source with the simple card type bulk imports cards as drafts, validating required fields, reporting failures, updating cards with matching ids and never touching other sources' or other types' cards.
  - Scope: JSON source type, JSON page, import dialog for simple cards.
  - Tests: `test/tests/json-source.spec.ts` › "create JSON source with simple cards", "bulk JSON import creates simple cards in draft state", "bulk JSON import rejects cards with missing required fields", "bulk JSON import reports cards that failed to create", "bulk JSON import updates existing cards with matching ids", "bulk JSON import does not touch cards belonging to another source", "bulk JSON import rejects an id already used by a different card type"; `test/tests/sources.spec.ts` › "can create a source with simple card type"
  - Sources: `client/src/app/parser/json-page/`, `client/src/app/json-card-import-dialog/`, `client/src/app/cardTypes/json-card-import.ts`, `client/src/app/json-source.service.ts`
  - Notes: Depends on: F50, F28. Data: `sources` (source_type json), simple `cards.data` (front/back markdown).
- [ ] **F80 `json-sources` (extend)** - Study and edit simple cards: simple cards render front and back as markdown with syntax-highlighted code and scrolling, are edited and reviewed like others, and bulk completion makes them ready directly.
  - Scope: Simple card strategy on study, edit and review pages.
  - Tests: `test/tests/json-source.spec.ts` › "simple card can be edited on the card editing page", "simple card in review shows edit form and can be marked as reviewed", "bulk completion moves simple draft cards straight to ready state", "study mode renders a simple card front and back as markdown", "study mode syntax-highlights code blocks in simple cards"; `test/tests/study-page.spec.ts` › "long simple card content is scrollable in study mode"
  - Sources: `client/src/app/study/learn-simple-card/`, `client/src/app/parser/edit-card/edit-simple-card/`, `client/src/app/shared/markdown.pipe.ts`
  - Notes: Depends on: F79, F55, F30. Data: simple `cards.data`.
- [ ] **F81 `json-sources` (extend)** - Typing practice: with typing practice the learner types the answer before revealing, the field is focused and matches code typography, and an AI check shows a green tick, a red explanation, a fallback or an unavailable notice.
  - Scope: `sources.typing_practice`, `POST /api/card/{id}/check-answer`.
  - Tests: `test/tests/json-source.spec.ts` › "study mode lets the user type the answer before revealing when typing practice is enabled", "typing practice matches code block typography before and after revealing the answer", "typing practice focuses the answer field without clicking for each card", "typed answer matching the back text shows a green tick after reveal", "typed answer not matching the back text shows a red explanation", "typed answer marked incorrect without explanation shows a fallback message", "typed answer shows a notice when answer checking is unavailable", "typing practice can be toggled off when editing a JSON source"
  - Sources: `client/src/app/study/learn-simple-card/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardExplanationController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AnswerCheckService.java`
  - Notes: Depends on: F80. Data: `sources.typing_practice`.
- [ ] **F82 `json-sources` (extend)** - JSON import of other card types: JSON sources import vocabulary, speech and grammar cards with a type-specific example and validation, and completing those drafts keeps translations and fills missing values.
  - Scope: Import per card type, completion of imported drafts.
  - Tests: `test/tests/json-source.spec.ts` › "create and import ${type} JSON source", "completing imported ${type} drafts preserves translations and fills missing values", "JSON import changes its example and validation with the selected source card type"
  - Sources: `client/src/app/cardTypes/json-card-import.ts`, `client/src/app/json-card-import-dialog/`
  - Notes: Depends on: F79, F71, F75, F55. Data: `cards.data` per type.
- [ ] **F83 `card-study` (extend)** - Every card type fits the phone: each card type keeps its card and grading controls inside common viewports and scrolls long content within the card on mobile.
  - Scope: Responsive layout across the four card strategies.
  - Tests: `test/tests/study-card-strategies.spec.ts` › "${type} keeps its card and grading controls inside ${width}x${height}", "${type} long content scrolls within the card on mobile"
  - Sources: `client/src/app/study/`
  - Notes: Depends on: F80, F73, F69, F10. Data: none.

## Milestone 10 - Word triage

- [ ] **F84 `word-triage` (new)** - Word triage sources and triage: a word triage source (vocabulary cards only) imports a schema-checked word list without already known or carded words, and each flipped word card is decided as known or new draft card by click or keyboard; failed saves keep the word.
  - Scope: WORD_TRIAGE source type and guards, drop zone, file parser, triage deck, decisions.
  - Tests: `test/tests/word-import.spec.ts` › "creates a word triage source restricted to vocabulary cards", "word triage sources accept vocabulary cards only", "word import is only offered for word triage sources", "word import endpoints reject sources that are not word triage sources", "triages an imported word list into known words and draft cards", "skips words that are already known or already have a card", "rejects a file that does not match the word list schema", "the card flips to reveal the article on the back", "keyboard shortcuts decide candidates", "a decision that fails to save keeps the word in the queue"
  - Sources: `client/src/app/shared/source-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/WordImportController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/WordImportService.java`, `client/src/app/word-import/`
  - Notes: Depends on: F50, F31, F28. Data: `sources.source_type = wordTriage`. `word_import_candidates` (hourly cleanup after 14 days), `known_words`, `cards`.
- [ ] **F85 `word-triage` (extend)** - Undo and resume triage: the last decision can be undone (removing its draft card), a pending queue is announced on the sources page and resumed, and finishing clears it.
  - Scope: Undo, resume, finish.
  - Tests: `test/tests/word-import.spec.ts` › "undo reverts the last decision", "undo removes the draft card created for a word", "pending triage queue is announced on the sources page and can be resumed", "finishing the triage clears the staged queue"
  - Sources: `client/src/app/word-import/`, `client/src/app/admin/`
  - Notes: Depends on: F84. Data: `word_import_candidates.status`.

## Milestone 11 - Study extras

- [ ] **F86 `card-ai-chat` (new)** - Ask AI about a card: the card menu opens an AI chat that explains the card (in the source's AI language) highlighting German words, and accepts recorded voice questions transcribed by the server.
  - Scope: `POST /api/card/{id}/explain`, `POST /api/transcribe`, `sources.ai_language`.
  - Tests: `test/tests/ai-chat-dialog.spec.ts` › "ask AI explains a card via text and highlights German words", "ask AI interacts in English when the source AI interaction language is English", "ask AI accepts ${extension} voice input, transcribes and answers"
  - Sources: `client/src/app/shared/ai-chat-dialog/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/CardExplanationController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/CardExplanationService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/TranscriptionService.java`
  - Notes: Depends on: F14, F42. Data: `sources.ai_language` (default HUNGARIAN).
- [ ] **F87 `provider-billing-alerts` (extend)** - Billing alerts for every provider: each provider's credit errors (including OpenAI transcription) persist a correctly attributed alert, alerts of several providers are resolved independently, and Gemini temporary quota errors are ignored.
  - Scope: Provider-specific markers.
  - Tests: `test/tests/provider-billing-integrations.spec.ts` › "${scenario.name} persists a correctly attributed billing alert", "multiple providers remain independently visible and independently resolvable", "OpenAI transcription failures also persist a billing alert", "Gemini temporary quota errors do not create a billing alert"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/ProviderBillingErrorClassifier.java`
  - Notes: Depends on: F58, F86, F62. Data: `provider_billing_issues`.
- [ ] **F88 `struggled-cards-export` (new)** - Export struggled cards as PDF: after a session with mistakes the celebration and returning study page offer a PDF of the struggled cards, also usable with a partner summary on small screens.
  - Scope: `GET .../study-session/struggled-cards.pdf`.
  - Tests: `test/tests/pdf-export.spec.ts` › "export struggled cards button appears on celebration page when there are struggled cards", "export struggled cards button does not appear when all cards answered correctly", "export struggled cards button triggers PDF download", "export struggled cards button visible on study page when returning after session completion", "export button not visible on study page return when no struggled cards", "partner summary actions remain usable at ${viewport.width}x${viewport.height}"
  - Sources: `client/src/app/study/learn-card/`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/StudySessionPdfService.java`
  - Notes: Depends on: F37. Data: reads `review_logs`.
- [ ] **F89 `study-pomodoro` (new)** - Persistent study Pomodoro: starting or continuing study starts a 25-minute Pomodoro in the header that runs independently of sources and navigation and survives tab close and backend restarts; the backend wins, stale writes are rejected and failed saves or loads offer retries.
  - Scope: Header progress bar, `GET/PUT /api/pomodoro` with versioned persistence. Pause and reset come next.
  - Tests: `test/tests/study-pomodoro.spec.ts` › "starting and continuing study automatically starts an inactive Pomodoro", "Pomodoro runs independently of sources, sessions and navigation", "header controls stay inside the safe area at ${width}x${height}", "a failed study session start does not start the Pomodoro", "${state} Pomodoro survives closing the tab and restarting the backend", "backend state wins over browser storage and delayed restoration when continuing", "Pomodoro API isolates users, validates state and rejects stale writes", "restoring an expired deadline does not restart it until study is started", "failed persistence keeps the running timer and allows retry", "failed restoration offers a retry without replacing the saved timer"
  - Sources: `client/src/app/pomodoro.service.ts`, `client/src/app/header/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/PomodoroController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/PomodoroService.java`
  - Notes: Depends on: F06. Data: `pomodoro_timers` (ends_at/remaining_ms bigint, CHECK remaining_ms <= 1500000). `pomodoro_timers.version`, `user_id`.
- [ ] **F90 `study-pomodoro` (extend)** - Pause and reset the Pomodoro: a paused timer survives time and reloads, reset starts a fresh countdown while keeping the session, card order, revealed answer, audio and in-flight grades, even when saving fails.
  - Scope: Pause/Resume/Reset menu.
  - Tests: `test/tests/study-pomodoro.spec.ts` › "paused Pomodoro survives time, navigation, reload and session continuation", "resetting a paused Pomodoro starts a fresh running countdown", "reset preserves the session when timer ${method} fails with ${status}", "resetting a ${state} timer preserves card order and the revealed answer", "reset preserves a completed session even when other cards are due", "timer reset is independent of an in-flight ${input} grade", "timer reset preserves current-card audio and the revealed answer"
  - Sources: `client/src/app/pomodoro.service.ts`, `client/src/app/header/`
  - Notes: Depends on: F89, F64, F07, F09. Data: `pomodoro_timers`.
- [ ] **F91 `file-storage-cleanup` (new)** - Storage cleanup: at startup (and on the test trigger) unreferenced audio, image and document files are deleted, reviewed cards keep only favourite images, known cards lose all images, in-review cards keep theirs.
  - Scope: Startup cleanup, test-only `POST /api/test/cleanup-storage`.
  - Tests: `test/tests/file-storage-cleanup.spec.ts` › "deletes unreferenced audio files on cleanup", "deletes unreferenced image files on cleanup", "deletes unreferenced source documents on cleanup", "strips non-favorite images from reviewed cards and deletes their files", "strips all images from known cards including favorites", "preserves non-favorite images on in-review cards"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/FileStorageCleanupService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/FileStorageCleanupController.java`
  - Notes: Depends on: F62, F30, F17. Data: `cards.data` images, storage files. The test endpoint must exist only in the test build.

## Milestone 12 - Listening content (audio collections)

- [ ] **F92 `listening-content` (new)** - Audio collection sources and story list: an audio collection source points at a validated, fixed collection folder; its Stories page lists the paginated stories from blob storage in numbered order and prepares their vocabulary from the stored transcript.
  - Scope: AUDIO_COLLECTION source type, blob listing, content catalogue, background preparation worker.
  - Tests: `test/tests/source-content.spec.ts` › "lists paginated Azure stories in numbered order and prepares vocabulary directly from stored text", "validates collection paths and keeps source collection identities fixed"
  - Sources: `client/src/app/content/`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceContentController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/AudioCollectionService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ContentAssetService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ContentPreparationService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceContentService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/config/StoryStorageConfiguration.java`
  - Notes: Depends on: F52, F33. Data: `content_items` (descriptor/preparation jsonb, lease), `collection_discovery`, `sources.collection_path`. Mock blob at `mock_openai_server` `/content-fixtures`.
- [ ] **F93 `listening-content` (extend)** - Story catalogue refresh and shared collections: the catalogue is re-read from storage and never served stale, follows renamed, removed, restored and empty folders, rejects incomplete pairs, migrates older story identities, and is shared by sources of the same collection but isolated between collections.
  - Scope: Discovery and refresh rules, identity migration, collection identity.
  - Tests: `test/tests/source-content.spec.ts` › "reads storage again after restart and never serves a saved catalogue when storage fails", "discovers changed titles, removed and restored stories and empty folders without losing preparation", "rejects incomplete Azure story pairs without persisting a partial catalogue", "migrates existing story identities, vocabulary and listening progress to Azure in place", "sources sharing a collection reuse prepared content", "another collection uses the same workflow and isolates stories with identical folder names"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/AudioCollectionService.java`, `server/src/main/resources/db/changelog/azure-stories.yaml`, `server/src/main/resources/db/changelog/story-folders.yaml`, `server/src/main/resources/db/changelog/audio-collections.yaml`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/SourceContentService.java`
  - Notes: Depends on: F92. Data: `content_items.external_id`, migrations #59-#63 rewrite stored ids; the new app must read both forms the legacy data can contain. `content_items.collection_path`.
- [ ] **F94 `listening-content` (extend)** - Listening vocabulary prerequisites: a story lists its vocabulary prerequisites grouped by reason and sorted in German order, satisfied by group cards that are ready and reviewed twice or known; missing words can be marked known; the source card on home opens listening.
  - Scope: Prerequisite computation, mark known (`.../known`), home "Listen to" link.
  - Tests: `test/tests/source-content.spec.ts` › "opens listening from its source card without due vocabulary on mobile", "groups listening prerequisites by reason and sorts each group alphabetically in German", "filters group cards and requires every vocabulary prerequisite to be ready and reviewed twice", "known cards satisfy prerequisites even without study repetitions", "marks missing vocabulary known without creating cards and hides satisfied prerequisites"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/ContentCoverageService.java`, `client/src/app/content/source-content.component.ts`, `client/src/app/home/`
  - Notes: Depends on: F93, F31. Data: reads `cards`, `known_words`.
- [ ] **F95 `listening-content` (extend)** - Vocabulary matching and extraction robustness: prerequisites match optional reflexive cards, dictionary aliases and feminine forms, re-extract with updated exclusions, accept an empty AI result, retry failed extraction without refetching text, and prepare once across tabs and restarts.
  - Scope: Matching rules, cached vocabulary upgrades, extraction retries and leases.
  - Tests: `test/tests/source-content.spec.ts` › "matches optional reflexive cards and explicit dictionary aliases without matching unrelated words", "upgrades cached vocabulary and matches feminine occurrences to masculine cards", "re-extracts vocabulary from the saved transcript using updated exclusions", "accepts an empty AI vocabulary result and allows playback when nothing is worth learning", "retries failed vocabulary extraction without refetching stored text", "concurrent tabs prepare once and cached vocabulary survives a server restart"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/service/ContentPreparationService.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ContentTextService.java`, `server/src/main/resources/db/changelog/source-content-extraction.yaml`
  - Notes: Depends on: F94. Data: `content_items.preparation.version` (2/3), `lease_token`, `lease_until`.
- [ ] **F96 `listening-content` (extend)** - Draft cards from story vocabulary: missing story words become vocabulary drafts with examples generated through the ebook dictionary flow in the source level, rejecting nouns without articles, failed generations and overwrites of cards outside the group.
  - Scope: `POST .../content/{id}/drafts`, editable draft dialog with supported word types.
  - Tests: `test/tests/source-content.spec.ts` › "generates ${code} story examples using the original word meaning and ebook dictionary flow", "rejects a cached noun without an article before creating a draft", "requires an explicit level for legacy story sources and uses the edited source level", "does not save a story draft or copy the original context when example generation fails", "does not overwrite a Goethe card outside the story source group when its word ID already exists", "creates and edits a ${type} vocabulary draft with supported word types"
  - Sources: `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceContentController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/DraftCardService.java`, `client/src/app/content/`
  - Notes: Depends on: F95, F44. Data: `cards` (DRAFT).
- [ ] **F97 `listening-content` (extend)** - Story playback and progress: unlocked stories play stored audio through a cookie-authorised media URL with resumable position saved periodically and on leaving; locked stories fetch no audio, failures are shown honestly and the server rejects stale progress.
  - Scope: `POST .../playback` (HttpOnly `contentPlayback` cookie), `GET .../media`, `PUT .../progress`.
  - Tests: `test/tests/source-content.spec.ts` › "plays stored audio and resumes pauses, backward seeks and completion without third-party requests", "does not fetch audio while locked and stops playback if prerequisites change", "shows audio failures without pretending playback progressed", "periodically saves playback and records the latest position when navigating away", "recovers unsent local progress after a failed save and browser reload", "rejects locked sessions and stale progress writes on the server"
  - Sources: `client/src/app/content/content-player.component.ts`, `server/src/main/java/io/github/mucsi96/learnlanguage/controller/SourceContentController.java`, `server/src/main/java/io/github/mucsi96/learnlanguage/service/ContentListeningService.java`
  - Notes: Depends on: F94. Data: `listening_progress`. Media endpoint is outside the JWT check. `listening_progress` (audio_revision, sequence, expires_at).

## Milestone 13 - New card introduction

- [ ] **F98 `new-card-introduction` (new)** - New card introduction preview: a source can preview its limited new-card queue before studying (set in create and edit dialogs); the default starts studying directly and sessions without new cards skip the preview.
  - Scope: `sources.new_card_introduction` (DIRECT default).
  - Tests: `test/tests/new-card-introduction.spec.ts` › "source preview setting persists and introduces only the limited new-card queue before studying", "default introduction starts studying directly", "preview supports every card type and skips sessions without new cards"; `test/tests/source-introduction-settings.spec.ts` › "${sourceType.label} introduction is available in create and edit at ${viewport.width}px", "new source saves the introduction selected in its creation dialog"
  - Sources: `client/src/app/study/new-card-introduction/`, `client/src/app/shared/source-dialog/`, `server/src/main/resources/db/changelog/new-card-introduction.yaml`
  - Notes: Depends on: F83, F13, F84, F92, F44. Data: `sources.new_card_introduction`. The `${sourceType.label}` test runs for all six source types (including Audio Collection and Ebook Dictionary), so this item comes last.

## Coverage

Every legacy test file and the items that port its tests (each test title is in exactly one item).

| Test file | Tests | Items |
| --- | --- | --- |
| `test/tests/ai-chat-dialog.spec.ts` | 3 | F86 |
| `test/tests/audio-sequencing.spec.ts` | 6 | F64, F72 |
| `test/tests/bootstrap-health.spec.ts` | 1 | F60 |
| `test/tests/bulk-audio-creation.spec.ts` | 24 | F62, F63, F67, F72, F76 |
| `test/tests/bulk-card-creation.spec.ts` | 28 | F46, F47, F48, F49, F50, F51, F53, F71, F75 |
| `test/tests/caching.spec.ts` | 4 | F02 |
| `test/tests/cards-table-page.spec.ts` | 42 | F23, F24, F25, F26, F28, F44, F46, F55, F65 |
| `test/tests/chat-model-settings.spec.ts` | 11 | F42 |
| `test/tests/daily-sessions.spec.ts` | 3 | F41 |
| `test/tests/dictionary.spec.ts` | 9 | F43, F44 |
| `test/tests/edit-card-page.spec.ts` | 26 | F19, F20, F21, F22, F72, F76 |
| `test/tests/enabled-models-filtering.spec.ts` | 4 | F52 |
| `test/tests/extract-known-cards.spec.ts` | 8 | F45 |
| `test/tests/file-storage-cleanup.spec.ts` | 6 | F91 |
| `test/tests/gateway-auth.spec.ts` | 3 | F01, F32 |
| `test/tests/grammar-topics.spec.ts` | 5 | F74 |
| `test/tests/home-page.spec.ts` | 11 | F01, F05, F34 |
| `test/tests/image-model-settings.spec.ts` | 3 | F53 |
| `test/tests/image-sources.spec.ts` | 8 | F70 |
| `test/tests/in-review-cards-page.spec.ts` | 14 | F30, F62, F72 |
| `test/tests/json-source.spec.ts` | 23 | F79, F80, F81, F82 |
| `test/tests/known-lemmas.spec.ts` | 6 | F35 |
| `test/tests/known-words.spec.ts` | 13 | F31 |
| `test/tests/learning-partners.spec.ts` | 10 | F36, F37 |
| `test/tests/model-usage-page.spec.ts` | 21 | F56, F57, F68 |
| `test/tests/new-card-introduction.spec.ts` | 3 | F98 |
| `test/tests/page-selection.spec.ts` | 3 | F51 |
| `test/tests/page-titles.spec.ts` | 4 | F01, F03, F15, F19 |
| `test/tests/pdf-export.spec.ts` | 6 | F88 |
| `test/tests/photo-grammar.spec.ts` | 4 | F77 |
| `test/tests/profile.spec.ts` | 4 | F01, F03 |
| `test/tests/provider-billing-alert.spec.ts` | 5 | F58 |
| `test/tests/provider-billing-integrations.spec.ts` | 4 | F87 |
| `test/tests/rate-limit-settings.spec.ts` | 12 | F54, F66 |
| `test/tests/smart-card-assignment.spec.ts` | 17 | F39, F40 |
| `test/tests/source-content.spec.ts` | 31 | F92, F93, F94, F95, F96, F97 |
| `test/tests/source-groups.spec.ts` | 7 | F33 |
| `test/tests/source-introduction-settings.spec.ts` | 2 | F98 |
| `test/tests/sources-page.spec.ts` | 26 | F15, F16, F17, F18, F34, F48, F49, F71 |
| `test/tests/sources.spec.ts` | 35 | F03, F11, F12, F13, F15, F23, F29, F34, F36, F50, F71, F75, F79 |
| `test/tests/study-card-strategies.spec.ts` | 2 | F83 |
| `test/tests/study-dots.spec.ts` | 2 | F38 |
| `test/tests/study-layout.spec.ts` | 2 | F10, F31 |
| `test/tests/study-page.spec.ts` | 51 | F04, F06, F07, F08, F09, F13, F14, F19, F37, F69, F73, F74, F80 |
| `test/tests/study-pomodoro.spec.ts` | 17 | F89, F90 |
| `test/tests/unhealthy-cards.spec.ts` | 9 | F27, F72, F76 |
| `test/tests/voice-config.spec.ts` | 19 | F59, F61, F67 |
| `test/tests/voice-gender.spec.ts` | 5 | F78 |
| `test/tests/word-import.spec.ts` | 14 | F84, F85 |
| `test/tests/word-sources.spec.ts` | 2 | F35 |

Total: 578 test titles in 50 files, 99 items in 13 milestones.
