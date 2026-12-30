# Proposal

## Why

Backlog item **F73 `card-audio` (extend)** - Speaker gender for example sentences. A sentence such as "Ich bin Mutter."
read aloud by a male voice sounds wrong and distracts from what the learner is meant to hear. When a sentence makes clear
whether a man or a woman is speaking, its audio should use a fitting voice.

## What Changes

- Completing a draft also determines, for each of its German sentences, whether the speaker is clearly male or female, and
  notes it. Sentences that leave it open, such as "Meine Mutter kommt.", get no note.
- Audio for a sentence with a noted speaker, and for its Hungarian translation, is made with an enabled voice of that gender.
  Single words, and sentences without a noted speaker, keep taking turns among all voices.
- When no enabled voice of that gender exists for the language, that card fails with a reason that says so, instead of being
  read by the wrong voice. The other cards are still finished.
- Changing the German sentence of a vocabulary card's example drops its noted speaker, as it already does for sentence and
  grammar cards.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: which voice reads a sentence with a noted speaker, and what happens when there is none.
- `draft-completion`: the speaker of each sentence is determined while completing, with its step in the progress dialog, its
  failures and its calls in the usage log.
- `card-editing`: a vocabulary card's examples keep or drop their noted speaker like other sentences.
- `card-management`, `provider-billing-alerts`, `ai-usage-tracking`, `ebook-dictionary`: only scenarios that complete drafts
  with sentences, which now also need a model for Classification. Their rules stay the same.

## Impact

- Completing a draft makes one more Classification request for each of its sentences, so it costs a little more and takes a
  little longer.
- Completing sentence and grammar drafts now needs an enabled primary model for Classification. Without one these drafts
  cannot be completed, as is already the case for vocabulary drafts.
- Learners need an enabled male and an enabled female voice for each language to have every sentence with a known speaker read.
- Cards completed before this change have no noted speaker and are read as before. Audio that exists is never made again.
- Not part of this change: showing or choosing a sentence's speaker, playing audio while studying (F74) and choosing a card's
  voice (F75).
