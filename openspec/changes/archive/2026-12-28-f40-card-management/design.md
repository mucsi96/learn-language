# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `client/src/cards/CardsPage.tsx` takes the view from the address: none for the default view, `?readiness=draft`,
  `?health=unhealthy`. `CardList` is keyed by the view, so switching starts its filters and selection afresh. In the unhealthy
  view it narrows the list to the cards with `unhealthy` before it applies the filters. Filters, sorting, selection and actions
  then only see those cards.
- `GET /api/cards?sourceId=` lists every card of a source. All views share this one list, cached as `["cards", sourceId]`. It
  carries neither the flag nor whether a card is suggested as known.
- `useGradeCard`, `useUpdateCard`, `useRemoveFlag` and `useImportCards` reset that cached list, so the Cards page never shows an
  outdated one first. `useFlagCard`, used while studying, leaves it as it is.
- `POST /api/cards/mark-known` makes the cards with the given ids known and touches nothing else of them.
- `client/src/study/AllCaughtUp.tsx` shows the texts, `SessionStatistics` and `ExportStruggledCards`, the last with a 48 pixel
  high button. It is mounted once a session's next card is `null`, so after every grading has been saved.

## Goals / Non-Goals

**Goals:** two more views of the list the page already loads, and one rule for which cards are suggested as known, used by the
view, the count and the marking alike.

**Non-Goals:** links to the views and counts per source (F42), and any change to how cards are scheduled.

## Decisions

### Data model

- **No migration.** The change reads `source_id`, `readiness`, `state`, `stability`, `reps`, `lapses` and `flagged` of `cards`
  and writes `readiness`, as the `db` skill's `schema.sql` defines them. Reason: whether a card is suggested follows from its
  learning progress, and a stored mark could disagree with it.

### API

| Route | Role | Request | Answer |
| --- | --- | --- | --- |
| `GET /api/cards` | `ReadDecks` | as now | each card also has `flagged` and `suggestedKnown`, both booleans |
| `GET /api/cards/suggested-known` | `ReadDecks` | query `sourceId` | 200 `{"count": 2}` |
| `POST /api/cards/mark-suggested-known` | `CreateDeck` | `{"sourceId": "goethe-a1"}`, no other field | 200 `{"marked": 2}` |

Errors are the usual ones: 400 for a missing or unknown field, 401, 403, 503. An unknown source has no suggested cards, so it
answers 0, as its list is empty.

- **Fields in the list, not a filtered list per view.** Reason: the page loads every card anyway, and all views keep sharing one
  list to refresh after an action.
- **A count of its own.** Alternative: count `suggestedKnown` in the list. That would load every card with its history to show
  one number, and an earlier visit's cached list would show an outdated number first.
- **The marking names the source, not the cards.** Reason: every card suggested at that moment has to be marked, also one the
  page does not know of yet. The answer's number is what the message tells.

### Server

- **The rule is one Diesel expression in `cards/store.rs`**, `suggested_as_known()`: ready to study, state `REVIEW`, stability at
  least 30, at least 5 repetitions, at most 1 lapse. `diesel::dsl::auto_type` spares spelling out its type. It has three uses:
  - `CardListing` selects it as the field `suggested_known`, next to the new `flagged`;
  - `count_suggested_known(conn, source_id)` filters by it;
  - `mark_suggested_known(conn, source_id)` filters by it and sets the readiness to known, returning how many cards changed.
  - Reason for SQL instead of a Rust function: the marking then is a single `UPDATE`. A card graded meanwhile is judged by its
    new progress, all cards change or none, and nothing has to be locked. Selecting the same expression for the list keeps the
    rule in one place. It compares the stored stability, so 29.9 days are not enough.
- **`cards/mod.rs`** gets the two routes with short handlers, and `CardSummary` the two fields.

### Client: the views

- **Addresses:** the flagged view is `/sources/<id>/cards?flag=flagged`, the suggested known view
  `/sources/<id>/cards?suggestion=known`. The draft and the unhealthy view keep theirs. Reason: like those, each names what the
  view narrows down to, and no bookmarked address stops working.
- **`CardView`** in `cards/api.ts` gets `"flagged"` and `"suggested-known"`. One table there holds the query name and value of
  every view but the default. `cardsPagePath` writes addresses from it, and a new `cardViewFrom(search)` next to it reads them,
  replacing `viewFrom` in `CardsPage.tsx`. Anything not in the table is the default view. Reason: with five views, one table for
  both directions cannot disagree with itself.
- **`startingFilters`** chooses no readiness for both views.
- **`isInView(view, card)`** in `card-filters.ts` replaces the condition on `unhealthy` in `CardList`: flagged cards, suggested
  cards or unhealthy cards in their views, every card in the default and the draft view. Those two only start with a readiness
  chosen, which the learner may change.
- **`useFlagCard` also resets `["cards", sourceId]`.** Reason: a card flagged or unflagged while studying must be right in the
  flagged view from the start. No list is on screen then.
- The actions need no change. They already refresh the list, so a card marked as known leaves the suggested known view and stays,
  with its new readiness, in the flagged one.

### Client: the button after a session

- **`study/MarkSuggestedKnown.tsx`** shows the button "Mark N words as known", or nothing while the count is unknown or 0.
  `AllCaughtUp` places it between the texts and `SessionStatistics`, with `h-12 self-center` like the export button. Reason: 48
  pixels on every screen, and a short text that fits the narrowest one.
- **`useSuggestedKnownCount(sourceId)`** in `study/api.ts` asks for the count under `["cards", sourceId, "suggested-known"]` with
  `gcTime: 0`. Reasons: the number is never one of an earlier visit, and everything that refreshes the source's cards refreshes
  it too. The component mounts only after the last grading is saved, so the count includes it.
- **`useMarkSuggestedKnown(sourceId)`** in `study/api.ts` disables the button while it runs. When it succeeds, it
  - shows "N words marked as known" ("1 word marked as known"), and no message when none was marked;
  - resets `["cards", sourceId]`, which removes the button at once and asks for the count and later the lists afresh;
  - invalidates `["sources", sourceId]` and the due counts of the home page, as marked cards are no longer due.

  It leaves the session's own queries alone, so the rest of the page stays as it is.
- **Failures need no code of their own.** The app's query client reports them. Without data there is no button, and after a failed
  marking the count is unchanged, so the button stays and is enabled again.

### External services and tests

- No external service is involved, and no new mock.
- **Test files:** the two views in the new `test/tests/card-views.ui.test.ts`, the button in the new
  `test/tests/suggested-known-words.ui.test.ts`, the changed requirements in `test/tests/cards.ui.test.ts` where their tests
  are, and the refusals in `test/tests/cards.api.test.ts`. Reason: everything but a refusal is visible in the app.
- **Arranging:** `createCard`, `createVocabularyCard` and `setReadiness` exist. `test/db.ts` gains `setReps(cardId, reps)` for a
  card that becomes suggested while the page is open.
- **Time of day:** tests that grade cards run in `timeZoneWhereItIs(10)`, so cards due again in minutes are due the same day.
- **Failures** are answered by `page.route` with 503 and "Service unavailable", as the existing tests do.
- **No unit tests.** The rule is five comparisons, and the scenarios test each boundary through the page.

## Scenario coverage

All are `ui` tests except the one in `cards.api.test.ts`. Tests marked "existing" stay as they are.

`test/tests/card-views.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| Quick filter draft shows only draft cards | "the draft view leaves out a ready vocabulary card" |
| Quick filter persists on page reload | "the flagged view survives a reload" |
| The suggested known view survives a reload | "the suggested known view survives a reload" |
| Quick filter flagged shows only flagged cards | "the flagged view shows only flagged cards" |
| Flagged cards of every readiness and of this source only | "the flagged view lists the source's flagged cards of every readiness" |
| No flagged card | "the flagged view without flagged cards is an empty table" |
| Removing the flag takes a card out of the view | "a card without its flag leaves the flagged view" |
| Known and draft cards stay in the flagged view | "known and draft cards stay in the flagged view" |
| Quick filter suggested known shows only cards meeting criteria | "the suggested known view shows only cards meeting the criteria" |
| Every condition has to be met | "a card is suggested only when it meets every condition" |
| Only cards ready to study are suggested | "only cards ready to study are suggested" |
| Marking suggested cards as known empties the view | "marking the suggested cards as known empties the view" |
| Filters narrow down the flagged cards | "filters and sorting work within the flagged cards" |
| Filters narrow down the suggested cards | "filters work within the suggested cards" |

One more test there, "a card flagged while studying is in the flagged view", loads the Cards page, flags a card on the study page
and goes to the flagged view within the running app.

`test/tests/suggested-known-words.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| Only this source's suggested cards are counted | "offers to mark only this source's suggested cards" |
| No button without suggested cards | "offers nothing without suggested cards" |
| Gradings of the session change the suggestions | "the session's gradings change the suggestions" |
| Celebration marks all suggested words as known | "marks every suggested word as known after a session" |
| Cards suggested since the page was shown are marked too | "marks words suggested since the page was shown too" |
| Nothing is left to mark | "says nothing when no suggested word is left" |
| Partner summary actions remain usable on every screen | "both buttons are usable after studying together: WIDTH by HEIGHT", once for each of the four screens |
| Marking fails and is tried again | "a failed marking changes nothing and can be tried again" |
| The suggested cards cannot be counted | "offers nothing when the suggested words cannot be counted" |

`test/tests/cards.api.test.ts`:

| Scenario | Test title |
| --- | --- |
| Marking suggested words requires permission to create decks | "refuses to mark suggested cards as known without permission to create decks" |

One more test there, "refuses to count suggested cards without permission to read decks", covers the new reading route as "Who may
see a source's cards" asks.

`test/tests/cards.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| Draft cards are hidden by default | "hides draft cards by default" (existing) |
| Cards in review and reviewed cards are shown by default | "shows ready, in review and reviewed cards by default" (existing) |
| An unknown view is the default view | "an unknown view is the default view" |
| Changing filter resets selection | "changing the state filter clears the selection" (existing) |
| Changing filter in the draft view hides the completion button | "changing the state filter in the draft view hides the completion button" (existing) |
| Every filter clears the selection | "changing any filter clears the selection" (existing) |
| Switching the view clears the selection | "switching the view clears the selection" (existing) |
| Leaving the flagged view clears the selection | "leaving the flagged view clears the selection" |
| A reload resets the filters | "a reload resets the filters" (existing) |
| Coming back from a card resets the filters | "coming back from a card resets the filters" (existing) |
| A reload resets the filters of the unhealthy view | "a reload resets the filters of the unhealthy view" (existing) |
| A reload resets the filters of the flagged view | "a reload resets the filters of the flagged view" |

## Risks / Trade-offs

- [The button appears a moment after the texts and moves the statistics down] → no space is kept for it, since most sessions end
  without it.
- [Cards change on another device while a view is open] → the list is fetched again when the page is opened or its tab is shown
  again, as in the other views.

## Open questions

What the specs leave open, and the simplest choice made:

- **Is there a control on the page to switch views?** No. The proposal says the views are reached by their addresses, and F42 adds
  the links.
- **An address that names several views** shows one of them: the first in the table, which starts with the unhealthy view, as it
  wins over the draft view today. The app never links to such an address.
- **Does the number on the button follow changes made elsewhere?** Only when the tab is shown again, which asks for the count
  afresh. Pressing the button marks what is suggested then in any case.
- **A card becomes suggested while the marking runs:** the count asked for afterwards includes it, so the button comes back for
  it.
- **Marking on the Cards page's suggested known view** keeps its own message, "2 card(s) marked as known", as the scenarios say.
