## ADDED Requirements

### Requirement: Texts of a sentence card that need audio

A sentence card SHALL need audio for its German sentence and its Hungarian translation. When it holds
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

### Requirement: Texts of a grammar card that need audio

A grammar card SHALL need audio only for its German sentence, the first one when it holds several, chosen
or not. The text to read SHALL be the sentence with the words of every gap in place and without the
brackets around them (see "Gaps in a grammar sentence" in `card-study`); the card itself keeps its gaps.
Its Hungarian translation, hint and grammar topic SHALL NOT need audio.

#### Scenario: The brackets of a gap are not read

- **GIVEN** a signed-in learner with the enabled voices Test Voice DE for German and Test Voice HU for Hungarian, both male and of the model Eleven v3, no remembered AI calls, and the source "Grammar A1" (identifier grammar-a1) holding only the reviewed grammar card grammar-audio-strip from page 3 without audio, for "Ich gehe [jeden] Tag in die Schule." translated as "Minden nap iskolába megyek." in Hungarian
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** grammar-audio-strip has exactly one audio, playable and reading "Ich gehe jeden Tag in die Schule." in German
- **AND** the product remembers exactly one AI call, with 33 characters
- **AND** grammar-audio-strip is ready to study and still has the German sentence "Ich gehe [jeden] Tag in die Schule."

#### Scenario: Several gaps without a Hungarian voice

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3 as the only voice, and only the reviewed grammar card perfekt-zwei for "Ich [habe] gestern Pizza [gegessen]." translated as "Tegnap pizzát ettem." in Hungarian, with the hint "essen" and without audio
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** perfekt-zwei has audio only for "Ich habe gestern Pizza gegessen." and is ready to study

#### Scenario: Changing only the gaps needs no new audio

- **GIVEN** a signed-in learner whose only card is the ready grammar card grammar-hint-edit-card for "Heute [bin] ich müde.", with audio for "Heute bin ich müde."
- **WHEN** the learner selects "müde" in the field "German sentence" on its Edit Card page, clicks "Add Gap from Selection" and "Update", and opens the Cards In Review page
- **THEN** no button to generate audio is shown

#### Scenario: Audio that reads the brackets does not count

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and only the ready grammar card hund-laeuft for "Der Hund [läuft] schnell.", with one audio, reading "Der Hund [läuft] schnell."
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** hund-laeuft has exactly one audio, reading "Der Hund läuft schnell."

### Requirement: Voices take turns

The voices of a language that may be used SHALL take turns from card to card, in the order of the Voices
page: the first card of the progress dialog is read by the first voice, the second card by the second, and
after the last voice the first follows again. Every card takes a turn in each language, also when it needs
no audio in it. A voice added with two models takes two turns. Each click on the button starts with the
first voice again.

#### Scenario: Voices take turns from card to card

- **GIVEN** a signed-in learner with the enabled male voices, all of the model Eleven v3, "German Voice A" (Test Voice DE) and "German Voice B" (Multilingual Voice) for German, added in this order, and "Hungarian Voice" (Test Voice HU) for Hungarian
- **AND** two reviewed vocabulary cards without audio: verstehen-erteni for "verstehen" (Hungarian "érteni") with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), due 2 days ago, and sprechen-beszelni for "sprechen" (Hungarian "beszélni") with the chosen example "Ich spreche Deutsch." (Hungarian "Németül beszélek."), due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the message "Audio generated successfully for 2 cards!" is shown
- **AND** both German texts of verstehen-erteni were read by "German Voice A" and both of sprechen-beszelni by "German Voice B"
- **AND** all four Hungarian texts were read by "Hungarian Voice"

#### Scenario: Turns across kinds of cards

- **GIVEN** a signed-in learner with four enabled male voices of the model Eleven v3, added in this order: "German Voice A" and "German Voice B" for German, "Hungarian Voice A" and "Hungarian Voice B" for Hungarian
- **AND** three reviewed cards without audio: the vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, due 3 days ago, the grammar card hund-laeuft for "Der Hund [läuft] schnell.", due 2 days ago, and the sentence card guten-abend for "Guten Abend!" (Hungarian "Jó estét!"), due yesterday
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 3 cards" and all cards are finished
- **THEN** "Haus" was read by "German Voice A", "Der Hund läuft schnell." by "German Voice B" and "Guten Abend!" by "German Voice A"
- **AND** "ház" and "Jó estét!" were both read by "Hungarian Voice A"

#### Scenario: One voice with two models

- **GIVEN** a signed-in learner with Test Voice DE added twice for German, first with the model Eleven v3 and then with Eleven v4, both male and enabled, and two reviewed grammar cards without audio: hund-laeuft for "Der Hund [läuft] schnell.", due 2 days ago, and perfekt-zwei for "Ich [habe] gestern Pizza [gegessen].", due yesterday
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** hund-laeuft has audio made with Eleven v3 and perfekt-zwei audio made with Eleven v4

#### Scenario: Every click starts with the first voice

- **GIVEN** a signed-in learner with two enabled German voices added in this order, Test Voice DE of the model Eleven v4, male, and the Gemini voice Kore, female, and two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", and Gemini refuses to read
- **THEN** the message "Failed to generate audio for 1 card." is shown
- **WHEN** the learner clicks "Close" and then "Generate audio for 1 cards", and the card is finished
- **THEN** abend is ready with audio for "Guten Abend!" by Test Voice DE

### Requirement: Names of cards in the progress dialog

The progress dialog SHALL name a vocabulary card by its German word, and a sentence or grammar card by its
German sentence as written on the card, the first one when it holds several, with the gaps of a grammar
card in brackets. A card without this text SHALL be named by its identifier.

#### Scenario: Names of the marks

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and four reviewed cards without audio: the grammar card hund-laeuft for "Der Hund [läuft] schnell.", due 4 days ago, the vocabulary card haus-haz for "Haus" (Hungarian "ház"), due 3 days ago, the sentence card guten-abend for "Guten Abend!" (Hungarian "Jó estét!"), due 2 days ago, and the sentence card ohne-deutsch without a German sentence (Hungarian "Szia!"), due yesterday
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 4 cards" and all cards are finished
- **THEN** the dialog shows "4 / 4" and the marks "Der Hund [läuft] schnell.", "Haus", "Guten Abend!" and "ohne-deutsch", in this order

### Requirement: Every voice model makes audio for cards

Voices of every model the product offers (see "Voice models") SHALL make audio for cards, also when the
voices of one card or of different cards have different providers. A card that is to be read by a voice
whose model is not offered SHALL fail with the reason "Audio generation failed" without asking any
provider. The product SHALL NOT let another voice step in for a voice that cannot read.

#### Scenario: Each ElevenLabs model

- **GIVEN** a signed-in learner with the enabled male voices "German Voice" (Test Voice DE) for German and "Hungarian Voice" (Test Voice HU) for Hungarian, both, in turn, of the model Eleven v3, Eleven v4 and Eleven Turbo v2.5, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe." (Hungarian "Értem.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** verstehen-erteni has playable audio for "verstehen" and "Ich verstehe." by Test Voice DE and for "érteni" and "Értem." by Test Voice HU, all made with that model

#### Scenario: Gemini voices

- **GIVEN** a signed-in learner with the enabled Gemini voices Kore for German, female, and Puck for Hungarian, male, and only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe." (Hungarian "Értem.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** verstehen-erteni has playable audio for "verstehen" and "Ich verstehe." by Kore and for "érteni" and "Értem." by Puck, all made with the model Gemini 3.1 Flash TTS

#### Scenario: One provider refuses

- **GIVEN** a signed-in learner with two enabled German voices added in this order, Test Voice DE of the model Eleven v4, male, and the Gemini voice Kore, female, and two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", and Gemini refuses to read
- **THEN** the messages "Audio generated successfully for 1 card!" and "Failed to generate audio for 1 card." are shown
- **AND** morgen is ready with audio by Test Voice DE, and abend is still reviewed and has no audio

#### Scenario: A voice whose model is not offered

- **GIVEN** a signed-in learner with two enabled male German voices added in this order, "Voice D" of the model "eleven_v1", which is not offered, and Test Voice DE of the model Eleven v4, no remembered AI calls, and two reviewed sentence cards without translations and audio: morgen for "Guten Morgen!", due 2 days ago, and abend for "Guten Abend!", due yesterday
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the messages "Audio generated successfully for 1 card!" and "Failed to generate audio for 1 card." are shown
- **AND** the hint of the failed card reads "Guten Morgen!: Error - Audio generation failed"
- **AND** abend is ready with audio by Test Voice DE, morgen is still reviewed and has no audio, and the product remembers exactly one AI call

## MODIFIED Requirements

### Requirement: Generate audio button

While reviewed or ready vocabulary, sentence and grammar cards of any source miss audio, the Cards In
Review page (see `card-approval`) SHALL show a button reading "Generate audio for N cards", N being the
number of all of them together, also when no card waits in review. It SHALL be named "Generate audio for
cards" for assistive technology. Drafts, cards waiting in review and known cards SHALL NOT be counted.
Without such cards the button SHALL NOT be shown.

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

#### Scenario: All kinds of cards are counted together

- **GIVEN** a signed-in learner with four reviewed cards without audio: the vocabulary card haus-haz for "Haus" (Hungarian "ház"), the sentence card guten-abend for "Guten Abend!" (Hungarian "Jó estét!"), the grammar card hund-laeuft for "Der Hund [läuft] schnell." and the simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit."
- **AND** the draft sentence card danke for "Vielen Dank!" and the grammar card gehen-perfekt for "Ich bin nach Hause [gegangen]." waiting in review, both without audio
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Generate audio for 3 cards" is shown

### Requirement: Voice that reads a card

Each text SHALL be read by a voice for its language that is enabled and has a gender (see "A voice
without a gender is never used"), with that voice's model. All texts of a card that are made for one
language SHALL be read by the same voice; which one follows from "Voices take turns". Audio the card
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

### Requirement: Audio progress dialog

Clicking the button SHALL open a dialog titled "Creating Audio". Under the heading "Audio" it SHALL show
how many of the cards are finished with success, as "1 / 2", and one mark per card of any kind, the
earliest due card first. A mark SHALL be named after its card (see "Names of cards in the
progress dialog") and tell by its look and for assistive technology whether the card is waiting, in
progress, completed or failed.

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

Pointing at a card's mark SHALL show the card's name (see "Names of cards in the progress dialog") with
the step: "Queued" while waiting, "Generating audio..." once in progress, then 'Generated "<text>"' for
the text read last, cut after 30 characters and followed by "..." when longer, "Updating card..." while it
is saved, and "Done", or the failure, at the end. Assistive technology SHALL get this too.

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

#### Scenario: Steps of a grammar card

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and only the reviewed grammar card hund-laeuft for "Der Hund [läuft] schnell." without audio
- **AND** reading the sentence takes a while, and saving the card takes a while
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and points at the mark "Der Hund [läuft] schnell."
- **THEN** the hint reads "Der Hund [läuft] schnell.: Generating audio...", then "Der Hund [läuft] schnell.: Updating card..." once the sentence has been read, and "Der Hund [läuft] schnell.: Done" at the end

### Requirement: Cards whose audio cannot be made

When a text of a card cannot be read or the card cannot be saved, the card SHALL fail as a whole: it keeps
exactly the audio and the readiness it had. The other cards are still finished. The hint of its mark SHALL
read "<name>: Error - <reason>", the reason being "Audio generation failed" for a text that cannot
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
