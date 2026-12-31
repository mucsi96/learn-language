# Spec Delta

## ADDED Requirements

### Requirement: Voice Selection in the card's menu

The "Card actions" menu of a revealed card on the study page (see `card-study`) SHALL offer "Voice Selection", directly after
"Skip Card", for every card with a text that can be read aloud; a simple card has none. Choosing it SHALL open a dialog headed
"Voice Selection" over the study page, with the buttons "Cancel" and "Save".

#### Scenario: Opening the dialog

- **GIVEN** a signed-in learner with the enabled male German voice "German Voice" of the model Eleven v3, studying the source "Goethe A1" (identifier goethe-a1) with the vocabulary card haus-haz for "Haus" (Hungarian "ház") revealed and not flagged
- **WHEN** the learner opens "Card actions"
- **THEN** the menu offers, in this order, "Skip Card", "Voice Selection", "Flag Card", "Ask AI" and "Edit Card"
- **WHEN** the learner chooses "Voice Selection"
- **THEN** a dialog with the heading "Voice Selection" and the buttons "Cancel" and "Save" is shown

#### Scenario: Simple cards have no voice to choose

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) with the simple card ckad-pod, front "What is a Pod?" and back "The smallest deployable unit.", revealed
- **WHEN** the learner opens "Card actions"
- **THEN** the menu offers "Skip Card" and "Ask AI", but not "Voice Selection"

### Requirement: Voices offered for a card

The dialog SHALL list the voices that are enabled and have a gender (see "A voice without a gender is never used"), whatever
their gender and also while front audio is off, under the headings "Hungarian" and then "German". Within a language they
SHALL be ordered alphabetically by name. A language without such a voice, or in which the card has no text to read, SHALL
have no heading.

#### Scenario: Only enabled voices are offered

- **GIVEN** a signed-in learner with three male voices: the enabled German voice "Enabled German Voice" (Test Voice DE) and the enabled Hungarian voice "Enabled Hungarian Voice" (Test Voice HU), both of the model Eleven v3, and the disabled German voice "Disabled German Voice" (Multilingual Voice) of the model Eleven Turbo v2.5
- **AND** the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card voice-selection-test from page 9, due now, for "Haus" (Hungarian "ház", English "house") with the chosen example "Das ist ein Haus." (Hungarian "Ez egy ház."), without audio
- **WHEN** the learner starts a study session of goethe-a1, clicks the heading "ház", opens "Card actions" and chooses "Voice Selection"
- **THEN** the heading "Voice Selection" is shown
- **AND** "Enabled Hungarian Voice" is shown under "Hungarian" and, below it, "Enabled German Voice" under "German", both with the model "eleven_v3"
- **AND** "Disabled German Voice" is not shown

#### Scenario: Order, and voices without a gender

- **GIVEN** a signed-in learner who has turned front audio off, with four enabled voices of the model Eleven v3, added in this order: the German voices "Zora", female, "Anna", male, and "Mia", without a gender, and the Hungarian voice "Bea", female
- **WHEN** the learner studies the vocabulary card haus-haz for "Haus" (Hungarian "ház"), reveals it and chooses "Voice Selection"
- **THEN** exactly "Bea" is shown under "Hungarian", and exactly "Anna" and then "Zora" under "German"

#### Scenario: A grammar card is read only in German

- **GIVEN** a signed-in learner with the enabled male voices "German Voice" for German and "Hungarian Voice" for Hungarian
- **WHEN** the learner studies the grammar card hund-laeuft for "Der Hund [läuft] schnell." (Hungarian "A kutya gyorsan fut."), reveals it and chooses "Voice Selection"
- **THEN** "German Voice" is shown under "German", and neither "Hungarian" nor "Hungarian Voice" is shown

### Requirement: What the dialog shows of a voice

Each voice SHALL show its name, as in "Name of a voice in the list", and the identifier of its model as in the usage log (see
`ai-usage-tracking`), and SHALL be named "Voice: " and its name for assistive technology. A voice that already has audio for
all the card's texts in its language SHALL show "Click to play", any other "Click to preview". While a voice is heard or its
audio is being made, it SHALL show that instead.

#### Scenario: The model of each voice

- **GIVEN** a signed-in learner with two enabled male German voices: "German V2 Voice" (Test Voice DE) of the model Eleven v3 and "German Turbo Voice" (Multilingual Voice) of the model Eleven Turbo v2.5
- **AND** the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card model-display-test from page 9, due now, for "Test" (Hungarian "teszt") with the chosen example "Ein Test." (Hungarian "Egy teszt."), without audio
- **WHEN** the learner starts a study session of goethe-a1, clicks the heading "teszt", opens "Card actions" and chooses "Voice Selection"
- **THEN** "German V2 Voice" is shown with "eleven_v3" and "German Turbo Voice" with "eleven_turbo_v2_5"
- **AND** both show "Click to preview"

#### Scenario: Voices without a display name and with audio

- **GIVEN** a signed-in learner with two enabled German voices: Test Voice DE of the model Eleven v4, male and without a display name, and the Gemini voice Kore, female and without a display name
- **WHEN** the learner studies the vocabulary card haus for "Haus" without translations and examples, with chosen audio by Test Voice DE with Eleven v4, reveals it and chooses "Voice Selection"
- **THEN** "Test Voice DE" is shown with "eleven_v4" and "Click to play", named "Voice: Test Voice DE"
- **AND** "Kore (Firm)" is shown with "gemini-3.1-flash-tts-preview" and "Click to preview"

### Requirement: No voice to choose

When there is no voice to offer, the dialog SHALL open all the same, list no voice and show no error.

#### Scenario: The learner has no voices

- **GIVEN** a signed-in learner without voices, and the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card voice-selection-empty-test from page 9, due now, for "Auto" (Hungarian "autó") with the chosen example "Das ist ein Auto." (Hungarian "Ez egy autó."), without audio
- **WHEN** the learner starts a study session of goethe-a1, clicks the heading "autó", opens "Card actions" and chooses "Voice Selection"
- **THEN** the heading "Voice Selection" and the button "Cancel" are shown
- **AND** no voice and neither the heading "Hungarian" nor "German" is shown
- **AND** "Failed to load voice configurations. Please try again." is not shown

### Requirement: Loading the voices to choose from

While the voices are loading, the dialog SHALL show placeholders instead of voices. When loading fails, also because
ElevenLabs cannot be reached, it SHALL show "Failed to load voice configurations. Please try again.", next to the app's error
notification (see `app-shell`). In both cases "Save" SHALL be unavailable and "Cancel" available. Opening the dialog again
SHALL load the voices again.

#### Scenario: Placeholders while loading

- **GIVEN** a signed-in learner with the enabled male German voice "German Voice", whose voices take a while to load, studying the vocabulary card haus-haz for "Haus" (Hungarian "ház"), revealed
- **WHEN** the learner chooses "Voice Selection" in "Card actions"
- **THEN** placeholders are shown, "Save" is unavailable and "Cancel" is available
- **WHEN** the voices have loaded
- **THEN** "German Voice" is shown, the placeholders are gone and "Save" is available

#### Scenario: ElevenLabs cannot be reached while choosing a voice

- **GIVEN** a signed-in learner with the enabled male German voice "German Voice", studying the vocabulary card haus-haz for "Haus" (Hungarian "ház"), revealed, while ElevenLabs answers every request with a failure
- **WHEN** the learner chooses "Voice Selection" in "Card actions"
- **THEN** "Failed to load voice configurations. Please try again." and a notification beginning with "An error occurred." are shown
- **AND** "German Voice" is not shown and "Save" is unavailable
- **WHEN** the learner clicks "Cancel", ElevenLabs answers again and the learner chooses "Voice Selection" again
- **THEN** "German Voice" is shown and "Failed to load voice configurations. Please try again." is not

### Requirement: Hearing a card in another voice

Clicking a voice, or pressing Enter on it, SHALL have it read the card's texts in its language, the word or translation and
then the sentence: the texts named in "Texts of a card that need audio" and the requirements for sentence and grammar cards,
whether front audio is on or off. Audio the card has by this voice and model SHALL be played; what is missing SHALL be made
first, by the rules for all audio made for cards. Hearing a voice SHALL NOT choose it.

#### Scenario: Hearing a voice that has not read the card

- **GIVEN** a signed-in learner with two enabled male German voices of the model Eleven v3, "Voice A" (Test Voice DE) and "Voice B" (Multilingual Voice), and no remembered AI calls
- **AND** the learner is studying the vocabulary card haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), revealed and with chosen German audio for both German texts by "Voice A", and has opened "Voice Selection"
- **WHEN** the learner clicks "Voice B"
- **THEN** Multilingual Voice is heard reading "Haus" and then "Das Haus ist groß.", and "Voice B" then shows "Click to play"
- **AND** the product remembers exactly two AI calls
- **AND** "Voice A" is still the one marked as selected
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: Hearing the voice the card already has

- **GIVEN** a signed-in learner with the enabled male German voice "Voice A" (Test Voice DE) of the model Eleven v3 and no remembered AI calls, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations, with the chosen example "Das Haus ist groß." and chosen audio for both texts by "Voice A"
- **WHEN** the learner moves the keyboard focus to "Voice A" and presses Enter
- **THEN** "Haus" and then "Das Haus ist groß." are heard, and the product remembers no AI call

#### Scenario: The gap of a grammar card is read without brackets

- **GIVEN** a signed-in learner with the enabled male German voice "Voice A" of the model Eleven v3, who has opened "Voice Selection" for the grammar card hund-laeuft for "Der Hund [läuft] schnell." without audio
- **WHEN** the learner clicks "Voice A"
- **THEN** exactly "Der Hund läuft schnell." is heard

### Requirement: Course of hearing a voice

Nothing SHALL be heard until all the texts of the voice are ready; clicking the voice meanwhile does nothing. Clicking it while
it is heard SHALL silence it at once. Clicking another voice SHALL silence what is heard, so that only the voice clicked last
is heard. Closing the dialog SHALL silence the voice, also one whose audio is still being made.

#### Scenario: Waiting, hearing and stopping

- **GIVEN** a signed-in learner with the enabled male German voice "Voice A", whose audio takes a while to make, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations and audio, with the chosen example "Das Haus ist groß."
- **WHEN** the learner clicks "Voice A" twice
- **THEN** "Voice A" shows that its audio is being made and nothing is heard
- **WHEN** both texts are ready
- **THEN** "Haus" is heard, once, and "Voice A" shows that it is being heard
- **WHEN** the learner clicks "Voice A" while "Haus" is being read
- **THEN** it is silent at once, "Das Haus ist groß." is not heard and "Voice A" shows "Click to play"

#### Scenario: Another voice takes over

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A" and "Voice B", who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations and audio, with the chosen example "Das Haus ist groß.", and hears "Voice A" read "Haus"
- **WHEN** the learner clicks "Voice B"
- **THEN** "Voice A" is silent, and only "Voice B" is heard, reading "Haus" and then "Das Haus ist groß."

#### Scenario: Closing the dialog silences the voice

- **GIVEN** a signed-in learner with "Voice Selection" open for the vocabulary card haus for "Haus" with the chosen example "Das Haus ist groß.", hearing the German voice "Voice A" read "Haus"
- **WHEN** the learner clicks "Cancel"
- **THEN** the dialog is gone, "Voice A" is silent and "Das Haus ist groß." is not heard

### Requirement: Marking the chosen voice

Each voice SHALL hold a button to choose it, with the hint "Selected" when it is chosen and otherwise "Select this voice". When
the dialog opens, every voice SHALL be marked as selected that made audio chosen for one of the card's texts in its language,
with the same model. Clicking "Select this voice" SHALL make this voice the only one selected in its language and leave the
other language as it is. Clicking "Selected" SHALL do nothing.

#### Scenario: Choosing another German voice

- **GIVEN** a signed-in learner with the enabled male voices, all of the model Eleven v3, "Voice A" and "Voice B" for German and "Voice H" for Hungarian, who has opened "Voice Selection" for the vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples, with chosen audio by "Voice A" and "Voice H"
- **THEN** exactly "Voice A" and "Voice H" are marked as selected
- **WHEN** the learner clicks "Select this voice" of "Voice B"
- **THEN** exactly "Voice B" and "Voice H" are marked as selected
- **WHEN** the learner clicks "Selected" of "Voice B"
- **THEN** "Voice B" is still marked as selected

#### Scenario: The same voice with two models

- **GIVEN** a signed-in learner with Test Voice DE added twice for German, as "Model three" with the model Eleven v3 and as "Model four" with Eleven v4, both male and enabled
- **WHEN** the learner opens "Voice Selection" for the vocabulary card haus for "Haus" with chosen audio by Test Voice DE with Eleven v4
- **THEN** only "Model four" is marked as selected

#### Scenario: Word and sentence are read by different voices

- **GIVEN** a signed-in learner with three enabled German voices of the model Eleven v3, "Voice A", male, and "Voice B" and "Voice C", both female
- **WHEN** the learner opens "Voice Selection" for the vocabulary card mutter for "Mutter" with the chosen example "Ich bin Mutter.", noted to be read aloud by a female speaker, with chosen audio for "Mutter" by "Voice A" and for "Ich bin Mutter." by "Voice B"
- **THEN** "Voice A" and "Voice B" are marked as selected
- **WHEN** the learner clicks "Select this voice" of "Voice C"
- **THEN** only "Voice C" is marked as selected

### Requirement: Choosing a voice that has not read the card

When the voice chosen has no audio for some of the card's texts in its language, choosing it SHALL first make that audio,
without playing it; audio already made in the open dialog SHALL be used and not made again. The voice is marked as selected
once its audio is ready, and "Save" SHALL be unavailable until then. When several voices of a language are chosen in quick
succession, the last one SHALL be selected.

#### Scenario: Audio is made for the chosen voice

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A" and "Voice B" of the model Eleven v3, making audio taking a while, and no remembered AI calls, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations, with the chosen example "Das Haus ist groß." and chosen audio for both texts by "Voice A"
- **WHEN** the learner clicks "Select this voice" of "Voice B"
- **THEN** "Voice B" shows that its audio is being made, "Voice A" is still marked as selected and "Save" is unavailable
- **WHEN** the audio is ready
- **THEN** only "Voice B" is marked as selected, "Save" is available and nothing has been heard since the click
- **AND** the product remembers exactly two AI calls
- **WHEN** the learner clicks "Voice B"
- **THEN** "Haus" and then "Das Haus ist groß." are heard, and the product still remembers exactly two AI calls

#### Scenario: The voice chosen last wins

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A", whose audio takes longer to make, and "Voice B", who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner clicks "Select this voice" of "Voice A" and then of "Voice B", and the audio of both is ready
- **THEN** only "Voice B" is marked as selected

### Requirement: A voice that cannot read the card

When any text cannot be made for a voice that was clicked or chosen, the app SHALL show its error notification with the reason
"Audio generation failed" or, if refused for billing reasons, the billing message (see `provider-billing-alerts`). Nothing SHALL
be heard, the voices marked as selected SHALL stay as they were, and the learner can try again.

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

### Requirement: Saving the chosen voices

"Save" SHALL close the dialog. For each language in which another voice was chosen, the product SHALL remember this voice's
audio as the audio chosen for each of the card's texts, whatever speaker is noted for a sentence, and delete for good the
card's other audio in that language. A language in which no other voice was chosen SHALL keep its audio. The choice applies to
this card only.

#### Scenario: Saving another German voice

- **GIVEN** a signed-in learner with the enabled male voices, all of the model Eleven v3, "Voice A" (Test Voice DE) and "Voice B" (Multilingual Voice) for German and "Voice H" (Test Voice HU) for Hungarian
- **AND** the source "Goethe A1" (identifier goethe-a1) with the ready vocabulary cards haus-haz for "Haus" (Hungarian "ház") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy."), due two hours ago, and hund-kutya for "Hund" (Hungarian "kutya") without examples, due one hour ago, both with chosen audio for all their texts by "Voice A" and "Voice H"
- **WHEN** the learner studies haus-haz, reveals it, opens "Voice Selection", clicks "Select this voice" of "Voice B" and, once it is selected, "Save"
- **THEN** the dialog is gone
- **AND** haus-haz has exactly four audios, each the chosen one for its text: "Haus" and "Das Haus ist groß." by Multilingual Voice, and "ház" and "A ház nagy.", the same as before, by Test Voice HU
- **AND** the audio of haus-haz by "Voice A" no longer exists
- **AND** hund-kutya still has its audio by "Voice A" and "Voice H"

#### Scenario: Choosing a voice for a card without audio

- **GIVEN** a signed-in learner with the enabled male German voice "Voice A" (Test Voice DE) of the model Eleven v3 as the only voice, who has opened "Voice Selection" for the ready vocabulary card haus-haz for "Haus" (Hungarian "ház") without examples and audio
- **WHEN** the learner clicks "Select this voice" of "Voice A" and, once it is selected, "Save"
- **THEN** haus-haz has exactly one audio, "Haus" in German by Test Voice DE, and it is the chosen one

#### Scenario: The noted speaker does not limit the choice

- **GIVEN** a signed-in learner with two enabled German voices of the model Eleven v3, "Voice A" (Test Voice DE), male, and "Voice B" (Multilingual Voice), female, who has opened "Voice Selection" for the vocabulary card mutter for "Mutter" without translations, with the chosen example "Ich bin Mutter.", noted to be read aloud by a female speaker, with chosen audio for both texts by "Voice B"
- **WHEN** the learner clicks "Select this voice" of "Voice A" and, once it is selected, "Save"
- **THEN** mutter has exactly two audios, "Mutter" and "Ich bin Mutter.", both chosen and by Test Voice DE

### Requirement: Voices only tried are not kept

Audio made for a voice that is not selected when the learner saves, and all audio made in a dialog closed without saving, SHALL
NOT be added to the card. "Cancel", Escape and a click outside the dialog SHALL close it without saving; the card then stays
exactly as it was, shown with its answer revealed.

#### Scenario: Cancelling keeps the card's voice

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A" and "Voice B" of the model Eleven v3, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations and examples, with chosen audio by "Voice A"
- **WHEN** the learner clicks "Select this voice" of "Voice B" and, once it is selected, in turn clicks "Cancel", presses Escape and clicks outside the dialog
- **THEN** each time the dialog is gone and the flashcard shows "Haus" with the button "Correct"
- **AND** haus still has exactly the same audio by "Voice A"
- **WHEN** the learner opens "Voice Selection" again
- **THEN** only "Voice A" is marked as selected

#### Scenario: Saving after only listening

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A" and "Voice B" of the model Eleven v3, who has opened "Voice Selection" for one of two vocabulary cards without translations and examples, in turn haus for "Haus" with chosen audio by "Voice A" and hund for "Hund" without audio
- **WHEN** the learner clicks "Voice B", hears it and clicks "Save"
- **THEN** haus still has exactly the same audio by "Voice A", and hund has no audio

### Requirement: The card after saving its voices

After saving, the study page SHALL show the session's next card, which is the same card again, anew with its answer hidden, and
read it with the voices now chosen. Saving SHALL NOT grade or skip the card or change anything about it but its audio: its
content, readiness, flag, learning state, due date and place in the session stay as they were.

#### Scenario: The new voice is heard at once

- **GIVEN** a signed-in learner with the enabled male voices, all of the model Eleven v3, "Voice A" (Test Voice DE) and "Voice B" (Multilingual Voice) for German and "Voice H" (Test Voice HU) for Hungarian, and the source "Goethe A1" (identifier goethe-a1) with two ready vocabulary cards without examples, in the new state with 0 repetitions and with chosen audio by "Voice A" and "Voice H": haus-haz for "Haus" (Hungarian "ház"), flagged and due two hours ago, and hund-kutya for "Hund" (Hungarian "kutya"), due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, reveals haus-haz, opens "Voice Selection", clicks "Select this voice" of "Voice B" and, once it is selected, "Save"
- **THEN** the flashcard shows "ház" with its answer hidden, and "ház" is heard, read by Test Voice HU
- **WHEN** the learner reveals the card
- **THEN** "Haus" is heard, read by Multilingual Voice
- **AND** haus-haz is still ready, flagged, due two hours before the session started and in the new state with 0 repetitions, and no grading is remembered for it

### Requirement: Saving the voices fails

When the choice cannot be saved, the app SHALL show its error notification (see `app-shell`). The dialog SHALL be closed, the
card SHALL stay shown with its answer revealed and keep exactly the audio it had.

#### Scenario: Saving fails

- **GIVEN** a signed-in learner with the enabled male German voices "Voice A" and "Voice B" of the model Eleven v3, who has opened "Voice Selection" for the vocabulary card haus for "Haus" without translations and examples, with chosen audio by "Voice A", and has selected "Voice B"
- **WHEN** the learner clicks "Save" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the dialog is gone and the flashcard shows "Haus" with the button "Correct"
- **AND** haus still has exactly the same playable audio by "Voice A"

### Requirement: Study keys while choosing a voice

While the dialog is open, the study keys (see `card-study`) SHALL NOT turn or grade the card, wherever in the dialog the focus
is.

#### Scenario: Pressing study keys in the dialog

- **GIVEN** a signed-in learner with the enabled male German voice "Voice A", studying the vocabulary card haus for "Haus", revealed, with "Voice Selection" open and the keyboard focus on "Voice A"
- **WHEN** the learner presses h, j and k
- **THEN** the dialog is still open and no grading is remembered
- **WHEN** the learner clicks "Cancel"
- **THEN** the flashcard shows "Haus" with the button "Correct"

### Requirement: Voice Selection on every screen size

The dialog SHALL fit the screen without scrolling sideways. More voices than fit SHALL scroll inside the dialog while its
heading, "Cancel" and "Save" stay in view.

#### Scenario: Many voices on a phone

- **GIVEN** a signed-in learner with twelve enabled male German voices "Voice 01" to "Voice 12", studying the vocabulary card haus for "Haus", revealed, on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner chooses "Voice Selection" in "Card actions"
- **THEN** the heading "Voice Selection", "Cancel" and "Save" are entirely visible, and neither the page nor the dialog scrolls sideways
- **WHEN** the learner scrolls the voices to the end
- **THEN** "Voice 12" and its button "Select this voice" are visible, and so are the heading, "Cancel" and "Save"

### Requirement: Who may choose a card's voices

Seeing the voices to choose from, having a card read by one and saving the choice SHALL each require a signed-in learner allowed
to create decks. Anyone else is refused as forbidden: no provider is asked and the card stays unchanged.

#### Scenario: Choosing a voice requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, the enabled male German voices "Voice A" and "Voice B" of the model Eleven v3, no remembered AI calls, and the ready vocabulary card haus for "Haus" with chosen audio by "Voice A"
- **WHEN** the learner's requests ask for the voices to choose from and, from the app's own site, to have "Voice B" read haus and to save "Voice B" for haus
- **THEN** each request is refused as forbidden
- **AND** haus still has exactly the same audio by "Voice A", and the product remembers no AI call
