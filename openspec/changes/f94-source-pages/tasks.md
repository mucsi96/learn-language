# Tasks

Every checkbox can be merged on its own. The names of the test files are those of `design.md`, "Scenario coverage".

## 1. Switching on a source's own pages

- [x] 1.1 The page viewer shows the source switcher, which opens each source's own page. `SourceMenu.tsx` taken out of the study page's `SourceSwitcher.tsx`, with a menu that fits a phone; `SourceListSwitcher.tsx` in the header of `App`, with the current address for the source shown; `own-page.ts` with `pagesPath` and `ownPagePath`; `useSwitcherSources` and `rememberOpeningPage`, called by `useSourcePage`; `test/source-switcher.ts`. Verify with all tests of viewer in `design.md`; the tests of source-switcher, taking-turns, sources, source-pages, several-pdfs, page-areas and page-sentences stay green. Scenarios: The switcher names the source shown; Every source is listed; No due counts on the page viewer; Escape closes the menu; Source switcher opens another PDF source; From a source of sentences to one of words; A source that was never opened; To a JSON source; To the source of an e-book; Back to the page shown last; Back to the PDF shown last; Selected areas stay with their source; Choosing the source shown; A placeholder while the sources are found out; From an unknown source to an existing one; A long name on a phone.
- [ ] 1.2 The JSON page shows the same source switcher. `App` renders `SourceListSwitcher` there too, in the same place. Verify with all tests of json in `design.md`; the tests of json-card-import stay green. Scenarios: From a JSON source to a PDF source; From one JSON source to another; Choosing the JSON source shown; The switcher for an unknown JSON source.

## 2. Switching on the Cards page

- [ ] 2.1 The Cards page shows a source switcher that opens each source's Cards page in its default view. `App` renders `SourceListSwitcher` there with `cardsPagePath`; `useVisit` in `lib/location.ts`, by which `CardsPage` starts its filters and selection afresh. Verify with all tests of cards in `design.md`; the tests of cards, card-views and card-approval stay green. Scenarios: From the cards of one source to those of another; The switcher for the cards of an unknown source; The switcher of the Cards page on a phone; From the drafts of an e-book to another source; Filters are not taken along; From a source's drafts to its other cards.
