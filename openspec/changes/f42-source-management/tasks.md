# Tasks

Tests have the titles and files from design.md "Scenario coverage". Each checkbox is done when its tests and the existing suites
pass.

## 1. Reasons for attention in the Sources table

- [x] 1.1 Show the flagged, draft and suggested known counts as links to their views. Server: `flagged` and `suggested_known` as filtered aggregates in `CardCounts`. Client: both in `CardCounts`, `attentionReasons` and the list "Reasons for attention" with `AppLink` badges in place of the draft text, and `["sources"]` invalidated by `useRemoveFlag` and `useFlagCard`. Also the tests "the flagged count follows a flag removed late" and "the flagged count follows a card flagged late while studying". Scenarios: Attention badge links to prefiltered cards page; and, by their existing tests: Sources are listed; Sources are listed in order of their identifiers; Columns of the table; Displays readiness breakdown for sources; All four kinds of readiness in order.
- [ ] 1.2 Show the unhealthy count as the fourth link. Server: `cards::count_by_source` with `cards::CardCounts`, which adds `unhealthy`, counted with `health::is_unhealthy`, to the store's `StoredCardCounts`. Client: `unhealthy` in `CardCounts` and `attentionReasons`, and `["sources"]` invalidated by `useUpdateCard`. Also the test "the unhealthy count follows a card repaired late", and the existing tests whose cards become unhealthy. Scenarios: Displays flagged and unhealthy card counts; All four reasons in order, with cards counted more than once; Only the source's own cards are counted; Every count opens its own view; Repairing a card lowers the unhealthy count; Sources table on a phone-sized screen.
- [ ] 1.3 Show "All clear" for a source without any reason. Client: `needsAttention` and the text in `Attention`; the existing tests that expect an empty cell follow. Scenarios: Shows all clear when a source needs no attention; Cards that need nothing leave a source all clear; Removing the last flag makes a source all clear; Marking the suggested cards as known makes a source all clear; A source without cards has no breakdown.

## 2. Needs attention only

- [ ] 2.1 Add the switch "Needs attention only" with its message. Client: `components/ui/switch.tsx` from shadcn, the switch next to "Add Source" when there is a source, the filter with `needsAttention`, and "No sources need attention." when none is left. Scenarios: Needs attention only filter hides clear sources; Any reason keeps a source listed; The switch starts off again; No switch without sources; The switch on a phone-sized screen; Needs attention only filter shows a message when nothing matches; A source added while the switch is on stays hidden until it needs attention; Deleting the last source that needs attention.
