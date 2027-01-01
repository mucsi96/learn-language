# Proposal

## Why

Backlog item **F109 `page-card-extraction` (extend)** - Cards from page images. An image collection keeps photographed
textbook pages, worksheets and screenshots, but so far the learner can only look at them. The words and exercises on
them are as worth learning as those in a PDF. The learner should be able to select areas on these pictures and create
cards from them, as on the pages of a PDF.

## What Changes

- The pages of an image collection for vocabulary, speech or grammar cards offer selecting. With several card types the
  learner chooses the "Card type" first.
- AI finds the words or sentences in the selected parts of the pictures. Areas selected on several page images are
  handled together. Every accepted kind of picture works, and a photo taken sideways is read upright.
- "Create N Cards" creates the cards, with the same steps as for a PDF.
- Areas that became cards are remembered for their page image and outlined on later visits. Deleting the image forgets
  them.

Deliberate decisions:

- Page images follow the rules for the pages of a PDF. The specs name only what differs.
- A picture has no text to highlight, so what was found shows only in the number of cards to create. A word that has a
  card or could not be translated is simply not counted. A possible duplicate can be left out in the review before
  creating.
- Nobody can tell on which of several page images a word was found, so cards of one request are from the page of its
  first area. Confirming page by page gives each card its own page.
- Words found in areas of two page images together stay when one of the images is deleted.
- A page that is still empty shows the buttons for confirming and creating like every other page, so that the learner
  can add a picture in the middle of selecting.
- An area belongs to its picture and not to the page number, so a better photo of the same page starts without areas.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: selecting, finding and creating cards are also offered on page images, with what differs from
  a PDF: what the models get, what shows what was found, the page of a card, and areas that go with a deleted image.
- `image-sources`: the page viewer of an image collection shows "Card type" when the source has several card types, and
  areas on the picture.

## Impact

- Learners can turn a photographed page or a screenshot into cards without copying anything by hand.
- PDF sources and the cards made from them do not change.
- Costs arise as for a PDF: one request per enabled Extraction model for each confirmed selection, and the usual ones for
  translating and completing cards.
- Seeing the found words of flowing text one by one follows with F96, and grammar cards from a phone photo with F97.
