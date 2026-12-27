# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `server/src/study/store.rs`: `session_statistics()` reads the day's gradings of a session's cards, oldest first,
  with the person who gave each. `CardContent::parse` reads a card's stored content by its type.
- `server/src/study/statistics.rs`: `card_results()` makes one result per person and card and says whether it
  struggled. It is the only place that knows the rule.
- `GET /api/study/sessions/{sessionId}/statistics?dayStart=` answers one block of figures per person (`who` is `null`
  when studied alone), each with `struggled`. `useSessionStatistics` reads it for the "All caught up!" page.
- `client/src/study/StudyPage.tsx`: `Invitation` is the "Welcome back!" page, `AllCaughtUp` the celebration.
- `client/src/lib/api.ts`: `fetchApi` turns a failed answer into an `ApiError`; the query client reports it.
- The server's image is distroless and has no fonts.

## Goals / Non-Goals

**Goals:** one read-only route that makes the PDF, and one button on two pages.

**Non-Goals:** keeping PDFs, a general reporting or layout engine, choosing columns or paper size, any change to the
statistics' figures.

## Decisions

### Data model

- **No migration.** The export reads `study_sessions`, `study_session_cards`, `review_logs`, `cards`,
  `learning_partners` and `sources` as the `db` skill's `schema.sql` defines them. Reason: everything it prints is
  already remembered.

### API

**`POST /api/study/sessions/{sessionId}/struggled-cards-export`** (role `ReadDecks`) with
`{ "dayStart": "2026-03-04T23:00:00Z", "learnerName": "Test" }` answers:

| Status | When |
| --- | --- |
| 200, `application/pdf` | the PDF |
| 204 | no struggled card is left |
| 400 | the body is not as above |
| 401 / 403 | no valid token / no permission to read decks |
| 404 | unknown session |

- **The server makes the PDF.** Reason: it has the cards and the rule for "struggled"; the client would need every
  card's content and a PDF library with a font in its bundle.
- **`POST`, although it only reads.** Reason: the learner's first name then travels in the body, not in the URL,
  which the server logs for every request.
- **The client sends the learner's name.** Reason: it comes from the gateway's profile, which only the browser reads
  (`auth` skill), and the turn indicator's rule for it already lives in `usePersonName`. It is only printed, and only
  after studying together; it decides nothing.
- **`dayStart` gives both the gradings that count and the title date**, its date in UTC. Reason: that is the spec's
  definition, so the title needs no time zone.
- **No new route to ask whether anything struggled.** The client reads `struggled` from the statistics. Reason: the
  spec ties the button to that very figure.

### Server modules (all in `server/src/study/`)

- **`statistics.rs`: `struggled_by_person(gradings)`** gives each person with a struggled result, the learner first,
  with the cards they struggled with in the order of their first grading. `CardResult` also remembers the place of its
  first grading. Reason: figures and export share `card_results()`, so they cannot disagree.
- **`store.rs`: `day_gradings(conn, session_id, day_start)`** is taken out of `session_statistics()`: the study mode,
  the gradings and the partners' names. Reason: second use of the same query.
- **`store.rs`: `struggled_cards(conn, session_id, day_start)`** adds the source's name and the cards' content, by
  person: `None` for an unknown session. In a session studied alone all gradings are one unnamed person's, as in the
  statistics. A deleted partner's gradings are the learner's already (`ON DELETE SET NULL`). A card deleted between the
  two reads is left out.
- **`struggled_cards.rs`**: pure code from those cards to `Vec<Sheet>`, where a `Sheet` is
  `{ title, person: Option<String>, headings, rows }`. It groups a person's cards by type in the order the types first
  appear, picks the chosen or first example, and gives each type its headings and cells. A simple card is five empty
  cells. Reason: every rule about what is printed is in one place, without any PDF in it.
- **Gaps are parsed in Rust** by one small function there: `[`, one or more characters other than brackets, `]`, as
  `client/src/study/gaps.ts` does. A gap becomes one `_` per `char`. Reason: the PDF is made on the server.
- **`pdf.rs`: `render(&[Sheet]) -> Result<Vec<u8>, _>`** hides fonts, measuring, wrapping, pages and tags. An error is
  `AppError::Internal`.
- **It runs in the handler, not in `spawn_blocking`.** Reason: a trial with this crate made two pages in 2 ms.

### The PDF

- **Crate `krilla` 0.8** without default features but with `simple-text`, and **`ttf-parser` 0.25** to measure text
  (`krilla` already depends on it). Reason: `krilla` is maintained, pure Rust, embeds only the used glyphs and writes
  tagged PDFs. Typst as a library is far larger, and `genpdf` has had no release since 2021.
- **Font: DejaVu Sans Condensed 2.37**, committed with its licence in `server/fonts/` and built in with
  `include_bytes!`. One weight; the heading row is told apart by a grey background. Reason: it has all German and
  Hungarian letters and most other scripts and symbols, its condensed form suits five columns, and the image has no
  fonts of its own.
- **Page**: A4 landscape, 841.89 by 595.28 points. The title is centred at the top, the person's name is at the top
  right, the table is below.
- **Every row is two lines high**, so a page holds a fixed number of rows and a sheet is split with `chunks`. Reason: a
  text has at most two lines, so no row can be split and no height has to be calculated.
- **Column widths are fixed for each set of headings**, wider for sentences than for words.
- **`fit(text, width, max_lines, measure)`** wraps between words and cuts the last line to end in "...". The title and
  the name use it with one line. Reason: one function keeps every text in its place.
- **The PDF is tagged**: title and name are paragraphs (`P`), each page's table is `Table`, `TR`, `TH` and `TD`; lines
  and backgrounds are artifacts. An empty cell still gets an empty tagged run, else it would be missing from the page's
  structure. Reason: screen readers can read the table, and tests find rows and cells by role, also empty ones.

### Client

- **`fetchFile(path, init)`** in `lib/api.ts` gives a `Blob`, or `undefined` for 204. The request and its `ApiError` are
  shared with `fetchApi`. Reason: failures are then reported, and rate-limited requests retried, as everywhere. A plain
  link to the file could do neither.
- **`saveFile(blob, name)`** in `lib/save-file.ts` clicks a temporary link with `download` set.
- **`useExportStruggledCards(sessionId)`** in `study/api.ts` is a mutation that posts and, when it gets a file, saves it
  as "struggled-cards.pdf". It touches no cached data. Reason: it reads afresh on every press.
- **`ExportStruggledCards({ sourceId, sessionId, className })`** (`study/ExportStruggledCards.tsx`) reads
  `useSessionStatistics` and shows nothing until some block has `struggled > 0` and the learner's name is known
  ("Me" when the profile fails). The button is disabled only while exporting. Its `aria-label` is "Export struggled
  cards as PDF", which contains the visible text. Reason: the condition is the same on both pages. A failed lookup
  leaves the button out, and the query client reports it.
- **`Invitation` takes `children`** below its button, used only by "Welcome back!". `AllCaughtUp` shows the button after
  `SessionStatistics`, `h-12` (48 pixels) and centred. Both read one query there, so it is asked once.
- **The button stays after 204**, because the statistics are not asked again while on screen
  (`staleTime: Infinity`) and afresh on the next visit (`gcTime: 0`).

### External services and tests

- No external service is involved, and no new mock.
- **`test/pdf.ts`: `readPdf(bytes)`** with the new dev dependency `pdfjs-dist` gives per page its size, its paragraphs
  with their places, and its table as rows of cells, each cell a list of lines. It reads the structure tree by role.
- **`test/study.ts`: `createSessionOf(session, gradings)`** adds a session of existing cards with the given gradings, in
  order. All have the same moment by default; the order they are added in decides, as in the server's query. Reason: a
  test just after midnight then has no grading on the day before.
- **`exportPdf(page)` in the test file** presses the button, checks the file's name and reads the downloaded PDF.
- **Time**: the two title scenarios set the browser's time zone and fix its clock on 5 March 2026, with gradings on that
  day. Tests that grade cards again use the time zone trick of `session-statistics.ui.test.ts`.
- **Failures** are answered by `page.route` with 503 and `{ "error": "Service unavailable" }`.
- **Unit tests** (`cargo test`): `fit` (`pdf.rs`), the gaps (`struggled_cards.rs`) and `struggled_by_person`
  (`statistics.rs`), for edges a browser test cannot pin down.
- **Until the button exists**, the content tests of tasks 1.1 and 1.2 ask the route directly, in the `api` file. Task 1.3
  moves them to the `ui` file, as the `testing` skill says.

## Scenario coverage

`ui` is `test/tests/struggled-cards-export.ui.test.ts`, `api` is `test/tests/struggled-cards-export.api.test.ts`; both
are new. The table names each test's final place.

| Scenario | File | Test title |
| --- | --- | --- |
| Export button appears on the celebration page when there are struggled cards | ui | "the celebration offers the export when a card was struggled with" |
| No export button when all cards were answered correctly | ui | "the celebration offers no export when every card was correct" |
| Export button is shown when returning after the session | ui | "the export is offered when returning after the session" |
| No export button when returning without struggled cards | ui | "no export is offered when returning without struggled cards" |
| Export button is shown in the middle of a session | ui | "the export is offered in the middle of a session" |
| Yesterday's struggled cards are not offered | ui | "yesterday's struggled cards are not offered" |
| Export button downloads the PDF | ui | "exporting downloads the PDF and changes nothing" |
| A corrected card is printed as it is now | ui | "a corrected card is printed as it is now" |
| Only struggled cards, in the order they were graded | ui | "prints only struggled cards, in the order they were graded" |
| German and Hungarian letters | ui | "prints German and Hungarian letters" |
| Title in a time zone ahead of UTC | ui | "the title date in a time zone ahead of UTC" |
| Title in a time zone behind UTC | ui | "the title date in a time zone behind UTC" |
| Many struggled cards continue on further pages | ui | "many struggled cards continue on further pages" |
| Two card types in one session | ui | "each card type has its own table" |
| A vocabulary card with forms and two examples | ui | "prints a vocabulary card with its forms and chosen example" |
| No example is chosen | ui | "prints the first example when none is chosen" |
| A sentence card | ui | "prints a sentence card" |
| A grammar card with two gaps | ui | "prints a grammar card with two gaps" |
| A simple card is an empty row | ui | "prints a simple card as an empty row" |
| A long example is cut after two lines | ui | "cuts a long example after two lines" |
| A card with only a word | ui | "prints a card with only a word" |
| Each person gets a page with their own cards | ui | "each person gets a page with their own cards" |
| Only the partner struggled | ui | "only the partner gets a page when only they struggled" |
| Both people struggled with a card that changed hands | ui | "a card both people struggled with is on both pages" |
| A deleted partner's struggled cards are the learner's | ui | "a deleted partner's struggled cards are the learner's" |
| The learner's first name is on their page | ui | "each page carries its person's name at the top right" |
| The celebration page after studying together stays usable on every screen | ui | "the export is usable after studying together: [width] by [height]", one per screen |
| The welcome page on a phone | ui | "the export fits the welcome page on a phone" |
| The download fails and is tried again | ui | "a failed export is reported and can be tried again" |
| The welcome page without knowing about struggled cards | ui | "studying goes on when struggled cards cannot be looked up" |
| The only struggled card was deleted meanwhile | ui | "nothing is downloaded when the only struggled card was deleted" |
| Exporting requires permission to read decks | api | "refuses the export without permission to read decks" |

## Risks / Trade-offs

- [The gap rule exists in TypeScript and in Rust] → it is one short, stable rule; unit tests on both sides use the same
  edge cases.
- [The font adds 680 KB to the repository and the image] → the PDF itself carries only the glyphs it uses.
- [A character the font lacks, such as an emoji, prints as an empty box] → accepted; German and Hungarian are complete.
- [The "Welcome back!" page makes one more request] → it is the existing statistics query, and the page does not wait for
  it.
- [Text is measured without kerning but drawn with it] → the difference is a fraction of a point, less than the cells'
  padding.

## Open questions

What the specs leave open, and the simplest choice made:

- **A single word wider than its cell** is broken between characters, since it has to stay inside the cell.
- **A title or name too long for the top of the page** is cut to one line ending in "...".
- **Where a cut falls**: after the last character that fits with "...", also inside a word.
- **Line breaks and repeated spaces in a stored text** print as one space.
- **While the PDF is being made** the button is disabled, so one press gives one file.
- **A card whose stored content is unreadable** fails the export, as it fails studying.
- **While the learner's name is loading** the button is not shown yet, also after studying alone. This keeps one rule.
