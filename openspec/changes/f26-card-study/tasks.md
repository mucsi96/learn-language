# Tasks

All tests go in `test/tests/study-queue.ui.test.ts`, with the titles from design.md "Scenario
coverage". Each checkbox is done when its tests and the existing suites pass.

## 1. Show the study queue as dots

- [x] 1.1 Return the queue with the next card and show it as coloured dots. Server: `CardState` serializes in lower case, `store::next_card` reads the session's remaining `(id, state)` and the first card's content in one repeatable-read transaction, and the `next-card` answer gains `queue`. Client: `QueuedCard` and `NextCard.queue` in `api.ts`, `learningStates.ts` taken out of `DueCountBadges.tsx`, `StudyQueue.tsx` (group "Due cards", list "Study queue", one filled dot labelled "State: …" per card), and the grid in `StudySession` that puts the dots left of the buttons from 768 px and below them on phones, with the buttons' row keeping its height. The home tile and source switcher count tests stay green. Scenarios: One labelled dot per due card in each state; The dots are shown before and after the answer is revealed; Cards left out of the session or no longer ready have no dot; Each state has its own colour; The dots are in the order of the session; No dots before the session starts; The dots disappear when the last review card is completed; The dots change with the source; Dots are beside the buttons on a tablet or desktop; Dots are below the buttons on a phone.
- [ ] 1.2 Mark the current card's dot in `StudyQueue.tsx`: one and a half times the size, outlined inside its edge, `aria-current="step"`; and give every dot its hover text ("New", "Learning — Current card"). Scenarios: Only the current card's dot is larger and marked; Pointing at a dot names its state.
- [ ] 1.3 Keep the dots while the next card is fetched: `StudySession` holds the last known queue and shows it beside the loading placeholder until the next card arrives. Scenarios: Dots stay in place while the next card is fetched; Dots follow a session studied alone through grading, skipping and continuing; Dots follow a session studied together through both people's turns (once with each person starting); A failed grading leaves the dots unchanged.

## 2. Room for large queues

- [ ] 2.1 Limit the group "Due cards" to 60 px in height, scrolling up and down inside itself and never sideways. Scenarios: Fifty dots stay within a bounded area; More dots than fit are reached by scrolling the area.

## 3. Movement

- [ ] 3.1 Add the `motion` package to `client/` and animate `StudyQueue.tsx`: dots glide to their new places, change colour and size gradually, and fade when their card leaves the session; with reduced motion the list changes at once. The tests of groups 1 and 2 stay green. Scenarios: A graded card's dot glides to the end; Reduced motion changes the dots at once.
