# Proposal

## Why

Backlog item **F93 `page-card-extraction` (extend)** - Grammar cards from a page. Textbooks are full of exercises with
blanks to fill in. Until now the learner can only practise them as flashcards by writing the cards outside the app and
importing them. The learner should be able to select an exercise on a page, say which grammar topic it practises, and get
a card with gaps for every sentence in it.

## What Changes

- Pages of a PDF source with the card type Grammar offer selecting. When the source has several card types, "Grammar"
  can be chosen as "Card type" besides "Vocabulary" and "Speech".
- With Grammar, AI finds the complete German sentences in the selected areas and fills in their printed blanks. The
  words filled in become the gaps of the card.
- Before creating the cards, the learner chooses one of their grammar topics. Without any topic, the learner is led to
  the "Grammar Topics" page.
- "Create N Cards" makes a grammar card of each new sentence, with the chosen topic and its Hungarian translation. The
  cards wait in review.

Deliberate decisions:

- Found sentences with gaps follow the rules for found sentences. The specs name only what differs.
- The gaps count for whether a sentence already has a card: the same sentence with another gap is another exercise.
- A sentence without blanks is found too, without gaps. The learner adds them when reviewing the card, which cannot be
  approved without one.
- One topic is chosen for all cards created together, and it is asked for each time, so that no card gets the topic of
  an earlier exercise by mistake.
- As with sentences for listening and speaking, no duplicates are looked for before creating.
- A printed line with a blank in it is not highlighted, as its text differs from the filled-in sentence. Its sentence is
  still counted and gets a card.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-card-extraction`: besides words and sentences, sentences with gaps can be found on a page and made into grammar
  cards with a grammar topic; "Grammar" becomes available as card type.

## Impact

- Learners can turn the exercises of their textbook into grammar cards, ordered by topic.
- Word cards, sentence cards and existing grammar cards do not change, nor does the list of grammar topics.
- Each confirmed selection costs one request per enabled Extraction model. Each card costs one translation and one
  question about the speaker per enabled model of these tasks, and no pictures.
- Page images as sources follow with F95, and grammar cards from a phone photo with F97.
