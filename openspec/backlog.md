# Backlog

Each item is one small, releasable increment and becomes one OpenSpec change
(`<id>-<capability-path with / replaced by ->`) that creates or extends a capability.
The factory processes items strictly top to bottom.

Status: `[ ]` todo · `[~]` in progress · `[x]` archived · `[-]` skipped (reason given)

## Milestone 1 - Study a first deck

The thinnest loop through the product's core value: create a source, put flashcards into it,
make them ready and study them with spaced repetition.

- [x] **F01 `app-shell` (new)** - Signed-in app shell: the signed-in learner sees the app header, their profile and correct page titles, and only signed-in, same-site requests can read or change data.
  - Scope: header with the "Learn language" home link; profile menu showing the user's initials and full name; browser tab titles ("Learn language", "<page> | Learn language"); deep links and reloads work for a signed-in user without the app holding any sign-in secrets; requests without a valid sign-in are refused and changes coming from another website are refused; the app shell is always fetched fresh after a release while its versioned assets are cached long-term; client usage telemetry goes to the app's own site under the name learn-language-client. Later items add the menu entries.
  - Notes: Depends on: nothing. Extends the shell the walking skeleton already has.
- [x] **F02 `source-management` (new)** - Sources page and JSON sources: the learner can list their learning sources and add a source whose cards come from a JSON file.
  - Scope: "Sources" entry in the profile menu; Sources page listing every source by name and language level; empty state; "Add Source" dialog with name, source type (only JSON for now), card types (only Simple for now), language level (A1–C2) and a "Practice typing the answer" option; required-field validation; cancel; the source gets a readable identifier made from its name. Editing, deleting and other source types come later.
  - Notes: Depends on: F01.
- [x] **F03 `json-card-import` (new)** - Import simple cards from JSON: the learner pastes a JSON array of question/answer cards into a JSON source and gets them as draft cards.
  - Scope: a JSON source's page with an "Import JSON" action; import dialog that shows the expected structure (id, frontText, backText, optional topic and category), validates as the learner types (invalid JSON, missing or non-string fields, unknown fields, duplicate ids), shows "Import N cards" and reports "Imported N cards as drafts" and the cards that failed. Other card types come in F10.
  - Notes: Depends on: F02.
- [x] **F04 `card-management` (new)** - Cards page of a source: the learner sees a table of a source's cards with their readiness and learning state.
  - Scope: "Cards" action on each source; "Cards" page listing card id, readiness, learning state and repetition count; drafts are hidden unless the draft view is chosen; draft rows do not open anything. Editing from a row comes in F15, filters and sorting in F35–F37.
  - Notes: Depends on: F03.
- [x] **F05 `card-management` (extend)** - Make simple drafts ready: the learner selects draft cards and completes them, and simple cards become ready to study.
  - Scope: row selection and a header checkbox that selects every card matching the current filter (selection clears when the filter changes); "Complete N cards" only for selections of drafts; completing simple cards makes them ready with their text unchanged and reports "N card(s) completed". AI completion of other card types comes in F56.
  - Notes: Depends on: F04.
- [x] **F06 `card-study` (new)** - Study simple cards: the learner starts a study session, flips each due card and grades it Correct or Incorrect, scheduled with FSRS-6.
  - Scope: per-source study page with "Ready to study?" and "Start study session"; simple cards render front and back as Markdown with highlighted code blocks; clicking the card reveals the answer; Incorrect and Correct appear only after reveal; grading schedules the card with FSRS-6 (default weights, 90% desired retention, 1 and 10 minute learning steps, 10 minute relearning step, no fuzz, 36,500-day maximum interval) and remembers every grading (grade, time, how long the learner took to reveal); "All caught up" empty state when nothing is left. Session rules come in F07.
  - Notes: Depends on: F05.
- [x] **F07 `card-study` (extend)** - Daily study session: a session lasts for the learner's day and keeps a sensible order.
  - Scope: one session per source per day in the learner's time zone; returning the same day shows "Welcome back!" and "Continue study session"; cards due any time today are included, tomorrow's are not; only ready cards are studied; a graded card moves to the back of the queue, so an Incorrect card returns after the other due cards; "Skip" moves a card to the back without grading.
  - Notes: Depends on: F06.
- [x] **F08 `study-dashboard` (new)** - Home page: the learner sees every source with how many cards are due today in each learning state and opens study from there.
  - Scope: "Welcome to Learn Language"; one card per source with due counts for New, Learning, Review and Relearning (only ready cards, due any time today, at most the session's 50 cards, the session's own cards once it has started); a source with nothing due is shown but cannot be opened. Grouping comes in F44.
  - Notes: Depends on: F07.
- [x] **F09 `card-study` (extend)** - Keyboard and remote control: the learner can study without the mouse.
  - Scope: Enter, h and l flip the card; j grades Incorrect and k Correct after reveal; the remote's coloured keys grade (Green is Correct) only after reveal; keys are ignored while typing, with modifier keys and on auto-repeat.
  - Notes: Depends on: F06.

## Milestone 2 - Vocabulary, sentence and grammar cards

All four card types can be imported, studied and edited, and sources can be maintained.

- [x] **F10 `json-card-import` (extend)** - Vocabulary, sentence and grammar imports: the learner can create JSON sources for any card type and import those cards.
  - Scope: card types Vocabulary, Sentence and Grammar in the source dialog; the import dialog picks one of the source's card types and shows that type's structure and validation (vocabulary: word, optional hu/en/ch and German example; sentence: German sentence, optional hu/en/ch; grammar: German sentence, optional hu, grammar topic and hint).
  - Notes: Depends on: F03.
- [x] **F11 `json-card-import` (extend)** - Re-importing updates cards: importing an id that exists updates that card's content and keeps its learning history.
  - Scope: matching ids in the same source and card type are updated, keeping scheduling and grading history; an id belonging to another source is left untouched and reported; an id used by another card type is rejected; a card of a type the source does not allow is rejected.
  - Notes: Depends on: F10.
- [x] **F12 `card-study` (extend)** - Studying vocabulary cards: the front shows the Hungarian meaning and example, the back the German word with gender, forms and example.
  - Scope: front: Hungarian translation, word type label in Hungarian, the chosen example's Hungarian sentence and its favourite image; back: German word coloured by gender, gender, forms and the German example.
  - Notes: Depends on: F10, F06.
- [x] **F13 `card-study` (extend)** - Studying sentence cards: the front shows the Hungarian sentence, the back the German sentence.
  - Scope: sentence card faces, images when present, grading.
  - Notes: Depends on: F10, F06.
- [x] **F14 `card-study` (extend)** - Studying grammar cards: the front shows the sentence with gaps, the back fills them in.
  - Scope: Hungarian translation above the sentence on both sides; gaps hidden on the front and highlighted on reveal; German hint above the sentence when present; grammar topic on both sides when present; card keeps the size of image cards.
  - Notes: Depends on: F10, F06.
- [x] **F15 `card-editing` (new)** - Edit vocabulary cards: the learner opens a card from the cards table and corrects its word, translations, word type, gender, forms and examples.
  - Scope: "Edit Card" page opened from a cards table row; fields for German, Hungarian, Swiss German and English; word type and noun gender; forms list (add, insert, remove); examples with a choice of which one the card shows; changes stay local until "Update" saves them; delete with confirmation. Images come in F53.
  - Notes: Depends on: F12, F04.
- [x] **F16 `card-editing` (extend)** - Edit sentence and simple cards.
  - Scope: sentence form (German sentence, Hungarian and English); simple card form (category, topic, front and back Markdown with a live preview).
  - Notes: Depends on: F15.
- [x] **F17 `card-editing` (extend)** - Edit grammar gaps and hints.
  - Scope: grammar form with German sentence, Hungarian translation and German hint; "Add Gap from Selection"; removable gaps; preview with gaps; adding a hint to a card without one.
  - Notes: Depends on: F15, F14.
- [x] **F18 `card-study` (extend)** - Flag and edit while studying: a card menu next to the card lets the learner flag, unflag or edit the current card.
  - Scope: card actions menu with Skip Card, Flag Card / Remove Flag and Edit Card; "Remove flag" on the edit page of a flagged card.
  - Notes: Depends on: F15, F07.
- [x] **F19 `source-management` (extend)** - Edit and delete sources.
  - Scope: source actions menu (Pages, Cards, Edit, Delete); edit name, card types (at least one), AI interaction language (Hungarian or English) and typing practice, source type fixed after creation; delete a source with all its cards after confirmation.
  - Notes: Depends on: F02.
- [x] **F20 `card-study` (extend)** - Card limits per session: each source limits how many cards and how many new cards a day's session holds.
  - Scope: "Card Limit" and "New Card Limit" in the source dialog, both 50 by default; a session takes the earliest due cards up to the card limit and at most the new-card limit of new cards.
  - Notes: Depends on: F19, F07.
- [x] **F21 `card-study` (extend)** - Switch sources while studying.
  - Scope: source switcher in the header on the study page listing every source with its due counts; choosing one opens that source's study page.
  - Notes: Depends on: F08.

## Milestone 3 - Studying together and staying focused

- [x] **F22 `learning-partners` (new)** - Learning partners: the learner can name study partners and assign one to a source.
  - Scope: a Settings area with its side navigation; "Learning Partners" page (empty state, add, list, delete with confirmation); a learning partner (or none) on each source.
  - Notes: Depends on: F19.
- [x] **F23 `learning-partners` (extend)** - Taking turns: with a partner, the study page shows whose turn it is and remembers who answered.
  - Scope: turn indicator beside the source switcher (partner's name or the learner's first name), visible after reveal too; turns alternate; each grading remembers the partner who answered, or none.
  - Notes: Depends on: F22, F21.
- [x] **F24 `learning-partners` (extend)** - Fair card assignment: a session with a partner splits the cards evenly.
  - Scope: a random learner starts; cards are split evenly with the extra card going to the starter; turns alternate; the session respects the card limit; a new card answered correctly goes to the other person once, an incorrect answer or a learning card does not swap.
  - Notes: Depends on: F23, F20.
- [x] **F25 `learning-partners` (extend)** - Harder cards for whoever needs them: each card goes to the person who finds it harder.
  - Scope: difficulty of a card for a person from the grade of their first grading on their latest review day and the days since; cards never graded count as hard; the limits still take the earliest due cards, however hard; each person's hardest cards come first; equal split wins over preference.
  - Notes: Depends on: F24.
- [x] **F26 `card-study` (extend)** - Study queue dots: the grading area shows the remaining queue as coloured dots.
  - Scope: one dot per queued card coloured by state (New blue, Learning green, Review amber, Relearning red) with an accessible state label; current card's dot larger and marked; dots follow grading, skipping, resuming, partner turns and source changes; bounded scrollable area for large queues; layout beside the buttons from 768px, below them on smaller screens; animations off for reduced motion.
  - Notes: Depends on: F23.
- [x] **F27 `card-study` (extend)** - Celebration and session statistics.
  - Scope: "All caught up!" with confetti; total time, average per card, Good, Struggled and accuracy; a per-person breakdown with a partner.
  - Notes: Depends on: F23.
- [x] **F28 `card-study` (extend)** - Study layout on every screen size: every card type fits the screen with its grading controls.
  - Scope: header outside the scrolling content; card and buttons inside the safe viewport from phone to desktop and both iPad orientations; long cards scroll inside the card while images keep a minimum size.
  - Notes: Depends on: F14, F12, F13.
- [x] **F29 `study-pomodoro` (new)** - Study Pomodoro: starting study starts a 25-minute focus timer shown as a progress bar.
  - Scope: starting or continuing a session starts the timer when none is running; a failed session start does not; a bar fills along the bottom over 25 minutes, only on study pages; at zero it blinks (not with reduced motion) and says "Time for a break!"; studying can go on; switching sources and navigating keep the deadline; header controls stay inside the safe area.
  - Notes: Depends on: F07.
- [x] **F30 `study-pomodoro` (extend)** - Pomodoro survives reloads: the timer belongs to the signed-in learner and survives closing the tab and restarts.
  - Scope: the timer is remembered for the learner; reloading restores the deadline; an expired deadline is not restarted until study starts again; failed saves keep the shown timer and report an error; failed loads offer "Retry Pomodoro"; a change from an older window cannot overwrite a newer one; each learner sees only their own timer.
  - Notes: Depends on: F29.
- [x] **F31 `study-pomodoro` (extend)** - Pause, resume and reset the Pomodoro.
  - Scope: profile menu on study pages offers Pause or Resume and Reset Pomodoro; a paused timer keeps its remaining time across navigation, reloads and restarts; reset starts a fresh 25 minutes and never changes the session, card order, revealed answer or partner turn, also while a grade is being saved or when the save fails.
  - Notes: Depends on: F30.
- [x] **F32 `new-card-introduction` (new)** - Preview new cards: a source can show the day's new cards in a table before studying them.
  - Scope: "New card introduction" (Start studying immediately / Preview new cards in a table) as the first study setting of the source dialog; "Today's new cards (N)" table with front and back of every card type, for exactly the session's new cards; no grading from the table; "Continue to study" starts studying and the Pomodoro; resuming shows the table again; sessions without new cards skip it.
  - Notes: Depends on: F20, F29.
- [x] **F33 `struggled-cards-export` (new)** - Print struggled cards: after a session the learner downloads a PDF of the cards graded wrong today.
  - Scope: "Export struggled cards" on the celebration and the returning study page only when some card was graded below Good today; one page per person with a partner; buttons stay usable on phones.
  - Notes: Depends on: F27.
- [x] **F34 `card-study` (extend)** - Clear today's sessions: the learner can discard all of today's study sessions from settings.
  - Scope: "Daily Sessions" settings page with "Cleanup daily sessions" after confirmation; cancelling keeps them.
  - Notes: Depends on: F22.

## Milestone 4 - Managing cards and sources, and sharing what I know

- [x] **F35 `card-management` (extend)** - Review history in the cards table.
  - Scope: stability, repetitions, lapses, correct streak, last review ("Today", "Yesterday", "N days ago" …) and review score (half the latest result, half the earlier success rate).
  - Notes: Depends on: F04, F06.
- [x] **F36 `card-management` (extend)** - Filter cards by state, readiness, last review, review score and id.
  - Scope: readiness filter defaulting to ready, in review and reviewed; state filter; last review within today, 3, 7, 30 or 90 days; review score bands; id search.
  - Notes: Depends on: F35.
- [x] **F37 `card-management` (extend)** - Sort cards by repetitions, state, last review and review score.
  - Scope: sortable columns.
  - Notes: Depends on: F35.
- [x] **F38 `card-management` (extend)** - Delete, mark known, move back to draft.
  - Scope: bulk delete with confirmation (and cancel); "Mark N as known"; "Move N to draft" resets scheduling and forgets the grading history; draft selections offer only completion and delete.
  - Notes: Depends on: F05.
- [x] **F39 `card-health` (new)** - Find incomplete cards: an "unhealthy" view lists ready, reviewed or known cards that miss information.
  - Scope: rules per card type (vocabulary: a translation, word type, or noun gender missing; sentence: German, Hungarian or English missing; grammar: Hungarian missing; simple: front or back missing).
  - Notes: Depends on: F36.
- [x] **F40 `card-management` (extend)** - Quick filters and suggested known words.
  - Scope: quick filters flagged, draft, unhealthy and suggested known (ready review cards with stability of 30 days or more, 5 or more repetitions and at most 1 lapse), kept on reload; on the celebration page "Mark N words as known" marks every suggested card known, its button easy to tap on every screen size, also next to "Export struggled cards" after a session with a partner.
  - Notes: Depends on: F39, F27, F38.
- [x] **F41 `source-management` (extend)** - Card counts on the sources page.
  - Scope: card count without drafts, draft count, state counts of ready cards and readiness breakdown (ready, known, in review, reviewed) per source.
  - Notes: Depends on: F19.
- [x] **F42 `source-management` (extend)** - Sources that need attention.
  - Scope: flagged, draft, suggested known and unhealthy counts linking to the filtered cards page, "All clear" otherwise; "Needs attention only" switch with "No sources need attention."
  - Notes: Depends on: F41, F40.
- [x] **F43 `source-groups` (new)** - Source groups: the learner manages named groups of related sources.
  - Scope: "Source Groups" settings page (empty state, add, list, delete); readable group identifier from the name that never overwrites an existing group; add disabled for an empty name.
  - Notes: Depends on: F22.
- [x] **F44 `source-groups` (extend)** - Grouping sources: sources belong to a group and pages show them by group.
  - Scope: group (or none) in the source dialog; sources page and home page show one section per group and "Ungrouped" last, without headings when nothing is grouped; deleting a group leaves its sources ungrouped. Cards of the same group count as existing for each other where words are checked against cards (F85, F89, F91, F93, F97, F98, F103).
  - Notes: Depends on: F43, F08.
- [x] **F45 `known-words` (new)** - Known words: the learner keeps a list of German words they already know.
  - Scope: "Known Words" settings page; import "german, hungarian" lines (translation optional), lowercased, duplicates skipped, "N new words imported"; table with a dash for a missing translation; delete one or clear all with confirmation.
  - Notes: Depends on: F22.
- [x] **F46 `known-lemmas` (new)** - Known lemmas for other apps: an app in the same cluster can ask which German words the learner knows and which groups and card types it may ask about.
  - Scope: External interface - Film Tracker: the known lemmas of chosen source groups and one card type (known words plus the words of cards of that type in any readiness, as lowercase match keys without article and with reflexive variants) and the list of source groups and card types; reachable only inside the cluster without sign-in.
  - Notes: Depends on: F44, F45. The capability already had a specification in the product; keep its requirements and interface exactly.
- [x] **F47 `api-tokens` (new)** - API tokens: the learner creates personal tokens for an e-book reader or an export and revokes them.
  - Scope: "API Tokens" settings page; a name and an explicitly chosen purpose ("Dictionary (e-book reader)" or "Known cards export"); the token is shown only once, downloaded as a file; list with purpose and creation date; delete with confirmation revokes it at once.
  - Notes: Depends on: F22.
- [x] **F48 `known-cards-export` (new)** - Export known words: a tool holding an export token downloads every word the learner has a card for or knows.
  - Scope: External interface - known-cards export: words of every card (any readiness) in the chosen groups, or all sources, plus known words, lowercased, deduplicated, sorted; a missing token is refused and a token for another purpose is forbidden.
  - Notes: Depends on: F47, F45, F44.

## Milestone 5 - From AI-completed drafts to cards ready to study

AI completes draft cards, and the learner illustrates, approves and voices them, so completed cards reach study without waiting on later increments.

- [x] **F49 `ai-model-settings` (new)** - Choose AI models per task: the learner enables which chat models may be used for each AI task.
  - Scope: "Data Models" settings page with a matrix of chat models by provider and tasks (translation, extraction, classification, duplicate detection, image description, explanation, answer check, lesson description, card generation); toggles update at once; "Enable all models" per task.
  - Notes: Depends on: F22.
- [x] **F50 `ai-model-settings` (extend)** - Primary model per task: the learner chooses which enabled model of a task is primary, the one whose answer counts.
  - Scope: primary choice only for enabled models, shown with an indicator; at most one primary model per task, none after it is disabled. Asking the models comes with the first AI tasks (F53, F56).
  - Notes: Depends on: F49. Also decides which of the starting choices of F49 is primary.
- [x] **F51 `ai-usage-tracking` (new)** - AI usage log: the learner sees every AI call with its cost and time.
  - Scope: "Model usage" in the profile menu; log of chat, image and audio calls with model, task, usage, cost as calls "per $1" and seconds, sorting, filters by date, type and task, an expandable response, clearing a day's logs; model summary per task with calls, ratings and total cost.
  - Notes: Depends on: F49. Comes before the first AI calls ship, so every later item that makes AI calls logs them from its first release and states how their cost is worked out from the published prices of its models. Only calls the provider answered are logged, also when a chat answer turns out to be unusable (with an empty response).
- [x] **F52 `card-images` (new)** - Image model settings: the learner chooses how many images each image model makes per example.
  - Scope: "Image Models" settings page with the four GPT Image models (2.6 and 2.5, Sunburst and Flare) and an image count each; zero disables a model.
  - Notes: Depends on: F22.
- [x] **F53 `card-images` (extend)** - Illustrate examples: the learner generates images for an example and picks favourites.
  - Scope: "Add image" per example generates images with every enabled model; each image shows its model; favourite toggle; the card is saved after generating; image calls appear in the usage log; favourite images show on study cards.
  - Notes: Depends on: F52, F15, F51, F50. The scenes to draw are described by the primary Image Description model alone. States the prices of the image and chat models it calls.
- [x] **F54 `card-audio` (new)** - Voices: the learner picks text-to-speech voices per language.
  - Scope: "Voice Settings" (from the profile menu's Settings) with voices grouped by German and Hungarian, name, category, model and enabled toggle; add a voice with a required Male or Female gender (a voice without a gender is never used), language, model (Eleven v4 by default) and display name; delete; loading skeleton; empty state.
  - Notes: Depends on: F22.
- [x] **F55 `card-audio` (extend)** - Preview voices, including Gemini voices.
  - Scope: Gemini text-to-speech voices; preview panel with up to ten vocabulary cards (recently reviewed first) read in each voice's language, previous/next; Play disabled without text; an explained empty preview.
  - Notes: Depends on: F54, F51. States the prices of the voice models.
- [x] **F56 `draft-completion` (new)** - AI completion of drafts: completing vocabulary, sentence and grammar drafts fills in what is missing and sends them to review.
  - Scope: completion fills word type, noun gender and missing translations (Hungarian, English, Swiss German, sentence translations) and keeps translations already present; a progress dialog shows each card; completed cards wait in review, where F57 lets the learner approve them; completion calls appear in the usage log. Every model enabled for the task (Classification or Translation) answers each request at the same time and the primary model's answer is used; when the primary fails, the first successful answer in the order of the Data Models page; when all fail, or the task has no enabled primary model, the card's completion fails with the reason.
  - Notes: Depends on: F50, F05, F10, F51. Later items that extract words or sentences or detect duplicates ask their models by the same rule. States the prices of the chat models, if F53 has not.
- [x] **F107 `draft-completion` (extend)** - Pictures for completed drafts: completing vocabulary and sentence drafts also illustrates their sentences.
  - Scope: for each example of a vocabulary draft and the sentence of a sentence draft, every enabled image model makes as many pictures as its image count says (none when all are zero), replacing pictures the draft had; none is a favourite; the progress dialog shows the step "Generating images..." and how many image calls are running and waiting; grammar and simple drafts get none. A picture that cannot be made is left out and the card is still completed.
  - Notes: Depends on: F56, F53. Limits on image calls come in F71.
- [x] **F57 `card-approval` (new)** - Review new cards: the learner checks cards waiting in review and approves them.
  - Scope: "Review cards" in the profile menu; "Cards In Review" page with an edit form per card, empty state; "Mark as reviewed" only when the chosen example has a favourite image, saving edits; reviewed cards stay highlighted; delete; the progress dialog of `draft-completion` offers "Review cards" next to "Close" when it is finished.
  - Notes: Depends on: F53, F56. A favourite image stays required even when the learner has set every image model to zero: they enable a model again on the Image Models page to illustrate the example.
- [x] **F58 `card-approval` (extend)** - Review sentence and simple cards, with a remaining counter.
  - Scope: "Cards In Review" also lists sentence, grammar and simple cards (F57 lists vocabulary cards only), and the Edit Card page offers "Mark as reviewed" for them too: sentence cards need a favourite image, grammar cards a gap, simple cards front and back; floating remaining count hidden when all are reviewed.
  - Notes: Depends on: F57.
- [x] **F59 `card-audio` (extend)** - Generate audio for cards: one action creates the missing audio of reviewed cards and makes them ready.
  - Scope: "Generate audio for N cards" for reviewed and ready cards missing audio (not drafts or known cards); progress dialog per card; partial failures reported; cards with all audio become ready; audio calls appear in the usage log.
  - Notes: Depends on: F54, F55, F57, F51. F55 states the prices of the voice models.
- [x] **F60 `card-audio` (extend)** - Voices and card types in audio generation.
  - Scope: only enabled voices; one voice per language within a card, round-robin across cards; every voice model works; sentence and grammar cards (gap markers removed).
  - Notes: Depends on: F59, F58.
- [x] **F61 `card-audio` (extend)** - Newly ready cards join today's session.
  - Scope: cards made ready join today's existing session within its limits; no session is no error; the audio action appears once every card in review is reviewed.
  - Notes: Depends on: F59, F20.

## Milestone 6 - AI assistance and the e-book dictionary

Billing alerts, the e-book reader's dictionary, comparing model answers and AI help while studying.

- [x] **F62 `provider-billing-alerts` (new)** - Billing alerts: when an AI provider refuses work for billing reasons, a persistent alert tells the learner and links to that provider's billing page.
  - Scope: one alert per provider with its message and last occurrence, "Open <provider> billing" and "I've resolved billing"; temporary rate limiting is not an alert; a later success does not hide it; resolving an older occurrence keeps a newer one; providers are independent; image billing failures raise the alert too; when no model could complete a draft and one failed for billing reasons, the progress dialog gives the billing message as the reason.
  - Notes: Depends on: F56, F53.
- [x] **F63 `ebook-dictionary` (new)** - E-book dictionary lookup: the learner's e-reader plugin looks up a highlighted word in its sentence and shows the translation, an example and the forms.
  - Scope: External interface - KOReader dictionary plugin: request with book title, author, sentence, highlighted word and target language (English or Hungarian), authorised by a dictionary token; plain-text answer in the reader's bold markup with translation, a new example at the book's level with its translation, and forms (noun plural, verb present/past/perfect, adjective comparative and superlative); missing, invalid or deleted tokens are refused, export tokens forbidden.
  - Notes: Depends on: F47, F50.
- [x] **F64 `ebook-dictionary` (extend)** - Looked-up words become draft cards in a source per book.
  - Scope: each book gets its own source (level A2 at first, then whatever the learner sets; a source without a level refuses lookups; no card limit or new-card limit until the learner sets them, so its sessions take every due card in plain due order, new cards mixed with the others; its edit dialog shows 50 and 50 for the limits and saving it sets them); each looked-up word becomes one draft vocabulary card with its forms and the German example, never twice; drafts can be completed from the cards page.
  - Notes: Depends on: F63, F56.
- [x] **F65 `ai-usage-tracking` (extend)** - Rate and compare model answers.
  - Scope: 1–5 star rating for chat calls (clicking the same star clears it), copied to identical answers of the same request; calls of one request grouped with the primary marked; differences against the primary, or "identical"; copy to clipboard.
  - Notes: Depends on: F51.
- [x] **F66 `card-tutor` (new)** - Ask AI about a card while studying.
  - Scope: "Ask AI" in the card menu opens a chat about the current card, in the source's AI interaction language, with German words highlighted.
  - Notes: Depends on: F50, F18.
- [x] **F67 `card-tutor` (extend)** - Ask AI by voice.
  - Scope: microphone input that stops after silence or 15 seconds, is transcribed (Hungarian) and sent; transcription billing failures raise the billing alert.
  - Notes: Depends on: F66, F62.
- [x] **F68 `typing-practice` (new)** - Typing the answer to simple cards.
  - Scope: with typing practice on, a "Your answer" field is focused for each card, Enter reveals, typed text keeps code typography; a notice when the answer cannot be checked.
  - Notes: Depends on: F19, F06.
- [x] **F69 `typing-practice` (extend)** - AI checks the typed answer.
  - Scope: after reveal a green tick for a matching answer, otherwise the AI's explanation in red or a fallback message.
  - Notes: Depends on: F68, F50.

## Milestone 7 - Richer pictures and sound

More control over images and audio, and hearing cards while studying.

- [x] **F70 `card-images` (extend)** - Images with extra context.
  - Scope: "Add image with context" dialog; several images of one request show distinct scenes, each described once.
  - Notes: Depends on: F53.
- [x] **F71 `card-images` (extend)** - Image generation limits.
  - Scope: requests per minute, maximum concurrent requests and daily limit (0 means none) on the image settings page; reaching the daily limit disables generating with "Daily image limit reached (x/y)".
  - Notes: Depends on: F53.
- [x] **F72 `card-audio` (extend)** - Turn off front-side audio.
  - Scope: "Front audio" switch on the voices page; when off, front-side texts need no audio and are not generated.
  - Notes: Depends on: F59.
- [x] **F73 `card-audio` (extend)** - Speaker gender for example sentences.
  - Scope: completion records a speaker gender hint only when the sentence clearly identifies its speaker; audio for hinted sentences uses a voice of that gender, and fails visibly for that card when none is enabled; changing the German sentence clears the hint.
  - Notes: Depends on: F60, F56.
- [x] **F74 `card-audio` (extend)** - Hear cards while studying.
  - Scope: audio plays automatically with the card's selected voices, word then example, in sequence; the front is silent when front audio is off; resetting the Pomodoro does not interrupt it.
  - Notes: Depends on: F59, F31.
- [x] **F75 `card-audio` (extend)** - Choose a card's voice.
  - Scope: "Voice Selection" in the card menu lists enabled voices per language with their model, previews them and saves the choice; empty and error states.
  - Notes: Depends on: F74.
- [x] **F76 `card-audio` (extend)** - Audio generation limits.
  - Scope: requests per minute, maximum concurrent requests and daily limit on the voices page; reaching the daily limit disables generating.
  - Notes: Depends on: F59.
- [x] **F77 `card-management` (extend)** - Delete card audio.
  - Scope: "Delete audio N" for selected cards after confirmation.
  - Notes: Depends on: F59, F38.
- [x] **F78 `provider-billing-alerts` (extend)** - Billing alerts for every provider.
  - Scope: billing failures of every provider and kind (chat, image, audio) are attributed correctly; temporary quota errors are not alerts.
  - Notes: Depends on: F60, F53.
- [x] **F79 `service-health` (new)** - Readiness reflects the voice provider: the service reports itself not ready while it cannot load voices, and recovers by itself.
  - Scope: readiness checked about every 15 seconds; not ready when the check fails, takes over 3 seconds or is older than 45 seconds; liveness unaffected. Changed since by the owner: a failing voice check is only reported, and only the remembered data decides about readiness.
  - Notes: Depends on: F54.
- [x] **F80 `media-retention` (new)** - Remove unused audio and pictures.
  - Scope: on start the product deletes audio and pictures no card refers to, keeps only favourite pictures of reviewed and ready cards and none of known cards; cards in review and drafts keep all pictures. Uploaded documents come in F108.
  - Notes: Depends on: F59, F53.

## Milestone 8 - Cards from PDF textbooks

- [x] **F81 `source-pages` (new)** - PDF textbook sources: the learner uploads a PDF and reads it page by page.
  - Scope: PDF Document source type with upload, start page and format type (word list with examples, with forms and examples, flowing text); page viewer with page number, previous and next, "View all cards"; the last visited page is remembered; title "<page> / <source>".
  - Notes: Depends on: F19.
- [x] **F82 `source-pages` (extend)** - Several PDFs in one source.
  - Scope: "Add PDF"; document selector when there are several; switching opens page 1 and is remembered.
  - Notes: Depends on: F81.
- [x] **F83 `page-card-extraction` (new)** - Select words on a page: the learner drags regions over the page and the AI finds the words in them.
  - Scope: drag several numbered regions, remove or cancel them, confirm to extract with the enabled extraction models; found words are highlighted on the page; known words are left out; adjectives get comparative and superlative forms.
  - Notes: Depends on: F81, F50, F45.
- [x] **F84 `page-card-extraction` (extend)** - Select across pages.
  - Scope: regions and found words persist across page navigation and are extracted together.
  - Notes: Depends on: F83.
- [x] **F85 `page-card-extraction` (extend)** - Words that already have cards are marked and link to the card.
  - Scope: a found word with a card in this source or its group links to that card; "Create" is hidden when every word has a card.
  - Notes: Depends on: F83, F44.
- [x] **F86 `page-card-extraction` (extend)** - Create vocabulary cards from a page.
  - Scope: "Create N Cards", counting the new words found on all pages of the source, completes each new word with the enabled models (classification, translation), shows progress and a "Review cards" link, creates cards in review with their page and new scheduling; usage is logged.
  - Notes: Depends on: F85, F56, F57.
- [x] **F87 `page-card-extraction` (extend)** - Images and failures during card creation.
  - Scope: images per model's count (none for zero); creation disabled past the daily image limit; a failed translation marks the word; billing failures explained in the progress dialog and the banner.
  - Notes: Depends on: F86, F71.
- [x] **F88 `page-card-extraction` (extend)** - Remember extracted regions per page and document.
  - Scope: regions used for cards are outlined on later visits, per document.
  - Notes: Depends on: F86, F82.
- [x] **F89 `page-card-extraction` (extend)** - Catch duplicate cards.
  - Scope: words resembling an existing card of this source or its group are marked with a warning and can be removed; before creating, AI duplicate detection lists possible duplicates to skip; cancel aborts.
  - Notes: Depends on: F86.
- [x] **F90 `page-card-extraction` (extend)** - Choose the card type on a page.
  - Scope: sources with several card types require choosing one before selecting; it locks once extraction starts; the chosen type is kept while turning pages.
  - Notes: Depends on: F86.
- [x] **F91 `page-card-extraction` (extend)** - Sentence cards from a page.
  - Scope: extracting sentences and creating sentence cards with their translations; a sentence with a card in this source or its group counts as existing.
  - Notes: Depends on: F90.
- [x] **F92 `grammar-topics` (new)** - Grammar topics.
  - Scope: "Grammar Topics" settings page: empty state, add, edit, delete.
  - Notes: Depends on: F22.
- [x] **F93 `page-card-extraction` (extend)** - Grammar cards from a page.
  - Scope: choose a grammar topic before creating; extracting sentences with gaps and creating grammar cards; a sentence with a card in this source or its group counts as existing.
  - Notes: Depends on: F90, F92.
- [x] **F94 `source-pages` (extend)** - Switch sources on the page viewer.
  - Scope: source switcher in the header on the page viewer and the JSON page, opening each source's own page (pages, JSON page, an e-book's drafts), also from a source of sentences to one of words; on the Cards page it opens each source's Cards page.
  - Notes: Depends on: F81, F21.

## Milestone 9 - Images and phone photos

- [x] **F95 `image-sources` (new)** - Image collection sources: the learner builds a source from uploaded page images.
  - Scope: Image Collection source type for any card types; drop zone for PNG, JPG, GIF and WEBP pages; delete a page image; source type fixed when editing; the source switcher on the page viewer and the JSON page opens the pages of such a source. Selecting areas on page images comes in F109.
  - Notes: Depends on: F81, F94.
- [x] **F109 `page-card-extraction` (extend)** - Cards from page images: the learner selects areas on the pages of an image collection and creates cards from them, as on the pages of a PDF.
  - Scope: selecting, "Card type", confirming and "Create N Cards" on page images for vocabulary, speech and grammar; areas selected on several page images of a source are extracted together, each from the picture as it is shown (also a photo taken sideways); page images have no text to highlight, so what was found shows in the number of cards to create; areas that became cards are remembered per page image and forgotten when it is deleted.
  - Notes: Depends on: F95, F84, F91, F93.
- [x] **F108 `media-retention` (extend)** - Remove unused documents.
  - Scope: on start the product deletes uploaded PDFs and page images that belong to no source; those of existing sources stay; when no source has any document, nothing is deleted.
  - Notes: Depends on: F80, F81, F95.
- [x] **F96 `page-card-extraction` (extend)** - Flowing text and known words on a page.
  - Scope: for flowing text, extracted items appear as chips with "Add to known words" and "Ignore once"; they list the words found on all pages of the source, each once and in the order found, whichever page is shown, also for page images.
  - Notes: Depends on: F109, F84.
- [x] **F97 `photo-grammar` (new)** - Grammar cards from a phone photo.
  - Scope: "Capture photo" on grammar image sources; a pending photo kept for the learner for 24 hours; banner "Photo ready for grammar cards" with "How many cards?" (5–30, default 10), "Create grammar cards" and "Discard photo"; a sentence with a card in this source or its group counts as existing.
  - Notes: Depends on: F95, F93.

## Milestone 10 - Triage word lists

- [x] **F98 `word-triage` (new)** - Word list sources: the learner uploads a word frequency list and sees what needs deciding.
  - Scope: Word Triage source type (vocabulary only); "Import Words" only there; schema validation; summary of words in file, to triage, already known, already with cards in this source or its group and duplicates; the source switcher on the page viewer and the JSON page opens the "Import Words" page of such a source.
  - Notes: Depends on: F45, F44, F94.
- [x] **F99 `word-triage` (extend)** - Decide word by word.
  - Scope: swipe deck showing lemma and example, flipping to article, gender colour, word type and count; "I know this" adds a known word, "Learn it" creates a draft card with a Hungarian translation; keyboard shortcuts; a failed save keeps the word.
  - Notes: Depends on: F98, F50.
- [x] **F100 `word-triage` (extend)** - Undo and resume.
  - Scope: undo the last decision (removing its known word or still-draft card); "N to triage" on the sources page resumes, with the counts of earlier decisions and the progress kept; finishing clears the queue.
  - Notes: Depends on: F99, F42.

## Milestone 11 - Listening to stories

- [x] **F101 `story-listening` (new)** - Audio story collections: an audio collection source lists the stories stored in its folder.
  - Scope: Audio Collection source type with a fixed collection folder; "Stories" table in numbered order, read from storage on every visit ("Refresh catalogue"), incomplete stories and storage failures reported; opening a story prepares its vocabulary; the new-card introduction setting is available for every source type; the source switcher on the page viewer and the JSON page opens the "Stories" table of such a source.
  - Notes: Depends on: F32, F56, F94.
- [~] **F102 `story-listening` (extend)** - Reliable story preparation.
  - Scope: preparation runs once, survives restarts, retries without fetching the text again, accepts stories with nothing to learn, is shared by sources of the same collection.
  - Notes: Depends on: F101.
- [ ] **F103 `story-listening` (extend)** - Vocabulary needed before listening.
  - Scope: a story unlocks when every word is known or has a ready card in this source or its group reviewed twice, and at once when it has no words; prerequisites grouped as Missing card, Card not ready, Needs two reviews, sorted alphabetically in German; "Mark as known".
  - Notes: Depends on: F102, F44.
- [ ] **F104 `story-listening` (extend)** - Draft cards from a story.
  - Scope: "Create drafts" for missing words with the dictionary's examples at the source's level; nouns need an article; failures save nothing; cards of other groups are never overwritten.
  - Notes: Depends on: F103, F64.
- [ ] **F105 `story-listening` (extend)** - Listen to a story.
  - Scope: "Listen" from the home page; player with play, pause, seek and "Continue from m:ss", also for a story without words; locked stories never load audio; audio failures shown.
  - Notes: Depends on: F103.
- [ ] **F106 `story-listening` (extend)** - Listening progress that is never lost.
  - Scope: progress saved every five seconds, on pause, seek and leaving, kept locally until saved; older playback sessions cannot overwrite newer progress.
  - Notes: Depends on: F105.
