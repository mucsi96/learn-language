# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **The study page's switcher**: `study/SourceSwitcher.tsx` is rendered by `App` in the header. It reads `GET /api/study/due-counts`, which has neither the type of a source nor the page it
  opens at, and links every entry to a study page.
- **The source list**: `GET /api/sources` gives every source in ascending order of identifiers, with `name`, `sourceType` and, for a PDF, `openingPage`: the last visited page or else the
  start page. `useSources` reads it for the Sources page, afresh on every visit.
- **Where "Pages" leads**: `pagesPath` in `SourcesPage.tsx`, by source type; `null` for the source of an e-book.
- **Reading a page** (`POST /api/source-page`) makes it the last visited one, together with its PDF. An address without a PDF opens the PDF shown last.
- **Selected areas** are kept per source by `SourceWordsProvider` around the whole app, so they survive any way of leaving the viewer.
- **Addresses**: `SourcePageViewer`, `JsonSourcePage` and `CardsPage` are keyed by source. Inside `CardsPage` the list, with its filters and selection, is keyed by view.

## Goals / Non-Goals

**Goals:** one look and one menu for all switchers; an entry always leads to the page shown last, however soon it is chosen.

**Non-Goals:** no change of the server, the database or the study page's behaviour; no switcher on the Edit Card page; nothing prepared for source types that come later.

## Decisions

### Server and data model

- **No change.** `GET /api/sources` already has all that is needed, in the right order. It also counts cards, which the switcher does not use. Reason: a second, smaller list would be one more
  route for the same knowledge, and nothing shows that this one is slow.

### Client: the shared menu

- **`sources/SourceMenu.tsx`** is what the study page's switcher shows today, without its data: the placeholder "Loading sources", the button (the source's name or "Select source") and the
  menu of links. Props: `sourceId`, `sources` (`undefined` when they could not be read), `isPending`, `pathOf(source)` and an optional `detailsOf(source)` shown after the name. It is generic over
  `{ id, name }`. Reason: both lists of sources fit, and the look exists once.
- **`study/SourceSwitcher.tsx`** keeps `TurnSlot` and `useDueCounts`, and passes the study page's path and the badges to `SourceMenu`. As now, `TurnSlot` is shown only once the sources are known.
- **Long names**: the button already shrinks and cuts off its text, and keeps its full accessible name. The menu gets `max-w-(--available-width)` and its names wrap, so that an entry stays readable on a phone.

### Client: the switcher of the other pages

- **`sources/SourceListSwitcher.tsx`** takes `sourceId` and `pathOf(source)`, reads the list and renders `SourceMenu` without details.
- **`App` renders it in one place** for the page viewer, the JSON page and the Cards page, and only `pathOf` differs. Reason: it then stays mounted from one source or page to another, so no placeholder
  flashes in between.

  | Page shown | Entry of the source shown | Any other entry |
  | --- | --- | --- |
  | page viewer, JSON page | the current address (path and query) | `ownPagePath(source)` |
  | Cards page | `cardsPagePath(source.id)` | `cardsPagePath(source.id)` |

  The current address keeps the page shown as it is, also a page the address names but that is still loading. The sources' identifiers may be empty, so `App` compares with `null`, as it does now.
- **`sources/own-page.ts`** gets `pagesPath`, moved out of `SourcesPage.tsx`, and `ownPagePath(source)`, which is `pagesPath(source)` or else the draft view of the Cards page. Reason: "Pages" and the
  switcher must lead to the same page, and a later source type then adds its page in one place.

### Client: the opening page stays current

The list is read once when the switcher appears, but every page the learner turns to changes where that source opens. A link made from an outdated list would lead to the wrong page.

- **`useSwitcherSources`** in `sources/api.ts` reads `GET /api/sources` under a key of its own, `["source-switcher"]`, with `gcTime: 0`. Reason: under the key of `useSources`, the Sources page would first show the
  counts and pages of the switcher's list when reached from there, and every change of a card on the Cards page would read the list again.
- **`rememberOpeningPage(queryClient, sourceId, page)`**, next to it, is called by `useSourcePage` once the server has answered a page, before the page is shown. It:
  1. cancels a reading of the list that is under way, which may hold the page from before;
  2. sets the source's `openingPage` in the list, if there is one, to the page answered;
  3. has the list read again, without waiting for it.

  Reason for 2: the link is right as soon as the page is visible. Reason for 3: a cancelled first reading must be made up for, and pages visited in another window come along. In a trial with the installed
  TanStack Query, a first reading without data was cancelled and made again this way, without reporting a failure.
- **The PDF needs nothing.** The link names only the page, and the server opens it in the PDF shown last, as for "Pages".

### Client: the Cards page starts afresh

- **`useVisit()`** in `lib/location.ts` gives how often `navigate` has added a history entry. `CardsPage` keys its list by visit and view instead of the view alone. Reason: choosing the source shown while in
  its default view leads to the same address, which alone would keep filters and selection. Any other link to the page already shown behaves the same. Opening an entry in a new tab changes nothing here.

### External services and test helpers

No external service is involved, so the test pod stays as it is.

- `test/source-switcher.ts` gets the locators `switcher`, `entry`, `placeholder` and the function `switchTo` from `source-switcher.ui.test.ts`, which then imports them.
- "Answering slowly" holds `/api/sources` with `page.route` until the test releases it.
- Sources are arranged with `createPdfSource`, `addPdf`, `createSource` and `createBookSource`; areas with the helpers of `test/page-areas.ts`.

## Scenario coverage

`viewer` is the new `test/tests/page-viewer-switcher.ui.test.ts`, `json` the new `test/tests/json-page-switcher.ui.test.ts` and `cards` the new `test/tests/cards-page-switcher.ui.test.ts`, all `ui` tests. There are no
`api` tests, as the server does not change, and no unit tests, as no logic is complex.

### source-pages

| Scenario | Test |
| --- | --- |
| The switcher names the source shown | viewer: "the switcher names the source and stays while turning pages" |
| Every source is listed | viewer: "lists every source in identifier order" |
| No due counts on the page viewer | viewer: "shows no due counts" |
| Escape closes the menu | viewer: "Escape closes the menu without changing the page" |
| Source switcher opens another PDF source | viewer: "opens another PDF source at its last visited page, and going back returns" |
| From a source of sentences to one of words | viewer: "goes from a source of sentences to one of words" |
| A source that was never opened | viewer: "opens a source that was never opened at its start page" |
| To a JSON source | viewer: "opens the JSON page of a JSON source" |
| To the source of an e-book | viewer: "opens the drafts of an e-book's source" |
| Back to the page shown last | viewer: "switching back shows the page shown last" |
| Back to the PDF shown last | viewer: "switching back shows the PDF shown last" |
| Selected areas stay with their source | viewer: "selected areas stay with their source" |
| Choosing the source shown | viewer: "choosing the source shown keeps its page" |
| A placeholder while the sources are found out | viewer: "a placeholder stands in while the sources load" |
| From an unknown source to an existing one | viewer: "leads from an unknown source to an existing one" |
| A long name on a phone | viewer: "a long name fits a phone-sized screen" |

### json-card-import

| Scenario | Test |
| --- | --- |
| From a JSON source to a PDF source | json: "goes from a JSON source to a PDF source" |
| From one JSON source to another | json: "goes from one JSON source to another" |
| Choosing the JSON source shown | json: "choosing the source shown keeps its JSON page" |
| The switcher for an unknown JSON source | json: "an unknown source reads Select source" |

### card-management

| Scenario | Test |
| --- | --- |
| From the cards of one source to those of another | cards: "goes from the cards of one source to those of another" |
| The switcher for the cards of an unknown source | cards: "an unknown source reads Select source" |
| The switcher of the Cards page on a phone | cards: "the switcher fits a phone-sized screen" |
| From the drafts of an e-book to another source | cards: "goes from an e-book's drafts to another source's default view" |
| Filters are not taken along | cards: "filters are not taken along" |
| From a source's drafts to its other cards | cards: "choosing the source shown opens its default view" |

- "a long name fits a phone-sized screen" also opens the menu and checks that the entry is within the screen width.
- "choosing the source shown opens its default view" then types in the "ID" filter, chooses the source once more and finds the filter empty.
- "Escape closes the menu ..." also closes it by a click beside it, as the requirement names both ways.
- The existing `source-switcher.ui.test.ts` and `taking-turns.ui.test.ts` prove that the study page's switcher is unchanged.

## Risks / Trade-offs

- [Every page turned to reads the source list again, with its card counts] → One more request per page, not waited for. If it proves slow, the list can be read again only when a reading was cancelled.
- [A page opened in another window or on another device is known only after the next reading of the list] → It is read again with every page, when the window gets the focus, and whenever the switcher
  appears. Until then the entry leads to the page known here.
- [Three pages get a button with the source's name, which existing tests could find by accident] → Their locators for such names use headings, rows, or the scope of a region. The first step runs the tests
  of the viewer and the others of their page.

## Open questions

- **The sources cannot be read.** Chosen: as on the study page, the app's notification, "Select source" and an empty menu.
- **The JSON page opened by address for a source of another type.** Chosen: choosing that source keeps its JSON page, as the spec says for the source shown; from any other page it opens its own page.
- **Choosing the source shown in the default view of its Cards page.** The spec names other views. Chosen: filters and selection start afresh there too, as the page opened by the switcher has none.
- **History after choosing the source shown.** Chosen: as with any link of the app, an entry is added, so going back once stays on the same page.
- **A page left before it was read.** Chosen: it counts as the page shown last only if the server had read it, as when leaving the viewer in any other way.
- **The Edit Card page.** Chosen: no switcher, as the specs name only the Cards page and its views.
