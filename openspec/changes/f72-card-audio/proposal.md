# Proposal

## Why

Backlog item **F72 `card-audio` (extend)** - Turn off front-side audio. The front of a vocabulary or sentence card is
Hungarian, the language the learner already speaks. A learner who only wants to hear German should not have to wait for,
pay for, or set up a voice for Hungarian audio they never listen to.

## What Changes

- The Voices page gets a switch "Front audio", on unless the learner turns it off.
- While it is off, the Hungarian texts on the front of vocabulary and sentence cards need no audio: cards that miss only
  those are not counted, no audio is made for them, and no Hungarian voice is needed.
- Turning it on again makes those texts need audio again.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-audio`: the "Front audio" switch on the Voices page, and which texts of a card need audio while it is off.

## Impact

- Learners who turn front audio off make about half as many audio calls for each vocabulary or sentence card.
- Nothing changes for learners who leave the switch alone. A choice that was stored before is kept.
- Turning the switch off deletes nothing by itself. Front-side audio a card already has is deleted only when other missing
  audio is made for that card, like any audio the card no longer needs. Turning the switch on again then means making it anew.
- A reviewed card that misses only front-side audio is not made ready by turning the switch off. It stays reviewed, like
  every reviewed card that already has all its audio.
- Not part of this change: playing audio while studying, where the front will be silent when front audio is off (F74).
