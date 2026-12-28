# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `GET /api/cards?sourceId=` (`server/src/cards/mod.rs`) lists every card of a source in due order, whatever its readiness.
  The query reads neither the card's type nor its content.
- `client/src/cards/CardsPage.tsx` takes the view from the address: `?readiness=draft` is the draft view. The view decides only
  the filters it starts with. `CardList` is keyed by the view, so switching starts its filters and selection afresh. Filtering,
  sorting, selecting and the actions all work on the one list the page has loaded.
- `cards.data` holds the content as JSON. Vocabulary cards have `translation`, `wordType` and `gender`; sentence and grammar
  cards have `examples`, each with `de` and `translation`; simple cards have `frontText` and `backText`. A text the card does
  not have is usually an absent key.
- `useUpdateCard` and `useRemoveFlag` invalidate `["cards", sourceId]`, so a list loaded earlier is shown until the fresh one
  arrives. `useGradeCard` resets it instead.
- The Edit Card page cannot open a card whose content lacks the key `de`, `frontText` or `backText`: `server/src/cards/edit.rs`
  requires them, and the request fails.

## Goals / Non-Goals

**Goals:** one rule for what each type of card needs, and a third view of the list the page already loads.

**Non-Goals:** saying on the page which information is missing, links to the view (F40), counts per source (F42), and any
change to studying.

## Decisions

### Data model

- **No migration.** The change reads `cards` as the `db` skill's `schema.sql` defines it (`type`, `readiness`, `data`).
  Reason: whether a card is unhealthy follows from its content, and a stored mark could disagree with it.

### API

`GET /api/cards` keeps its address, role (`ReadDecks`), order and errors. Each card also has:

| Field | Value |
| --- | --- |
| `unhealthy` | `true` when the card is ready, reviewed or known and misses information, else `false` |

- **A field, not a second list.** Reason: the page loads every card anyway, and all views then share one list, so filters,
  selection and refreshing after an action need nothing new. Alternative: a query parameter that returns only unhealthy cards.
  It would need its own cached list, refreshed everywhere the first one is.
- **The server applies the whole rule**, readiness included. Reason: the rule has one home, and card contents stay out of the
  list's response.

### Server

- **`cards/health.rs`** holds one pure function, `is_unhealthy(readiness, card_type, data) -> bool`. It is false for `Draft` and
  `InReview`. Otherwise it is true when any text the type needs is missing:

  | Type | Needed, as JSON pointers into `data` |
  | --- | --- |
  | Vocabulary | `/translation/hu`, `/translation/en`, `/translation/ch`, `/wordType`, and `/gender` when `/wordType` is `NOUN` |
  | Speech | `/examples/0/de`, `/examples/0/translation/hu`, `/examples/0/translation/en` |
  | Grammar | `/examples/0/translation/hu` |
  | Simple | `/frontText`, `/backText` |

  A text is missing when the pointer finds no string, or one that is empty after `trim`.
  - Reason for pointers into the JSON: a card with a gap is exactly what must be read here, and the typed structs of `edit.rs`
    refuse some gaps. Nothing about the content can make the list fail.
  - Reason for Rust instead of an SQL condition: a rule per type reads better as a `match` the compiler checks for every
    `CardType` than as JSON operators in a query.
- **`CardType::parse`** in `sources/mod.rs` turns the stored type into a `CardType`, as `Readiness::parse` does for the
  readiness. An unknown stored type is an internal error, as an unknown readiness is.
- **`store::CardListing`** gains `type_` and `data`, and `CardSummary::new` fills `unhealthy` from them.
- **`cards/edit.rs`** reads a missing `de`, `frontText` or `backText` as an empty text (`#[serde(default)]`). Reason: the view
  leads to the Edit Card page to repair the card, and the page already shows an empty field for a missing text. Saving needs no
  change: it sets these keys whether or not they exist.

### Client

- **The unhealthy view is `/sources/<id>/cards?health=unhealthy`.** Reason: like `?readiness=draft`, it names what the view
  narrows down to.
- **`CardView`** in `cards/api.ts` gets the value `"unhealthy"`, and `cardsPagePath` its address. `CardsPage` reads the view from
  the address in one small function.
- **`startingFilters("unhealthy")`** chooses no readiness.
- **`CardList` narrows the list to the view's cards before it applies the filters**: in the unhealthy view those with
  `unhealthy`, in the others all. Reason: the filters, "Select all N cards", the sorting and the actions then only ever see
  unhealthy cards. It is no `CardFilters` entry, since the learner cannot change it on the page.
- **`useUpdateCard`, `useRemoveFlag` and `useImportCards` reset `["cards", sourceId]`** instead of invalidating it. All three
  change content while no list is on screen. Reason: a repaired card must not appear in the view for a moment when the learner
  comes back; the page shows its loading indicator instead. The actions for the selected cards keep invalidating, so the table
  stays on screen.
- **Nothing on the page names the view.** Reason: the specs ask for none, and F40 brings the switch between the views.

### External services and tests

- No external service is involved, and no new mock.
- All tests are `ui` tests. Reason: everything is visible on the page. Those of `card-health` go to the new file
  `test/tests/card-health.ui.test.ts`, those of `card-management` stay in `test/tests/cards.ui.test.ts`.
- Vocabulary cards are arranged with `createVocabularyCard` of `test/cards.ts`, whose `WordType` gains `CONJUNCTION`. Sentence,
  grammar and simple cards with gaps, or with several sentences, are arranged with `createCard` and their content as stored.
- **No unit tests.** The rule is a list of needed texts, and the scenarios cover every type through the page.

## Scenario coverage

`card-health`, all in `test/tests/card-health.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| The unhealthy view lists only the source's incomplete cards | "the unhealthy view lists only the source's incomplete cards" |
| A complete vocabulary card is not listed | "does not list a complete vocabulary card" |
| Drafts and cards in review are left out | "leaves out drafts and cards in review" |
| Empty and blank translations are missing | "takes empty and blank translations as missing" |
| Missing extras do not make a card unhealthy | "does not list a card that misses only extras" |
| Missing Hungarian translation | "lists a vocabulary card without a Hungarian translation" |
| Missing English or Swiss German translation | "lists vocabulary cards without an English or Swiss German translation" |
| Noun without a gender | "lists a noun without a gender" |
| Missing word type | "lists a vocabulary card without a word type" |
| A verb needs no gender | "does not list a verb without a gender" |
| A complete sentence card is not listed | "does not list a complete sentence card" |
| Missing, empty or blank German, Hungarian or English | "lists sentence cards without their German, Hungarian or English text" |
| Grammar card without a Hungarian translation | "lists a grammar card without a Hungarian translation" |
| Grammar card with a Hungarian translation | "does not list a grammar card with a Hungarian translation" |
| The first sentence decides | "the first sentence decides whether a card is listed" |
| Simple cards without a front or a back | "lists simple cards without a front or a back" |
| Repairing a card removes it from the view | "a repaired card leaves the unhealthy view" |
| Removing a translation brings a card into the view | "a card that lost a translation enters the unhealthy view" |
| Filters narrow down the unhealthy cards | "filters and sorting work within the unhealthy cards" |
| Known cards stay listed, drafts leave the view | "known cards stay in the unhealthy view, drafts and deleted cards leave it" |

Two more tests in that file cover cards that could not be opened from the view before: "a sentence card without its German
sentence can be repaired" (de-keine) and "a simple card without a back can be repaired" (ckad-back). Each clicks the row, finds
the field empty, fills it in, saves, goes back and finds the card no longer listed.

`card-management`, all in `test/tests/cards.ui.test.ts`; those not marked "new" exist and stay as they are:

| Scenario | Test title |
| --- | --- |
| Displays cards in table | "lists each card's id, readiness, state and repetitions" |
| Only the source's own cards are listed | "lists only the source's own cards" |
| A source without cards shows an empty table | "a source without cards shows an empty table" |
| Cards page of an unknown source | "the Cards page of an unknown source shows an empty table" |
| Draft cards are hidden by default | "hides draft cards by default" |
| Cards in review and reviewed cards are shown by default | "shows ready, in review and reviewed cards by default" |
| Selects all filtered cards with header checkbox | "the header checkbox selects every card" |
| Deselects all cards with header checkbox | "the header checkbox deselects every card" |
| Partly selected header clears the selection | "a partly checked header checkbox clears the selection" |
| Select all includes cards not scrolled to yet | "select all includes cards not scrolled to yet" |
| Select all covers only the cards matching every filter | "select all covers only the cards matching every filter" |
| Changing filter resets selection | "changing the state filter clears the selection" |
| Changing filter in the draft view hides the completion button | "changing the state filter in the draft view hides the completion button" |
| Every filter clears the selection | "changing any filter clears the selection" |
| Switching the view clears the selection | "switching the view clears the selection" (new) |
| A reload resets the filters | "a reload resets the filters" |
| Coming back from a card resets the filters | "coming back from a card resets the filters" |
| A reload resets the filters of the unhealthy view | "a reload resets the filters of the unhealthy view" (new) |
| Filters cards by readiness | "filters the cards by readiness" |
| Narrowing down to one readiness | "narrows the cards down to one readiness" |
| No readiness chosen shows every card | "shows every card with no or every readiness chosen" |
| Drafts shown among other cards can be completed | "completes a draft shown among other cards" |

## Risks / Trade-offs

- [The list reads the content of every card of the source] → it is short text; pictures are only references. Optimize only when
  a measurement asks for it.
- [A card changed in another tab or by another device] → the list is fetched again when the page is opened or its tab is shown
  again.

## Open questions

What the specs leave open, and the simplest choice made:

- **An address with both `readiness=draft` and `health=unhealthy`** shows the unhealthy view. The app never links to it.
- **A sentence or grammar card without any sentence** counts as unhealthy, since its first sentence's texts are missing. Its
  Edit Card page still cannot open it: there is no sentence to edit. The product never creates such a card.
- **A vocabulary card without its German word** is not unhealthy because of that, since the specs do not name the word.
- **A grammar card without its German sentence** is not unhealthy either, for the same reason.
- **After deleting a card from its Edit Card page**, the learner comes back to the unhealthy view when the card was opened from
  it, as the page already goes back in the history.
