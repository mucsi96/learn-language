# Proposal

## Why

Backlog item **F66 `card-tutor` (new)** - Ask AI about a card while studying. A revealed card shows the answer but
not the reason for it: why "der Zug", why "ab" stands at the end of the sentence. Today the learner has to leave
the session and look elsewhere. Asking a patient teacher who already knows the card, in a language the learner
understands, answers the question on the spot and keeps the session going.

## What Changes

- The "Card actions" menu of a revealed card offers "Ask AI", which opens a chat about that card.
- The learner types a question and gets an explanation. Follow-up questions build on the conversation so far.
- The AI answers in the AI interaction language of the card's source, Hungarian or English, whatever language the
  question is in. German words in its answers stand out.
- The answers come from the primary model of the task Explanation, and every call appears in the usage log.
- A question that cannot be answered stays in the conversation, the learner is told why, and can ask again.
- The conversation is gone once the chat is closed. Asking neither grades nor changes the card.

## Capabilities

### New Capabilities

- `card-tutor`: asking AI about the card being studied: opening the chat, asking and following up, the language and
  content of the answers, how German words stand out, which model answers, and what happens when it fails.

### Modified Capabilities

None.

## Impact

- The learner can clear up a doubt about a card without leaving the study session.
- The AI interaction language, which the learner already chooses per source, takes effect for the first time.
- A learner who has not chosen a primary model for Explanation on the Data Models page must do so first; a new
  product starts without one.
- Every question costs one AI call, and a longer conversation costs more per question.
- Not part of this change: asking by voice (F67).
