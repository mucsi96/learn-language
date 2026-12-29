# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Readiness.** `cards.readiness` already knows `IN_REVIEW` and `REVIEWED`. Only `READY` cards are studied and
  counted as due, and the Cards and Sources pages already show both values. Nothing sets `REVIEWED` yet.
- **Saving a card.** `PUT /api/card` applies an edit in a transaction (`save_edit` in `server/src/cards/mod.rs`),
  and `PUT /api/card/flag` saves an edit together with another change, all or nothing.
- **Editing a card.** `VocabularyEditor` holds the heading row and all fields. `useCardEditor` keeps the draft,
  saves it, and saves by itself when new pictures are finished. `edit-state.ts` knows the last version that can
  be saved, so a card never loses its German word.
- **Making pictures.** `usePictureMaking` shows each picture of a click as soon as it is ready, but keeps it and its
  favourite mark to itself until all of the click are finished. Only then does the card get them.
- **Storing pictures.** `merge_pictures` in `edit.rs` keeps the stored pictures in place and adds new ones at the end.
- **Completing drafts.** `CompletionDialog` offers "Close" once all cards are finished.

## Goals / Non-Goals

**Goals:** one form and one set of saving rules for a vocabulary card, used by both pages.

**Non-Goals:** no sentence, grammar or simple cards and no counter (F58), no audio (F59), no removal of pictures
(F80).

## Decisions

### Data model

- **No migration.** Approving sets `cards.readiness` to `REVIEWED` and `cards.data` to the edited content. The
  index `idx_cards_readiness_due` already serves the new list.

### API

| Route | Role | Request | Answer |
| --- | --- | --- | --- |
| `GET /api/cards/in-review` | `CreateDeck` | - | 200, a list of cards as `GET /api/card` answers them, earliest due first, then by identifier |
| `POST /api/card/approve?sourceId=…&id=…` | `CreateDeck` | the edit `PUT /api/card` takes | 204; 400 without a favourite picture of the chosen example; 404 for an unknown card; 409 when it does not wait in review |
| `GET /api/card` | `ReadDecks` | as now | as now, with `readiness` |

- **Approving carries the edit.** Reason: content and readiness change together or not at all, as with the flag.
- **The server checks the favourite too.** Reason: it is a rule about the card, not about a button. Error text:
  "The chosen example needs a favourite picture".
- **Only a card in review can be approved**, else 409 "The card does not wait in review". Reason: a card studied
  or turned back into a draft meanwhile must not become reviewed.
- **The list holds whole cards.** Reason: every form is shown at once, so a request per card would only add
  waiting.
- Saving and deleting on the new page use `PUT` and `DELETE /api/card` as they are.

### Server

All in `server/src/cards/`:

- **`edit.rs`**: `CardDetails` becomes a struct with `id`, `source_id`, `flagged` and `readiness` and the content
  by type, flattened into it. Reason: the common fields are otherwise repeated for each of the four types. The
  JSON stays the same but for `readiness`. `CardEdit::has_chosen_favourite()` is true for a vocabulary edit whose
  chosen example has a favourite picture.
- **`store.rs`**: `find` also reads the readiness; `in_review` reads the vocabulary cards waiting in review;
  `approve(conn, id) -> bool` changes the readiness only of a card in review and touches no other column.
- **`mod.rs`**: the handlers `list_in_review` and `approve`. `approve` checks the favourite, then runs
  `save_edit` and `store::approve` in one transaction.

- **`edit.rs`, `merge_pictures`**: a new picture goes right before the first stored picture that the edit names
  after it, else at the end. Stored pictures keep their order. Reason: when the second picture of a click was
  saved before the first was ready, the first still has to come before it, in the order of the models.

### Client: a picture belongs to the card once it is ready

This holds on both pages and for sentence cards too. Reason: what is shown and can be marked has to count for
"Mark as reviewed" and be part of every save, and one rule is simpler than one per page.

- **`usePictureMaking`** gets the example's `pictures` and calls `onReady(picture, before)` for each finished
  picture that is not among them yet; `before` holds the identifiers of the click's later pictures. Its `slots`
  are only the places of pictures still to come, and its own favourite marks go: a ready picture is marked in the
  draft like any other. Asking what is missing from `pictures` makes handing over safe to repeat.
- **`addPicture(pictures, picture, before)`**, next to `toggleFavourite` in `favourites.ts` (renamed to
  `pictures.ts`), puts the picture before the first of `before` that is there, else at the end, and changes nothing
  when it is there already. The edit action `addPicture` replaces `addPictures`; `SentenceEditor` uses the
  function too.
- **`PictureEditor`** shows the pictures and places of a click in the order of the models, also when a later one
  is ready first.
- **`onPicturesFinished()`** no longer carries pictures. It is called after the last `onReady`, once all pictures
  of the click are finished and at least one was made, or when there was nothing to make. It only asks for the
  save, so `finishPictures` in `edit-state.ts` no longer takes a draft. The Edit Card page therefore still saves
  by itself only then, with its one message.
- **On the Edit Card page**, "Update", "Remove flag", "Mark as reviewed" and the save for another example's
  finished pictures include the pictures ready by then. A ready favourite makes "Mark as reviewed" available there
  as well; the pictures that follow are saved when the click is finished, and the card stays reviewed.

### Client: one form for both pages

- **`VocabularyFields.tsx`**, taken out of `VocabularyEditor.tsx`: the fields, examples and pictures of a draft,
  with `draft`, `onChange`, an optional `onPicturesFinished` and the level of its headings. `VocabularyEditor` keeps the
  heading row. Reason: both pages must offer the same fields.
- **`useCardDraft(card, canSave)`**, taken out of `useCardEditor`: the reducer over `edit-state.ts`.
  `useCardEditor` stays the Edit Card page's hook for all four card types and builds on it.
- **`edit-state.ts`** also remembers the card as opened. `hasChanges(state)` is true when the version that can be
  saved is neither that one nor the last saved one. "Update" keeps its own rule, `needsSaving`.
- **`canBeApproved(state)`** in `vocabulary-edit.ts`: the chosen example has a favourite both in the draft and in
  the version that would be saved. The two differ only while the German word is empty.
- **`api.ts`**: `useUpdateCard` and the new `useApproveCard` share their request scope and what they refresh, and
  take the message to show, if any. After a save, the cached card of a page that is not open is removed, not only
  marked outdated. Reason: the Edit Card page would otherwise start editing the old content.

### Client: the page "Cards In Review"

- **Address `/cards-in-review`**, in `App.tsx`; the profile menu links to it.
- **`CardsInReviewPage.tsx`**: title, heading, a spinner named "Loading cards in review", the cards, or the
  heading "No cards in review" (`Empty`). It says so only when an answer has arrived.
- **`useCardsInReview()`** has the key `["cards-in-review"]`, `staleTime: Infinity` and `gcTime: 0`. Reason: a
  refresh behind the learner's back would drop approved cards and changes, while every visit has to load afresh.
- **`ReviewCard.tsx`**: an `article` named by its heading (the word) and the word type, both from the version
  last saved. It has the three buttons and `VocabularyFields` with headings one level lower. It keeps its own
  draft and whether it was approved here. Reason: cards cannot touch each other.
  - An approved card has a border in the success colour and the text "Reviewed" with a tick in place of the
    button. Reason: the state never depends on colour alone.
  - Each picture changes the draft as soon as it is ready. The page passes no `onPicturesFinished`, so nothing is
    saved by itself. "Save card", "Mark as reviewed" and scrolling past include every ready picture and leave out
    those still being made. A picture that becomes ready later, also during or after such a save, is a change that
    is not saved yet, so "Save card" is available again, on an approved card too.
  - The buttons for approving and saving are disabled while either request runs.
  - "Delete card" uses the existing `ConfirmationDialog`. `useDeleteReviewCard` removes the card from the cached
    list, so the others keep their state, and shows "Card deleted".
- **Scrolling past**: `useScrolledPast(ref, onPassed)` watches the article with an `IntersectionObserver`. It
  calls `onPassed` when a card that was in view no longer is. A card in review then approves if it can, else saves
  its changes, else does nothing. A failure is reported and not repeated until the card is passed again. Leaving
  the page disconnects the observer, so it saves nothing.
  - A card already approved on this page is left as it is: no request is sent, and its unsaved changes stay on the
    page until "Save card". Reason: `canBeApproved` stays true for it, so it would ask for approval again and be
    refused with 409.
  - If a request of the card is still running, the action waits for its end. Whether the card is approved, can be
    approved or has changes is checked only then, so a card whose approval ends out of view is left as it is too.

### Client: Edit Card page and progress dialog

- **`CardHeader`** gets an optional `approval` (whether it is available, whether it runs, what it does) and shows
  "Mark as reviewed" before "Update". `VocabularyEditor` passes it only for a card in review. After approving, the
  cached card's readiness is set to `REVIEWED`, which removes the button without touching the draft.
- **`CompletionDialog`**: the footer gets an `AppLink` "Review cards", styled as a button, before "Close".
  Opening the page removes the dialog together with the Cards page.

### External services and test pod

- No new service. `mock-ai` already draws pictures and answers questions about drafts.
- Slow and failing requests are arranged with `page.route`, as in the existing tests.

## Scenario coverage

`approval` is the new `test/tests/card-approval.ui.test.ts`, `approval api` the new
`test/tests/card-approval.api.test.ts`, `editing` is `card-editing.ui.test.ts` and `completion` is
`draft-completion.ui.test.ts`. All but `approval api` are `ui` tests. What a page does not show is read with
`getCard`.

### card-approval

| Scenario | Test |
| --- | --- |
| Opening the page from the profile menu | `approval`: "the profile menu leads to the cards in review" |
| Page title | `approval`: "the page opens by its address and survives a reload" |
| Cards in review are listed with their edit forms | `approval`: "lists the cards in review of all sources, earliest due first" |
| Only cards waiting in review | `approval`: "lists only cards waiting in review" |
| Empty state | `approval`: "says that no cards are in review" |
| Placeholder while the cards load | `approval`: "a placeholder stands in while the cards load" |
| Loading fails | `approval`: "reports that the cards cannot be loaded" |
| Heading, buttons and form of a card | `approval`: "shows a card with its heading, buttons and form" |
| No favourite picture | `approval`: "a card without a favourite picture cannot be approved" |
| A favourite picture makes approval available | `approval`: "a favourite picture makes approval available" |
| Taking the mark away | `approval`: "taking the favourite mark away makes approval unavailable" |
| Only the chosen example counts | `approval`: "only a favourite of the chosen example counts" |
| Cards without a chosen example or without examples | `approval`: "cards without a chosen example cannot be approved" |
| An approved card is reviewed | `approval`: "an approved card is reviewed and keeps its progress" |
| Approving saves the changes | `approval`: "approving saves the changed translation" |
| Changes to several fields are kept until approval | `approval`: "changes are saved only on approval" |
| A reviewed card is highlighted and stays | `approval`: "an approved card stays highlighted until the page is reloaded" |
| Correcting a card after approving it | `approval`: "an approved card can be corrected and stays reviewed" |
| Saving keeps the card in review | `approval`: "Save card saves one card and keeps it in review" |
| Leaving discards the changes | `approval`: "leaving the page discards unsaved changes" |
| A card with a favourite is approved by scrolling on | `approval`: "scrolling past a card with a favourite approves it" |
| A card that cannot be approved is saved by scrolling on | `approval`: "scrolling past a card without a favourite saves it" |
| A new picture is approved with the card | `approval`: "a new picture is saved only with the approval" and "approves a card while another picture is still being made" |
| Deleting the only card | `approval`: "deletes the only card in review" |
| Declining keeps the card | `approval`: "declining the confirmation keeps the card in review" |
| Other cards are not touched | `approval`: "deleting a card leaves the others as they are" |
| Approving fails | `approval`: "a failed approval keeps the card and its changes" |
| Deleting fails | `approval`: "a failed deletion keeps the card" |
| Approving a card from its own page | `approval`: "approves a card on its Edit Card page" |
| Cards that do not wait in review | `approval`: "the Edit Card page offers approval only for cards in review" |
| Approving on a phone-sized screen | `approval`: "approves a card on a phone screen" |
| Reviewing requires permission to create decks | `approval api`: "refuses to list cards in review without permission to create decks" and "refuses to approve a card without permission to create decks" (api: the server's own check) |

More tests cover rules of this design:

- `approval api`: "refuses to approve a card without a favourite picture" (no page sends such a request).
- `approval`: "a card that no longer waits in review is not approved".
- `approval`: "scrolling past an approved card leaves it as it is". Of ten cards the learner approves the first with
  "Mark as reviewed", then changes "Hungarian translation" of the first and of the second, which has no favourite,
  without saving, and scrolls until both are out of view. Once the second card's change is stored, which shows that
  passing cards has been handled, the learner scrolls back. No error notification has appeared, the first card's
  field still shows the change, its "Save card" is available, and the stored card is reviewed with the translation it
  was approved with.
- `approval`: "approves a card while another picture is still being made". GPT Image 2.6 Sunburst and Flare have the
  count 1 and Sunburst is held (`holdPictures`). The learner marks Flare's picture, and "Mark as reviewed" is
  available; after clicking it the card is reviewed with only this picture, as favourite. Once Sunburst is
  released, its picture is shown first and not saved yet; "Save card" saves it, and the card is still reviewed,
  with Sunburst's picture before Flare's favourite.
- `approval`: "a ready favourite counts on the Edit Card page while another picture is being made", arranged the same
  way. After the approval and the release the card is saved by itself with both pictures and stays reviewed.
- `card-images.ui.test.ts`: "Update saves a ready picture while another is being made", also checking the order and
  the favourite mark once both are saved.
- The unit test of `merge_pictures` gets the case "adds a new picture before the stored one the edit names after it".

### card-editing

These scenarios are unchanged, and so are their tests in `editing`, which guard the shared form.

| Scenario | Test |
| --- | --- |
| Card edits stored locally until save | `editing`: "changes are saved only on Update" |
| Leaving without Update discards the changes | `editing`: "leaving without Update discards the changes" |
| Saving keeps the learning progress | `editing`: "saving keeps the learning progress" |
| Saving a simple card keeps the learning progress | `editing`: "saving a simple card keeps the learning progress" |
| The studied card shows the saved content | `editing`: "the studied flashcard shows the saved translation" |
| Leaving a grammar card without Update discards the changes | `editing`: "leaving a grammar card without Update discards the new gap" |

### draft-completion

| Scenario | Test |
| --- | --- |
| The dialog stays until all cards are finished | `completion`: "the dialog cannot be closed until all cards are finished", also checking the link |
| Going on to review the completed cards | `completion`: "goes on to review the completed cards" |
| Many failures on a phone-sized screen | `completion`: "many failures fit a phone screen", also checking the link |

## Risks / Trade-offs

- [Every card in review is on the page with its form and pictures, which may get slow with hundreds of them] → no
  limit now, as the spec asks for all of them; to be measured before anything is optimized.
- [One card with unreadable content fails the whole list] → accepted, as on the Edit Card page; completing a draft
  always stores readable content.
- [A card can also leave the view when another one grows, for example by new pictures] → treated as scrolled past;
  the learner had it in view, and it can be corrected. Telling the two apart is not simple: the browser also moves
  the scroll position by itself when content above grows, so a scroll event does not prove that the learner scrolled.
- [The answer to an approval can get lost] → trying again answers that the card does not wait in review; its
  changes are already saved.

## Open questions

- **What counts as in view**: any part of the card within the window. A card jumped over, such as with the End
  key, was never in view.
- **When a change counts as not saved**: every edit does, also one that restores the old text, as with "Update".
- **An empty German word**: the last version that had one is saved, as with "Update". While nothing else can be
  saved, "Save card" is unavailable. A favourite marked while the word is empty makes approval available once the
  word is filled again.
- **Leaving the Edit Card page before a click is finished**: leaving itself adds no picture, so the card stays as
  last saved (`card-images`). A ready picture the learner had already saved, such as with "Update" or "Mark as
  reviewed", stays saved, as both save the card as shown.
- **The state of the pictures can no longer be read**: those ready by then stay on the page as changes that are
  not saved.
- **"Add example image" while no image model is enabled** changes and saves nothing on the Cards In Review page.
- **A picture that becomes ready after its card was scrolled past**: on a card still in review it is saved with "Save
  card", "Mark as reviewed" or when the card is passed again; on an approved card only with "Save card".
- **Cards due at the same moment**: ordered by identifier.
- **A flagged card**: the page neither shows the flag nor offers to remove it, and approving keeps it.
- **"Remove flag" on the Edit Card page** stays right after "Delete card", so "Mark as reviewed" comes after it.
- **The confirmation closes on "Yes"**, also when deleting then fails; the learner clicks "Delete card" again.
- **A learner without permission**: sees the menu entry, and the page reports "Forbidden", as other pages do.
