# Spec Delta

## ADDED Requirements

### Requirement: Texts of a card that need audio

A vocabulary card SHALL need audio for up to four texts: its German word, its Hungarian translation, and
the German and the Hungarian sentence of its chosen example. A text that is missing or blank needs none,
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

### Requirement: Generate audio button

While reviewed or ready vocabulary cards of any source miss audio, the Cards In Review page (see
`card-approval`) SHALL show a button reading "Generate audio for N cards", N being their number, also
when no card waits in review. It SHALL be named "Generate audio for cards" for assistive technology.
Drafts, cards waiting in review and known cards SHALL NOT be counted. Without such cards the button SHALL
NOT be shown.

#### Scenario: The button appears when cards miss audio

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two reviewed vocabulary cards without audio: verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.") and sprechen-beszelni for "sprechen" (Hungarian "beszélni") with the chosen example "Ich spreche Deutsch." (Hungarian "Németül beszélek.")
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Generate audio for 2 cards" is shown, named "Generate audio for cards"
- **AND** the heading "No cards in review" is shown

#### Scenario: No button when all cards have audio

- **GIVEN** a signed-in learner whose only card is the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), which has audio for all four texts, made with the model Eleven Turbo v2.5
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown

#### Scenario: Only cards that miss audio are counted

- **GIVEN** a signed-in learner with three reviewed vocabulary cards: verstehen-erteni for "verstehen", which has audio for all its texts, and sprechen-beszelni for "sprechen" and lernen-tanulni for "lernen", both without audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Generate audio for 2 cards" is shown

#### Scenario: Reviewed and ready cards of all sources are counted

- **GIVEN** a signed-in learner with two ready vocabulary cards, "Hund" of the source "Goethe A1", which has audio for its German word but not for its Hungarian translation "kutya", and "Katze" of the source "Goethe A2" without audio, and the reviewed vocabulary card "Maus" of the source "Goethe B1" without audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Generate audio for 3 cards" is shown

#### Scenario: Drafts are left out

- **GIVEN** a signed-in learner with enabled voices for German and Hungarian, whose only card is the draft vocabulary card draft-card for "verstehen" (Hungarian "érteni") without audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown

#### Scenario: Known cards are left out

- **GIVEN** a signed-in learner whose only card is the vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni"), marked as known and without audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown

#### Scenario: Cards waiting in review are left out

- **GIVEN** a signed-in learner whose only card is the vocabulary card hoeren-hallani for "hören" (Hungarian "hallani"), waiting in review and without audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** the field "German translation" shows "hören" and no button to generate audio is shown

### Requirement: When the cards missing audio are counted

The cards that miss audio SHALL be counted when the Cards In Review page is opened and again when making
audio has ended. Until they are first counted, and when counting fails, the button SHALL NOT be shown; a
failure SHALL show the app's error notification (see `app-shell`) and SHALL NOT affect the rest of the
page.

#### Scenario: A card just approved is counted when the page is opened again

- **GIVEN** a signed-in learner with two vocabulary cards waiting in review, both without audio: hoeren-hallani for "hören" (Hungarian "hallani"), whose chosen example "Ich höre Musik." has a favourite picture, and sehen-latni for "sehen" (Hungarian "látni") without examples
- **WHEN** the learner opens the Cards In Review page, clicks "Mark as reviewed" of hoeren-hallani and, once "Card marked as reviewed" is shown, reloads the page
- **THEN** the button "Generate audio for 1 cards" is shown, and "sehen" is the only card listed

#### Scenario: Counting fails

- **GIVEN** a signed-in learner with the vocabulary card "sehen" waiting in review and the reviewed vocabulary card "hören" without audio
- **WHEN** the learner opens the Cards In Review page and finding the cards that miss audio fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the field "German translation" shows "sehen" and no button to generate audio is shown

### Requirement: Making the missing audio

Clicking the button SHALL make audio for every text that misses it, of every card counted, and add it to
its card for good. Audio the card already has for its texts SHALL be kept and not made again. When the
German and the Hungarian text are the same and miss audio, each SHALL be read in its own language. The
rules of "Spoken text" and "Audio without silence" apply.

#### Scenario: All four texts of a card get audio

- **GIVEN** a signed-in learner with the enabled voices Test Voice DE for German and Test Voice HU for Hungarian, both male and of the model Eleven v3, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** verstehen-erteni has playable audio for "verstehen", "Ich verstehe Deutsch.", "érteni" and "Értem a németet."

#### Scenario: Only the missing audio is made

- **GIVEN** a signed-in learner with the enabled voices Test Voice DE for German and Test Voice HU for Hungarian, both male and of the model Eleven v3, no remembered AI calls, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), which has audio only for "verstehen", made with the model Eleven Turbo v2.5
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** verstehen-erteni still has the same audio for "verstehen", and new playable audio for "érteni", "Ich verstehe Deutsch." and "Értem a németet."
- **AND** the product remembers exactly three AI calls

#### Scenario: The same text in both languages without audio

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and only the reviewed vocabulary card modern for "modern" (Hungarian "modern") without examples and audio
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** modern has exactly two audios, "modern" read in German and "modern" read in Hungarian

### Requirement: Voice that reads a card

Each text SHALL be read by the learner's first voice for its language, in the order of the Voices page,
that is enabled and has a gender (see "A voice without a gender is never used"), with that voice's model.

#### Scenario: Disabled voices and voices without a gender are passed over

- **GIVEN** a signed-in learner with four German voices added in this order: "Voice A", disabled and male, "Voice B", enabled without a gender, "Voice C", enabled and female, and "Voice D", enabled and male, and with the enabled male Hungarian voice "Voice E"
- **AND** only the reviewed vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples and audio
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** "Haus" was read by "Voice C" and "ház" by "Voice E", each with its own model

### Requirement: Words are pronounced as in their sentence

With the models Eleven v4 and Eleven Turbo v2.5, the German word and the Hungarian translation SHALL be
read with the chosen example's sentence in the same language given as context, so that they are pronounced
as they are there. The sentence SHALL NOT be heard in the word's audio. Without a chosen example, and for
sentences, no context is given.

#### Scenario: The sentence is given as context

- **GIVEN** a signed-in learner with the enabled male voices Test Voice DE for German, of the model Eleven v4, and Test Voice HU for Hungarian, of the model Eleven Turbo v2.5, and only the reviewed vocabulary card umfahren-elut for "umfahren" (Hungarian "elüt") without audio, with the chosen example "Er hat das Schild umgefahren." (Hungarian "Elütötte a táblát.")
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** ElevenLabs was asked to read only "umfahren", with the context "Er hat das Schild umgefahren.", and only "elüt", with the context "Elütötte a táblát."
- **AND** it was asked to read both sentences without a context

#### Scenario: A word without a chosen example

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v4, and only the reviewed vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** ElevenLabs was asked to read "Haus" without a context

### Requirement: What is remembered about a card's audio

For each audio of a card the product SHALL remember the text it reads, its language, the voice and the
model that made it, and that it is the audio chosen for this text.

#### Scenario: Voice and model are remembered

- **GIVEN** a signed-in learner with the enabled male voices Test Voice DE for German, of the model Eleven v4, and Test Voice HU for Hungarian, of the model Eleven v3, and only the reviewed vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples and audio
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** haus-haz has exactly two audios, each the chosen one for its text: "Haus" in German by Test Voice DE with Eleven v4, and "ház" in Hungarian by Test Voice HU with Eleven v3

### Requirement: Cards with all their audio become ready

A card whose missing audio was made SHALL be ready to study; one that was ready stays ready. Nothing else
about it SHALL change: its content, pictures, flag, learning state, repetitions, due date and learning
history stay as they were. The counts of the home page and the Sources page SHALL follow without reloading
the app. A reviewed card that already had all its audio is not counted and SHALL stay reviewed.

#### Scenario: A reviewed card becomes ready

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) holding only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, flagged, in the new state and due yesterday, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.") and its favourite yellow picture
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **WHEN** the learner clicks "Close" and follows the link "Learn language"
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"
- **AND** the Cards page of goethe-a1 shows the row verstehen-erteni with the Readiness "READY", the State "NEW" and the Reps "0"
- **AND** verstehen-erteni is still flagged and due yesterday, and its yellow picture is still a favourite

#### Scenario: A ready card keeps its progress

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and only the ready vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples and audio, in the review state with 5 repetitions and due in 3 days
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** haus-haz has audio for "Haus" and "ház" and is still ready, in the review state with 5 repetitions and due in 3 days

### Requirement: Audio a card no longer needs

When a card's missing audio has been made, the product SHALL delete for good the audio of this card that
reads none of the texts needing audio, such as the sentence of an example that is no longer chosen.

#### Scenario: Another example was chosen

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and only the ready vocabulary card haus for "Haus" without translations, with the examples "Wir kaufen ein Haus." and "Das Haus ist groß.", the second chosen, and with audio for "Haus" and "Wir kaufen ein Haus."
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** haus has audio for exactly "Haus", the same as before, and "Das Haus ist groß."
- **AND** the audio for "Wir kaufen ein Haus." no longer exists

### Requirement: Audio progress dialog

Clicking the button SHALL open a dialog titled "Creating Audio". Under the heading "Audio" it SHALL show
how many of the cards are finished with success, as "1 / 2", and one mark per card, named by its German
word, the earliest due card first. A mark SHALL tell by its look and for assistive technology whether the
card is waiting, in progress, completed or failed.

#### Scenario: The dialog opens

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** a dialog with the heading "Creating Audio" is shown

#### Scenario: Every card shows its own progress

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and two reviewed vocabulary cards without examples and audio: verstehen-erteni for "verstehen" (Hungarian "érteni"), due 2 days ago, and sprechen-beszelni for "sprechen" (Hungarian "beszélni"), due yesterday
- **AND** reading "beszélni" takes longer than reading the other texts
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the dialog shows the marks "verstehen" and "sprechen", in this order
- **WHEN** all texts but "beszélni" have been read
- **THEN** the dialog shows "1 / 2", with "verstehen" completed and "sprechen" in progress
- **WHEN** "beszélni" has been read
- **THEN** the dialog shows "2 / 2" and "sprechen" is completed

### Requirement: Step of a card in the audio progress dialog

Pointing at a card's mark SHALL show its German word with the step: "Queued" while waiting, "Generating
audio..." once in progress, then 'Generated "<text>"' for the text read last, cut after 30 characters and
followed by "..." when longer, "Updating card..." while it is saved, and "Done", or the failure, at the
end. Assistive technology SHALL get this too.

#### Scenario: Steps of a card

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and only the reviewed vocabulary card fahren for "fahren" without translations and audio, with the chosen example "Wir fahren morgen mit dem Zug nach Berlin."
- **AND** reading "fahren" takes a while, reading the sentence takes longer, and saving the card takes a while
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and points at the mark "fahren"
- **THEN** the hint reads "fahren: Generating audio...", then 'fahren: Generated "fahren"', and once the sentence has been read "fahren: Updating card..."
- **AND** it reads "fahren: Done" at the end

#### Scenario: A long text is cut

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and only the reviewed vocabulary card fahren for "fahren" without translations and audio, with the chosen example "Wir fahren morgen mit dem Zug nach Berlin."
- **AND** reading the sentence takes a while and reading "fahren" takes longer
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards", points at the mark "fahren" and the sentence has been read
- **THEN** the hint reads 'fahren: Generated "Wir fahren morgen mit dem Zug ..."'

### Requirement: Texts read at the same time

The product SHALL have at most three texts read at the same time, taking them card by card; a card waits
until every text of the cards before it has been started. Below the cards, the dialog SHALL show under
the heading "Audio API" how many texts are being read, as "<n> active", and how many texts of cards in
progress are not started yet, as "<n> waiting", also when none are.

#### Scenario: Running and waiting texts are counted

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and two reviewed vocabulary cards without audio: verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), due 2 days ago, and sprechen-beszelni for "sprechen" (Hungarian "beszélni") without examples, due yesterday
- **AND** no text is read to its end yet
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the dialog shows "Audio API" with "3 active" and "1 waiting"
- **AND** "verstehen" is in progress, and "sprechen" is waiting with the hint "sprechen: Queued"
- **WHEN** all texts of both cards have been read
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2"

### Requirement: Closing the audio progress dialog

While audio is being made the dialog SHALL NOT be closable, neither with Escape nor by clicking beside
it, and the button to generate audio SHALL NOT be shown. When all cards are finished, completed or
failed, or no audio can be made at all (see "A language without a voice" and "Voices that cannot be
loaded"), the dialog SHALL offer the button "Close" and stay open until the learner uses it.

#### Scenario: The dialog stays until all cards are finished

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, whose audio takes a while to make, and only the reviewed vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards", and presses Escape and clicks beside the dialog before the audio is made
- **THEN** the dialog "Creating Audio" is still shown, without a button "Close"
- **WHEN** the audio is made
- **THEN** the message "Audio generated successfully for 1 card!" and the button "Close" are shown
- **WHEN** the learner clicks "Close"
- **THEN** the dialog is gone

### Requirement: Result of making audio

When all cards are finished, a message SHALL report how many got their audio: "Audio generated
successfully for 1 card!", or "for 2 cards!" and so on. When cards failed, a second message, marked as an
error, SHALL read "Failed to generate audio for 1 card.", or "for 2 cards." and so on. A message about no
card SHALL NOT be shown. The button SHALL then follow the cards that still miss audio.

#### Scenario: The button is gone after all audio was made

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and two reviewed vocabulary cards without audio: verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.") and sprechen-beszelni for "sprechen" (Hungarian "beszélni") with the chosen example "Ich spreche Deutsch." (Hungarian "Németül beszélek.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the message "Audio generated successfully for 2 cards!" is shown, and no message beginning with "Failed to generate audio"
- **WHEN** the learner clicks "Close"
- **THEN** no button to generate audio is shown

### Requirement: Cards whose audio cannot be made

When a text of a card cannot be read or the card cannot be saved, the card SHALL fail as a whole: it keeps
exactly the audio and the readiness it had. The other cards are still finished. The hint of its mark SHALL
read "<German word>: Error - <reason>", the reason being "Audio generation failed" for a text that cannot
be read, "The card no longer exists" for a card deleted meanwhile, and otherwise that of the failure.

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

### Requirement: A language without a voice

The learner SHALL have a voice that may be used for the language of every text needing audio on the
counted cards, also of a text that already has its audio. Otherwise no audio SHALL be made for any card
and no text read. A message marked as an error SHALL read "Batch audio
creation failed: No enabled voice configurations for languages: " followed by "de" for German, "hu" for
Hungarian or "de, hu" for both. The dialog SHALL show no marks and offer "Close".

#### Scenario: The Hungarian voice is disabled

- **GIVEN** a signed-in learner with two male voices of the model Eleven v3, the enabled German voice "Enabled German Voice" and the disabled Hungarian voice "Disabled Hungarian Voice", no remembered AI calls, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe." (Hungarian "Értem.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the dialog "Creating Audio" and the message "Batch audio creation failed: No enabled voice configurations for languages: hu" are shown
- **AND** verstehen-erteni is still reviewed and has no audio, and the product remembers no AI call
- **WHEN** the learner clicks "Close"
- **THEN** the button "Generate audio for 1 cards" is shown

#### Scenario: No voices at all

- **GIVEN** a signed-in learner without voices, and only the reviewed vocabulary card haus-haz for "Haus" (Hungarian "ház") without audio
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Batch audio creation failed: No enabled voice configurations for languages: de, hu" is shown

#### Scenario: The language of a text that already has audio

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3 as the only voice, no remembered AI calls, and only the reviewed vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, which has audio only for "ház"
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Batch audio creation failed: No enabled voice configurations for languages: hu" is shown
- **AND** haus-haz is still reviewed with its audio for "ház" only, and the product remembers no AI call

### Requirement: Voices that cannot be loaded

After the click the learner's voices SHALL be loaded before any text is read. When loading them fails,
also because ElevenLabs cannot be reached, no audio SHALL be made for any card, no text read and every
card stays as it was. A message marked as an error SHALL read "Batch audio creation failed: Failed to
fetch voice configurations". The dialog SHALL show no marks and offer "Close", and the learner can try
again with the button afterwards.

#### Scenario: ElevenLabs cannot be reached when making audio starts

- **GIVEN** a signed-in learner with the enabled voices Test Voice DE for German and Test Voice HU for Hungarian, both male and of the model Eleven v3, no remembered AI calls, and only the reviewed vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples and audio
- **AND** ElevenLabs answers every request with a failure
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Batch audio creation failed: Failed to fetch voice configurations" is shown, marked as an error, and no message beginning with "Failed to generate audio"
- **AND** the dialog "Creating Audio" shows no marks and the button "Close"
- **AND** haus-haz is still reviewed and has no audio, and the product remembers no AI call
- **WHEN** the learner clicks "Close"
- **THEN** the dialog is gone and the button "Generate audio for 1 cards" is shown
- **WHEN** ElevenLabs answers again and the learner clicks the button
- **THEN** the message "Audio generated successfully for 1 card!" is shown, and haus-haz has audio for "Haus" and "ház" and is ready

### Requirement: Leaving while audio is being made

Leaving or reloading the page while audio is being made SHALL end the work: cards already completed keep
their audio and stay ready, every other card stays as it was and is counted when the page is opened again.

#### Scenario: Reloading before a card is finished

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and two reviewed vocabulary cards without translations, examples and audio: haus for "Haus", due 2 days ago, and hund for "Hund", due yesterday, whose reading takes a while
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and reloads the page once "Haus" is completed and before "Hund" is read
- **THEN** the button "Generate audio for 1 cards" is shown and no dialog
- **AND** haus is ready with its audio, and hund is still reviewed and has no audio

### Requirement: Audio of cards in the usage log

Every text read for a card SHALL be logged as an audio call (see `ai-usage-tracking`), also when the card
fails in the end. A text that the provider refused to read SHALL NOT be logged.

#### Scenario: Audio calls appear in the usage log

- **GIVEN** a signed-in learner with the enabled voices Test Voice DE for German and Test Voice HU for Hungarian, both male and of the model Eleven v3, no remembered AI calls, and only the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and, once "Audio generated successfully for 1 card!" is shown, opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly four rows, all with Type "AUDIO", Model "eleven_v3" and Operation "Audio Generation"
- **AND** their Usage is "9 chars", "6 chars", "21 chars" and "16 chars", in any order

#### Scenario: A card that fails is logged for what was read

- **GIVEN** a signed-in learner with enabled male voices of the model Eleven v3 for German and Hungarian, no remembered AI calls, and only the reviewed vocabulary card hund-kutya for "Hund" (Hungarian "kutya") without examples and audio
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and ElevenLabs reads "Hund" but refuses to read "kutya"
- **THEN** the product remembers exactly one AI call, with 4 characters

### Requirement: Generating audio on every screen size

The button to generate audio SHALL stay in view while the learner scrolls the Cards In Review page,
together with the counter of remaining cards (see `card-approval`), neither covering the other. On a
phone-sized screen both and the dialog SHALL fit the screen without scrolling sideways; with many cards
the dialog scrolls inside itself, and "Close" can always be reached.

#### Scenario: Many cards on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with the enabled male German voice Test Voice DE of the model Eleven v3, four vocabulary cards waiting in review without favourite pictures, and 60 reviewed vocabulary cards, "Wort 1" to "Wort 60", without translations, examples and audio
- **WHEN** the learner opens the Cards In Review page and scrolls down to its end
- **THEN** the button "Generate audio for 60 cards" and the counter showing 4 are within the screen before and after scrolling, and neither covers the other
- **AND** the page does not scroll sideways, and every field and button of the last card can be scrolled to where neither covers it
- **WHEN** the learner taps the button and all cards are finished
- **THEN** the dialog shows "60 / 60" and does not scroll sideways, and "Close" is within the screen
- **WHEN** the learner taps "Close"
- **THEN** the dialog is gone

### Requirement: Who may have audio made for cards

Seeing which cards miss audio and having it made and added to a card SHALL each require a signed-in
learner allowed to create decks. Anyone else is refused as forbidden: no provider is asked, and the card
stays unchanged.

#### Scenario: Generating audio requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, the enabled male German voice Test Voice DE of the model Eleven v3, no remembered AI calls, and the reviewed vocabulary card haus for "Haus" without audio
- **WHEN** the learner's requests ask for the cards that miss audio and, from the app's own site, to have audio made for haus
- **THEN** each request is refused as forbidden
- **AND** haus is still reviewed and has no audio, and the product remembers no AI call
