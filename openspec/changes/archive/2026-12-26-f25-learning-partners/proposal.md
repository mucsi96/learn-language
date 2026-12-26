# Proposal

## Why

Backlog item **F25 `learning-partners` (extend)** - Harder cards for whoever needs them: each card
goes to the person who finds it harder. Since F24 a session with a partner is split evenly, but who
gets which card depends only on when the cards are due. A card one person knows well can land with
that person while the other, who keeps getting it wrong, never sees it. The time two people spend
studying together is worth most when each of them practises the cards they struggle with, the
hardest ones first.

## What Changes

- When a session studied together starts, the product works out how hard each of its cards is for
  the learner and for the partner: from the grade of the person's first answer on the latest day
  they graded the card, and the time since. A card a person never graded counts as hard for them.
- Each card goes to the person who finds it harder compared with the other. The even split stays the
  first rule: when most cards are harder for the same person, each still gets half.
- Each person starts with the cards that are hardest for them compared with the other person.
- When the cards are equally hard for both, as new cards usually are, the learner gets the earlier
  due half, earliest first, and the partner the later due half, latest first. A session studied
  together therefore no longer always opens with the earliest due card.
- Which cards a session takes does not change: the limits still take the earliest due cards, however
  hard they are.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `learning-partners`: how hard a card is for a person, who gets which card of a session studied
  together, and the order of each person's cards.
- `card-study`: the order of a session by due time applies to sessions studied alone; one studied
  together follows `learning-partners`.

## Impact

- Both people spend their turns on the cards they need most, and see those first.
- The random starter, the alternating turns, the even split, the card limits and the handing over of
  a newly learned card stay as they are.
- Studying alone is unchanged.
- The gradings already remembered are used from the first session on; the learner enters nothing.
