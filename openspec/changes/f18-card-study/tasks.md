# Tasks

## 1. Flag and unflag while studying

- [ ] 1.1 Flag Card / Remove Flag in the study page's "Card actions" menu: server `PUT /api/card/flag?sourceId=&id=` (`set_flag` in `cards/mod.rs`, `CreateDeck`, body `{"flagged": bool}` with `deny_unknown_fields`, `store::set_flagged` touching only `flagged`; `204`, unknown card `404`), `flagged` on every `StudyCard` from `next-card` (`DueCard` selects `cards::flagged`); client `flagged` on `StudyCard`, `useFlagCard` in `study/api.ts` (writes the new mark into the next-card query data on success), and the menu items "Skip Card", then "Flag Card" or "Remove Flag" in `StudyPage.tsx`; `test/db.ts` `createCard` gains `flagged`. Verify: `cargo clippy`/`cargo test`, and these tests in `test/tests/card-study.ui.test.ts` and `card-study.api.test.ts` pass with every existing test. Scenarios: Flag card menu item visible in context menu; Flag card sets flagged in database; Unflag card via context menu; Flagging keeps the card shown and ungraded; A failed flagging keeps the card unflagged; Flagging requires permission to create decks.

## 2. Edit while studying

- [ ] 2.1 "Edit Card" in the "Card actions" menu, after the flag item, opening `cardPagePath(sourceId, card.id)` with `navigate`. Verify: these tests in `test/tests/card-study.ui.test.ts` pass with every existing test. Scenarios: Edit card menu item visible in context menu; The menu lists its actions in order; Edit card button navigation.

## 3. Remove flag on the Edit Card page

- [ ] 3.1 "Remove flag" on a flagged card's Edit Card page: server `flagged` on every `CardDetails` variant (`store::find` reads it), the edit-applying part of `update` extracted into `save_edit` and reused by `set_flag` for an optional `edit` in its body (same transaction, same `400`/`404` mapping); client `flagged` on the `Editable…Card` types, `useRemoveFlag` in `cards/api.ts` (toasts "Flag removed successfully" or "Failed to remove flag", sets `flagged: false` in the card's query data), `CardHeader` showing an outline "Remove flag" between "Delete card" and "Update" only when flagged, and `removeFlag` in `useCardEditor` and `VocabularyEditor` sending the version "Update" would save when there is one. Verify: `cargo clippy`/`cargo test`, and these tests in `test/tests/card-editing.ui.test.ts` and `card-editing.api.test.ts` pass with every existing test. Scenarios: Remove flag button is visible for flagged card; Remove flag button is not visible for unflagged card; Remove flag unflags card in database; Remove flag also saves the changes made on the page; Removing the flag fails; Removing a flag requires permission to create decks.

## Workflow follow-up

- Archive the change in its own pull request once every checkbox is merged.
