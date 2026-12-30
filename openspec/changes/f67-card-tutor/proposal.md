# Proposal

## Why

Backlog item **F67 `card-tutor` (extend)** - Ask AI by voice. A question about a card is often quicker said than
typed, above all on a phone, where the keyboard covers half of the card and Hungarian accents slow typing down.
Speaking lets the learner ask in their own language and stay in the flow of the session.

## What Changes

- The chat about a card offers "Speak" next to "Send". It records the learner's question with the microphone.
- The recording ends by itself when the learner has stopped speaking, after 15 seconds at the latest, or when the
  learner stops it.
- The speech is turned into Hungarian text, which is sent at once as the learner's question and answered like a
  typed one.
- Speech in which nothing was said asks nothing. A microphone that cannot be used and speech that cannot be
  transcribed are reported, and the learner can try again or type.
- Closing the chat ends a recording and asks nothing.
- Every transcription appears in the usage log, and a refusal for billing reasons raises the billing alert.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-tutor`: asking by voice is added; waiting for an answer and the chat on small screens now include the button
  "Speak".

## Impact

- The learner can ask about a card without typing.
- The browser asks the learner for permission to use the microphone the first time.
- Recordings are sent to OpenAI to be transcribed. The product keeps neither the recording nor its text.
- A spoken question takes two AI calls, the transcription and the answer. The transcription is logged without a
  cost, because the product knows no price for it.
- Spoken questions are expected in Hungarian, also for sources whose AI interaction language is English.
