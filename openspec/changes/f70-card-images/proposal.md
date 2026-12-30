# Proposal

## Why

Backlog item **F70 `card-images` (extend)** - Images with extra context. Pictures made from the German sentence alone
do not always help: a short or abstract sentence can be shown in many ways, and the learner often has a certain
situation in mind. Now the learner can say in their own words what the pictures should show, and gets pictures of that.

## What Changes

- Beside the button that makes pictures for an example, a second button, "Add image with context", opens a dialog where
  the learner describes what the pictures should show. "Generate" makes them, "Cancel" makes none.
- The pictures then show what the learner described instead of the German sentence. Everything else, such as how many are
  made, how they are saved and what happens on failure, is the same as without a description.
- The scenes of one request are planned together and have to be truly different situations that keep every detail of what
  they illustrate. Each is drawn exactly once.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-images`: the button and dialog for making pictures from the learner's own description, its limit, and how the
  scenes of one request differ.
- `card-approval`: pictures made this way while reviewing are saved with the card, like other new pictures.

## Impact

- Learners get fitting pictures for sentences that are hard to illustrate, with fewer paid attempts. A request costs the
  same as one without a description: one chat call and one image call per picture.
- The description is sent to the provider of the primary Image Description model. It is not kept with the card.
- Completing drafts makes pictures from the sentence as before, now also with the clearer rule for different scenes.
- Not part of this change: limits on how many pictures are made (F71).
