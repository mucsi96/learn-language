# Proposal

## Why

Backlog item **F53 `card-images` (extend)** - Illustrate examples. A picture of what a sentence says
helps the learner remember it without translating. The learner has chosen which image models to use,
but cards still show only pictures they already had. Now the learner can have pictures made for an
example, compare what the models drew, and pick the ones worth studying with.

## What Changes

- On the Edit Card page, every example of a vocabulary card and the sentence of a sentence card get a
  button that makes new pictures with every enabled image model, as many as its image count says.
- The task's primary Image Description model first thinks up a different scene for each picture.
- Placeholders show which pictures are on their way. When they are ready, the card is saved by itself.
- Each picture shows the name of the model that made it.
- Each picture can be marked as a favourite, or unmarked. "Update" saves the marks. Study cards show
  the favourites, as they already do.
- When pictures cannot be made, the learner is told why and keeps those that were made.
- The calls appear on the Model Usage page with their cost, worked out from the providers' prices.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-images`: making pictures for an example, the scenes they show, saving them, the model name on a
  picture, favourites, failures, and who may make pictures.
- `card-editing`: "Update" also saves favourite marks, and a card is also saved after pictures are made.
- `ai-usage-tracking`: which calls are logged, the tokens of image calls, and the prices and costs of
  chat and image calls.

## Impact

- Making pictures costs money: one chat call per click and one image call per picture. Nothing is made
  until the learner enables an image model and chooses a primary model for Image Description.
- Reviewing new cards (F57) and creating cards with pictures rely on this. The prices of the chat
  models also serve every later item that asks them.
- Not part of this change: describing the wanted picture in the learner's own words (F70), limits on
  how many pictures are made (F71), billing alerts (F62) and removing unused pictures (F80).
- Grammar and simple cards have no pictures and are not affected.
