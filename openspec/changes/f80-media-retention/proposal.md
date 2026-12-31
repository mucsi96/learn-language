# Proposal

## Why

Backlog item **F80 `media-retention` (new)** - Remove unused audio and pictures. Several pictures are made for an
example so that the learner can choose a favourite, and only favourites are shown while studying. Pictures that were
not chosen, pictures of known cards, which are no longer studied, and audio and pictures of deleted cards serve no
one, yet they pile up with every card made. The product should tidy them away by itself, without ever touching what a
learner still studies or still has to choose from.

## What Changes

- Each time the service starts, it removes the audio and pictures that no card refers to.
- Reviewed and ready cards keep only their favourite pictures; the others are taken off the card and deleted.
- Known cards lose all their pictures, favourites included.
- Cards in review and drafts keep all their pictures.
- When there are no cards at all, nothing is deleted, so that starting with missing data never wipes the media.
- Uploaded documents are not part of this change. The product has none yet; backlog item F108 adds them.

## Capabilities

### New Capabilities

- `media-retention`: which audio and pictures the product keeps, which it removes for good, and when.

### Modified Capabilities

None.

## Impact

- The space taken by audio and pictures follows the cards in use instead of growing without end.
- Removal is for good. A known card moved back to draft after a start has no pictures; completing it makes new ones.
- Pictures that were made but not saved with a card do not outlive a start of the service, even if the learner still
  has them on an open page.
- A learner who takes the favourite mark off a picture of a ready or reviewed card loses that picture at the next start.
- Studying looks the same, because it shows favourite pictures only. The Edit Card page of a reviewed, ready or
  known card shows fewer pictures after a start.
- The usage log and the daily limits are not affected.
