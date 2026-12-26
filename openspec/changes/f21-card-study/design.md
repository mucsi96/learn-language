## Context

The specs ask for a source switcher in the header of every study page:

- A button named after the studied source, shown whatever the page shows below it (before a
  session, while a card is shown, when all is caught up). A placeholder stands in while the sources
  and their due counts load, and the button reads "Select source" when the address names no source
  of the learner. It fits a 390 px wide screen next to "Learn language" and "Profile menu".
- Pressing it opens a menu with every source in ascending identifier order, each entry showing the
  same due counts as the source's home page tile. Escape or a click outside closes it.
- Choosing an entry opens that source's study page at its own address, exactly as opening it
  directly. Switching away ends, changes or grades nothing.

What exists:

- `GET /api/study/due-counts?dayStart=&dayEnd=` already returns every source of the learner, in
  ascending identifier order, with its name and due counts by learning state, as the home page
  tiles show them (session cards, card limits, readiness and day boundaries included).
  `client/src/study/api.ts` wraps it as `useDueCounts()` (query key `["study", "due-counts"]`), and
  `useGradeCard` already invalidates that key after every grading.
- `client/src/home/HomePage.tsx` holds `learningStates` (label and colour per state) and
  `DueCountBadges`, the counts list (`<ul aria-label="Due cards">`, one `<li aria-label="New">` per
  state with a count) the tiles show.
- `client/src/App.tsx` renders the header (`AppLink` "Learn language", `ProfileMenu`) and picks the
  page from the path; `sourceIdIn(pathname, "study")` finds the study page's source, and
  `StudyPage` is keyed by `sourceId`, so another source's address mounts a fresh page with its own
  `useTodaySession` and no session state of the previous source.
- `ProfileMenu` shows the pattern for a shadcn `DropdownMenu` (Base UI) whose items are `AppLink`s.
- `sources/api.ts` has `studyPagePath(id)`.

No server, API or data change is needed.

## Goals / Non-Goals

**Goals:** the switcher on the study page with names, counts, placeholder, unknown-source label,
phone fit and navigation; one place for how due counts look.

**Non-Goals:** the switcher on other per-source pages (later items); any change to how due counts
are computed, to sessions or to grading.

## Decisions

### Client

- **New `client/src/study/SourceSwitcher.tsx`**, exporting `SourceSwitcher({ sourceId })`. It reads
  `useDueCounts()`; reason: that query already carries every source's name, order and counts, and
  follows grading through the existing invalidation, so no new request or key is needed.
  - While the query `isPending`: a `<div role="status" aria-label="Loading sources">` with an
    `animate-pulse rounded-lg bg-muted` block of the button's height (`h-8 w-32`), as
    `LoadingCard` does for cards. Reason: the spec's placeholder of similar size, findable by role.
  - Otherwise a shadcn `DropdownMenu` whose `DropdownMenuTrigger` renders an outline `Button`
    holding the source's name (or "Select source" when no loaded source has `sourceId`, or the
    query failed) in a `truncate` span, plus a down-chevron icon (`aria-hidden`). The button's
    accessible name is its text. Reason: Base UI's menu gives Escape, outside click, focus and
    keyboard handling.
  - `DropdownMenuContent align="start"`, one `DropdownMenuItem render={<AppLink href={studyPagePath(id)} />}`
    per source, in the order returned. Each item is `aria-labelledby` its name span, so its
    accessible name is exactly the source's name, and holds `DueCountBadges` after the name.
    Reason: the same link-in-menu pattern as `ProfileMenu`; navigation through `AppLink` is the
    same as opening the address, and choosing the current source navigates to the same path,
    which keeps the keyed `StudyPage` (and its shown card) as it is.
- **Move `learningStates` and `DueCountBadges` from `HomePage.tsx` to
  `client/src/study/DueCountBadges.tsx`** (exporting `DueCountBadges` and `hasDueCards(due)`), used
  by the home tiles and the switcher entries. Reason: the spec requires the menu to show counts
  "exactly as the home page tile", so the labels, colours and order live in one place (second user).
- **`App.tsx`**: compute `studyPageOf = sourceIdIn(pathname, "study")` once; the header renders
  `<AppLink>Learn language</AppLink>`, then `<SourceSwitcher sourceId={studyPageOf} />` when it is
  not `null`, then `ProfileMenu`. The link and switcher sit in a `flex min-w-0 items-center gap-3`
  group; the switcher's button has `min-w-0 max-w-[40vw] sm:max-w-xs` so a long name truncates
  instead of pushing the profile menu off a phone screen. `page()` takes the same value for the
  study page. Reason: the header is the app's; it is the simplest place that is shown whatever the
  study page shows below. The switcher is not keyed by source, so after switching it shows the
  cached names at once and only the button text changes.
- `StudyPage` is unchanged. Reason: keying by `sourceId` already gives "exactly as opening that
  address directly", the start/continue offer from `useTodaySession`, and no card of the previous
  source. Leaving a session sends nothing to the server, so nothing is ended or graded.

### Server, API, data

- None. Reason: `GET /api/study/due-counts` already answers every need; sessions persist per source
  and day.

### Tests

- New `test/tests/source-switcher.ui.test.ts` (Playwright `ui`), one test per scenario. It sets the
  browser's time zone the way `card-study.ui.test.ts` does (UTC, or `Etc/GMT+12` late in the UTC
  day) so cards graded today stay due before the learner's midnight, and arranges sources with
  `createSource` and cards with `createCard`.
- Locators: `switcher = page.getByRole("banner").getByRole("button", { name, exact: true })`,
  `entry = page.getByRole("menuitem", { name, exact: true })`, and
  `entryCount = entry.getByRole("listitem", { name: state, exact: true })`, mirroring the tiles'
  `count` locator; `placeholder = page.getByRole("status", { name: "Loading sources", exact: true })`.
- The placeholder test delays `**/api/study/due-counts?*` with `page.route` (as the home page's
  loading test does), asserts the placeholder and the absence of the button, then releases the
  request and asserts the button. The phone test uses `page.setViewportSize({ width: 390, height: 844 })`
  and compares the button's `boundingBox()` with the viewport.
- "Remembers no grading" is read back with `getReviewLogs("lernen-tanulni")` → `[]` and
  `getCard` (state still new).
- No API or unit tests: everything is visible in the UI and there is no new complex utility.

## Scenario coverage

| Spec | Scenario | Test (`test/tests/source-switcher.ui.test.ts` - title) | Type |
| --- | --- | --- | --- |
| card-study | The switcher names the studied source before the session starts | "the switcher names the studied source before the session starts" | ui |
| card-study | The switcher stays while a card is studied and after the last card | "the switcher stays while a card is studied and after the last card" | ui |
| card-study | A placeholder stands in while the sources are found out | "a placeholder stands in while the sources load" | ui |
| card-study | An unknown source reads Select source | "an unknown source reads Select source" | ui |
| card-study | The switcher fits a phone-sized screen | "the switcher fits a phone-sized screen" | ui |
| card-study | Every source is listed in identifier order | "lists every source in identifier order" | ui |
| card-study | Escape closes the menu without leaving the page | "Escape closes the menu without leaving the page" | ui |
| card-study | The menu shows each source's due counts | "the menu shows each source's due counts" | ui |
| card-study | Only counted cards appear in the menu | "only counted cards appear in the menu" | ui |
| card-study | The menu counts follow grading | "the menu counts follow grading" | ui |
| card-study | Choosing another source opens its study page | "choosing another source opens its study page" | ui |
| card-study | Switching shows the chosen source's start screen and name | "switching shows the chosen source's start screen and name" | ui |
| card-study | Switching back continues the left session | "switching back continues the left session" | ui |

The existing `study-dashboard.ui.test.ts` tile tests keep covering the moved `DueCountBadges`.

## Risks / Trade-offs

- The switcher refetches due counts on every study page mount (the query's `refetchOnMount:
  "always"`). It is one small request per page visit, and it keeps the counts current.
- A click outside the open menu on a study page button is swallowed by the menu's backdrop, as
  with every other menu in the app; the spec only asks that the page does not change.

## Open questions

- **Failed loading of the sources**: the specs cover loading and unknown sources only. The failure
  is reported as a notification by the shared fetch handling, and the button reads "Select source"
  with an empty menu, the simplest state consistent with "names no known source".
- **Choosing the studied source**: navigating to the same address keeps the page as it is (the card
  stays shown), which is the simplest reading of "keeps the learner on its study page".
- **Where in the header**: next to the "Learn language" link, before the profile menu; the specs
  only say "in the header, next to the elements every page's header has".
- **Long names on a phone** are truncated with an ellipsis in the button (the full name stays its
  accessible name and is shown in the menu).
