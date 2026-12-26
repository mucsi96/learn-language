# Proposal

## Why

Backlog item **F22 `learning-partners` (new)** - Learning partners: the learner can name study
partners and assign one to a source. The learner sometimes studies a source together with someone
else, for example a child or a friend learning the same textbook. Before the study page can take
turns between them (later items), the learner needs a place to name these study partners and a way
to say which partner studies which source. This is also the first settings page, so it brings the
Settings area that later settings pages join.

## What Changes

- The profile menu gains a "Settings" entry that opens the Settings area: a side navigation of
  settings pages next to the chosen page. For now it holds one page, "Learning Partners"; later
  items add their pages to the navigation in a fixed order.
- The "Learning Partners" page explains what partners are for, lets the learner add a partner by
  name, lists the partners, and deletes one after confirmation. With no partners it shows an empty
  state.
- The "Add Source" and "Edit Source" dialogs gain a "Learning Partner" choice under "Study
  Settings": "None" or one of the learner's partners. The source remembers its partner, and
  choosing "None" removes it. Deleting a partner leaves the sources it studied without a partner.

## Capabilities

### New Capabilities

- `learning-partners`: naming study partners on the "Learning Partners" settings page (empty
  state, add, list, delete with confirmation) and who may read and change them.

### Modified Capabilities

- `app-shell`: the profile menu gains a "Settings" entry, and the app gains the Settings area with
  its side navigation.
- `source-management`: the source dialogs gain a "Learning Partner" choice, and a source remembers
  its learning partner or none.

## Impact

- The learner can record who they study each source with; nothing about studying changes yet.
  Later items use the partner of a source to take turns, record who answered and share the cards
  fairly.
- The product remembers the learner's learning partners by name and, for each source, its partner
  or none.
- Later settings pages (voices, models, known words, source groups, grammar topics, API tokens,
  daily sessions) appear in the same Settings area.
