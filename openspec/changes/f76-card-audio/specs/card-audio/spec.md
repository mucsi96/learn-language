# Spec Delta

## ADDED Requirements

### Requirement: Audio limits on the Voices page

Above the lists of voices, with and without voices, the Voices page SHALL show the heading "Rate Limit" and three number
fields, labelled "Requests per minute", "Max concurrent requests" and "Daily limit (0 = no limit)", and named "Audio rate
limit per minute", "Audio max concurrent requests" and "Audio daily limit" for assistive technology. On a phone-sized
screen they SHALL fit the screen width without scrolling sideways.

#### Scenario: Displays the audio rate limit

- **GIVEN** a signed-in learner without voices who has set the audio limit per minute to 20
- **WHEN** the learner opens the Voices page
- **THEN** the heading "Rate Limit" is shown above "No voice configurations yet"
- **AND** the number field "Audio rate limit per minute", labelled "Requests per minute", shows 20

#### Scenario: Displays the audio max concurrent requests

- **GIVEN** a signed-in learner with the German voice "German Voice", who has set the maximum of concurrent audio requests to 5
- **WHEN** the learner opens the Voices page
- **THEN** the number field "Audio max concurrent requests", labelled "Max concurrent requests", is shown above the heading "German" and shows 5

#### Scenario: Displays the audio daily limit

- **GIVEN** a signed-in learner who has set the daily audio limit to 100
- **WHEN** the learner opens the Voices page
- **THEN** the number field "Audio daily limit", labelled "Daily limit (0 = no limit)", shows 100

#### Scenario: The audio limits on a phone-sized screen

- **GIVEN** a signed-in learner with the German voice "German Voice", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Voices page
- **THEN** the heading "Rate Limit" and the three number fields with their labels are within the screen width, and the page does not scroll sideways

### Requirement: Audio limits that were never set

A limit of 0 SHALL mean that there is no such limit. Audio limits the learner never set SHALL be no limit per minute, a
maximum of 3 concurrent requests and no daily limit.

#### Scenario: Audio limits of a newly set up product

- **GIVEN** a product that has just been set up and remembers no limits
- **WHEN** a signed-in learner opens the Voices page
- **THEN** "Audio rate limit per minute" shows 0, "Audio max concurrent requests" shows 3 and "Audio daily limit" shows 0

### Requirement: Audio limits kept at setup

Limits already stored under the names "audio-per-minute", "audio-max-concurrent" and "audio-daily-limit" SHALL be kept
when the product is set up.

#### Scenario: Existing audio limits are kept at setup

- **GIVEN** stored data with the limits 20 for "audio-per-minute", 0 for "audio-max-concurrent" and 100 for "audio-daily-limit"
- **WHEN** the product is set up on that data and a signed-in learner opens the Voices page
- **THEN** "Audio rate limit per minute" shows 20, "Audio max concurrent requests" shows 0 and "Audio daily limit" shows 100

### Requirement: Loading the audio limits

Until the audio limits are known, the page SHALL NOT show their number fields, so that nothing looks unlimited that is not.
When loading them fails, the app SHALL show its error notification (see `app-shell`) and the fields SHALL NOT be shown. The
lists of voices, the switch "Front audio" and the preview SHALL NOT be affected.

#### Scenario: The fields appear once the limits are known

- **GIVEN** a signed-in learner with the German voice "German Voice" and the daily audio limit 100, whose limits take a while to load
- **WHEN** the learner opens the Voices page
- **THEN** "German Voice" and the switch "Front audio" are shown, and no number field
- **WHEN** the limits have loaded
- **THEN** "Audio daily limit" shows 100

#### Scenario: Loading the audio limits fails

- **GIVEN** a signed-in learner with the German voice "German Voice"
- **WHEN** the learner opens the Voices page and loading the audio limits fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "German Voice" and the switch "Front audio" are shown, and no number field

### Requirement: Changing an audio limit

An audio limit SHALL be remembered, shown, and taken back when it cannot be saved, by the same rules as an image limit (see
"Changing an image limit" in `card-images`). The other audio limits, the image limits and the voices SHALL NOT change. A
changed limit SHALL apply to every text whose reading has not been started yet, on all pages, without reloading them.

#### Scenario: Updates the audio rate limit

- **GIVEN** a signed-in learner with the audio limits 12 per minute, 3 concurrent and 40 per day, and the image limits 6 per minute, 2 concurrent and 20 per day, on the Voices page
- **WHEN** the learner enters 25 in "Audio rate limit per minute" and leaves the field
- **THEN** the product remembers the limit of 25 audio requests per minute
- **WHEN** the learner reloads the page
- **THEN** the three fields show 25, 3 and 40
- **AND** the image limits are still 6 per minute, 2 concurrent and 20 per day

#### Scenario: Updates the audio max concurrent requests

- **GIVEN** a signed-in learner with the maximum of 3 concurrent audio requests, on the Voices page
- **WHEN** the learner enters 6 in "Audio max concurrent requests" and presses Enter
- **THEN** the product remembers the maximum of 6 concurrent audio requests

#### Scenario: Updates the audio daily limit

- **GIVEN** a signed-in learner with the daily audio limit 0, on the Voices page
- **WHEN** the learner enters 75 in "Audio daily limit" and leaves the field
- **THEN** the product remembers the daily audio limit 75

#### Scenario: Audio limits in quick succession

- **GIVEN** a signed-in learner with the audio limits 12 per minute, 3 concurrent and 0 per day, on the Voices page, whose limits take a while to save
- **WHEN** the learner enters 25 in "Audio rate limit per minute", 6 in "Audio max concurrent requests", 75 in "Audio daily limit" and then 30 in "Audio rate limit per minute", leaving the field each time and without waiting in between
- **THEN** the three fields show 30, 6 and 75 while the limits are still being saved
- **WHEN** all are saved and the learner reloads the page
- **THEN** the three fields show 30, 6 and 75

#### Scenario: An audio limit goes back when saving fails

- **GIVEN** a signed-in learner with the audio limits 12 per minute and 40 per day, on the Voices page
- **WHEN** the learner enters 75 in "Audio daily limit", leaves the field, and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Audio daily limit" shows 40 again and "Audio rate limit per minute" still shows 12
- **AND** the product still remembers the daily audio limit 40

### Requirement: Valid audio limits

Each audio limit SHALL be a whole number of at least 0. Empty fields, negative numbers and decimals SHALL be treated like
those of an image limit (see "Valid image limits" in `card-images`). The product SHALL refuse as invalid a negative limit, a
limit without a number and a limit of an unknown kind, even when asked to without the page, and SHALL then change nothing.

#### Scenario: An empty or negative audio limit is not saved

- **GIVEN** a signed-in learner with the daily audio limit 40, on the Voices page
- **WHEN** the learner clears "Audio daily limit" and leaves the field
- **THEN** the field shows 40 again
- **WHEN** the learner enters -1 in the field and leaves it
- **THEN** the field shows 40 again, and the product still remembers the daily audio limit 40
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: Decimals of an audio limit are dropped

- **GIVEN** a signed-in learner with the audio limit 12 per minute, on the Voices page
- **WHEN** the learner enters 25.7 in "Audio rate limit per minute" and leaves the field
- **THEN** the field shows 25 and the product remembers the limit of 25 audio requests per minute

#### Scenario: Invalid audio limits are refused

- **GIVEN** a signed-in learner allowed to create decks, with the audio limits 12 per minute, 3 concurrent and 40 per day
- **WHEN** requests from the app's own site ask to set the daily audio limit to -1, to set it without a number, and to set an audio limit per week to 5
- **THEN** each of the three requests is refused as invalid
- **AND** the audio limits are still 12 per minute, 3 concurrent and 40 per day, and no other limit is remembered

### Requirement: Who may see and change audio limits

Seeing and changing the audio limits SHALL each require a signed-in learner allowed to create decks. A learner without that
permission is refused as forbidden and nothing changes.

#### Scenario: Audio limits require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the daily audio limit 40
- **WHEN** the learner's request asks for the audio limits
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to set the daily audio limit to 75
- **THEN** the request is refused as forbidden, and the product still remembers the daily audio limit 40

### Requirement: Texts read per minute

In any 60 seconds the product SHALL ask voice providers to read at most as many texts for "Generate audio for N cards" as
the limit per minute says, whether or not they can be read, counting all voices, clicks and browser windows together.
Further texts SHALL wait and be read without any action of the learner as soon as the limit allows.

#### Scenario: The third card waits for the next minute

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the audio limit 2 per minute, and three reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 3 days ago, abend for "Guten Abend!", due 2 days ago, and nacht for "Gute Nacht!", due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 3 cards", and every text is read at once
- **THEN** the dialog shows "2 / 3", "0 active" and "0 waiting", and "Gute Nacht!" is waiting with the hint "Gute Nacht!: Queued"
- **AND** ElevenLabs was asked to read "Guten Morgen!" and "Guten Abend!" only
- **WHEN** 60 seconds have passed since "Guten Morgen!" was asked for
- **THEN** "Gute Nacht!" is read, and the dialog shows "3 / 3"
- **AND** the message "Audio generated successfully for 3 cards!" is shown, and no message beginning with "Failed to generate audio"

#### Scenario: A text of a card waits for the next minute

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the audio limit 1 per minute, and only the reviewed vocabulary card haus for "Haus" without translations and audio, with the chosen example "Das Haus ist groß."
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and every text is read at once
- **THEN** the dialog shows "0 / 1", "0 active" and "1 waiting", and "Haus" is in progress
- **WHEN** 60 seconds have passed since the first text was asked for
- **THEN** the second text is read, and haus is ready with audio for "Haus" and "Das Haus ist groß."

#### Scenario: A text that was refused counts for the minute

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the audio limit 1 per minute, and two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", and ElevenLabs refuses to read "Guten Morgen!"
- **THEN** "Guten Morgen!" has failed, and "Guten Abend!" is waiting until 60 seconds have passed since "Guten Morgen!" was asked for, and is then read

### Requirement: Leaving while texts wait

Waiting for the limits SHALL never make a card fail, however long it takes. When the learner leaves or reloads the page (see
"Leaving while audio is being made"), texts that still wait SHALL NOT be read.

#### Scenario: Reloading while a card waits for its turn

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the audio limit 1 per minute, no remembered AI calls, and two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards", reloads the page once "Guten Morgen!" is completed, and 2 minutes pass
- **THEN** ElevenLabs was asked to read "Guten Morgen!" only, and the product remembers exactly one AI call
- **AND** morgen is ready, and abend is still reviewed and has no audio

### Requirement: Listening to voices does not wait

Texts read for a preview on the Voices page or in "Voice Selection" SHALL NOT wait for the limit per minute or the maximum of
concurrent requests, and SHALL NOT count for them.

#### Scenario: A preview is heard while cards wait

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the audio limits 1 per minute and 1 concurrent, and only two reviewed vocabulary cards without translations, examples and audio, haus for "Haus" and hund for "Hund"
- **AND** the learner has clicked "Generate audio for 2 cards" on the Cards In Review page, where one card is completed and the other is waiting
- **WHEN** the learner opens the Voices page in another browser tab and clicks "Preview voice"
- **THEN** Test Voice DE is heard within 5 seconds, reading the word of the card shown

#### Scenario: A preview takes no turn from the cards

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the audio limit 1 per minute, and only the reviewed vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner clicks "Preview voice" on the Voices page, hears "Haus", opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown within 10 seconds of the click

### Requirement: Daily audio limit

A text SHALL NOT be read, for cards, previews or "Voice Selection", when today's audio calls have reached the daily limit;
while texts being read could still reach it, further ones wait for their outcome. Today's audio calls are those in the usage
log (see `ai-usage-tracking`) made since midnight UTC, whatever their model and task; a refused call is not logged and does
not count. Asking by voice (see `card-tutor`) counts, but SHALL NOT be held back.

#### Scenario: The limit is reached while making audio

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the daily audio limit 3, one remembered audio call of today, and the Cards In Review page open, with two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **AND** meanwhile one more text was read for a preview in another browser tab
- **WHEN** the learner clicks "Generate audio for 2 cards"
- **THEN** the messages "Audio generated successfully for 1 card!" and "Failed to generate audio for 1 card." are shown
- **AND** "Guten Morgen!" is completed, and "Guten Abend!" has failed with the hint "Guten Abend!: Error - Daily audio generation limit of 3 reached"
- **AND** morgen is ready, abend is still reviewed and has no audio, and the product remembers exactly three audio calls of today

#### Scenario: A refused text leaves room for the next

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the daily audio limit 2, no remembered AI calls, and the Cards In Review page open, with two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **AND** meanwhile one text was read for a preview in another browser tab
- **WHEN** the learner clicks "Generate audio for 2 cards", and ElevenLabs refuses to read "Guten Morgen!"
- **THEN** "Guten Morgen!" has failed with the hint "Guten Morgen!: Error - Audio generation failed", and "Guten Abend!" is completed
- **AND** the product remembers exactly two audio calls of today

#### Scenario: Asking by voice goes on past the limit

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, the daily audio limit 1 and one remembered audio call of today, studying a vocabulary card with its chat open
- **WHEN** the learner asks by voice and the speech is transcribed as "Miért der Zug?"
- **THEN** the conversation shows "Miért der Zug?" and the model's answer, and no notification is shown

### Requirement: Generating audio when the daily limit leaves too little room

With a daily limit, when today's audio calls and the texts still to be read for the counted cards are together more than the
limit, the button to generate audio SHALL be unavailable. "Daily audio limit reached (<today's audio calls>/<limit> used,
<texts to be read> needed)" SHALL then be shown with it, readable without pointing at anything. Otherwise the text SHALL NOT
be shown.

#### Scenario: The missing texts just fit

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, the daily audio limit 5, one remembered audio call of today, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Generate audio for 1 cards" is available, and no text beginning with "Daily audio limit reached" is shown
- **WHEN** the learner clicks it
- **THEN** the message "Audio generated successfully for 1 card!" is shown, and the product remembers exactly five audio calls of today

#### Scenario: One text too many

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, the daily audio limit 5, two remembered audio calls of today, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Generate audio for 1 cards" is shown and unavailable
- **AND** "Daily audio limit reached (2/5 used, 4 needed)" is shown with it

#### Scenario: Only texts that would be read are needed

- **GIVEN** a signed-in learner who has turned front audio off, with the enabled male German voice Test Voice DE of the model Eleven v3, the daily audio limit 2, two remembered audio calls of today, and two reviewed vocabulary cards: haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), which has audio only for "Haus", and hund-kutya for "Hund" (Hungarian "kutya") without examples and audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Generate audio for 2 cards" is unavailable, and "Daily audio limit reached (2/2 used, 2 needed)" is shown

#### Scenario: The audio day begins at midnight UTC

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, only the reviewed sentence card morgen for "Guten Morgen!" without translations and audio, and these remembered AI calls: two audio calls by "eleven_v3" made yesterday at 23:59 UTC, one by "gpt-transcribe" for Transcription made today at 00:00 UTC, and ten chat and three image calls of today
- **WHEN** the daily audio limit is 2 and the learner opens the Cards In Review page
- **THEN** "Generate audio for 1 cards" is available
- **WHEN** the daily audio limit is 1 and the learner opens the page again
- **THEN** "Generate audio for 1 cards" is unavailable, and "Daily audio limit reached (1/1 used, 1 needed)" is shown

#### Scenario: The notice on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with the daily audio limit 1, one remembered audio call of today, the vocabulary card "sehen" waiting in review, and the reviewed sentence card morgen for "Guten Morgen!" without translations and audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Generate audio for 1 cards", "Daily audio limit reached (1/1 used, 1 needed)" and the counter showing 1 are within the screen and none covers another
- **AND** the page does not scroll sideways

### Requirement: When the room left in the daily audio limit is checked

Whether the daily limit leaves room SHALL be checked each time the cards that miss audio are counted (see "When the cards
missing audio are counted"), with the limit and the usage log as they are then, without reloading the app. When it cannot be
checked, counting has failed.

#### Scenario: The button after the limit was reached

- **GIVEN** a signed-in learner with enabled male ElevenLabs voices for German and Hungarian, the daily audio limit 4, no remembered AI calls, and two reviewed vocabulary cards without examples and audio: haus-haz for "Haus" (Hungarian "ház"), due 2 days ago, and hund-kutya for "Hund" (Hungarian "kutya"), due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", ElevenLabs refuses to read "kutya" and reads the other texts, and the learner clicks "Close"
- **THEN** "Generate audio for 1 cards" is shown and unavailable, and "Daily audio limit reached (3/4 used, 2 needed)" is shown with it

#### Scenario: Raising the audio limit or clearing the log makes room

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the daily audio limit 2, two remembered audio calls made just now, only the reviewed sentence card morgen for "Guten Morgen!" without translations and audio, and each of these in turn: the learner sets "Audio daily limit" to 3; the learner sets it to 0; the learner clicks "Clear logs" for "Today" on the Model Usage page
- **WHEN** the learner then opens the Cards In Review page without reloading the app
- **THEN** "Generate audio for 1 cards" is available, and no text beginning with "Daily audio limit reached" is shown

#### Scenario: The room left cannot be checked

- **GIVEN** a signed-in learner with the daily audio limit 2, the vocabulary card "sehen" waiting in review and the reviewed sentence card morgen for "Guten Morgen!" without translations and audio
- **WHEN** the learner opens the Cards In Review page and finding today's audio calls fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the field "German translation" shows "sehen" and no button to generate audio is shown

## MODIFIED Requirements

### Requirement: Texts read at the same time

Of all texts read for "Generate audio for N cards", in all browser windows together, at most as many SHALL be
read at the same time as the maximum of concurrent requests says, card by card. A card waits until every text
of the cards before it has been started and the limits allow one of its own. Under the heading "Audio API" the
dialog SHALL show how many texts are being read, as "<n> active", and how many of cards in progress are not
started yet, as "<n> waiting", also when none are.

#### Scenario: Running and waiting texts are counted

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and two reviewed vocabulary cards without audio: verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), due 2 days ago, and sprechen-beszelni for "sprechen" (Hungarian "beszélni") without examples, due yesterday
- **AND** no text is read to its end yet
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the dialog shows "Audio API" with "3 active" and "1 waiting"
- **AND** "verstehen" is in progress, and "sprechen" is waiting with the hint "sprechen: Queued"
- **WHEN** all texts of both cards have been read
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2"

#### Scenario: One text after the other

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, the maximum of 1 concurrent audio request, and two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the dialog shows "1 active" and "0 waiting", ElevenLabs is asked to read "Guten Morgen!" only, and "Guten Abend!" is waiting with the hint "Guten Abend!: Queued"
- **WHEN** ElevenLabs refuses to read "Guten Morgen!"
- **THEN** ElevenLabs is asked to read "Guten Abend!", and that card is in progress

#### Scenario: No maximum of concurrent requests

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, the maximum of 0 concurrent audio requests, and two reviewed vocabulary cards without audio: verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.") and sprechen-beszelni for "sprechen" (Hungarian "beszélni") without examples
- **AND** no text is read to its end yet
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the dialog shows "6 active" and "0 waiting", and both cards are in progress

#### Scenario: Two windows share the maximum

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, whose audio takes a while to make, the maximum of 1 concurrent audio request, and the Cards In Review page open in two browser windows, with only the reviewed sentence card morgen for "Guten Morgen!" without translations and audio
- **WHEN** the learner clicks "Generate audio for 1 cards" in the first window and then in the second
- **THEN** the first window shows "1 active", and the second "0 active" with "Guten Morgen!" waiting
- **WHEN** ElevenLabs refuses to read the text of the first window
- **THEN** the second window shows "1 active", and ElevenLabs is asked to read "Guten Morgen!" for it

### Requirement: Cards whose audio cannot be made

When a text of a card cannot be read or the card cannot be saved, the card SHALL fail as a whole and keep
exactly its audio and readiness. The other cards are still finished. The hint of its mark SHALL
read "<name>: Error - <reason>": for unread texts the first that applies of the billing message (see
`provider-billing-alerts`), "Daily audio generation limit of <limit> reached" and "Audio generation failed",
"The card no longer exists" for one deleted meanwhile, otherwise that of the failure.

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

### Requirement: Previews that fail

When any text of a preview cannot be made, the app SHALL show its error notification (see `app-shell`)
once, with the first reason that applies: the billing message (see `provider-billing-alerts`), "Daily audio
generation limit of <limit> reached" or "Audio generation failed". Nothing SHALL be heard, and "Preview voice"
SHALL be available again. A voice whose model is not offered fails in this way without asking any provider.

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

#### Scenario: A preview past the daily limit

- **GIVEN** a signed-in learner with the German voices "First voice" (Test Voice DE) and "Second voice" (Multilingual Voice) of the model Eleven v3 on the Voices page, only the vocabulary card haus-haz for "Haus" with the chosen example "Das Haus ist groß.", the daily audio limit 3 and no remembered AI calls
- **WHEN** the learner clicks "Preview voice" in the row "First voice" and, once both texts were heard, in the row "Second voice"
- **THEN** exactly one notification shows "An error occurred." followed by "Daily audio generation limit of 3 reached"
- **AND** nothing is heard of "Second voice", its button "Preview voice" is available, and the product remembers exactly three AI calls
- **WHEN** the learner clicks "Preview voice" in the row "First voice" again
- **THEN** "Haus" and "Das Haus ist groß." are heard again

### Requirement: A voice that cannot read the card

When any text cannot be made for a voice that was clicked or chosen, the app SHALL show its error notification with the first
reason that applies: the billing message (see `provider-billing-alerts`), "Daily audio generation limit of <limit> reached" or
"Audio generation failed". Nothing SHALL be heard, the voices marked as selected SHALL stay as they were, and the learner can
try again.

#### Scenario: The provider refuses the chosen voice

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A" (Test Voice DE) and "Voice B" (Multilingual Voice) of the model Eleven v3, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations and examples, with chosen audio by "Voice A"
- **WHEN** the learner, in turn, clicks "Voice B" and clicks "Select this voice" of "Voice B", and ElevenLabs refuses to read "Haus"
- **THEN** each time a notification shows "An error occurred." followed by "Audio generation failed", and nothing is heard
- **AND** "Voice A" is still the only one marked as selected, "Voice B" shows "Click to preview" and "Save" is available
- **WHEN** the learner clicks "Select this voice" of "Voice B" again and ElevenLabs reads "Haus"
- **THEN** only "Voice B" is marked as selected

#### Scenario: The chosen voice is refused for billing reasons

- **GIVEN** a signed-in learner with the enabled male German voice "Voice A" (Test Voice DE) of the model Eleven v3, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner clicks "Voice A", and ElevenLabs refuses with "This request exceeds your quota of characters."
- **THEN** a notification shows "An error occurred." followed by "ElevenLabs reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."

#### Scenario: Another voice past the daily limit

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A" (Test Voice DE) and "Voice B" (Multilingual Voice) of the model Eleven v3, the daily audio limit 2 and two remembered audio calls of today, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations and examples, with chosen audio by "Voice A"
- **WHEN** the learner, in turn, clicks "Voice B" and clicks "Select this voice" of "Voice B"
- **THEN** each time a notification shows "An error occurred." followed by "Daily audio generation limit of 2 reached", and nothing is heard
- **AND** "Voice A" is still the only one marked as selected, and the product remembers no further AI call
- **WHEN** the learner clicks "Voice A"
- **THEN** "Haus" is heard, read by Test Voice DE
