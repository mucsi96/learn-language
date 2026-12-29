# Spec Delta

## ADDED Requirements

### Requirement: Cost of an audio call

Every text read aloud SHALL be one audio call for Audio Generation, logged with the number of
characters of the text as written on the card. Its cost SHALL be that number times the voice model's
price for 1,000 characters, as in the scenario below.

#### Scenario: Prices of the voice models

- **GIVEN** an audio call with 250 characters by each of the four voice models the product offers, in turn
- **WHEN** the call is logged
- **THEN** its remembered cost is the one in this table, which follows from the model's price:

  | Model | Price for 1,000 characters | Cost of the call |
  | --- | --- | --- |
  | eleven_v4 | $0.08 | $0.02 |
  | eleven_v3 | $0.20 | $0.05 |
  | eleven_turbo_v2_5 | $0.20 | $0.05 |
  | gemini-3.1-flash-tts-preview | $0.02 | $0.005 |

#### Scenario: Previewing a voice is logged

- **GIVEN** a signed-in learner with the German Gemini voice Kore, only the vocabulary card haus-haz for "Haus" with the chosen example "Das Haus ist groß.", and no remembered AI calls
- **WHEN** the learner clicks "Preview voice" on the Voices page (see `card-audio`), hears both texts and opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly two rows, both with Type "AUDIO", Model "gemini-3.1-flash-tts-preview" and Operation "Audio Generation", one with Usage "4 chars" and one with "18 chars"
- **AND** the product remembers the cost $0.00008 for the first and $0.00036 for the second

#### Scenario: A refused audio call is not logged

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v4, only the vocabulary card haus-haz for "Haus" without examples, and no remembered AI calls
- **WHEN** the learner clicks "Preview voice" on the Voices page and ElevenLabs refuses to read the text
- **THEN** the product remembers no AI call
