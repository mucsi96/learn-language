## ADDED Requirements

### Requirement: Asking by voice

The chat SHALL offer a button "Speak" next to "Send", also while the field is empty. Pressing it SHALL record the
learner through the device's microphone, once the browser has allowed its use. When the recording ends, it SHALL
be transcribed and the text, without surrounding spaces, SHALL at once be sent as the learner's question, without
being put into the field first. From then on it is handled exactly as a typed question.

#### Scenario: A spoken question is transcribed and answered

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open, and a browser that allows the microphone and records in WebM, MP4 and Ogg in turn
- **WHEN** the learner clicks "Speak", says "Miért ez a helyes nyelvtani megoldás?" and falls silent, the speech is transcribed as "Miért ez a helyes nyelvtani megoldás?", and the model answers "Ez azért helyes, mert a der Zug szó hímnemű főnév.", with "der Zug" set apart as German
- **THEN** each time the conversation shows "Miért ez a helyes nyelvtani megoldás?" and below it the answer beginning with "Ez azért helyes"
- **AND** in the answer exactly "der Zug" is highlighted
- **AND** the recording was handed over for transcription as what it is: a WebM, an MP4 and an Ogg recording

#### Scenario: A spoken follow-up question

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open, in which the typed question "Miért der Zug?" was answered with "Ez azért helyes, mert a der Zug szó hímnemű főnév."
- **WHEN** the learner asks by voice and the speech is transcribed as "  És többes számban?  "
- **THEN** the conversation shows "És többes számban?" below the first answer
- **AND** the model is given, in this order, "Miért der Zug?", its answer and "És többes számban?"

### Requirement: While the learner is recorded

While recording, the button SHALL be named "Stop recording" and look different, so that the learner sees that the
microphone is on. The field SHALL stay available and keep its text, also when the spoken question is sent; "Send"
SHALL be unavailable and Enter SHALL do nothing until the recording has ended.

#### Scenario: Recording is visible and leaves typed text alone

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open and "És a fuhr ab?" typed into "Ask a question" but not sent
- **WHEN** the learner clicks "Speak"
- **THEN** a button "Stop recording" is shown in place of "Speak", "Send" is unavailable and the field still holds "És a fuhr ab?"
- **WHEN** the learner presses Enter in the field
- **THEN** the conversation is still empty
- **WHEN** the learner says "Miért der Zug?" and falls silent, the speech is transcribed as "Miért der Zug?" and the model answers
- **THEN** the conversation shows "Miért der Zug?" and its answer, the button is named "Speak" again and the field still holds "És a fuhr ab?"

### Requirement: When a recording ends

A recording SHALL end by itself once the learner has spoken and has then been silent for more than 1.2 seconds,
15 seconds after it began at the latest, and at once when the learner presses "Stop recording". A shorter pause
SHALL NOT end it, nor silence before the learner begins to speak. The microphone SHALL be released as soon as the
recording ends, and what was recorded until then is transcribed in every case.

#### Scenario: Silence after speech ends the recording

- **GIVEN** a signed-in learner studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner clicks "Speak", is silent for 3 seconds, speaks for 2 seconds, pauses for 0.8 seconds, speaks for 1 more second and falls silent
- **THEN** the recording is still going on when the learner speaks again after the pause
- **AND** it ends between 1 and 2 seconds after the learner fell silent, without a click, and is transcribed once
- **AND** the microphone is no longer in use

#### Scenario: A recording lasts at most 15 seconds

- **GIVEN** a signed-in learner studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner clicks "Speak" and speaks without a pause for 20 seconds
- **THEN** the recording is still going on after 14 seconds, has ended after 16 seconds and is transcribed
- **AND** the microphone is no longer in use

#### Scenario: The learner stops the recording

- **GIVEN** a signed-in learner studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner clicks "Speak", speaks for 2 seconds and clicks "Stop recording" while still speaking
- **THEN** the recording ends at once and is transcribed, and the microphone is no longer in use

### Requirement: What counts as speech

While recording, sound whose average level is above 2 percent of the microphone's full volume SHALL count as
speech, and anything quieter as silence, so that faint background noise does not keep a recording going.

#### Scenario: Faint noise is silence

- **GIVEN** a signed-in learner studying goethe-a1 with the chat of abfahren-elindulni open, in a room whose noise has an average level of 1 percent of the microphone's full volume
- **WHEN** the learner clicks "Speak", speaks for 2 seconds at a level of 10 percent and stops speaking while the noise goes on
- **THEN** the recording ends between 1 and 2 seconds after the learner stopped speaking

### Requirement: Spoken questions are Hungarian

Speech SHALL be transcribed by OpenAI's model gpt-transcribe, which is told that the learner speaks Hungarian,
whatever the AI interaction language of the card's source. The learner cannot choose another model or language for
it. The answer is still given in the source's AI interaction language.

#### Scenario: Speaking Hungarian about a card of an English source

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying the source "English AI" (identifier english-ai, card type Vocabulary, AI interaction language English) with the chat of its card abfahren-to-leave for "abfahren" open
- **WHEN** the learner asks by voice and the speech is transcribed as "Miért der Zug?"
- **THEN** "gpt-transcribe" was asked to transcribe the recording as Hungarian
- **AND** the conversation shows "Miért der Zug?", and "gpt-5.6-sol" is asked to answer it in English

### Requirement: Nothing was said

When the transcribed text is empty or blank, nothing SHALL be sent and no failure SHALL be shown. The chat is as it
was before "Speak" was pressed.

#### Scenario: Silence asks nothing

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner clicks "Speak" and says nothing, the recording ends after 15 seconds and is transcribed as a single space
- **THEN** the conversation is empty, no notification is shown, no progress indicator is left and "Speak" is available
- **AND** no model was asked for an explanation

### Requirement: Microphone that cannot be used

When the browser does not allow the microphone, the device has none, or it cannot record in WebM, MP4 or Ogg, the
app SHALL show a notification beginning with "An error occurred." followed by "The microphone cannot be used".
Nothing SHALL be transcribed or sent, "Speak" SHALL be available again and the learner can still type.

#### Scenario: The microphone is refused or missing

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open, and in turn a browser that refuses the microphone, a device without one, and a browser that can record only in WAV
- **WHEN** the learner clicks "Speak"
- **THEN** each time a notification shows "An error occurred." followed by "The microphone cannot be used", the button is named "Speak" and is available, and the conversation is empty
- **AND** the product remembers no AI call
- **WHEN** the learner types "Miért der Zug?" and clicks "Send"
- **THEN** the conversation shows the question and the model's answer

### Requirement: Speech that cannot be transcribed

When the speech cannot be transcribed, the app SHALL show its error notification (see `app-shell`). No question
SHALL appear in the conversation, and the learner SHALL be able to speak again or type. A refusal for billing
reasons SHALL count as billing trouble at OpenAI, with the reason and the alert of `provider-billing-alerts`.

#### Scenario: Speaking again after a failure

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner asks by voice and OpenAI fails to transcribe the speech with a fault of its own
- **THEN** a notification beginning with "An error occurred." is shown, the conversation is empty, the progress indicator is gone, and "Speak" and the field "Ask a question" are available
- **WHEN** the learner asks by voice again and the speech is transcribed as "Miért der Zug?"
- **THEN** the conversation shows "Miért der Zug?" and the model's answer
- **AND** no billing alert is shown once the learner has closed the chat

#### Scenario: Transcription is refused for billing reasons

- **GIVEN** a signed-in learner without billing alerts, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner asks by voice and OpenAI refuses to transcribe with the reason "insufficient_quota" and "You have no credits remaining."
- **THEN** a notification shows "An error occurred." followed by "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** the conversation is empty
- **WHEN** the learner closes the chat
- **THEN** the alert "OpenAI billing needs attention" is shown

#### Scenario: The billing alert of a transcription stays

- **GIVEN** a signed-in learner without billing alerts, with the Sources page open
- **WHEN** a request from the app's own site asks to transcribe a WebM recording, OpenAI refuses with the reason "insufficient_quota" and "You have no credits remaining.", and the learner reloads the page
- **THEN** the request has failed, and the alert "OpenAI billing needs attention" is shown

### Requirement: Transcriptions in the usage log

Each transcription that OpenAI answered SHALL be logged as an audio call by "gpt-transcribe" for Transcription (see
"Calls that are logged" in `ai-usage-tracking`), with the number of characters of the transcribed text as OpenAI
gave it and a cost of $0. A transcription that cannot be logged SHALL still be used for the question.

#### Scenario: A spoken question is two calls

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner asks by voice, the speech is transcribed as "Miért ez a helyes nyelvtani megoldás?", the model answers, and the learner opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly two rows
- **AND** the first has Type "CHAT", Model "gpt-5.6-sol" and Operation "Explanation"
- **AND** the second has Type "AUDIO", Model "gpt-transcribe", Operation "Transcription", Usage "37 chars" and Per $1 "0"

#### Scenario: Silence and refusals in the log

- **GIVEN** a signed-in learner without remembered AI calls, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner asks by voice twice, and OpenAI first refuses to transcribe with "Invalid API key" and then transcribes the speech as an empty text
- **THEN** the product remembers exactly one AI call, by "gpt-transcribe" for Transcription with 0 characters

#### Scenario: A transcription that cannot be logged

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner asks by voice, the speech is transcribed as "Miért der Zug?" and remembering this AI call fails
- **THEN** the conversation shows "Miért der Zug?" and the model's answer, and no notification is shown

### Requirement: Closing the chat while asking by voice

Closing the chat SHALL end a recording at once, release the microphone and discard what was recorded. A chat closed
while its speech is being transcribed SHALL NOT ask the question.

#### Scenario: Closing while recording

- **GIVEN** a signed-in learner without remembered AI calls, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner clicks "Speak", speaks for 2 seconds and presses Escape
- **THEN** the dialog is gone, the flashcard is shown and the microphone is no longer in use
- **AND** the product remembers no AI call, also 5 seconds later

#### Scenario: Closing while the speech is transcribed

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open, and transcribing taking a while
- **WHEN** the learner asks by voice, clicks outside the dialog before the text arrives and opens the chat again
- **THEN** the conversation is empty, and stays empty when the speech has been transcribed as "Miért der Zug?"
- **AND** no model is asked for an explanation

### Requirement: Recordings are not kept

The product SHALL keep neither the recording nor the transcribed text once the question is sent.

#### Scenario: A spoken question is gone after closing

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open, in which the spoken question "Miért der Zug?" was answered
- **WHEN** the learner closes the chat, chooses "Ask AI" in "Card actions" again and then opens the Model Usage page
- **THEN** the reopened conversation was empty
- **AND** the row with Operation "Transcription" offers neither the text nor the recording

### Requirement: Who may have speech transcribed

Having speech transcribed SHALL require a signed-in learner allowed to read decks; anyone else is refused as
forbidden. A request without a recording or with one in a format other than WebM, MP4 or Ogg SHALL be refused as
invalid, and a recording of more than 10 MB as too large. A refused request SHALL NOT reach OpenAI.

#### Scenario: Transcribing requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and no remembered AI calls
- **WHEN** a request from the app's own site asks to transcribe a WebM recording
- **THEN** the request is refused as forbidden and the product remembers no AI call

#### Scenario: A learner who may only read decks can speak

- **GIVEN** a signed-in learner who may read decks but not create them
- **WHEN** a request from the app's own site asks to transcribe a WebM recording and OpenAI transcribes it as "Miért der Zug?"
- **THEN** the learner gets the text "Miért der Zug?"

#### Scenario: Unusable recordings are refused

- **GIVEN** a signed-in learner allowed to read decks, and no remembered AI calls
- **WHEN** requests from the app's own site ask to transcribe nothing at all, a WAV recording, and a WebM recording of 11 MB
- **THEN** the first two are refused as invalid and the third as too large
- **AND** the product remembers no AI call

## MODIFIED Requirements

### Requirement: Waiting for an answer

While speech is transcribed or an answer is awaited, the conversation SHALL show one progress indicator named
"Generating answer" below what was said so far, and the field, "Speak" and "Send" SHALL be unavailable, so that one
question is answered at a time.

#### Scenario: One question at a time

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, which takes a while to answer, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner sends "Miért der Zug?"
- **THEN** "Miért der Zug?" and the progress indicator "Generating answer" are shown, and the field "Ask a question", "Speak" and "Send" are unavailable
- **WHEN** the answer arrives
- **THEN** it is shown, the progress indicator is gone and the field and "Speak" are available again

#### Scenario: Waiting for a spoken question

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Explanation, studying goethe-a1 with the chat of abfahren-elindulni open, and both transcribing and answering taking a while
- **WHEN** the learner asks by voice and the recording has ended
- **THEN** exactly one progress indicator "Generating answer" is shown in the otherwise empty conversation, and the field "Ask a question", "Speak" and "Send" are unavailable
- **WHEN** the speech has been transcribed as "Miért der Zug?"
- **THEN** "Miért der Zug?" is shown with exactly one progress indicator below it, and the field, "Speak" and "Send" are still unavailable
- **WHEN** the answer arrives
- **THEN** it is shown, the progress indicator is gone and the field and "Speak" are available again

### Requirement: The chat on small screens and with long conversations

The dialog SHALL fit the screen. A conversation longer than the room for it SHALL scroll inside the dialog while
the heading, the field, "Speak" and "Send" stay in view. Long words SHALL wrap instead of widening the dialog.

#### Scenario: A long conversation on a phone

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, studying goethe-a1 with the chat of abfahren-elindulni open
- **WHEN** the learner has asked three questions, each answered with 1,500 characters, one of the answers holding a word of 80 letters
- **THEN** the heading "abfahren", the field "Ask a question", "Speak" and "Send" are entirely visible
- **AND** neither the page nor the dialog scrolls sideways
- **AND** the learner can scroll the conversation from the first question to the end of the last answer
