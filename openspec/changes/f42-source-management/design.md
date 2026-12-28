# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `GET /api/sources` answers each source with `cards`: `total`, `drafts`, `readiness` and `states`. `cards::store::count_by_source`
  counts them in one query grouped by source, with one filtered aggregate per number (`CardCounts`).
- The rules for the other reasons exist too: the column `cards.flagged`, the query predicate `suggested_as_known()` in
  `cards/store.rs`, and the pure function `health::is_unhealthy(readiness, card_type, data)`, which reads the card's content.
- `SourceTable` in `client/src/sources/SourcesPage.tsx` shows "N draft" as plain text under "Attention".
- `cardsPagePath(sourceId, view)` gives the address of each view of the Cards page. `AppLink` is a real link that is followed
  within the app and left to the browser for new tabs.
- `useSources` has `gcTime: 0`, so every visit asks for the list afresh. Hooks that change cards also invalidate `["sources"]`, for a
  change that finishes after the learner is back on the page. `useUpdateCard`, `useRemoveFlag` and `useFlagCard` do not yet, because
  no count depended on them.

## Goals / Non-Goals

**Goals:** each count uses the same rule as the view it links to, and the page still makes one request.

**Non-Goals:** remembering the switch, counting reasons for attention anywhere else, and any change to the Cards page.

## Decisions

### Data model

- **No migration.** The change reads `source_id`, `readiness`, `type`, `data`, `flagged` and the schedule of `cards`, as the `db`
  skill's `schema.sql` defines them. Reason: every count follows from the cards, and a stored count could disagree with them.

### API

`GET /api/sources` (role `ReadDecks`, as now) answers three more numbers in `cards`:

```json
{
  "id": "goethe-a1", "name": "Goethe A1", "languageLevel": "A1",
  "cards": {
    "total": 2, "drafts": 0, "flagged": 2, "suggestedKnown": 0, "unhealthy": 2,
    "readiness": { "ready": 2, "known": 0, "inReview": 0, "reviewed": 0 },
    "states": { "new": 2, "learning": 0, "review": 0, "relearning": 0 }
  }
}
```

- Status codes and errors stay: 200, 401, 403, 500, 503.
- **No "needs attention" field and no filter parameter.** Reason: both follow from the counts the page already has, and the switch
  then works without a request.

### Server

- **Flagged and suggested known** are two more filtered aggregates in `CardCounts`, over `cards::flagged` and
  `suggested_as_known()`. Reason: same query, same rule as the views. Small `auto_type` functions without arguments, like
  `count_past_draft`, compile with the locked Diesel.
- **Unhealthy** is counted in Rust with `health::is_unhealthy`. A store function answers `(source_id, readiness, type, data)` of every
  card that is `not_a_draft()`, in one query for all sources, and the unhealthy ones are counted per source.
  - Reason: the rule stays in one place, so the count and the unhealthy view cannot disagree.
  - Alternative: the rule as SQL over `data`. It would exist twice, or the Cards page would have to change to it as well.
- **`cards::count_by_source(conn)`** in `cards/mod.rs` joins both into `cards::CardCounts`: the store's counts, flattened by Serde,
  and `unhealthy`. The store's struct becomes `StoredCardCounts`. `sources/mod.rs` calls this one function and keeps using
  `Default` (all zeros) for a source without cards. Reason: how a count is obtained is no concern of `sources`.
- A card whose stored readiness or type is unknown fails the request as `Internal`, as it does for the card list. The two `parse`
  calls in `CardSummary::new` move into a helper that both use.

### Client: "Attention"

- **`CardCounts`** in `sources/api.ts` gets `flagged`, `suggestedKnown` and `unhealthy`.
- **`attentionReasons`** in `SourcesPage.tsx`, next to `readinessLabels`, lists each reason once, in the order shown: the count it
  reads, its words and its `CardView`.

  | Count | Words | View |
  | --- | --- | --- |
  | `flagged` | "flagged" | `flagged` |
  | `drafts` | "draft" | `draft` |
  | `suggestedKnown` | "suggested known" | `suggested-known` |
  | `unhealthy` | "unhealthy" | `unhealthy` |

- **`Attention`** shows a list named "Reasons for attention" with one `AppLink` per reason that applies. The text is "2 flagged" and
  the `aria-label` "Goethe A1: 2 flagged cards". It is styled as an outline badge from `DESIGN.md` (32px high) with a visible focus
  ring, and the badges stay on one line, like the other counts. Without any reason it shows "All clear" as text, without a list.
- **`needsAttention(cards)`**, whether any reason applies, decides both "All clear" and the switch. Reason: they cannot disagree.

### Client: "Needs attention only"

- **`components/ui/switch.tsx`** is added with the shadcn CLI (`npx shadcn@latest add switch`), on the Base UI package already
  installed, and labelled with the existing `Label`. Reason: role `switch`, keyboard use and theme come with it.
- **State:** `useState(false)` in `SourcesPage`. Reason: leaving or reloading the page forgets it, which is what the spec asks for.
- **Place:** in the header, in one wrapping group with "Add Source". It is shown only when the list was read and has a source.
- **Filtering:** `SourceList` still gets all sources, so "No sources yet" depends on all of them, and filters them with
  `needsAttention` while the switch is on. With none left it shows the paragraph "No sources need attention." instead of the table.

### Client: fresh counts

- **`useUpdateCard`, `useRemoveFlag` and `useFlagCard` also invalidate `["sources"]`.** Reason: flags and content now decide counts,
  and a change may finish after the learner is back on the Sources page.

### External services and tests

- No external service is involved, and no new mock.
- **New test file** `test/tests/source-attention.ui.test.ts` for everything about attention.
- **Existing tests** in `source-card-counts.ui.test.ts` that compare the whole "Attention" cell change with the step that changes it:
  their cards have no content, so they become unhealthy, and empty cells become "All clear". Where the scenario asks only for the
  draft count, the test looks for that list item, or its absence, instead of the whole cell.
- **No unit tests.** The rules exist and are covered by their own scenarios; the rest is wiring that the page shows.

## Scenario coverage

All are `ui` tests. Tests marked "existing" keep their title.

`test/tests/source-attention.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| Displays flagged and unhealthy card counts | "shows how many cards are flagged and unhealthy" |
| All four reasons in order, with cards counted more than once | "shows all four reasons in order, counting a card under each that applies" |
| Only the source's own cards are counted | "counts only the source's own cards" |
| Attention badge links to prefiltered cards page | "a count opens the cards it counts" |
| Every count opens its own view | "every count opens its own view" |
| Shows all clear when a source needs no attention | "a source without cards is all clear" |
| Cards that need nothing leave a source all clear | "cards that need nothing leave a source all clear" |
| Removing the last flag makes a source all clear | "removing the last flag makes a source all clear" |
| Repairing a card lowers the unhealthy count | "repairing a card lowers the unhealthy count" |
| Marking the suggested cards as known makes a source all clear | "marking the suggested cards as known makes a source all clear" |
| Needs attention only filter hides clear sources | "the switch hides the sources that are all clear" |
| Any reason keeps a source listed | "any reason keeps a source listed" |
| The switch starts off again | "the switch is off after a reload and on the next visit" |
| No switch without sources | "offers no switch without sources" |
| The switch on a phone-sized screen | "the switch fits a phone screen" |
| Needs attention only filter shows a message when nothing matches | "says so when no source needs attention" |
| A source added while the switch is on stays hidden until it needs attention | "a source added while the switch is on stays hidden" |
| Deleting the last source that needs attention | "deleting the last source that needs attention leaves the message" |

Three more tests there cover changes that finish only after the learner is back. Each holds back the saving request with
`page.route`, goes back to the Sources page, sees the old count, lets the request go on and sees the new one:

- "the flagged count follows a flag removed late"
- "the flagged count follows a card flagged late while studying"
- "the unhealthy count follows a card repaired late"

Changed requirements, with existing tests:

| Scenario | File | Test title |
| --- | --- | --- |
| Sources are listed | `sources.ui.test.ts` | "lists every source with its level" (existing) |
| Sources are listed in order of their identifiers | `sources.ui.test.ts` | "lists sources in order of their identifiers" (existing) |
| Columns of the table | `sources.ui.test.ts` | "the Sources table has its columns in order, with the actions last" (existing) |
| Sources table on a phone-sized screen | `sources.ui.test.ts` | "every count of a source can be reached on a phone screen" (existing, also reaches "6 unhealthy") |
| Displays readiness breakdown for sources | `source-card-counts.ui.test.ts` | "shows only the readiness its cards have" (existing) |
| All four kinds of readiness in order | `source-card-counts.ui.test.ts` | "shows all four kinds of readiness in order" (existing) |
| A source without cards has no breakdown | `source-card-counts.ui.test.ts` | "a source without cards shows only 0 cards" (existing, no longer reads "Attention") |

## Risks / Trade-offs

- [Each visit of the Sources page reads the content of every card that is not a draft] → accepted for a personal collection; the
  Cards page does the same for one source. Nothing is optimized before it is measured. If it ever is too slow, the rule can move
  into the query for both pages.
- [The counts come from two statements, and a card may change in between] → the next visit or refresh corrects it.
- [One card with an unknown stored type or readiness fails the whole list] → the product writes only known values, and an error is
  better than a wrong "All clear".
- [Four badges make the table wider] → it scrolls inside itself, as the spec allows.

## Open questions

What the specs leave open, and the simplest choice made:

- **What happens to a row that stops needing attention while the switch is on?** It disappears with the next refresh of the list, as
  the switch says.
- **What if the last source is deleted while the switch is on, and another is added without leaving the page?** The switch comes
  back as it was, on. Only opening or reloading the page turns it off.
- **Does choosing "Sources" in the profile menu while on the page turn the switch off?** No, the page stays open.
- **What do the badges look like?** All the same, without a colour per reason: the words tell them apart.
- **Is the switch shown while the list loads or when it could not be read?** No, because it is not known whether there is a source.
