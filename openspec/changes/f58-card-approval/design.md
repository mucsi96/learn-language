# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **The page.** `CardsInReviewPage` lists `GET /api/cards/in-review` and shows a `ReviewCard` per card, which keeps
  its own draft, saves, approves, deletes and acts when it is scrolled past. All of it knows vocabulary cards only.
- **The Edit Card page.** `VocabularyEditor`, `SentenceEditor`, `GrammarEditor` and `SimpleEditor` each combine
  `useCardEditor`, `CardHeader` and their fields. Only the first passes `approval` to `CardHeader`. The fields of a
  vocabulary card are already a component of their own, `VocabularyFields`.
- **Approving.** `POST /api/card/approve` saves the edit and sets the readiness in one transaction. The edit may
  already be of any type, but `CardEdit::has_chosen_favourite` refuses all but vocabulary cards.
- **Gaps.** `gapWords` in `client/src/study/gaps.ts` and `blank_gaps` in `server/src/study/struggled_cards.rs` find
  the gaps of a sentence by the same rule.

## Goals / Non-Goals

**Goals:** one description per kind of card, used by both pages, so each rule is written once on the client.

**Non-Goals:** no audio (F59, F60), no removal of pictures (F80), no change to how a card is saved.

## Decisions

### Data model

- **No migration.** The change uses the table `cards` as it is in `schema.sql`. The index
  `idx_cards_readiness_due` serves the list of all kinds.

### API

No new route. What changes:

| Route | Change |
| --- | --- |
| `GET /api/cards/in-review` | lists the cards of every type, each as `GET /api/card` answers it; same role and order |
| `POST /api/card/approve?sourceId=…&id=…` | takes an edit of every type; 400 when the rule of its kind is not met |

- **The server checks the rule of each kind.** Reason: it is a rule about the card, not about a button. Error texts:
  "The chosen example needs a favourite picture" (as now), "The sentence needs a favourite picture" and "The
  sentence needs a gap". A simple edit without a front or back is already refused when it is read.

### Server

All in `server/src/cards/`:

- **`edit.rs`**: `CardEdit::check_approval() -> Result<(), &'static str>` replaces `has_chosen_favourite` and answers
  what the card still needs, by its type. Reason: one `match` holds all rules.
- **`gaps.rs`**: `blank_gaps` moves here from `study/struggled_cards.rs` with its unit test, and both use it. A
  sentence has a gap when `blank_gaps` returns any words. Reason: what a gap is stays in one place.
- **`store.rs`**: `in_review` no longer filters by type and also reads it.
- **`mod.rs`**: `list_in_review` parses the stored type as `show` does; `approve` maps the refusal to
  `AppError::Invalid`.

### Client: one form per kind of card

- **`card-forms.ts`** describes each kind with a `CardForm<T>`, `T` being its draft:

  | Member | What it is |
  | --- | --- |
  | `Fields` | the component showing the fields, previews and pictures of a draft |
  | `canSave(draft)` | whether the draft can be saved, as now |
  | `canApprove(draft)` | the rule of this kind |
  | `toEdit(draft)` | what is sent |
  | `heading(draft)` | its `text` and its `kind`, such as "Sentence" |

  The rules: a favourite in the chosen example, a favourite of the sentence, `gapWords(de).length > 0`, and a front
  and back that are not blank, which is also when a simple card can be saved. Reason: two pages need the same five
  answers for four kinds; the alternative, an editor and a review card per kind, would be eight components.
- **`withForm(card, render)`** in the same file is the only `switch` over the card's type. It calls `render` with the
  draft to start from and its form. Reason: both pages stay free of the types.
- **`SentenceFields`, `GrammarFields` and `SimpleFields`** come out of the editors, with the props of
  `VocabularyFields`: `draft`, `onChange` (how a change turns the latest draft into the next), `sectionLevel` and,
  where there are pictures, an optional `onPicturesFinished`.
- **`CardEditor.tsx`** replaces the four editors: `useCardEditor`, `CardHeader` and the form's `Fields`. It passes
  `approval` for any card in review. The heading of the Edit Card page stays the kind, from the saved card.
- **`canBeApproved(state, canApprove)`** moves from `vocabulary-edit.ts` to `edit-state.ts`: the rule has to hold for
  the draft and for the version that would be saved.

### Client: the page "Cards In Review"

- **`ReviewCard<T>`** takes the draft to start from and its form. Its own behavior does not change: buttons,
  scrolling past and new pictures work the same for every kind.
- **The heading** is `form.heading` of the version last saved. It keeps line breaks and spaces
  (`whitespace-pre-wrap`) and breaks long words. Markdown is not rendered in it. Reason: the front is shown exactly
  as typed.
- **Whether a card is approved moves to the cached list.** `useApproveCard` sets the card's `readiness` to `REVIEWED`
  under `["cards-in-review"]`, as it already does for the Edit Card page's card, and `ReviewCard` reads it from its
  card instead of the finished request. Reason: the page has to count, and a second record of the same fact could
  disagree. The drafts stay in the cards, since a changed list does not remount them.
- **The counter** is the number of listed cards whose readiness is `IN_REVIEW`, computed while rendering. Deleting
  already takes a card off the cached list, so the number follows by itself. It is not shown at 0 or without a list.
- **Its markup**: `role="status"` with the `aria-label` and `title` "Remaining cards: N" and the text N, as a badge in
  theme colours. Reason: the role may have a name and announces each change politely.
- **Its place**: the row of the page's heading, with the counter at its right end, sticks to the top of the screen
  (`sticky top-[env(safe-area-inset-top)] z-10 bg-background`), like the selection buttons of the Cards page. Reason:
  at the bottom it would collide with notifications, and it would cover the end of the last card. At the top, every
  field can be scrolled below it. The row has the same height with and without the counter, so nothing jumps.
- **Focus stays visible**: the fields and buttons of the cards get a scroll margin of the row's height, so moving the
  focus backwards does not leave it under the row.

### External services and test pod

- No new service. `mock-ai` already draws pictures. Slow and failing requests are arranged with `page.route`.

## Scenario coverage

All are `ui` tests in `test/tests/card-approval.ui.test.ts`, unless marked. What a page does not show is read with
`getCard`. "Existing" tests stay as they are.

| Scenario | Test |
| --- | --- |
| A sentence card needs a favourite picture | "a sentence card needs a favourite picture" |
| A sentence card without pictures | "a sentence card without pictures cannot be approved" |
| Approving a sentence card | "approving a sentence card saves its translation and favourite" |
| A grammar card needs a gap | "a grammar card can be approved once it has a gap" |
| Removing the last gap | "removing the last gap makes approval unavailable" |
| Empty brackets are no gap | "empty brackets do not make a grammar card approvable" |
| Approving a simple card | "approves a simple card as it is" |
| A simple card without a back | "a simple card needs a front and a back" |
| The counter goes down with every approval | "the counter goes down with every approval" |
| No counter when all cards are reviewed | "the counter goes once all cards are reviewed" |
| No counter without cards | "shows no counter without cards in review" |
| No counter before the cards are known | "shows the counter only once the cards have loaded" |
| Deleting and saving | "the counter follows deletions but not saves" |
| A failed approval does not count | "a failed approval keeps the counter" |
| The counter on a phone-sized screen | "the counter stays in view on a phone screen" |
| The heading of each kind of card | "heads each kind of card by its text and kind" |
| The heading follows saved changes only | "a sentence card's heading follows saved changes only" |
| Cards in review are listed with their edit forms | existing: "lists the cards in review of all sources, earliest due first" |
| Only cards waiting in review | existing: "lists only cards waiting in review" |
| A sentence card in review is listed with its edit form | "lists a sentence card with its edit form" |
| All kinds of cards in the order they are due | "lists all kinds of cards, earliest due first" |
| Heading, buttons and form of a card | existing: "shows a card with its heading, buttons and form" |
| Sentence, grammar and simple cards on the page | "shows sentence, grammar and simple cards with their forms" |
| No favourite picture | existing: "a card without a favourite picture cannot be approved" |
| A favourite picture makes approval available | existing: "a favourite picture makes approval available" |
| Taking the mark away | existing: "taking the favourite mark away makes approval unavailable" |
| Only the chosen example counts | existing: "only a favourite of the chosen example counts" |
| Cards without a chosen example or without examples | existing: "cards without a chosen example cannot be approved" |
| A card with a favourite is approved by scrolling on | existing: "scrolling past a card with a favourite approves it" |
| A card that cannot be approved is saved by scrolling on | existing: "scrolling past a card without a favourite saves it" |
| Grammar and simple cards are approved by scrolling on | "scrolling past grammar and simple cards approves them" |
| A grammar card without a gap is only saved by scrolling on | "scrolling past a grammar card without a gap saves it" |
| A new picture is approved with the card | existing: "a new picture is saved only with the approval" |
| A new picture is approved with a sentence card | "a new picture of a sentence card is saved only with the approval" |
| Approving a card from its own page | existing: "approves a card on its Edit Card page" |
| Cards that do not wait in review | existing: "the Edit Card page offers approval only for cards in review" |
| Approving a sentence card from its own page | "approves a sentence card on its Edit Card page" |
| Approving a grammar card from its own page | "approves a grammar card on its Edit Card page" |
| Approving a simple card from its own page | "approves a simple card on its Edit Card page" |
| Other kinds of cards that do not wait in review | "the Edit Card page offers no approval for ready cards of other kinds" |

More tests cover rules of this design:

- `test/tests/card-approval.api.test.ts`: "refuses to approve a sentence card without a favourite picture" and "refuses
  to approve a grammar card without a gap" (no page sends such requests).
- The unit test of `blank_gaps` moves with it.
- On the phone, the test centres each field and button of the last card in turn and checks that it does not overlap
  the counter.
- The tests of `card-editing.ui.test.ts` and `card-images.ui.test.ts` stay unchanged and guard the shared forms.

## Risks / Trade-offs

- [A grammar or simple card often can be approved from the start, so anything that moves it out of view approves it:
  also a card above that grows, or turning the phone] → treated as scrolled past, as for vocabulary cards. The card
  stays on the page, marked "Reviewed", and can be corrected. Telling the causes apart is not reliable in a browser.
- [One card with unreadable content fails the whole list, now of every kind] → accepted, as before; completing a
  draft always stores readable content.
- [Passing several cards at once shows a message for each] → accepted; the spec asks for the message per card.
- [The row at the top takes some height on a phone] → one line only.

## Open questions

- **A gap holding only a space** ("[ ]") counts as a gap, as the gaps list of `card-editing` shows it as one.
- **An empty German sentence**: a sentence card with a favourite can still be approved, and the last version that had
  a sentence is saved, as with "Update" and as for a vocabulary card. A grammar card then has no gap, so it cannot.
- **A long front** heads its card in full. The spec asks for the front exactly as typed.
- **A card that was reviewed or deleted elsewhere meanwhile** counts as remaining until the page is loaded again.
  Approving it is refused, as now.
- **A failed first load** shows no counter, only the page's heading and the notification.
