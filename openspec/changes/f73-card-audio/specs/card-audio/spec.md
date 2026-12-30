## ADDED Requirements

### Requirement: Voice for a sentence with a known speaker

When a speaker gender is noted for a sentence (see `draft-completion`), its German text and its Hungarian
translation SHALL each be read by a voice of that gender, among the voices that may be used for the
language. This applies to the chosen example of a vocabulary card and to the sentence of a sentence or
grammar card. A vocabulary card's word and its translation SHALL NOT follow the speaker, nor does a
sentence without a noted speaker.

#### Scenario: Only the sentences of a vocabulary card follow the speaker

- **GIVEN** a signed-in learner with four enabled voices, added in this order: for German Test Voice DE of the model Eleven v3, male, and Test Voice HU of the model Eleven v4, female, and for Hungarian the same two voices with the same models and genders
- **AND** only the reviewed vocabulary card hinted-audio for "Mutter" (Hungarian "anya") without audio, with the chosen example "Ich bin Mutter." (Hungarian "Anya vagyok."), noted to be read aloud by a female speaker
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** hinted-audio has exactly four audios: "Mutter" and "anya" by Test Voice DE with Eleven v3, and "Ich bin Mutter." and "Anya vagyok." by Test Voice HU with Eleven v4

#### Scenario: Sentence and grammar cards follow the speaker

- **GIVEN** a signed-in learner with four enabled voices, added in this order: for German Test Voice DE of the model Eleven v3, male, and Test Voice HU of the model Eleven v4, female, and for Hungarian the same two voices with the same models and genders
- **AND** in turn only the reviewed sentence card or only the reviewed grammar card hinted-audio, without audio, for "Ich bin Mutter." (Hungarian "Anya vagyok."), noted to be read aloud by a female speaker
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** the sentence card has exactly two audios, "Ich bin Mutter." and "Anya vagyok.", and the grammar card exactly one, "Ich bin Mutter.", all by Test Voice HU with Eleven v4

#### Scenario: The speaker of another example does not matter

- **GIVEN** a signed-in learner with two enabled German voices of the model Eleven v3, added in this order: "German Voice A" (Test Voice DE), male, and "German Voice B" (Multilingual Voice), female
- **AND** only the reviewed vocabulary card sein for "sein" without translations and audio, with the examples "Ich bin Mutter.", noted to be read aloud by a female speaker, and the chosen "Ich bin müde." without a noted speaker
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** sein has exactly two audios, "sein" and "Ich bin müde.", both by "German Voice A"

#### Scenario: Audio the sentence already has is kept

- **GIVEN** a signed-in learner with two enabled voices of the model Eleven v3, the male German voice Test Voice DE and the female Hungarian voice Test Voice HU, and only the reviewed sentence card mutter for "Ich bin Mutter." (Hungarian "Anya vagyok."), noted to be read aloud by a female speaker, with audio for "Ich bin Mutter." by Test Voice DE
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** mutter still has the same audio for "Ich bin Mutter." by Test Voice DE, has new audio for "Anya vagyok." by Test Voice HU, and is ready to study

### Requirement: Voices of the speaker's gender take turns

For a sentence with a noted speaker only the voices of that gender SHALL take turns, in the order of the
Voices page: the first card of the progress dialog is read by the first of them, the second card by the
second, and after the last the first follows again. Every card takes a turn, also one without a noted
speaker or with a speaker of the other gender.

#### Scenario: Turns among the voices of a gender

- **GIVEN** a signed-in learner with three enabled German voices of the model Eleven v3, added in this order: "Voice A" (Test Voice DE), male, "Voice B" (Multilingual Voice), female, and "Voice C" (Label Voice), female
- **AND** five reviewed sentence cards without translations and audio, due 5, 4, 3, 2 and 1 days ago in this order: "Ich bin Mutter." and "Ich bin Schwester.", both noted to be read aloud by a female speaker, "Guten Morgen!" without a noted speaker, "Ich bin Vater.", noted to be read aloud by a male speaker, and "Ich bin Tante.", noted to be read aloud by a female speaker
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 5 cards" and all cards are finished
- **THEN** "Ich bin Mutter." was read by "Voice B", "Ich bin Schwester." by "Voice C", "Guten Morgen!" by "Voice C", "Ich bin Vater." by "Voice A" and "Ich bin Tante." by "Voice B"

### Requirement: No voice of the speaker's gender

When a sentence with a noted speaker misses audio and its language has voices that may be used, but none
of that gender, the card SHALL fail as a whole (see "Cards whose audio cannot be made") before any of
its texts is read. The reason SHALL read "No enabled female voice configured for language: de", with
"male" for a male speaker and "hu" for Hungarian; the German sentence is named first when both languages
lack one. Another voice SHALL NOT step in. The other cards are still finished.

#### Scenario: The matching voice is disabled

- **GIVEN** a signed-in learner with two German voices of the model Eleven v3, Test Voice DE, male and enabled, and Test Voice HU, female and disabled, no remembered AI calls, and only the reviewed grammar card missing-voice for "Ich bin Mutter." (Hungarian "Anya vagyok.") without audio, noted to be read aloud by a female speaker
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Failed to generate audio for 1 card." is shown, and no message beginning with "Batch audio creation failed"
- **AND** the hint of its mark reads "Ich bin Mutter.: Error - No enabled female voice configured for language: de"
- **AND** missing-voice is still reviewed and has no audio, and the product remembers no AI call
- **WHEN** the learner clicks "Close", enables Test Voice HU on the Voices page, opens the Cards In Review page again and clicks "Generate audio for 1 cards"
- **THEN** missing-voice has audio for "Ich bin Mutter." by Test Voice HU and is ready to study

#### Scenario: Only the Hungarian voice is missing

- **GIVEN** a signed-in learner with two enabled voices of the model Eleven v3, the male German voice Test Voice DE and the female Hungarian voice Test Voice HU, no remembered AI calls, and two reviewed vocabulary cards: vater-apa for "Vater" (Hungarian "apa"), due 2 days ago, with the chosen example "Ich bin Vater." (Hungarian "Apa vagyok."), noted to be read aloud by a male speaker, and with audio only for "Vater", and haus-haz for "Haus" (Hungarian "ház"), due yesterday, without examples and audio
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the messages "Audio generated successfully for 1 card!" and "Failed to generate audio for 1 card." are shown
- **AND** the hint of the failed card reads "Vater: Error - No enabled male voice configured for language: hu"
- **AND** vater-apa is still reviewed and has only its audio for "Vater", and haus-haz is ready with audio for "Haus" and "ház"
- **AND** the product remembers exactly two AI calls

#### Scenario: Both languages lack a voice of the gender

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian and no others, and only the reviewed sentence card mutter for "Ich bin Mutter." (Hungarian "Anya vagyok.") without audio, noted to be read aloud by a female speaker
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the hint of its mark reads "Ich bin Mutter.: Error - No enabled female voice configured for language: de"

#### Scenario: A Hungarian voice of the gender is not needed while front audio is off

- **GIVEN** a signed-in learner who has turned front audio off, with two enabled voices of the model Eleven v3, the female German voice Test Voice DE and the male Hungarian voice Test Voice HU, and only the reviewed sentence card mutter for "Ich bin Mutter." (Hungarian "Anya vagyok.") without audio, noted to be read aloud by a female speaker
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** mutter has audio for exactly "Ich bin Mutter.", by Test Voice DE, and is ready to study

## MODIFIED Requirements

### Requirement: Voice that reads a card

Each text SHALL be read by a voice for its language that is enabled and has a gender (see "A voice
without a gender is never used"), with that voice's model. All texts of a card that are made for one
language SHALL be read by the same voice, except sentences with a known speaker (see "Voice for a sentence
with a known speaker"); which one follows from "Voices take turns". Audio the card
already has for its texts SHALL be kept, whichever voice made it.

#### Scenario: Disabled voices and voices without a gender are passed over

- **GIVEN** a signed-in learner with four German voices added in this order: "Voice A", disabled and male, "Voice B", enabled without a gender, "Voice C", enabled and female, and "Voice D", enabled and male, and with the enabled male Hungarian voice "Voice E"
- **AND** three reviewed vocabulary cards without examples and audio: haus-haz for "Haus" (Hungarian "ház"), due 3 days ago, hund-kutya for "Hund" (Hungarian "kutya"), due 2 days ago, and maus-eger for "Maus" (Hungarian "egér"), due yesterday
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 3 cards" and all cards are finished
- **THEN** "Haus" and "Maus" were read by "Voice C", "Hund" by "Voice D" and "ház", "kutya" and "egér" by "Voice E", each with its own model

#### Scenario: One voice per language within a card

- **GIVEN** a signed-in learner with the enabled male voices, all of the model Eleven v3, "German Voice A" (Test Voice DE) and "German Voice B" (Multilingual Voice) for German, added in this order, and "Hungarian Voice" (Test Voice HU) for Hungarian, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** verstehen-erteni has exactly two German audios, "verstehen" and "Ich verstehe Deutsch.", both by "German Voice A"

#### Scenario: Audio by another voice is kept

- **GIVEN** a signed-in learner with the enabled male German voices "German Voice A" and "German Voice B" of the model Eleven v3, added in this order, and only the reviewed vocabulary card haus for "Haus" without translations, with the chosen example "Das Haus ist groß." and with audio for "Haus" by "German Voice B"
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** haus still has the same audio for "Haus" by "German Voice B", and new audio for "Das Haus ist groß." by "German Voice A"
