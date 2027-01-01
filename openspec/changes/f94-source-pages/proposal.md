# Proposal

## Why

Backlog item **F94 `source-pages` (extend)** - Switch sources on the page viewer. A learner who makes cards from several
textbooks has to go back to the Sources page, find the other source and open its actions menu each time. On the study
page the header already offers a quicker way: a button with the source's name whose menu leads to any other source. The
learner should have it wherever they work on a source's material too.

## What Changes

- The page viewer and the JSON page show the source switcher in the header. Its menu lists all sources of the learner.
- Choosing a source there opens the source's own page: a PDF source at its last visited page, a JSON source at its JSON
  page, and a source added by an e-book lookup, which has no pages, at its drafts.
- The Cards page shows the source switcher too. There, choosing a source opens that source's Cards page.

Deliberate decisions:

- Each page keeps the learner at the same kind of work: studying leads to studying, cards to cards, and pages to pages.
- Due counts stay on the study page. They do not help when making or managing cards.
- The Cards page is included, because a learner who chooses an e-book's source arrives there and needs a way on.
- On the Cards page, filters and selected cards are not taken along to the other source.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `source-pages`: the page viewer gets the source switcher, which opens each source's own page.
- `json-card-import`: the JSON page gets the same source switcher.
- `card-management`: the Cards page gets a source switcher that opens the Cards page of the chosen source.

## Impact

- Learners get from one source to another in two clicks, without the Sources page.
- The source switcher on the study page does not change, nor do the Sources page and its actions menus.
- Selected areas and the last visited page of each source are kept as when leaving the page viewer in any other way.
- Where the switcher leads for source types that come later is decided with them: image collections with F95, word
  lists with F98 and audio stories with F101.
