## ADDED Requirements

### Requirement: Cards are read aloud while studying

On the study page (see `card-study`) the product SHALL read the shown side of a card aloud by itself, without a click:
the front when the card appears, the back when its answer is revealed, however it is revealed. It SHALL play only audio
the card already has and SHALL NOT have any made. The start screen, the preview of new cards and "All caught up!" SHALL be
silent.

#### Scenario: Both sides of a vocabulary card are heard

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card test-audio-card from page 9, due now, for "Hallo" (Hungarian "helló") with the chosen example "Hallo, wie geht es dir?" (Hungarian "Helló, hogy vagy?"), with audio for all four texts, and no remembered AI calls
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** nothing is heard
- **WHEN** the learner presses "Start study session"
- **THEN** the heading "helló" is shown, and "helló" and then "Helló, hogy vagy?" are heard
- **WHEN** the learner clicks the heading "helló"
- **THEN** the heading "Hallo" is shown, and "Hallo" and then "Hallo, wie geht es dir?" are heard
- **AND** the product remembers no AI call

#### Scenario: Revealing with a key

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, with audio for both texts, its answer hidden and "ház" already read
- **WHEN** the learner presses Enter
- **THEN** "Haus" is heard

#### Scenario: The preview of new cards is silent

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1), which introduces new cards before studying, holding only the ready vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, in the new state and due now, with audio for both texts
- **WHEN** the learner presses "Start study session" and the preview of new cards is shown
- **THEN** nothing is heard
- **WHEN** the learner goes on to study and the heading "ház" is shown
- **THEN** "ház" is heard

### Requirement: What is read of a vocabulary card

The front of a vocabulary card SHALL be read as its Hungarian translation and then the Hungarian sentence of its chosen
example, the back as its German word and then the German sentence. Without a chosen example, or without its sentence in
that language, only the word or translation is read. A side without its word or translation SHALL be silent. Nothing else
on the card, such as its forms, is read.

#### Scenario: Only the chosen example is read

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" with the form "Häuser" (Hungarian "ház"), with the examples "Wir kaufen ein Haus." (Hungarian "Házat veszünk.") and the chosen "Das Haus ist groß." (Hungarian "A ház nagy."), with audio for all six texts
- **WHEN** the learner starts a study session of goethe-a1 and the front has been read
- **THEN** exactly "ház" and "A ház nagy." were heard, in this order
- **WHEN** the learner reveals the card and the back has been read
- **THEN** exactly "Haus" and "Das Haus ist groß." were heard since, in this order

#### Scenario: A card without a Hungarian translation

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card satz-nur, due now, for "Haus" without a Hungarian translation, with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), with audio for "Haus", "Das Haus ist groß." and "A ház nagy."
- **WHEN** the learner starts a study session of goethe-a1 and the front is shown
- **THEN** nothing is heard
- **WHEN** the learner reveals the card
- **THEN** "Haus" and then "Das Haus ist groß." are heard

### Requirement: What is read of a sentence card

The front of a sentence card SHALL be read as the Hungarian translation of its chosen sentence, the back as its German
sentence. A side that shows no sentence (see "Missing parts of a sentence card" in `card-study`) SHALL be silent.

#### Scenario: Both sides of a sentence card are heard

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding only the ready sentence card speech-audio-test, due now, for the chosen sentence "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian and "Good morning, how are you?" in English, with audio for the German and the Hungarian text
- **WHEN** the learner opens the study page of speech-a1 and presses "Start study session"
- **THEN** the flashcard shows "Jó reggelt, hogy van?", and exactly this text is heard
- **WHEN** the learner clicks "Jó reggelt, hogy van?" on the flashcard
- **THEN** the flashcard shows "Guten Morgen, wie geht es Ihnen?", and exactly this text is heard

#### Scenario: A sentence that is not chosen is not read

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding only the ready sentence card saetze-abend, due now, with the sentence "Guten Abend!" (Hungarian "Jó estét!") that is not chosen, with audio for both texts
- **WHEN** the learner starts a study session of speech-a1 and reveals the card
- **THEN** nothing is heard on either side

### Requirement: What is read of a grammar card

The front of a grammar card SHALL always be silent, so that it does not give the missing words away. Once revealed, the
card SHALL be read as the German sentence of its chosen sentence with the words of every gap in place (see "Texts of a
grammar card that need audio"). Its Hungarian translation, hint and grammar topic SHALL NOT be read.

#### Scenario: A grammar card is heard only after the reveal

- **GIVEN** a signed-in learner who has front audio on, with the source "Grammar A1" (identifier grammar-a1) holding only the ready grammar card grammar-test-card, due now, for the chosen sentence "Ich gehe [jeden] Tag in die Schule." (Hungarian "Minden nap iskolába megyek."), with audio for "Ich gehe jeden Tag in die Schule."
- **WHEN** the learner starts a study session of grammar-a1 and the sentence with its gap is shown
- **THEN** nothing is heard
- **WHEN** the learner reveals the card
- **THEN** exactly "Ich gehe jeden Tag in die Schule." is heard

### Requirement: Simple cards are silent

Nothing SHALL be read of a simple card, neither on its front nor on its back.

#### Scenario: Studying a simple card

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", due now
- **WHEN** the learner starts a study session of ckad-prep and reveals the card
- **THEN** nothing is heard on either side
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Texts are read one after the other

The texts of a side SHALL be heard one at a time: the sentence begins only when the word or translation has ended.

#### Scenario: The sentence waits for the word

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the vocabulary card haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), with audio for all four texts, its answer hidden
- **WHEN** the learner reveals the card
- **THEN** "Haus" is heard, and "Das Haus ist groß." is not heard yet
- **WHEN** "Haus" has ended
- **THEN** "Das Haus ist groß." is heard

### Requirement: Audio chosen for a text is played

Each text SHALL be played with the audio chosen for it (see "What is remembered about a card's audio"), also when its voice
has since been disabled or deleted. Audio that is not the chosen one SHALL NOT be played. When the chosen audio of a text
exists in both languages, the one in the language of the side shown is played; when it exists only in the other language,
that one is played.

#### Scenario: Only the chosen voice is heard

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus for "Haus" without translations and examples, due now, with two audios for "Haus": one by Test Voice DE that is not the chosen one, and the chosen one by Multilingual Voice
- **AND** the learner has disabled Multilingual Voice on the Voices page
- **WHEN** the learner starts a study session of goethe-a1 and reveals the card
- **THEN** "Haus" is heard once, read by Multilingual Voice

#### Scenario: The same text in both languages

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card modern, due now, for "modern" (Hungarian "modern") with the chosen example "Das ist modern." (Hungarian "Ez modern."), with a chosen German and a chosen Hungarian audio for "modern", and audio for both sentences
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the Hungarian audio of "modern" and then "Ez modern." are heard
- **WHEN** the learner reveals the card
- **THEN** the German audio of "modern" and then "Das ist modern." are heard

#### Scenario: Audio of the other language stands in

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card modern, due now, for "modern" (Hungarian "modern") without examples, which has one audio, reading "modern" in German
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the German audio of "modern" is heard

### Requirement: Turning a card over changes what is heard

Turning a card over SHALL silence the side being read at once, also a text still to follow, and read the side now shown
from its beginning. Hiding the answer again reads the front again. When the front is silent, because it is a grammar card,
has no text to read or front audio is off, hiding the answer SHALL NOT interrupt what is being read.

#### Scenario: Revealing silences the front

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the vocabulary card haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), with audio for all four texts, hearing "ház" with "A ház nagy." to follow
- **WHEN** the learner reveals the card
- **THEN** "ház" is silent at once, "A ház nagy." is not heard, and "Haus" and then "Das Haus ist groß." are heard
- **WHEN** the learner hides the answer while "Haus" is being read
- **THEN** "Haus" is silent at once, "Das Haus ist groß." is not heard, and "ház" and then "A ház nagy." are heard
- **WHEN** the learner reveals the card again
- **THEN** "Haus" and then "Das Haus ist groß." are heard again

#### Scenario: Hiding the answer of a grammar card

- **GIVEN** a signed-in learner studying the source "Grammar A1" (identifier grammar-a1) with the revealed grammar card for the chosen sentence "Ich gehe [jeden] Tag in die Schule.", hearing "Ich gehe jeden Tag in die Schule."
- **WHEN** the learner hides the answer
- **THEN** "Ich gehe jeden Tag in die Schule." is read to its end

### Requirement: The same texts are not read twice in a row

While a card stays shown, a side whose texts are exactly those read last SHALL NOT be read again, and if they are still being
read, they SHALL go on without starting over. When a card is shown anew, also the same card again, reading SHALL start
afresh.

#### Scenario: Front and back are the same

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card modern, due now, for "modern" (Hungarian "modern") without examples, which has one audio, reading "modern" in German
- **WHEN** the learner starts a study session of goethe-a1, hears "modern" and then reveals the card
- **THEN** "modern" is not heard a second time

#### Scenario: Revealing a grammar card a second time

- **GIVEN** a signed-in learner studying the source "Grammar A1" (identifier grammar-a1) with the revealed grammar card for the chosen sentence "Ich gehe [jeden] Tag in die Schule.", whose audio "Ich gehe jeden Tag in die Schule." has been read
- **WHEN** the learner hides the answer and reveals it again
- **THEN** nothing is heard

#### Scenario: The same card comes back

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, in the new state and due now, with audio for both texts, at a time of day at least 20 minutes before the learner's midnight
- **WHEN** the learner starts a study session of goethe-a1, hears "ház", reveals the card, hears "Haus" and presses "Correct"
- **THEN** the flashcard shows "ház" again, and "ház" is heard again
- **WHEN** the learner reveals the card
- **THEN** "Haus" is heard again

### Requirement: Moving on silences the card

Grading and skipping SHALL be possible while a card is being read. Once the grading or the skip is saved, the card SHALL be
silent, also a text still to follow, and the next card is read when it appears. When saving fails, the card stays shown and
SHALL be read on.

#### Scenario: Grading while the card is read

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards in the new state, with audio for all their texts: haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), due two hours ago, and baum-fa for "Baum" (Hungarian "fa") without examples, due one hour ago
- **AND** the learner is studying goethe-a1 and has revealed haus-haz, hearing "Haus" with "Das Haus ist groß." to follow
- **WHEN** the learner, in turn, presses "Correct" and chooses "Skip Card" in the "Card actions" menu
- **THEN** in both cases "Haus" is silent and "Das Haus ist groß." is not heard
- **AND** the flashcard shows "fa", and "fa" is heard

#### Scenario: The last card is graded

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with its only card left, the revealed vocabulary card haus-haz in the review state for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), hearing "Haus" with "Das Haus ist groß." to follow
- **WHEN** the learner presses "Correct"
- **THEN** "All caught up!" is shown and nothing more is heard

#### Scenario: Saving the grade fails

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the revealed vocabulary card haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), hearing "Haus" with "Das Haus ist groß." to follow
- **WHEN** the learner presses "Correct" and saving the grading fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Haus" is read to its end and "Das Haus ist groß." is heard after it

### Requirement: Leaving the study page silences the card

Leaving the study page or switching to another source SHALL silence the card at once, also a text still to follow.

#### Scenario: Going home while the card is read

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the revealed vocabulary card haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), hearing "Haus" with "Das Haus ist groß." to follow
- **WHEN** the learner follows the link "Learn language"
- **THEN** "Haus" is silent at once and "Das Haus ist groß." is not heard

#### Scenario: Switching to another source while the card is read

- **GIVEN** a signed-in learner with the sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), studying goethe-a1 with the revealed vocabulary card haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), hearing "Haus" with "Das Haus ist groß." to follow
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** "Ready to study?" is shown, "Haus" is silent and "Das Haus ist groß." is not heard

### Requirement: The front is silent while front audio is off

While front audio is off (see "Turning front audio off and on"), the front of every card SHALL be silent, also when the card
has audio for it. The back SHALL be read as usual. A change of the switch SHALL apply to the next session started or
continued, without reloading the app.

#### Scenario: Only the German side is heard

- **GIVEN** a signed-in learner who has turned front audio off, with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), with audio for all four texts
- **WHEN** the learner starts a study session of goethe-a1 and "ház" is shown
- **THEN** nothing is heard
- **WHEN** the learner reveals the card
- **THEN** "Haus" and then "Das Haus ist groß." are heard
- **WHEN** the learner hides the answer while "Haus" is being read
- **THEN** "Haus" is read to its end and "Das Haus ist groß." after it, and neither "ház" nor "A ház nagy." is heard
- **WHEN** both have been read and the learner reveals the card again
- **THEN** nothing is heard

#### Scenario: The front of a sentence card

- **GIVEN** a signed-in learner who has turned front audio off, with the source "Speech A1" (identifier speech-a1) holding only the ready sentence card guten-abend, due now, for the chosen sentence "Guten Abend!" (Hungarian "Jó estét!"), with audio for both texts
- **WHEN** the learner starts a study session of speech-a1 and "Jó estét!" is shown
- **THEN** nothing is heard
- **WHEN** the learner reveals the card
- **THEN** "Guten Abend!" is heard

#### Scenario: Turning front audio on between sessions

- **GIVEN** a signed-in learner who has turned front audio off, with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") without examples, with audio for both texts, who has started a study session of goethe-a1 and heard nothing while "ház" was shown
- **WHEN** the learner turns front audio on on the Voices page, opens the study page of goethe-a1 again without reloading the app and presses "Continue study session"
- **THEN** "ház" is heard

### Requirement: Front audio choice not known while studying

Until it is known whether front audio is on, the front SHALL be silent; when it turns out to be on while the front is
still shown, the front is then read. When the choice cannot be loaded, the app SHALL show its error notification (see
`app-shell`), and fronts stay silent. Studying and reading the back SHALL NOT be affected.

#### Scenario: The choice takes a while to load

- **GIVEN** a signed-in learner who has never changed front audio, whose choice takes a while to load, with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") without examples, with audio for both texts
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** "ház" is shown and nothing is heard
- **WHEN** the choice has loaded
- **THEN** "ház" is heard

#### Scenario: The choice cannot be loaded

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") without examples, with audio for both texts
- **WHEN** loading the front audio choice fails with the reason "Service unavailable", and the learner starts a study session of goethe-a1
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "ház" is shown and nothing is heard
- **WHEN** the learner reveals the card
- **THEN** "Haus" is heard

### Requirement: Cards without audio are studied in silence

A text the card has no audio for SHALL be left out, and the other text of the side is still read. This SHALL NOT be reported
as an error, and showing, revealing and grading the card SHALL work as usual.

#### Scenario: A vocabulary card without audio

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card test-audio-card from page 9, due now, for "Hallo" (Hungarian "helló") with the chosen example "Hallo, wie geht es dir?" (Hungarian "Helló, hogy vagy?"), without audio
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session" and clicks the heading "helló"
- **THEN** the heading "Hallo" is shown
- **WHEN** the learner clicks the heading "Hallo"
- **THEN** the heading "helló" is shown again
- **AND** nothing has been heard, and no notification beginning with "An error occurred." is shown

#### Scenario: A sentence card without audio

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding only the ready sentence card speech-audio-test, due now, for the chosen sentence "Guten Morgen, wie geht es Ihnen?" (Hungarian "Jó reggelt, hogy van?"), without audio
- **WHEN** the learner opens the study page of speech-a1, presses "Start study session" and clicks "Jó reggelt, hogy van?" on the flashcard
- **THEN** the flashcard shows "Guten Morgen, wie geht es Ihnen?"
- **AND** nothing has been heard, and no notification beginning with "An error occurred." is shown

#### Scenario: Only the word has audio

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), with audio only for "Haus" and "A ház nagy."
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** only "A ház nagy." is heard
- **WHEN** the learner reveals the card
- **THEN** only "Haus" is heard

### Requirement: Studying does not wait for audio

A card SHALL be shown, and can be revealed, graded and skipped, while its audio is still being fetched. The side shown SHALL
be read once its audio is there, in the usual order. Audio that arrives after the card was turned over or left SHALL NOT be
heard for the side or card that is gone.

#### Scenario: Slow audio is read once it is there

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), with audio for all four texts, of which "ház" takes longer to fetch than "A ház nagy."
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** "ház" is shown and nothing is heard yet
- **WHEN** the audio has been fetched
- **THEN** "ház" and then "A ház nagy." are heard

#### Scenario: The card is revealed before its audio is there

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") without examples, with audio for both texts that takes a while to fetch
- **WHEN** the learner starts a study session of goethe-a1 and reveals the card before anything is heard
- **THEN** the heading "Haus" and the button "Correct" are shown
- **WHEN** the audio has been fetched
- **THEN** only "Haus" is heard

### Requirement: Audio that fails while studying

When the audio of a text cannot be fetched, the app SHALL show its error notification (see `app-shell`); when it cannot be
played, no message is shown. In both cases the text SHALL be left out, the other text of the side is still read, and the card
can be revealed, graded and skipped as usual.

#### Scenario: One audio cannot be fetched

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus, due now, for "Haus" without translations, with the chosen example "Das Haus ist groß.", with audio for both texts
- **WHEN** the learner starts a study session of goethe-a1, fetching the audio of "Haus" fails with the reason "Service unavailable", and the learner reveals the card
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** only "Das Haus ist groß." is heard
- **AND** the button "Correct" is shown and grades the card

#### Scenario: One audio cannot be played

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with the vocabulary card haus for "Haus" without translations, with the chosen example "Das Haus ist groß.", its answer hidden, with audio for both texts, of which the one for "Haus" is damaged and cannot be played
- **WHEN** the learner reveals the card
- **THEN** "Das Haus ist groß." is heard
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: The Pomodoro does not interrupt a card's audio

Pausing, resuming and resetting the Pomodoro (see `study-pomodoro`), and its time running out, SHALL neither silence a card
that is being read nor start it over.

#### Scenario: Timer reset preserves the card's audio and the revealed answer

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card audio-card from page 1, due now, for the verb "lernen" (Hungarian "tanulni", English "learn") without examples, with audio only for "lernen"
- **AND** the learner has started a study session of goethe-a1, clicked the heading "tanulni" and hears "lernen", while audio-card has meanwhile become due only in 7 days
- **WHEN** the learner chooses "Reset Pomodoro" in the profile menu
- **THEN** a fresh Pomodoro is remembered
- **AND** "lernen" is still being read, without having started over
- **AND** the button "Correct" is still shown, and the session holds the same card as before

#### Scenario: Pausing and resuming while a card is read

- **GIVEN** a signed-in learner studying the source "Goethe A1" (identifier goethe-a1) with a running Pomodoro and the revealed vocabulary card audio-card for "lernen" (Hungarian "tanulni"), hearing "lernen"
- **WHEN** the learner chooses "Pause Pomodoro" and then "Resume Pomodoro" in the profile menu
- **THEN** "lernen" is still being read, without having started over

### Requirement: Who may hear cards

Hearing a card's audio SHALL require a signed-in learner allowed to read their decks; anyone else is refused as forbidden.
Permission to create decks SHALL NOT be needed, neither for the audio nor for the front to follow the front audio choice
while studying.

#### Scenario: A learner who may only read decks hears cards

- **GIVEN** a signed-in learner who may read decks but not create them, while front audio is off, with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card haus-haz, due now, for "Haus" (Hungarian "ház") without examples, with audio for both texts
- **WHEN** the learner starts a study session of goethe-a1 and "ház" is shown
- **THEN** nothing is heard, and no notification beginning with "An error occurred." is shown
- **WHEN** the learner reveals the card
- **THEN** "Haus" is heard

#### Scenario: Hearing cards requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the ready vocabulary card haus-haz with audio for "Haus"
- **WHEN** the learner's request asks for the audio of "Haus"
- **THEN** the request is refused as forbidden
