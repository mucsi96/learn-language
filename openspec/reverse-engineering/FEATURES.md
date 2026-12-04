# Incremental Rebuild Backlog (reverse engineering to-do)

Temporary file. Each item is one small, releasable increment and becomes one OpenSpec change
that creates or extends a capability under `openspec/specs/`.
Every increment is verifiable through the UI: its *UI acceptance* journey is written first as a failing
Playwright test (TDD, Testing Trophy); behavior without its own UI appears only under *Supporting*.
Process items strictly top to bottom with the `reverse-engineer-feature` skill.
When every item is `[x]`, delete this folder and the `reverse-engineer-*` skills.

Status: `[ ]` todo · `[~]` drafted as change, awaiting review/archive · `[x]` archived into openspec/specs · `[-]` skipped (reason given)

## Milestone 1 - Walking skeleton

- [ ] **F01 `app-shell` (new)** - Walking skeleton: signed-in user opens the app via a deep link and sees the header with initials, a profile popup with their name and a welcome message on home.
  - Scope: gateway-managed Entra session (no browser OAuth tokens), `/oauth2/userinfo` profile, home welcome text, page title. Supporting non-UI contracts that ride along: JWT validation and exact `app-origin` check on mutations, static caching headers, liveness/readiness with bootstrap provider detection, build-time Faro telemetry configuration.
  - UI acceptance: `gateway-auth.spec.ts` › "deep links and profile work without browser OAuth tokens"; `profile.spec.ts` › "title", "shows user initials in header", "shows user name in popup"; `home-page.spec.ts` › "displays welcome message"; `page-titles.spec.ts` › "home page title"
  - Supporting: `gateway-auth.spec.ts` › "API keeps JWT and mutation-origin checks behind the gateway", "Faro uses build-time configuration and the app origin"; `caching.spec.ts` › all 4 tests; `bootstrap-health.spec.ts` › "readiness detects bootstrap provider failures and recovers without failing liveness"
  - Sources: `client/src/app/app.component.*`, `client/src/app/header/`, `client/src/app/user-profile.service.ts`, `client/src/app/home/`, `client/src/app/environment/`, `server/.../config/*Security*.java`, `server/.../EnvironmentController.java`, `server/.../BootstrapHealthIndicator.java`, `test/traefik-routes.yaml`
  - Notes: Depends on: none. Health/caching/Faro have no UI of their own and are not separate increments.

## Milestone 2 - First study loop (PDF source, one vocabulary card, grading)

- [ ] **F02 `source-management` (new)** - Sources admin page: list sources, empty state, create a PDF source with required-field validation, cancel creation.
  - Scope: name, PDF upload, start page, single card type (vocabulary). Edit/delete/groups/other types later.
  - UI acceptance: `sources.spec.ts` › "displays sources", "can create a new source", "can cancel source creation", "validates required fields when creating source", "displays empty state when no sources exist"; `page-titles.spec.ts` › "sources page title"; `profile.spec.ts` › "navigates to sources from popup"
  - Sources: `client/src/app/admin/`, `client/src/app/sources.service.ts`, `server/.../SourceController.java`
  - Notes: Depends on: F01.
- [ ] **F03 `source-management` (extend)** - Edit and delete a source (delete removes its cards); actions menu with Pages/Cards navigation.
  - UI acceptance: `sources.spec.ts` › "can edit an existing source", "can delete a source and its cards", "actions menu lists source actions", "pages action navigates to page viewer"
  - Sources: `client/src/app/admin/`, `server/.../SourceController.java`
  - Notes: Depends on: F02. "cards action" test belongs to F32.
- [ ] **F04 `pdf-page-viewer` (new)** - PDF page viewer: shows current page and its text, previous/next navigation with boundary disabling, bookmark of last visited page.
  - UI acceptance: `sources-page.spec.ts` › "displays current page", "displays page content", "previous page", "next page", "disables previous page button on page 1", "disables next page button on last page", "bookmarks last visited page"; `page-titles.spec.ts` › "source page title"
  - Sources: `client/src/app/parser/page/`, `client/src/app/page.service.ts`, `server/.../SourceController.java` (pages endpoint), PDFBox document processor
  - Notes: Depends on: F03.
- [ ] **F05 `source-selector` (new)** - Source selector dropdown in source pages routes between sources and shows each source.
  - UI acceptance: `sources-page.spec.ts` › "source selector routing works", "source selector dropdown content"
  - Sources: `client/src/app/shared/source-selector/`
  - Notes: Depends on: F04. Stats in dropdown come with F13.
- [ ] **F06 `vocabulary-card-creation` (new)** - Drag-select a word region on a PDF page, AI extracts words, create a vocabulary card (translations EN/HU/CH, gender, word type, examples) with initial FSRS state and source metadata.
  - Scope: single-region, happy path, card created directly ready to study (readiness flow in F16). Bulk dialog/progress UI is F07.
  - UI acceptance: `bulk-card-creation.spec.ts` › "bulk create fab appears when words without cards selected", "bulk card creation creates cards in database", "bulk card creation includes word data", "bulk card creation fsrs attributes", "bulk card creation source metadata", "bulk card creation learning parameters and review state"; `sources-page.spec.ts` › "drag to select words highlights matching words"
  - Sources: `client/src/app/draggable-selection.directive.ts`, `client/src/app/bulk-card-creation-fab/`, `client/src/app/bulk-card-creation.service.ts`, `server/.../CardController.java`, `TranslationController.java`, `WordTypeController.java`, `GenderController.java`, `WordIdController.java`, `mock_openai_server/`
  - Notes: Depends on: F04.
- [ ] **F07 `vocabulary-card-creation` (extend)** - Bulk creation progress dialog with per-card progress and UI refresh; FAB hides when every word has a card.
  - UI acceptance: `bulk-card-creation.spec.ts` › "bulk card creation opens progress dialog", "bulk card creation shows individual progress", "bulk card creation updates ui after completion", "bulk create fab hides when all words have cards"
  - Sources: `client/src/app/bulk-creation-progress-dialog/`
  - Notes: Depends on: F06.
- [ ] **F08 `card-study` (new)** - Study page: start button, card front/back, reveal, Correct/Incorrect grading with FSRS scheduling, review log, empty state when nothing is due.
  - Scope: vocabulary cards only, simple due ordering; daily session persistence comes in F10.
  - UI acceptance: `study-page.spec.ts` › "study page shows start button initially", "study page initial state", "study page revealed state", "grading buttons visibility after reveal", "incorrect button functionality", "correct button functionality", "grading card updates database", "grading card creates review log", "grading with no next card shows empty state", "v6 scheduling preserves stored ${state} progress when grading ${button}"
  - Sources: `client/src/app/study/learn-card/`, `client/src/app/fsrs-grading.service.ts`, `server/.../StudySessionController.java`, `server/.../CardController.java`
  - Notes: Depends on: F06.
- [ ] **F09 `home-dashboard` (new)** - Home page lists sources with due card counts by state (max 50, mixed states, due later today counted).
  - UI acceptance: `home-page.spec.ts` › "displays source list", "due cards count by state", "due cards limited to max 50", "due cards limited to max 50 mixed states", "cards due later today are counted regardless of time of day"
  - Sources: `client/src/app/home/`, `client/src/app/due-cards.service.ts`
  - Notes: Depends on: F08.

## Milestone 3 - Daily study sessions

- [ ] **F10 `study-session` (new)** - Day-based study session per source: idempotent create, continue button when returning same day, due-later-today included, tomorrow excluded.
  - UI acceptance: `study-page.spec.ts` › "study session shows continue button when returning same day", "cards due later today are included but cards due tomorrow are not", "source selector routing works"; `home-page.spec.ts` › "due card counts are independent per source when study session exists"
  - Sources: `server/.../StudySessionController.java`, `client/src/app/study-session.service.ts`
  - Notes: Depends on: F08, F09.
- [ ] **F11 `study-session` (extend)** - Queue ordering: skip moves card to back without grading; recently reviewed card and Incorrect cards go after other due cards.
  - UI acceptance: `study-page.spec.ts` › "skip button moves card to back without grading", "most recently reviewed card moves to back of queue", "card graded with Incorrect reappears after other due cards"
  - Sources: `server/.../StudySessionService.java`
  - Notes: Depends on: F10.
- [ ] **F12 `study-session` (extend)** - Per-source card limit and new-card limit; editable in source dialog with defaults.
  - UI acceptance: `study-page.spec.ts` › "study session respects source card limit", "study session respects source new card limit"; `sources.spec.ts` › "edit dialog shows card limit and new card limit fields with defaults", "can edit card limit and new card limit"
  - Sources: source edit dialog in `client/src/app/admin/`, `StudySessionService.java`
  - Notes: Depends on: F10.
- [ ] **F13 `study-progress` (new)** - Study progress dots: one labeled dot per due card per state, bounded area, updates on source change, disappear at end; source selector shows stats.
  - UI acceptance: `study-page.spec.ts` › "study grading area shows one labeled dot per due card in each state", "large study queues keep all dots within a bounded grading area", "study dots update after changing source", "study progress dots disappear when the last review card is completed", "source selector dropdown shows stats"; `study-dots.spec.ts` › all tests
  - Sources: `client/src/app/study/`, `client/src/app/shared/source-selector/`
  - Notes: Depends on: F11.
- [ ] **F14 `card-study` (extend)** - Keyboard shortcuts: Enter reveal/unreveal, h/l toggle, j/k grade, color keys mapping, no grading before reveal.
  - UI acceptance: `study-page.spec.ts` › "Enter key reveals and unreveals card", "h and l toggle the card and j and k grade answers", "Green color key grades card as Correct when revealed", "all color keys map to correct grades", "color keys do not grade when card is not revealed"
  - Sources: `client/src/app/study/learn-card/`
  - Notes: Depends on: F08.
- [ ] **F15 `card-study` (extend)** - Session completion: confetti celebration and session stats.
  - UI acceptance: `study-page.spec.ts` › "confetti celebration appears when all cards are caught up", "session stats appear on celebration page after completing all cards"
  - Sources: `client/src/app/study/`
  - Notes: Depends on: F10.
- [ ] **F16 `study-session` (extend)** - Daily session cleanup: settings page button with confirmation removes all sessions; sessions older than one day auto-cleaned; restart endpoint replaces the queue.
  - UI acceptance: `daily-sessions.spec.ts` › all 3 tests
  - Sources: `client/src/app/daily-sessions/`, `client/src/app/settings/`, `StudySessionController.java`
  - Notes: Depends on: F10. Introduces settings page shell with left navigation. Restart endpoint has no dedicated E2E test.

## Milestone 4 - Card editing and review workflow

- [ ] **F17 `card-editing` (new)** - Edit card page: edit word, translations, gender, examples, word type; local edits until save; delete card; persisted to DB.
  - UI acceptance: `edit-card-page.spec.ts` › "card editing page", "forms list editing - add, insert and remove", "card editing in db", "word type editing", "card deletion", "card edits stored locally until save"; `page-titles.spec.ts` › "card page title"
  - Sources: `client/src/app/parser/edit-card/`, `CardController.java`
  - Notes: Depends on: F06.
- [ ] **F18 `card-study` (extend)** - Study context menu: edit card navigation, flag/unflag card; edit page remove-flag button.
  - UI acceptance: `study-page.spec.ts` › "flag card menu item visible in context menu", "edit card menu item visible in context menu", "flag card sets flagged in database", "unflag card via context menu", "edit card button navigation"; `edit-card-page.spec.ts` › "remove flag button is visible for flagged card", "remove flag button is not visible for unflagged card", "remove flag unflags card in database"
  - Sources: `client/src/app/study/`, `client/src/app/parser/edit-card/`
  - Notes: Depends on: F17.
- [ ] **F19 `card-review-workflow` (new)** - Readiness lifecycle: new cards are "in review"; In Review page lists them inline with edit forms, mark as reviewed, delete, progress indicator, empty state; in-review cards excluded from study and home.
  - Scope: mark-as-reviewed without favorite-image requirement (added in F23).
  - UI acceptance: `in-review-cards-page.spec.ts` › "displays in review cards inline with edit forms", "displays empty state when no cards in review", "page title", "mark as reviewed updates readiness in database", "mark as reviewed saves card data changes", "reviewed card is visually highlighted and stays on page", "progress indicator shows remaining count", "progress indicator hidden when all reviewed", "delete card removes it from the page"; `study-page.spec.ts` › "cards with in review readiness not shown on study page"; `home-page.spec.ts` › "in review cards not on home page"; `bulk-card-creation.spec.ts` › "bulk card creation dialog shows review cards link"
  - Sources: `client/src/app/in-review-cards/`, `client/src/app/in-review-cards.service.ts`
  - Notes: Depends on: F17. Changes F06's initial readiness.

## Milestone 5 - Images and audio

- [ ] **F20 `card-images` (new)** - Generate example image for a card (Gemini / OpenAI models), show model name below image, favorite toggle persisted.
  - UI acceptance: `edit-card-page.spec.ts` › "example image addition", "favorite image in db", "favorite toggle on newly generated image", "image model name displayed below image", "generates image with OpenAI Flare model", "generates image with OpenAI ${version} models"
  - Sources: `ImageController.java`, `ImageGenerationJobService.java`, `mock_google_ai_server/`, `mock_openai_server/`, `mock_ideogram_server/`
  - Notes: Depends on: F17.
- [ ] **F21 `card-images` (extend)** - Image with context dialog; generation uses context instead of the sentence; distinct scenes planned together.
  - UI acceptance: `edit-card-page.spec.ts` › "add image with context dialog", "image generation uses context instead of German sentence", "image generation plans distinct scenes together and uses each description once"
  - Sources: `client/src/app/parser/edit-card/`, `ImageController.java`
  - Notes: Depends on: F20.
- [ ] **F22 `card-images` (extend)** - Bulk card creation generates images per configured model count, skipping models with zero count.
  - UI acceptance: `bulk-card-creation.spec.ts` › "bulk card creation skips image generation for models with zero image count"
  - Sources: `bulk-card-creation.service.ts`
  - Notes: Depends on: F20, F07. Image counts configured in F43.
- [ ] **F23 `card-review-workflow` (extend)** - Mark as reviewed requires a favorite image.
  - UI acceptance: `in-review-cards-page.spec.ts` › "mark as reviewed button disabled when no favorite image", "mark as reviewed button enabled when conditions met", "mark as reviewed button enabled after toggling favorite"
  - Notes: Depends on: F19, F20.
- [ ] **F24 `voice-configuration` (new)** - Voices settings: list grouped by language, empty state, skeleton, add ElevenLabs/Gemini voice, toggle enabled, delete, model name and category tags.
  - UI acceptance: `voice-config.spec.ts` › "navigates to voice configuration from profile menu", "displays empty state when no configurations exist", "displays existing voice configurations grouped by language", "can add a new voice configuration", "can add a Gemini TTS voice configuration", "can toggle voice configuration enabled state", "can delete a voice configuration", "displays voice category tags", "displays model name in configuration list", "shows skeleton loader while loading configurations", "settings page has left navigation with voices and data models links"
  - Sources: `client/src/app/voice-config/`, `VoiceConfigurationController.java`, `mock_elevenlabs_server/`
  - Notes: Depends on: F16.
- [ ] **F25 `voice-configuration` (extend)** - Voice gender: required explicit gender on create/update, legacy voices keep config.
  - UI acceptance: `voice-gender.spec.ts` › "legacy voice requires an explicit gender and retains its configuration", "voice API rejects missing and unsupported genders on create and update"
  - Sources: `VoiceGenderController.java`
  - Notes: Depends on: F24.
- [ ] **F26 `voice-configuration` (extend)** - Card preview section to audition voices on real cards, navigation, disabled/empty states.
  - UI acceptance: `voice-config.spec.ts` › "displays card preview section", "previews vocabulary audio when newer cards cannot be used for voice previews", "shows an actionable empty preview for decks without vocabulary text", "disables voice preview when the card has no text in that language", "can navigate between preview cards"
  - Notes: Depends on: F24.
- [ ] **F27 `card-audio` (new)** - Bulk audio generation basics: FAB shows how many ready-to-review cards lack audio, progress dialog with per-card progress, audio stored and card becomes ready, FAB hides afterwards.
  - Scope: one enabled voice per language, vocabulary cards only. Voice selection rules and providers come in F28.
  - UI acceptance: `bulk-audio-creation.spec.ts` › "bulk audio fab appears when cards without audio exist", "bulk audio fab hides when all cards have audio", "bulk audio fab shows partial count for mixed cards", "bulk audio creation opens progress dialog", "bulk audio creation shows individual progress", "bulk audio creation updates ui after completion", "bulk audio creation partial audio generation", "bulk audio creation excludes draft cards", "bulk audio fab hides for cards with known readiness"; `in-review-cards-page.spec.ts` › "audio fab appears after reviewing all cards"
  - Supporting: `bulk-audio-creation.spec.ts` › "bulk audio creation creates audio in database", "bulk audio creation updates card readiness to ready"
  - Sources: `client/src/app/batch-audio-creation-*`, `AudioController.java`, `mock_elevenlabs_server/`
  - Notes: Depends on: F19, F24.
- [ ] **F28 `card-audio` (extend)** - Voice selection for bulk audio: only enabled voices, same voice per language within a card, round-robin across cards, every ElevenLabs model and Gemini TTS.
  - UI acceptance: `bulk-audio-creation.spec.ts` › "bulk audio creation uses only enabled voice configurations", "bulk audio creation succeeds with all enabled voice configurations (${model})", "bulk audio creation succeeds with Gemini TTS voice configurations", "bulk audio creation assigns same voice per language within a card", "bulk audio creation assigns voices in round-robin per card"
  - Sources: `batch-audio-creation.service.ts`, `mock_google_ai_server/`
  - Notes: Depends on: F27. Voice assignment is pure logic - unit-test candidate besides the UI journey.
- [ ] **F29 `card-audio` (extend)** - Audio playback in study: sequential playback; voice selection dialog to regenerate with an enabled voice.
  - UI acceptance: `audio-sequencing.spec.ts` › "audio plays sequentially", "voice selection dialog audio", "voice selection dialog shows only enabled voice configurations", "voice selection dialog shows no voices when no configurations exist", "voice selection dialog displays model for each voice configuration"
  - Notes: Depends on: F27.
- [ ] **F30 `card-audio` (extend)** - Front-audio setting: toggle persisted; disabled front audio skipped by bulk generation and FAB.
  - UI acceptance: `voice-config.spec.ts` › "displays front audio toggle in settings", "front audio toggle persists when disabled", "front audio toggle reflects disabled state from server"; `bulk-audio-creation.spec.ts` › "bulk audio fab hides when front audio disabled and only front audio missing", "bulk audio creation skips front audio when front audio disabled", "bulk audio creation hides generate button when front audio disabled and card has all back audio"
  - Notes: Depends on: F27.
- [ ] **F31 `study-session` (extend)** - Cards becoming ready via bulk audio join today's session (respecting card limit; no failure without a session).
  - UI acceptance: `bulk-audio-creation.spec.ts` › "bulk audio creation adds cards to existing study session", "bulk audio creation respects session card limit", "bulk audio creation does not fail when no session exists"
  - Notes: Depends on: F27, F12.

## Milestone 6 - Card management

- [ ] **F32 `cards-table` (new)** - Cards table per source: list cards, navigate from page view/sources menu, row click to edit, filters by state/readiness/ID, title.
  - UI acceptance: `cards-table-page.spec.ts` › "navigates to cards table from page view", "displays cards in table", "filters cards by state", "filters cards by readiness", "filters cards by ID", "navigates to card editing on row click", "page title shows Cards", "bulk card creation produces cards visible on cards page"; `sources.spec.ts` › "cards action navigates to cards table"
  - Sources: `client/src/app/cards-table/`
  - Notes: Depends on: F19.
- [ ] **F33 `cards-table` (extend)** - Review info: review count, last review, streak, review score; sorting and last-review/score filters.
  - UI acceptance: `cards-table-page.spec.ts` › "displays review information in table", "displays streak of 0 when last review is incorrect", "displays correct streak count for multiple consecutive correct reviews", "filters cards by last review time", "sorts cards by reviews count", "sorts cards by state", "sorts cards by last review", "displays review score in table", "displays review score for mixed reviews", "filters cards by review score", "sorts cards by review score"
  - Notes: Depends on: F32.
- [ ] **F34 `cards-table` (extend)** - Selection and bulk actions: select all (filter-aware), reset on filter change, mark as known, back to draft (resets FSRS), delete with confirmation, delete audio, delete-image text button.
  - UI acceptance: `cards-table-page.spec.ts` › "marks selected cards as known", "moves selected ready cards back to draft and resets FSRS state", "deletes selected cards with confirmation", "cancels card deletion on dialog dismissal", "selects all filtered cards with header checkbox", "deselects all cards with header checkbox", "select all respects current filter", "changing filter resets selection", "deletes audio for selected cards with confirmation", "delete image button shows as text button"
  - Notes: Depends on: F33.
- [ ] **F35 `card-health` (new)** - Unhealthy card detection per card type and quick filters (flagged, draft, unhealthy) persisted on reload.
  - UI acceptance: `unhealthy-cards.spec.ts` › all tests; `cards-table-page.spec.ts` › "quick filter flagged shows only flagged cards", "quick filter draft shows only draft cards", "quick filter persists on page reload"
  - Notes: Depends on: F34. Speech/grammar rules land once F49/F51 exist - consider moving grammar/speech tests to those increments.
- [ ] **F36 `source-management` (extend)** - Source statistics on sources page: card counts excluding drafts, state counts for ready cards, flagged/unhealthy counts, readiness breakdown, attention badge linking to filtered cards, "all clear", needs-attention filter.
  - UI acceptance: `sources.spec.ts` › "displays card counts excluding drafts", "displays card count for sources", "displays card state counts only for ready cards", "displays flagged and unhealthy card counts", "displays readiness breakdown for sources", "attention badge links to prefiltered cards page", "shows all clear when a source needs no attention", "needs attention only filter hides clear sources", "needs attention only filter shows a message when nothing matches"
  - Sources: `client/src/app/source-card-count.service.ts`
  - Notes: Depends on: F35.

## Milestone 7 - Smarter PDF extraction

- [ ] **F37 `known-words` (new)** - Known words settings: CSV import (DE + optional HU), lowercase normalization, duplicates skipped, table with dash for missing HU, delete one, clear all.
  - UI acceptance: `known-words.spec.ts` › all tests
  - Sources: `client/src/app/known-words/`, `KnownWordController.java`, `WordNormalizationController.java`
  - Notes: Depends on: F16.
- [ ] **F38 `pdf-word-extraction` (new)** - Selection highlighting: existing cards marked (shared group only, see F41), possible duplicates warned, warning span removable via context menu, translation failure shown on spans; existing-card buttons keep typography.
  - UI acceptance: `sources-page.spec.ts` › "drag to select words highlights existing cards", "drag to select words highlights possible duplicates with warning", "removing a warning span via context menu excludes it from bulk creation"; `bulk-card-creation.spec.ts` › "hungarian translation failure shows error on word spans"; `page-selection.spec.ts` › "existing-card word buttons keep the page text typography and dimensions"
  - Sources: `client/src/app/parser/page/`, `client/src/app/selection-actions/`, `card-candidates.service.ts`
  - Notes: Depends on: F07, F37.
- [ ] **F39 `pdf-word-extraction` (extend)** - Multi-region selection: multiple regions before confirmation, persist across page navigation, combined extraction, cancel selection; regions persisted and shown on reload/revisit with candidate counts.
  - UI acceptance: `bulk-card-creation.spec.ts` › "multiple regions can be selected before confirmation", "selections persist across page navigation", "regions from different pages are combined into single extraction", "cancel selection clears all selections", "bulk card creation persists extraction regions", "persisted extraction regions are shown on page reload", "persisted extraction regions are shown when navigating back to page"; `sources-page.spec.ts` › "drag to select multiple regions highlights matching words"; `page-selection.spec.ts` › "confirmed regions and candidate counts persist when extracting on the next page", "page navigation preserves the chosen card type and rescales selections to the new page"
  - Sources: `selection-state.service.ts`
  - Notes: Depends on: F38.
- [ ] **F40 `duplicate-detection` (new)** - AI duplicate detection dialog before bulk creation: skip a card, cancel aborts.
  - UI acceptance: `bulk-card-creation.spec.ts` › "ai duplicate detection dialog opens before bulk creation", "ai duplicate detection skip excludes card from creation", "ai duplicate detection cancel aborts bulk creation"
  - Sources: `client/src/app/duplicate-review-dialog/`, `DuplicateDetectionController.java`
  - Notes: Depends on: F39.
- [ ] **F41 `source-groups` (new)** - Source groups settings (add with slug, no overwrite on slug clash, delete, disabled add when empty); assign/remove source group; grouped tables on sources and home; existing cards matched within group.
  - UI acceptance: `source-groups.spec.ts` › all tests; `sources.spec.ts` › "can assign a source to a group", "can remove a source from a group", "creates a source group with a readable slug id", "groups sources into a table per source group", "shows ungrouped sources in a table below the groups", "shows no group headings when no sources are grouped"; `home-page.spec.ts` › "groups sources into a section per source group", "shows ungrouped sources in a section below the groups", "shows no group headings when no sources are grouped"; `sources-page.spec.ts` › "cards from other sources are not marked existing without a shared group", "cards from sources in the same group are marked existing"
  - Sources: `client/src/app/source-groups/`, `SourceGroupController.java`
  - Notes: Depends on: F38.
- [ ] **F42 `pdf-page-viewer` (extend)** - Multiple PDF documents per source: upload additional PDF, document selector, switching resets page/bookmark, remembers last document, regions scoped per document.
  - UI acceptance: `sources-page.spec.ts` › "displays document selector with multiple PDFs", "switches between documents using dropdown", "resets page to 1 when switching documents", "resets bookmarked page when switching documents", "preserves last used document on revisit", "does not show document selector with single PDF", "uploads additional PDF document to source", "extraction regions are scoped to document"
  - Notes: Depends on: F39.

## Milestone 8 - AI model configuration and usage tracking

- [ ] **F43 `ai-model-settings` (new)** - Data models settings: matrix of chat models × operation types, toggle (optimistic), enable all, set primary model; extraction/classification/translation only use enabled models.
  - UI acceptance: `chat-model-settings.spec.ts` › all tests; `enabled-models-filtering.spec.ts` › all tests
  - Sources: `client/src/app/chat-model-settings/`, `ChatModelSettingController.java`, `multi-model.service.ts`, `mock_anthropic_server/`
  - Notes: Depends on: F39.
- [ ] **F44 `ai-model-settings` (extend)** - Image model settings: OpenAI image models list, per-model image count; rate limit, max concurrent and daily limits for image and audio.
  - UI acceptance: `image-model-settings.spec.ts` › all tests; `rate-limit-settings.spec.ts` › all tests
  - Sources: `client/src/app/image-model-settings/`, `ImageModelSettingController.java`, `RateLimitSettingController.java`, `rate-limit-token.service.ts`, `daily-usage.service.ts`
  - Notes: Depends on: F43, F27.
- [ ] **F45 `model-usage-tracking` (new)** - Model usage page: reached from the profile menu, lists chat/image/audio logs produced by card and audio creation, chat logs expand to show the response, logs can be cleared.
  - UI acceptance: `model-usage-page.spec.ts` › "page title", "navigates to model usage from profile menu", "displays chat model usage logs", "displays image model usage logs", "displays audio model usage logs", "expands chat log to show response", "creates chat model usage logs when using bulk card creation", "creates image model usage logs when using bulk card creation", "creates audio model usage logs when using bulk audio creation", "shows copy to clipboard button in expanded state", "clears logs when clicking delete button"
  - Sources: `client/src/app/model-usage-logs/`, `ModelUsageLogController.java`
  - Notes: Depends on: F43, F44.
- [ ] **F46 `model-usage-tracking` (extend)** - Rating chat responses: star rating, clear by clicking same star, duplicates auto-rated, no rating for image/audio; model summary tab.
  - UI acceptance: `model-usage-page.spec.ts` › "allows rating usage logs", "auto-rates duplicate logs with same response content", "allows clearing rating by clicking the same star", "does not show rating for image models", "does not show rating for audio models", "displays model summary tab"
  - Notes: Depends on: F45.
- [ ] **F47 `model-usage-tracking` (extend)** - Multi-model comparison: logs of one operation grouped, diff summary, primary badge on fastest, diff view, identical label.
  - UI acceptance: `model-usage-page.spec.ts` › "groups logs with same operation id and shows diff summary", "shows primary badge on fastest model in group", "shows diff view in expanded state for non-primary logs", "shows identical label when grouped logs have same response"
  - Notes: Depends on: F46.

## Milestone 9 - More card types

- [ ] **F48 `image-sources` (new)** - Image sources: create, empty dropzone, upload/delete images, type locked on edit, extracted items as chips, chip menu add-to-known / ignore once.
  - UI acceptance: `image-sources.spec.ts` › all tests
  - Sources: `client/src/app/parser/page/`, `SourceController.java`
  - Notes: Depends on: F37, F39.
- [ ] **F49 `speech-cards` (new)** - Speech source on an image collection: extract sentences from a page, create speech cards, study them (Hungarian front, German back) and grade.
  - UI acceptance: `sources.spec.ts` › "can create a speech source with image collection"; `sources-page.spec.ts` › "speech source page sentence extraction", "speech source selector routing works"; `study-page.spec.ts` › "speech card study page initial state shows Hungarian translation", "speech card study page revealed state shows German sentence", "speech card grading functionality"
  - Supporting: `bulk-card-creation.spec.ts` › "bulk speech card creation includes sentence data"
  - Sources: `client/src/app/cardTypes/`, `SentenceIdController.java`, `SentenceTranslationController.java`
  - Notes: Depends on: F48.
- [ ] **F50 `speech-cards` (extend)** - Speech card editing, in-review inline form, audio generation and playback.
  - UI acceptance: `edit-card-page.spec.ts` › "speech card editing page displays sentence and translations", "speech card editing updates sentence in database"; `in-review-cards-page.spec.ts` › "displays speech cards in review with inline form"; `bulk-audio-creation.spec.ts` › "bulk audio creation for speech cards"; `audio-sequencing.spec.ts` › "speech card audio plays on study page"
  - Notes: Depends on: F49, F28.
- [ ] **F51 `grammar-cards` (new)** - Grammar source and gap-sentence cards: extract sentences with gaps, study gaps on the front and the full sentence on reveal with Hungarian translation, grade.
  - UI acceptance: `sources.spec.ts` › "can create a grammar source with image collection"; `bulk-card-creation.spec.ts` › "bulk grammar card creation extracts sentences with gaps"; `study-page.spec.ts` › "grammar card study shows sentence with gaps on front, full sentence on reveal", "grammar card shows Hungarian translation above the sentence on both sides", "grammar card grading functionality", "grammar card without image keeps the same size as image cards"
  - Notes: Depends on: F48.
- [ ] **F52 `grammar-cards` (extend)** - Grammar hints: German hint shown above the sentence on the front, omitted when absent; editing and adding hints.
  - UI acceptance: `study-page.spec.ts` › "grammar card study shows German hint on front when present", "grammar card study omits hint element when card has no hint", "grammar card shows hint above the sentence"; `edit-card-page.spec.ts` › "grammar card editing displays existing hint and saves edits to database", "grammar card editing allows adding a hint to a card without one"
  - Notes: Depends on: F51.
- [ ] **F53 `grammar-cards` (extend)** - Grammar gap editing and audio: show sentence and gaps, add gap from selection, remove gap, save; audio strips gap markers.
  - UI acceptance: `edit-card-page.spec.ts` › "grammar card editing shows complete sentence and gaps", "grammar card editing allows adding gaps from selection", "grammar card editing allows removing gaps", "grammar card editing saves gaps to database"; `bulk-audio-creation.spec.ts` › "bulk audio creation strips grammar gap markers from audio text"
  - Notes: Depends on: F52, F28.
- [ ] **F54 `grammar-topics` (new)** - Grammar topics settings CRUD and topic chip on grammar cards.
  - UI acceptance: `grammar-topics.spec.ts` › all; `study-page.spec.ts` › "grammar card shows grammar topic name on both sides", "grammar card without grammar topic hides the topic chip"
  - Sources: `client/src/app/grammar-topics/`, `client/src/app/grammar-topic-picker-dialog/`, `GrammarTopicController.java`
  - Notes: Depends on: F51.
- [ ] **F55 `photo-grammar` (new)** - Capture photo on grammar image sources → pending photo banner → consume into grammar cards or discard.
  - UI acceptance: `photo-grammar.spec.ts` › all
  - Sources: `client/src/app/photo-grammar-banner/`, `pending-photo.service.ts`, `PendingPhotoService.java`
  - Notes: Depends on: F54.
- [ ] **F56 `source-management` (extend)** - Multiple card types per source: create with several types, add type later, choose type before drafting, reject empty types and disallowed types.
  - UI acceptance: `sources.spec.ts` › "can create a source with multiple card types", "can add a card type to an existing source", "source creation and update reject empty card types"; `bulk-card-creation.spec.ts` › "sources with multiple card types require selecting a card type before drafting", "sources with a single card type do not show a card type selector", "card creation rejects a card type not allowed by the source"
  - Notes: Depends on: F51.
- [ ] **F57 `simple-cards` (new)** - JSON source with simple (markdown front/back) cards: create, edit, review, study rendering with markdown and code syntax highlighting, scrollable long content.
  - UI acceptance: `sources.spec.ts` › "can create a source with simple card type"; `json-source.spec.ts` › "create JSON source with simple cards", "simple card can be edited on the card editing page", "simple card in review shows edit form and can be marked as reviewed", "study mode renders a simple card front and back as markdown", "study mode syntax-highlights code blocks in simple cards"; `study-page.spec.ts` › "long simple card content is scrollable in study mode"
  - Sources: `client/src/app/parser/json-page/`, `json-source.service.ts`
  - Notes: Depends on: F56.
- [ ] **F58 `json-card-import` (new)** - Bulk JSON import of simple cards: paste JSON, cards created as drafts, invalid cards rejected with field errors, failed cards reported, bulk completion makes them ready.
  - UI acceptance: `json-source.spec.ts` › "bulk JSON import creates simple cards in draft state", "bulk JSON import rejects cards with missing required fields", "bulk JSON import reports cards that failed to create", "bulk completion moves simple draft cards straight to ready state"
  - Sources: `client/src/app/json-card-import-dialog/`
  - Notes: Depends on: F57, F62.
- [ ] **F59 `json-card-import` (extend)** - Re-import updates cards by id: matching ids updated, other sources untouched, id used by another card type rejected.
  - UI acceptance: `json-source.spec.ts` › "bulk JSON import updates existing cards with matching ids", "bulk JSON import does not touch cards belonging to another source", "bulk JSON import rejects an id already used by a different card type"
  - Notes: Depends on: F58.
- [ ] **F60 `json-card-import` (extend)** - Import for every card type: example and validation follow the source card type; completing imported drafts keeps translations and fills missing values.
  - UI acceptance: `json-source.spec.ts` › "create and import ${type} JSON source", "completing imported ${type} drafts preserves translations and fills missing values", "JSON import changes its example and validation with the selected source card type"
  - Notes: Depends on: F59, F53, F50.
- [ ] **F61 `simple-cards` (extend)** - Typing practice: toggle on source, type answer, autofocus, code typography, AI answer check (tick / red explanation / fallback / unavailable notice).
  - UI acceptance: `json-source.spec.ts` › "typing practice can be toggled off when editing a JSON source", "study mode lets the user type the answer before revealing when typing practice is enabled", "typing practice matches code block typography ...", "typing practice focuses the answer field ...", "typed answer ..." (4 tests)
  - Notes: Depends on: F57.

## Milestone 10 - Drafts and dictionary integrations

- [ ] **F62 `draft-cards` (new)** - Draft cards: hidden by default, draft query/filter, complete selected drafts (AI fill), draft-specific actions and no row navigation; bulk audio excludes drafts.
  - UI acceptance: `cards-table-page.spec.ts` › "draft cards are hidden by default", "draft query parameter shows only draft cards", "completes selected draft cards from cards table", "complete draft cards button only visible in draft mode", "draft cards hide delete audio and mark as known actions", "draft cards do not navigate on row click", "complete button visible for draft cards in non-draft mode"
  - Notes: Depends on: F34.
- [ ] **F63 `voice-configuration` (extend)** - Speaker gender hints: completion persists explicit hints, bulk audio honours sentence hints, fails when matching voices disabled.
  - UI acceptance: `voice-gender.spec.ts` › "${type} completion persists explicit speaker hints ...", "${type} bulk audio honors sentence hints ...", "bulk audio fails when matching voices are disabled ..."
  - Notes: Depends on: F25, F62.
- [ ] **F64 `api-tokens` (new)** - API tokens settings and known-cards export: user generates a token for an explicitly selected purpose (dictionary or known-cards export), sees it listed and can delete it; export returns group/all normal-form words plus known words, deduplicated.
  - UI acceptance: generate a token per purpose in Settings › API tokens, see it in the list, delete it (new UI test needed); `dictionary.spec.ts` › "token generation requires an explicitly selected purpose"
  - Supporting: `dictionary.spec.ts` › "dictionary endpoint returns 401 without authorization header", "... with invalid token", "... after token is deleted"; `extract-known-cards.spec.ts` › all tests (external consumer contract)
  - Sources: `client/src/app/api-tokens/`, `ApiTokenController.java`, `KnownCardsExportController.java`
  - Notes: Depends on: F01, F16, F37, F41. Export has no UI of its own, so it rides on the token UI.
- [ ] **F65 `ebook-dictionary` (new)** - Dictionary lookup API: translate a word to HU/EN with forms and examples, creating a draft card (no duplicates) in an auto-created A2 ebook source that honours the user-adjusted level.
  - UI acceptance: `cards-table-page.spec.ts` › "dictionary lookup creates draft card visible on cards page", "dictionary lookup does not duplicate draft cards"; `dictionary.spec.ts` › "ebook lookup creates an A2 source and uses the user-adjusted source level on later lookups" (level adjusted in the source dialog)
  - Supporting: `dictionary.spec.ts` › "dictionary endpoint translates a word to Hungarian", "dictionary endpoint translates a word to English", "adjective lookup displays comparison degrees and persists them on the draft card", "ebook lookup does not silently replace a missing configured source level with a default"
  - Sources: `DictionaryController.java`
  - Notes: Depends on: F62, F64.
- [ ] **F66 `koreader-dictionary-plugin` (new)** - KOReader plugin: highlighting a German word in a book offers "AI Dictionary", sends the word with its sentence context and book metadata, and shows translation, forms and examples in a text viewer; clear messages for missing config/token, network and server errors.
  - Scope: plugin install layout (`ai-dictionary.json` config, `ai-dictionary.token` downloaded from the API tokens page), request contract with the dictionary API.
  - UI acceptance: new - KOReader journey (highlight word → AI Dictionary → result viewer). No automated harness exists today; decide between a Lua test harness stubbing KOReader widgets (busted) against the mock-backed server, or a documented manual acceptance script.
  - Sources: `koreader-plugin/ai-dictionary.koplugin/main.lua`, `koreader-plugin/README.md`
  - Notes: Depends on: F65.
- [ ] **F67 `known-words` (extend)** - Suggested known: quick filter for cards meeting criteria; celebration marks all suggested words as known.
  - UI acceptance: `cards-table-page.spec.ts` › "quick filter suggested known shows only cards meeting criteria"; `study-page.spec.ts` › "celebration marks all suggested words as known"
  - Notes: Depends on: F15, F35.
- [ ] **F68 `word-import` (new)** - Word triage source: create a source restricted to vocabulary cards, import an analyzer JSON word list (schema validated), offered only for word triage sources.
  - UI acceptance: `word-import.spec.ts` › "creates a word triage source restricted to vocabulary cards", "word import is only offered for word triage sources", "rejects a file that does not match the word list schema"
  - Supporting: `word-import.spec.ts` › "word import endpoints reject sources that are not word triage sources", "word triage sources accept vocabulary cards only"
  - Sources: `client/src/app/word-import/`, `WordImportController.java`, `WordImportService.java`
  - Notes: Depends on: F62, F37.
- [ ] **F69 `word-import` (extend)** - Swipe triage: each candidate shown as a flip card (article on back), known → known words, unknown → draft vocabulary card, already known/carded words skipped, finishing clears the queue.
  - UI acceptance: `word-import.spec.ts` › "triages an imported word list into known words and draft cards", "skips words that are already known or already have a card", "the card flips to reveal the article on the back", "finishing the triage clears the staged queue"
  - Notes: Depends on: F68.
- [ ] **F70 `word-import` (extend)** - Triage ergonomics: keyboard shortcuts, undo (incl. removing created draft), failed save keeps the word queued, pending queue announced on the sources page and resumable.
  - UI acceptance: `word-import.spec.ts` › "keyboard shortcuts decide candidates", "undo reverts the last decision", "undo removes the draft card created for a word", "a decision that fails to save keeps the word in the queue", "pending triage queue is announced on the sources page and can be resumed"
  - Notes: Depends on: F69.

## Milestone 11 - Studying together

- [ ] **F71 `learning-partners` (new)** - Learning partners settings CRUD; assign/remove partner on source; study turn indicator alternating; review log records partner.
  - UI acceptance: `learning-partners.spec.ts` › all; `sources.spec.ts` › "can assign a learning partner to a source", "can remove a learning partner from a source"
  - Sources: `client/src/app/learning-partners/`, `LearningPartnerController.java`
  - Notes: Depends on: F10.
- [ ] **F72 `smart-card-assignment` (new)** - Assign session cards between user and partner by complexity, equal distribution, swap rules.
  - UI acceptance: `smart-card-assignment.spec.ts` › all
  - Notes: Depends on: F71, F12.
- [ ] **F73 `card-study` (extend)** - Per-person session stats on celebration.
  - UI acceptance: `study-page.spec.ts` › "session stats show per-person breakdown when studying with partner"
  - Notes: Depends on: F71, F15.
- [ ] **F74 `struggled-cards-export` (new)** - Export struggled cards as PDF from celebration / returning study page; partner summary actions responsive.
  - UI acceptance: `pdf-export.spec.ts` › all
  - Notes: Depends on: F73.

## Milestone 12 - Study experience polish

- [ ] **F75 `study-layout` (new)** - Responsive vocabulary study: card fits the safe viewport on phone/tablet/desktop sizes; long cards scroll while keeping their image.
  - UI acceptance: `study-layout.spec.ts` › all
  - Notes: Depends on: F08, F20.
- [ ] **F76 `study-layout` (extend)** - Every card type keeps card and grading controls inside the viewport; long content scrolls within the card on mobile.
  - UI acceptance: `study-card-strategies.spec.ts` › all
  - Notes: Depends on: F75, F61, F54.
- [ ] **F77 `new-card-introduction` (new)** - Source introduction setting (create/edit dialogs, every type) and preview of new cards before studying.
  - UI acceptance: `new-card-introduction.spec.ts` › all; `source-introduction-settings.spec.ts` › all
  - Notes: Depends on: F12, F61.
- [ ] **F78 `pomodoro` (new)** - Study Pomodoro: auto-start with study, progress bar, reset/pause/resume in avatar menu, expiry blink, independent of session.
  - UI acceptance: `study-pomodoro.spec.ts` › "starting and continuing study automatically starts an inactive Pomodoro", "resetting a paused Pomodoro starts a fresh running countdown", "resetting a ${state} timer preserves card order ...", "a failed study session start does not start the Pomodoro", "Pomodoro runs independently ...", "header controls stay inside the safe area ...", "reset preserves a completed session ...", "timer reset is independent of an in-flight ${input} grade", "timer reset preserves current-card audio ..."
  - Sources: `client/src/app/pomodoro.service.ts`, `PomodoroController.java`
  - Notes: Depends on: F10.
- [ ] **F79 `pomodoro` (extend)** - Backend persistence per user with optimistic versions; restore, retry on failure, expired deadline handling.
  - UI acceptance: `study-pomodoro.spec.ts` › "${state} Pomodoro survives closing the tab ...", "backend state wins ...", "reset preserves the session when timer ${method} fails ...", "failed persistence keeps the running timer ...", "failed restoration offers a retry ...", "restoring an expired deadline ...", "Pomodoro API isolates users ...", "paused Pomodoro survives time, navigation, reload ..."
  - Notes: Depends on: F78.
- [ ] **F80 `ai-card-chat` (new)** - Ask AI about a card: text explanation with highlighted German words, interaction language per source, voice input transcription.
  - UI acceptance: `ai-chat-dialog.spec.ts` › all
  - Sources: `CardExplanationController.java`
  - Notes: Depends on: F08.

## Milestone 13 - Listening content

- [ ] **F81 `listening-content` (new)** - Content source story list: stories from the configured Azure collection listed in numbered, paginated order; storage re-read on every load and errors shown instead of a stale catalogue; incomplete story pairs rejected.
  - UI acceptance: `source-content.spec.ts` › "lists paginated Azure stories in numbered order and prepares vocabulary directly from stored text", "reads storage again after restart and never serves a saved catalogue when storage fails", "rejects incomplete Azure story pairs without persisting a partial catalogue"
  - Sources: `client/src/app/content/`, `SourceContentController.java`
  - Notes: Depends on: F41.
- [ ] **F82 `listening-content` (extend)** - Catalogue evolution and collections: changed titles, removed/restored stories, empty folders; collection path validation and fixed identity; shared and isolated collections; in-place migration of existing stories.
  - UI acceptance: `source-content.spec.ts` › "discovers changed titles, removed and restored stories and empty folders without losing preparation", "sources sharing a collection reuse prepared content", "another collection uses the same workflow and isolates stories with identical folder names"
  - Supporting: `source-content.spec.ts` › "validates collection paths and keeps source collection identities fixed", "migrates existing story identities, vocabulary and listening progress to Azure in place"
  - Notes: Depends on: F81.
- [ ] **F83 `listening-content` (extend)** - Vocabulary prerequisites: AI extracts vocabulary from the transcript, prerequisites grouped by reason and sorted alphabetically (German), satisfied only when cards are ready and reviewed twice or known; empty result allows playback.
  - UI acceptance: `source-content.spec.ts` › "groups listening prerequisites by reason and sorts each group alphabetically in German", "filters group cards and requires every vocabulary prerequisite to be ready and reviewed twice", "known cards satisfy prerequisites even without study repetitions", "accepts an empty AI vocabulary result and allows playback when nothing is worth learning"
  - Sources: `ContentPreparationService.java`
  - Notes: Depends on: F82.
- [ ] **F84 `listening-content` (extend)** - Resolving prerequisites: create vocabulary drafts with story examples via the ebook dictionary flow, or mark words known; level handling and failure safety.
  - UI acceptance: `source-content.spec.ts` › "generates ${code} story examples using the original word meaning and ebook dictionary flow", "creates and edits a ${type} vocabulary draft with supported word types", "marks missing vocabulary known without creating cards and hides satisfied prerequisites", "requires an explicit level for legacy story sources and uses the edited source level", "does not save a story draft or copy the original context when example generation fails", "rejects a cached noun without an article before creating a draft", "does not overwrite a Goethe card outside the story source group when its word ID already exists"
  - Notes: Depends on: F83, F65.
- [ ] **F85 `listening-content` (extend)** - Vocabulary matching and preparation robustness: reflexive/alias/feminine matching, re-extraction with updated exclusions, retries without refetch, concurrent tabs prepare once, cache survives restart.
  - UI acceptance: `source-content.spec.ts` › "matches optional reflexive cards and explicit dictionary aliases without matching unrelated words", "upgrades cached vocabulary and matches feminine occurrences to masculine cards", "re-extracts vocabulary from the saved transcript using updated exclusions", "retries failed vocabulary extraction without refetching stored text", "concurrent tabs prepare once and cached vocabulary survives a server restart"
  - Notes: Depends on: F84.
- [ ] **F86 `listening-content` (extend)** - Listening playback: opened from the source card (also on mobile), unlocked stories play stored audio with pause, backward seek and completion; locked stories never fetch audio and stop if prerequisites change; audio failures shown.
  - UI acceptance: `source-content.spec.ts` › "opens listening from its source card without due vocabulary on mobile", "plays stored audio and resumes pauses, backward seeks and completion without third-party requests", "does not fetch audio while locked and stops playback if prerequisites change", "shows audio failures without pretending playback progressed"
  - Notes: Depends on: F85.
- [ ] **F87 `listening-content` (extend)** - Listening progress persistence: periodic saves, save on navigation, local recovery after failed save and reload; server rejects locked sessions and stale writes.
  - UI acceptance: `source-content.spec.ts` › "periodically saves playback and records the latest position when navigating away", "recovers unsent local progress after a failed save and browser reload"
  - Supporting: `source-content.spec.ts` › "rejects locked sessions and stale progress writes on the server"
  - Notes: Depends on: F86.

## Milestone 14 - Operations

- [ ] **F88 `file-storage-cleanup` (new)** - Cleanup job: delete unreferenced audio/images/documents, strip non-favorite images from reviewed cards and all images from known cards, keep in-review.
  - UI acceptance: after cleanup runs, a reviewed card's edit page shows only its favorite image and a known card shows none (new UI test needed)
  - Supporting: `file-storage-cleanup.spec.ts` › all
  - Sources: `FileStorageCleanupController.java`
  - Notes: Depends on: F23, F34.
- [ ] **F89 `provider-billing-alerts` (new)** - Persistent provider billing alerts: banner with resolution link, attribution per provider, independent resolution, rate limits/quota not reported, progress dialog explanation.
  - UI acceptance: `provider-billing-alert.spec.ts` › all
  - Supporting: `provider-billing-integrations.spec.ts` › all
  - Sources: `client/src/app/provider-billing-alert/`, `ProviderBillingIssueController.java`
  - Notes: Depends on: F45, F80.
