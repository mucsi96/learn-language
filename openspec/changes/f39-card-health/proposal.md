# Proposal

## Why

Backlog item **F39 `card-health` (new)** - Find incomplete cards. A card can be in use although a
piece of it is missing: a noun without its gender, a word without its Hungarian translation, a
sentence without its English one. The learner only notices when the card comes up while studying, and
has no way to look for such cards in a source that holds hundreds of them.

## What Changes

- The Cards page of a source gets an unhealthy view with its own address, next to the default view
  and the draft view. It lists only the source's incomplete cards.
- What makes a card incomplete depends on its type:
  - vocabulary: the Hungarian, English or Swiss German translation, the word type, or the gender of
    a noun is missing;
  - sentence: the German sentence or its Hungarian or English translation is missing;
  - grammar: the Hungarian translation is missing;
  - simple: the front or the back is missing.
- Only cards that are ready, reviewed or known are listed. Drafts and cards waiting in review are
  still being prepared, so gaps in them are expected.
- A card leaves the view once its missing information is filled in, and appears in it when
  information is removed.
- The filters, sorting, selection and actions of the Cards page work in the unhealthy view too.

## Capabilities

### New Capabilities

- `card-health`: which cards count as incomplete, per card type, and the unhealthy view of the Cards
  page that lists them.

### Modified Capabilities

- `card-management`: the Cards page has a third view besides the default and the draft view. The
  rows of the table, "Select all", the starting choice of the "Readiness" filter and the clearing of
  the selection take it into account.

## Impact

- Learners find and repair incomplete cards before they get in the way of studying.
- Studying is not affected: incomplete cards stay in study sessions and are not changed by the app.
- Nothing new has to be remembered: whether a card is incomplete follows from its content.
- The view is reached by its address. Switching to it from the Cards page (F40) and the number of
  incomplete cards on the Sources page (F42) are not part of this change.
