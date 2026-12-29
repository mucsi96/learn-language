# Spec Delta

## MODIFIED Requirements

### Requirement: Previews that fail

When any text of a preview cannot be made, the app SHALL show its error notification (see `app-shell`)
with the reason "Audio generation failed" or, if a text was refused for billing reasons, the billing message
(see `provider-billing-alerts`), nothing SHALL be heard, and "Preview voice" SHALL be available again. A voice whose model is not offered fails in this way without asking any provider.

#### Scenario: The provider refuses

- **GIVEN** a signed-in learner with one German voice on the Voices page, in turn Test Voice DE of the model Eleven v4 and the Gemini voice Kore, and only the vocabulary card haus-haz for "Haus" with the chosen example "Das Haus ist groß."
- **WHEN** the learner clicks "Preview voice", and the voice's provider reads "Haus" but refuses to read "Das Haus ist groß."
- **THEN** exactly one notification shows "An error occurred." followed by "Audio generation failed"
- **AND** nothing is heard, and "Preview voice" is available
- **WHEN** the learner clicks "Preview voice" again and the provider reads the sentence
- **THEN** "Haus" and "Das Haus ist groß." are heard

#### Scenario: A model that is not offered

- **GIVEN** a signed-in learner with the German voice "Voice D" of the model "eleven_v1", which is not offered, only the vocabulary card haus-haz for "Haus", and no remembered AI calls
- **WHEN** the learner opens the Voices page and clicks "Preview voice"
- **THEN** a notification shows "An error occurred." followed by "Audio generation failed"
- **AND** the product remembers no AI call

#### Scenario: A preview is refused for billing reasons

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v3 on the Voices page, and only the vocabulary card haus-haz for "Haus"
- **WHEN** the learner clicks "Preview voice", and ElevenLabs refuses with "This request exceeds your quota of characters."
- **THEN** exactly one notification shows "An error occurred." followed by "ElevenLabs reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** the alert "ElevenLabs billing needs attention" is shown, and "Preview voice" is available

### Requirement: Cards whose audio cannot be made

When a text of a card cannot be read or the card cannot be saved, the card SHALL fail as a whole: it keeps
exactly the audio and the readiness it had. The other cards are still finished. The hint of its mark SHALL
read "<name>: Error - <reason>": "Audio generation failed" for a text that cannot be read, or the billing
message (see `provider-billing-alerts`) if refused for billing reasons, "The card no longer exists" for a
card deleted meanwhile, and otherwise that of the failure.

#### Scenario: One card fails and is tried again

- **GIVEN** a signed-in learner with enabled male ElevenLabs voices for German and Hungarian, and two reviewed vocabulary cards without examples and audio: haus-haz for "Haus" (Hungarian "ház") and hund-kutya for "Hund" (Hungarian "kutya")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", and ElevenLabs refuses to read "kutya"
- **THEN** the messages "Audio generated successfully for 1 card!" and "Failed to generate audio for 1 card." are shown
- **AND** the dialog shows "1 / 2", "Haus" completed and "Hund" failed, with the hint "Hund: Error - Audio generation failed"
- **AND** haus-haz is ready, and hund-kutya is still reviewed and has no audio
- **WHEN** the learner clicks "Close"
- **THEN** the button "Generate audio for 1 cards" is shown
- **WHEN** the learner clicks it and ElevenLabs reads both texts
- **THEN** hund-kutya has audio for "Hund" and "kutya" and is ready, and no button to generate audio is shown once the dialog is closed

#### Scenario: A failed card keeps the audio it had

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and only the reviewed vocabulary card haus for "Haus" without translations, with the examples "Wir kaufen ein Haus." and "Das Haus ist groß.", the second chosen, and with audio for "Haus" and "Wir kaufen ein Haus."
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and ElevenLabs refuses to read "Das Haus ist groß."
- **THEN** the message "Failed to generate audio for 1 card." is shown, and no message beginning with "Audio generated successfully"
- **AND** haus is still reviewed and still has its playable audio for "Haus" and "Wir kaufen ein Haus."

#### Scenario: Cards that fail outside the voices

- **GIVEN** a signed-in learner on the Cards In Review page with the enabled male German voice Test Voice DE of the model Eleven v3, and two reviewed vocabulary cards without translations, examples and audio, haus for "Haus" and hund for "Hund", hund having been deleted in another browser tab since the page was opened
- **WHEN** the learner clicks "Generate audio for 2 cards", and saving haus fails with the reason "Service unavailable"
- **THEN** the message "Failed to generate audio for 2 cards." is shown
- **AND** the hints read "Haus: Error - Service unavailable" and "Hund: Error - The card no longer exists"
- **AND** haus is still reviewed and has no audio

#### Scenario: Audio is refused for billing reasons

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and only the reviewed vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and ElevenLabs refuses with "This request exceeds your quota of characters."
- **THEN** the message "Failed to generate audio for 1 card." is shown
- **AND** the hint of its mark reads "Haus: Error - ElevenLabs reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** haus is still reviewed and has no audio
- **WHEN** the learner clicks "Close"
- **THEN** the alert "ElevenLabs billing needs attention" is shown
