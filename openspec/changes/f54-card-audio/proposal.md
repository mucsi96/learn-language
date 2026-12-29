# Proposal

## Why

Backlog item **F54 `card-audio` (new)** - Voices. Hearing a word and its sentence is part of learning
a language, and the product is about to read cards aloud. Voices differ in how natural they sound, in
the languages they speak and in whether they sound male or female, so the learner wants to choose, per
language, which voices will read the cards before the first audio is made.

## What Changes

- The Settings area gets a page "Voices", the first in its navigation. "Settings" in the profile menu
  now opens it.
- The page lists the learner's voices, grouped into German and Hungarian, each with its name, category,
  voice model and gender, and a switch that enables or disables it.
- The learner adds a voice from those their ElevenLabs account offers: language, voice model (Eleven v4
  unless changed), a required gender, Male or Female, and a display name.
- A voice remembered without a gender is kept, but never used until the learner chooses one.
- A voice can be deleted after confirmation.

## Capabilities

### New Capabilities

- `card-audio`: the "Voices" settings page, the voices and voice models offered, adding, enabling,
  disabling and deleting voices, the gender every used voice needs, and who may see and change voices.

### Modified Capabilities

- `app-shell`: "Voices" becomes the first settings page, so "Settings" in the profile menu opens it.

## Impact

- The learner decides which voices read the cards. No audio is made yet, so the choices have no other
  effect for now; making audio for cards (F59, F60) relies on them.
- The page depends on ElevenLabs, which provides the list of voices. When it cannot be reached, only
  this page is affected.
- Not part of this change: listening to voices and Gemini voices (F55), turning off front-side audio
  (F72), matching voices to the speaker of a sentence (F73) and limits on making audio (F76).
