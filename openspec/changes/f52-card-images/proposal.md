# Proposal

## Why

Backlog item **F52 `card-images` (new)** - Image model settings. A picture helps the learner remember
a word, and the product is about to draw pictures for example sentences. Image models draw in
different styles and every picture costs money, so the learner wants to decide, before the first
picture is drawn, which image models to use and how many pictures each of them makes to choose from.

## What Changes

- The Settings area gets a page "Image Models", between "Data Models" and "Known Words". It lists four
  image models: GPT Image 2.6 Sunburst, 2.6 Flare, 2.5 Sunburst and 2.5 Flare.
- Each model has an image count: how many images it makes per example. Zero switches the model off.
- A changed count is saved as soon as the learner finishes entering it. When saving fails, it goes back
  and the learner is told.
- Every model starts at zero, so nothing is drawn, and nothing is paid for, until the learner decides so.

## Capabilities

### New Capabilities

- `card-images`: the "Image Models" settings page, the image models it offers, the image count of each
  model, and who may see and change the counts.

### Modified Capabilities

None. The settings navigation already reserves the place of "Image Models" (see `app-shell`).

## Impact

- The learner controls which image models are used and how many images, and so costs, each example gets.
- No images are generated yet, so the counts have no other effect for now. Illustrating examples (F53)
  and creating cards with images rely on them.
- Limits on how many images are generated per minute, at once or per day are not part of this change (F71).
- Cards, sources, study and the choice of chat models are not affected.
