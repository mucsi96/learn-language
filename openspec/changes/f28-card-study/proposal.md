# Proposal

## Why

Backlog item **F28 `card-study` (extend)** - Study layout on every screen size. Learners study on a
phone on the bus, on a tablet held either way and at a desk. Whatever the screen, they should see
the card, its picture and the grading buttons together, always in the same place, without scrolling
the page to answer and without the device's clock or home bar covering a control.

## What Changes

- The study page fills the screen exactly: the header stays at the top, the grading controls at the
  bottom, and the flashcard takes all the room in between. The page itself never scrolls while a
  card is studied.
- Everything stays clear of the areas a device keeps for itself, such as the status bar, a camera
  cutout or the home bar.
- A card with more text than fits scrolls inside itself, and the next card starts at its top.
- Pictures of vocabulary and sentence cards fill the left part of the card on tablets and desktops
  and the top of the card on phones, where they never shrink to an unreadable strip.
- The grading buttons, the "Card actions" menu and the study queue dots have fixed places lined up
  with the card, with buttons large enough to tap.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: the study page's layout is defined for phones, tablets in both orientations and
  desktops, for all four card types: the size of the flashcard, the place of its pictures and texts,
  scrolling of long cards, and the place of the grading controls.

## Impact

- Learners can reveal and grade every card with the controls always in view and in the same place,
  on any device.
- Only the layout changes. What the cards show, the session, grading and scheduling stay as they
  are, and the product remembers nothing new.
