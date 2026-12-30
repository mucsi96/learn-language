# Spec Delta

## ADDED Requirements

### Requirement: Front audio switch

The Voices page SHALL show a switch labelled and named "Front audio" above the lists of voices, with and without voices. It
SHALL be on while front audio is on. Front audio SHALL be on until the learner turns it off. On a phone-sized screen the
switch SHALL fit the screen width.

#### Scenario: Displays the front audio switch

- **GIVEN** a signed-in learner without voices who has never changed front audio
- **WHEN** the learner opens the Voices page
- **THEN** the switch "Front audio" is shown above "No voice configurations yet", and it is on

#### Scenario: The switch shows that front audio is off

- **GIVEN** a signed-in learner with the German voice "German Voice", who has turned front audio off
- **WHEN** the learner opens the Voices page
- **THEN** the switch "Front audio" is shown above the heading "German", and it is off

#### Scenario: The switch on a phone-sized screen

- **GIVEN** a signed-in learner with the German voice "German Voice", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Voices page
- **THEN** the switch "Front audio" with its label is within the screen width, and the page does not scroll sideways

### Requirement: Turning front audio off and on

Clicking the switch "Front audio" SHALL change it at once, and the product SHALL remember the choice. No voice, card or
audio SHALL change by this alone. When saving fails, the app SHALL show its error notification (see `app-shell`) and the
switch SHALL go back.

#### Scenario: Front audio stays off

- **GIVEN** a signed-in learner who has never changed front audio, on the Voices page
- **WHEN** the learner clicks the switch "Front audio"
- **THEN** the switch is off, and the product remembers that front audio is off
- **WHEN** the learner reloads the page
- **THEN** the switch "Front audio" is off

#### Scenario: Front audio is turned on again

- **GIVEN** a signed-in learner who has turned front audio off, on the Voices page
- **WHEN** the learner clicks the switch "Front audio" and, once the choice is saved, reloads the page
- **THEN** the switch "Front audio" is on, and the product remembers that front audio is on

#### Scenario: Voices and audio stay as they are

- **GIVEN** a signed-in learner with the enabled male Hungarian voice "Hungarian Voice", and only the ready vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, with audio for both texts, on the Voices page
- **WHEN** the learner clicks the switch "Front audio", so that it is off
- **THEN** "Hungarian Voice" is still enabled
- **AND** haus-haz is still ready and still has its playable audio for "Haus" and "ház"

#### Scenario: The switch goes back when saving fails

- **GIVEN** a signed-in learner who has never changed front audio, on the Voices page
- **WHEN** the learner clicks the switch "Front audio" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the switch is on again, and front audio is still on

### Requirement: Loading the front audio choice

Until it is known whether front audio is on, the page SHALL NOT show the switch "Front audio", so that it never shows a
wrong choice. When loading the choice fails, the app SHALL show its error notification (see `app-shell`) and the switch SHALL
NOT be shown; the lists of voices and the preview SHALL NOT be affected.

#### Scenario: The switch appears once the choice is known

- **GIVEN** a signed-in learner who has turned front audio off, whose choice takes a while to load
- **WHEN** the learner opens the Voices page
- **THEN** the heading "Voice" is shown and no switch "Front audio"
- **WHEN** the choice has loaded
- **THEN** the switch "Front audio" is shown, and it is off

#### Scenario: Loading the choice fails

- **GIVEN** a signed-in learner with the German voice "German Voice"
- **WHEN** the learner opens the Voices page and loading the front audio choice fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "German Voice" is shown, and no switch "Front audio"

### Requirement: Front audio choice kept at setup

A choice already stored under the name "front-disabled", with 1 for front audio turned off and 0 for front audio turned on,
SHALL be kept when the product is set up.

#### Scenario: A stored choice is kept

- **GIVEN** stored data with, in turn, the value 1 and the value 0 for "front-disabled"
- **WHEN** the product is set up on that data and a signed-in learner opens the Voices page
- **THEN** the switch "Front audio" is off for the value 1 and on for the value 0

### Requirement: Texts that need audio while front audio is off

While front audio is off, the Hungarian translation and the Hungarian example sentence of a vocabulary card, and the
Hungarian translation of a sentence card, SHALL NOT need audio. German texts SHALL still need it, also the sentence a grammar
card shows on its front. Every rule about texts needing audio follows this: which cards are counted, what is made, which
voices are needed and which audio a card no longer needs.

#### Scenario: Only front-side audio is missing

- **GIVEN** a signed-in learner who has turned front audio off, and whose only card is the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), which has audio for "verstehen" and "Ich verstehe Deutsch." only
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown
- **AND** verstehen-erteni is still reviewed

#### Scenario: All audio is there

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, who has turned front audio off, and whose only card is the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), which has audio for all four texts
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown
- **AND** verstehen-erteni still has audio for all four texts

#### Scenario: Front-side texts are not read

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, who has turned front audio off, no remembered AI calls, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** verstehen-erteni has audio for exactly "verstehen" and "Ich verstehe Deutsch." and is ready to study
- **AND** the product remembers exactly two AI calls

#### Scenario: Sentence and grammar cards without a Hungarian voice

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3 as the only voice, who has turned front audio off
- **AND** two reviewed cards without audio: the sentence card guten-abend for "Guten Abend!" (Hungarian "Jó estét!"), due 2 days ago, and the grammar card hund-laeuft for "Der Hund [läuft] schnell.", due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the message "Audio generated successfully for 2 cards!" is shown, and no message beginning with "Batch audio creation failed"
- **AND** guten-abend has audio for exactly "Guten Abend!" and hund-laeuft for exactly "Der Hund läuft schnell.", and both are ready to study

#### Scenario: Front-side audio is deleted when other audio is made

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, who has turned front audio off, and only the reviewed vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, which has audio only for "ház"
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** haus-haz has audio for exactly "Haus" and is ready to study
- **AND** the audio for "ház" no longer exists

### Requirement: When a change of front audio applies

Turning front audio off or on SHALL apply from the next time the cards that miss audio are counted (see "When the cards
missing audio are counted"), without reloading the app. A card that is ready SHALL stay ready.

#### Scenario: Turning the switch changes which cards are counted

- **GIVEN** a signed-in learner who has never changed front audio, and whose only card is the ready vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, which has audio only for "Haus"
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Generate audio for 1 cards" is shown
- **WHEN** the learner turns front audio off on the Voices page and opens the Cards In Review page again, without reloading the app
- **THEN** no button to generate audio is shown
- **WHEN** the learner turns front audio on again on the Voices page and opens the Cards In Review page again
- **THEN** the button "Generate audio for 1 cards" is shown, and haus-haz is still ready

### Requirement: Previews while front audio is off

Front audio being off SHALL NOT affect the preview on the Voices page: Hungarian voices still read the Hungarian texts of the
card shown (see "Hearing a voice").

#### Scenario: A Hungarian voice is previewed

- **GIVEN** a signed-in learner who has turned front audio off, with the Hungarian voice Test Voice HU of the model Eleven v3 and only the vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples
- **WHEN** the learner opens the Voices page and clicks "Preview voice"
- **THEN** Test Voice HU is heard reading "ház"

### Requirement: Who may see and change front audio

Seeing on the Voices page whether front audio is on, and changing it, SHALL each require a signed-in learner allowed to
create decks. A learner without that permission is refused as forbidden and nothing changes. The product SHALL refuse as
invalid a change that does not say whether front audio is to be on or off, and SHALL then change nothing.

#### Scenario: Front audio requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, while front audio is on
- **WHEN** the learner's request asks for the front audio choice of the Voices page
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to turn front audio off
- **THEN** the request is refused as forbidden, and front audio is still on

#### Scenario: A change without a choice is refused

- **GIVEN** a signed-in learner allowed to create decks, who has turned front audio off
- **WHEN** a request from the app's own site asks to change front audio without saying whether it is to be on or off
- **THEN** the request is refused as invalid, and front audio is still off

## MODIFIED Requirements

### Requirement: Texts of a card that need audio

A vocabulary card SHALL need audio for up to four texts: its German word, its Hungarian translation, and
the German and the Hungarian sentence of its chosen example; with front audio off (see "Front audio
switch"), only for the German ones. A text that is missing or blank needs none,
nor does anything else on the card. A text has its audio when the card has audio that reads exactly this
text, in whichever voice, model and language. A simple card SHALL never need audio.

#### Scenario: Only the chosen example is read

- **GIVEN** a signed-in learner with the enabled voices Test Voice DE for German and Test Voice HU for Hungarian, both male and of the model Eleven v3, and only the reviewed vocabulary card haus-haz for "Haus" with the form "Häuser", translated as "ház" in Hungarian, "house" in English and "Huus" in Swiss German, with the examples "Wir kaufen ein Haus." (Hungarian "Házat veszünk.") and the chosen "Das Haus ist groß." (Hungarian "A ház nagy.", English "The house is big.")
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** haus-haz has audio for exactly four texts: "Haus" and "Das Haus ist groß." in German, and "ház" and "A ház nagy." in Hungarian

#### Scenario: Missing and blank texts need no audio

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3 as the only voice, and only the reviewed vocabulary card nur-deutsch for "Haus", whose Hungarian translation is only spaces and whose example "Das Haus ist groß." is not chosen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** nur-deutsch has audio only for "Haus" and is ready to study

#### Scenario: A changed text needs new audio

- **GIVEN** a signed-in learner with only the ready vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, which has audio for both texts
- **WHEN** the learner changes "Hungarian translation" to "épület" on its Edit Card page, clicks "Update" and opens the Cards In Review page
- **THEN** the button "Generate audio for 1 cards" is shown

#### Scenario: Audio of the same text in the other language counts

- **GIVEN** a signed-in learner whose only card is the reviewed vocabulary card modern for "modern" (Hungarian "modern") without examples, which has one audio, reading "modern" in German
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown

#### Scenario: Simple cards need no audio

- **GIVEN** a signed-in learner whose only card is the reviewed simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit."
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown

### Requirement: Texts of a sentence card that need audio

A sentence card SHALL need audio for its German sentence and its Hungarian translation; while front audio
is off, only for the German sentence (see "Texts that need audio while front audio is off"). When it holds
several sentences, its first one counts, chosen or not. A missing or blank text needs none, nor does
anything else on the card, such as its English and Swiss German translations.

#### Scenario: A sentence card gets audio

- **GIVEN** a signed-in learner with the enabled voices Test Voice DE for German and Test Voice HU for Hungarian, both male and of the model Eleven v3, and the source "Speech A1" (identifier speech-a1) holding only the reviewed sentence card a1b2c3d4 from page 20 without audio, for "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian and "Good morning, how are you?" in English, with a favourite picture
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Generate audio for 1 cards" is shown
- **WHEN** the learner clicks it
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** a1b2c3d4 has exactly two audios, both playable: "Guten Morgen, wie geht es Ihnen?" read in German by Test Voice DE and "Jó reggelt, hogy van?" read in Hungarian by Test Voice HU
- **AND** a1b2c3d4 is ready to study and still has its favourite picture

#### Scenario: A sentence card without a Hungarian translation

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3 as the only voice, and only the reviewed sentence card ich-gehe for "Ich gehe nach Hause." without translations and audio
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** ich-gehe has audio only for "Ich gehe nach Hause." and is ready to study

#### Scenario: Only the first of several sentences

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and only the ready sentence card gruesse without audio, holding "Guten Morgen!" (Hungarian "Jó reggelt!") and then the chosen "Guten Abend!" (Hungarian "Jó estét!")
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** gruesse has audio for exactly "Guten Morgen!" and "Jó reggelt!"
