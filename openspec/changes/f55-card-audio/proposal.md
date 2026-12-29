# Proposal

## Why

Backlog item **F55 `card-audio` (extend)** - Preview voices, including Gemini voices. The learner can
choose voices, but only by name: nothing tells them how a voice sounds before it reads hundreds of
cards. Hearing each voice read their own cards makes the choice an informed one, and Google's Gemini
voices give them more to choose from.

## What Changes

- The voices offered for adding also include Google's 30 Gemini voices. Each speaks German and
  Hungarian and is read by its own voice model, Gemini 3.1 Flash TTS.
- The Voices page gets a "Preview" with up to ten of the learner's vocabulary cards, the most recently
  reviewed first, and buttons to move between them and to load them again.
- Each voice in the lists gets a button "Preview voice": it reads the shown card's word and chosen
  example in the voice's language. It is disabled when the card has no text in that language.
- Without a usable card, the preview explains why it is empty.
- The audio calls made for previews appear in the usage log with their cost.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: Gemini voices and their voice model, the preview with its cards, and hearing a voice.
- `ai-usage-tracking`: how an audio call is logged and what it costs.

## Impact

- The learner can compare voices, also disabled ones, before using them for cards. Previews never
  change a card.
- Previewing makes paid calls to ElevenLabs or Google. A text is made only once per voice while the
  page stays open.
- This is the first audio the product makes; making audio for cards (F59, F60) follows the same rules
  for spoken text, silence and cost.
- Not part of this change: audio on cards (F59, F60), turning off front-side audio (F72), limits on
  making audio (F76) and billing alerts (F62, F78).
