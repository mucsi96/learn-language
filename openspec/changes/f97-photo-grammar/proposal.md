# Proposal

## Why

Backlog item **F97 `photo-grammar` (new)** - Grammar cards from a phone photo. Grammar lessons are often on paper: in a
course book or on a worksheet. So far the learner has to get such a page into the app as a page image and gets cards only
for the sentences printed on it. The learner should be able to take a photo of the lesson with the phone, and later, at
the computer, get as many fresh practice sentences for the same grammar as they like.

## What Changes

- Image collections that hold grammar cards offer "Capture photo" in the page viewer. The photo waits for the learner for
  24 hours, on all their devices.
- While a photo waits, the page viewer shows it in a banner, "Photo ready for grammar cards", where the learner chooses
  how many cards to create (5 to 30), starts "Create grammar cards" or discards the photo.
- AI works out what the lesson teaches and writes new sentences with gaps for it, with a German hint where a gap could be
  filled in several ways. From there on they are handled like sentences found on a page: the learner chooses a grammar
  topic and creates the cards, which then wait in review.

Deliberate decisions:

- The photo is no page of the source. It is deleted as soon as its sentences are there, or after 24 hours.
- One photo waits per learner and source; a new one takes the place of the one before.
- Only the primary models of Lesson Description and Card Generation are asked, one after the other. The cards remember the
  model of Card Generation for their sentence, as it is the one that wrote it.
- When creating sentences fails, the photo stays, so that the learner can try again without taking it again.
- "Cancel selection" does not remove sentences from a photo, as the photo can't be read a second time.
- While areas are confirmed with another card type, no sentences can be created from the photo. The photo stays, and the
  banner says what to do.

## Capabilities

### New Capabilities

- `photo-grammar`: taking a photo of a grammar lesson, how long and for whom it waits, the banner for creating sentences
  from it or discarding it, what the AI models are asked for, and how the sentences become grammar cards.

### Modified Capabilities

- `image-sources`: the page viewer of an image collection with grammar cards also offers "Capture photo".
- `page-card-extraction`: the choice of the card type is also locked while there are new sentences from a photo; grammar
  cards from a photo can have a hint, and get their page in their own way.

## Impact

- Learners get grammar practice from any printed lesson, without typing and without being limited to its sentences.
- Creating sentences from a photo costs two AI calls, which are in the usage log. Creating the cards costs the same as for
  sentences found on a page.
- The tasks "Lesson Description" and "Card Generation" on the Data Models page take effect.
- Existing cards, sources and page images do not change.
