# card-audio Specification

## Purpose

The voices that read cards aloud, beginning with the learner's choice of text-to-speech voices per language: the "Voices" settings page, the voices and voice models offered, adding, enabling, disabling and deleting voices, the gender every used voice needs, and who may see and change them.

## Requirements

### Requirement: Voices page

The Settings area (see `app-shell`) SHALL offer the page "Voices" as the first of its navigation,
with the heading "Voice" and the browser tab title "Voice Settings | Learn language". The page SHALL
be reachable directly by its address and SHALL survive a reload.

#### Scenario: Navigates to the voices from the profile menu

- **GIVEN** a signed-in learner on the home page
- **WHEN** the learner opens "Profile menu"
- **THEN** the entry "Settings" is shown
- **WHEN** the learner chooses "Settings"
- **THEN** the heading "Voice" is shown
- **AND** the browser tab title is "Voice Settings | Learn language"

#### Scenario: The settings navigation links to Voices and Data Models

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" is shown
- **AND** it holds the links "Voices" and "Data Models", with "Voices" first
- **AND** the link "Voices" is marked as the current page

#### Scenario: Opening the Voices page by its address

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Voices page directly by its address
- **THEN** the heading "Voice" is shown
- **WHEN** the learner reloads the page
- **THEN** the heading "Voice" is shown again

### Requirement: No voices yet

When the learner has no voices, the page SHALL show "No voice configurations yet" with a button "Add
Voice" instead of the lists. The button "Add voice" next to the heading, with the hint "Add voice",
SHALL be shown with and without voices. Both open the same dialog.

#### Scenario: Displays the empty state

- **GIVEN** a signed-in learner without voices
- **WHEN** the learner opens the Voices page
- **THEN** the text "No voice configurations yet" is shown
- **AND** a button "Add Voice" is shown below it, and a button "Add voice" next to the heading "Voice"
- **WHEN** the learner clicks the button "Add Voice" below the text
- **THEN** a dialog with the heading "Add Voice Configuration" is shown

### Requirement: Voices grouped by language

The page SHALL list the learner's voices in a group per language, headed "German" and then
"Hungarian", each in the order they were added. A language without voices SHALL have no group. Each
group SHALL be a table with the columns "Name", "Type", "Model", "Voice gender" and "Enabled", and
one row per voice that ends with the buttons "Preview voice" (see "Hearing a voice") and "Delete
voice".

#### Scenario: Displays the voices grouped by language

- **GIVEN** a signed-in learner with two enabled male voices of the model Eleven v3: Test Voice DE for German with the display name "German Voice", and Test Voice HU for Hungarian with the display name "Hungarian Voice"
- **WHEN** the learner opens the Voices page
- **THEN** the heading "German" is shown above the heading "Hungarian"
- **AND** the group "German" has exactly one row, "German Voice", and the group "Hungarian" exactly one, "Hungarian Voice"
- **AND** each table has the column headings "Name", "Type", "Model", "Voice gender" and "Enabled"
- **AND** each of the two rows ends with the buttons "Preview voice" and "Delete voice"
- **AND** "No voice configurations yet" is not shown

#### Scenario: A language without voices has no group

- **GIVEN** a signed-in learner who added, for German only, a voice named "Zora" and then one named "Anna"
- **WHEN** the learner opens the Voices page
- **THEN** the group "German" shows "Zora" and then "Anna"
- **AND** no heading "Hungarian" is shown

### Requirement: Name of a voice in the list

"Name" SHALL show the voice's display name. Without one it SHALL show the name the voice has at
ElevenLabs or, for a Gemini voice, its name with its style, such as "Kore (Firm)". For a voice that
is no longer offered and that has no display name, it SHALL show the identifier the voice has at its
provider.

#### Scenario: Names with and without a display name

- **GIVEN** a signed-in learner with three German voices: Test Voice DE with the display name "Morning voice", Multilingual Voice without a display name, and one without a display name that ElevenLabs knew as "retired-voice" and no longer offers
- **WHEN** the learner opens the Voices page
- **THEN** the group "German" shows the names "Morning voice", "Multilingual Voice" and "retired-voice"

#### Scenario: Names of Gemini voices

- **GIVEN** a signed-in learner with the German Gemini voices Kore without a display name and Puck with the display name "Cheerful voice"
- **WHEN** the learner opens the Voices page
- **THEN** the group "German" shows the names "Kore (Firm)" and "Cheerful voice"

### Requirement: Category of a voice

"Type" SHALL show the category ElevenLabs gives the voice, such as "cloned" or "professional", except
that the category "premade" is shown as "default". It SHALL be empty for a voice without a category,
as every Gemini voice is, or no longer offered.

#### Scenario: Displays voice categories

- **GIVEN** a signed-in learner with the German voice Test Voice DE, which ElevenLabs lists as premade, and the Hungarian voice Test Voice HU, which it lists as cloned
- **WHEN** the learner opens the Voices page
- **THEN** the row "Test Voice DE" shows the type "default"
- **AND** the row "Test Voice HU" shows the type "cloned"

#### Scenario: Gemini voices have no category

- **GIVEN** a signed-in learner with the German Gemini voice Kore without a display name
- **WHEN** the learner opens the Voices page
- **THEN** the row "Kore (Firm)" shows no type

### Requirement: Voice models

The product SHALL offer four voice models, in this order: for ElevenLabs voices "Eleven v4", the
default, "Eleven v3" and "Eleven Turbo v2.5", and for Gemini voices "Gemini 3.1 Flash TTS". In
remembered voices and on the Model Usage page (see `ai-usage-tracking`) they are named "eleven_v4",
"eleven_v3", "eleven_turbo_v2_5" and "gemini-3.1-flash-tts-preview". The column "Model" SHALL show
the name of the voice's model, or the remembered name for a model that is not offered.

#### Scenario: Displays the model name in the list

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v3
- **WHEN** the learner opens the Voices page
- **THEN** the row "Test Voice DE" shows the model "Eleven v3"

#### Scenario: Stored voices are kept at setup

- **GIVEN** stored data with five enabled male German voices: "Voice A" with the model "eleven_v4", "Voice B" with "eleven_v3", "Voice C" with "eleven_turbo_v2_5", "Voice D" with "eleven_v1", which is not offered, and "Voice E", the Gemini voice Puck, with "gemini-3.1-flash-tts-preview"
- **WHEN** the product is set up on that data and a signed-in learner opens the Voices page
- **THEN** the rows show the models "Eleven v4" for "Voice A", "Eleven v3" for "Voice B", "Eleven Turbo v2.5" for "Voice C", "eleven_v1" for "Voice D" and "Gemini 3.1 Flash TTS" for "Voice E"

### Requirement: Loading the voices

While the voices are loading, the page SHALL show the heading and three placeholder rows instead of
the lists or the empty state. When loading fails, also because ElevenLabs cannot be reached, the app
SHALL show its error notification (see `app-shell`) and the page SHALL show neither voices nor the
empty state. Other pages SHALL NOT be affected.

#### Scenario: Placeholder rows while loading

- **GIVEN** a signed-in learner with the German voice "German Voice", whose voices take a while to load
- **WHEN** the learner opens the Voices page
- **THEN** the heading "Voice" and three placeholder rows are shown
- **AND** neither "German Voice" nor "No voice configurations yet" is shown
- **WHEN** the voices have loaded
- **THEN** "German Voice" is shown and the placeholder rows are gone

#### Scenario: ElevenLabs cannot be reached

- **GIVEN** a signed-in learner with the German voice "German Voice", while ElevenLabs answers every request with a failure
- **WHEN** the learner opens the Voices page
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** neither "German Voice" nor "No voice configurations yet" is shown
- **WHEN** the learner clicks "Data Models" in the settings navigation
- **THEN** the heading "Data Models" and its table are shown

### Requirement: Voices offered for adding

The choice "Voice" of the dialog "Add Voice Configuration" SHALL offer every voice of the learner's
ElevenLabs account that speaks German or Hungarian, in the order ElevenLabs lists them, then the
Gemini voices, also those already added. An ElevenLabs voice speaks the languages verified for it
there and the one it is labelled with. Each option SHALL show the voice's name, "default" for a
premade or "favorite" for a cloned voice, and in brackets those of the two languages it speaks.

#### Scenario: Voices of the account that speak German or Hungarian

- **GIVEN** an ElevenLabs account with Test Voice DE (premade, German), Test Voice HU (cloned, Hungarian), Multilingual Voice (premade, verified for German and Hungarian), Label Voice (professional, only labelled as German) and English Voice (premade, only English)
- **AND** a signed-in learner who has already added Test Voice DE for German
- **WHEN** the learner clicks "Add voice" and opens the choice "Voice"
- **THEN** 34 voices are offered, the first four being, in this order: "Test Voice DE" with "default" and "(German)", "Test Voice HU" with "favorite" and "(Hungarian)", "Multilingual Voice" with "default" and "(German, Hungarian)", and "Label Voice" with "(German)" and neither "default" nor "favorite"
- **AND** the other 30 are the Gemini voices

### Requirement: Details of a new voice

At first the dialog SHALL offer only "Voice". Once a voice is chosen it SHALL also offer "Voice
gender" (Male, Female), "Language" with those the voice speaks, "Model" with every model for its
provider's voices, "Display Name (optional)" and a switch "Enabled". Choosing a voice SHALL set the
model to the first of those offered, the display name to the voice's name and the language to the
only one it speaks, if it is only one, and leave the gender open. "Enabled" SHALL start on.

#### Scenario: Choosing a voice fills in the details

- **GIVEN** a signed-in learner who has opened the dialog "Add Voice Configuration"
- **THEN** only the choice "Voice" is shown, and "Add" is disabled
- **WHEN** the learner chooses "Test Voice DE", which speaks only German
- **THEN** "Language" shows "German", "Model" shows "Eleven v4", "Display Name (optional)" holds "Test Voice DE", the switch "Enabled" is on and "Voice gender" has no choice
- **AND** "Voice gender" offers exactly "Male" and "Female"
- **AND** "Model" offers exactly "Eleven v4", marked "(default)", "Eleven v3" and "Eleven Turbo v2.5"

#### Scenario: Changing the voice starts the details over

- **GIVEN** a signed-in learner who has chosen "Test Voice DE" in the dialog, with the gender Male, the model Eleven v3 and the display name "Morning voice"
- **WHEN** the learner chooses "Multilingual Voice" instead
- **THEN** "Voice gender" and "Language" have no choice, "Model" shows "Eleven v4" and "Display Name (optional)" holds "Multilingual Voice"
- **AND** "Language" offers exactly "German" and "Hungarian"

#### Scenario: Changing to a Gemini voice changes the model

- **GIVEN** a signed-in learner who has chosen "Test Voice DE" in the dialog, with the model Eleven v3
- **WHEN** the learner chooses "Kore (Firm)" instead
- **THEN** "Model" shows "Gemini 3.1 Flash TTS" and offers no other model
- **AND** "Language" has no choice and offers exactly "German" and "Hungarian"
- **AND** "Voice gender" has no choice and "Display Name (optional)" holds "Kore (Firm)"
- **WHEN** the learner chooses "Test Voice DE" again
- **THEN** "Model" shows "Eleven v4"

### Requirement: Adding a voice

"Add" SHALL be disabled until a voice, a gender, a language and a model are chosen. Clicking it SHALL
close the dialog, and the product SHALL remember the voice with these choices, its display name
without surrounding whitespace and whether it is enabled. The list SHALL show it without reloading
the page. "Cancel" SHALL close the dialog and add nothing. When adding fails, the app SHALL show its
error notification and nothing is added.

#### Scenario: Can add a new voice

- **GIVEN** a signed-in learner without voices, on the Voices page
- **WHEN** the learner clicks "Add voice"
- **THEN** a dialog with the heading "Add Voice Configuration" is shown
- **WHEN** the learner chooses the voice "Test Voice DE" and the language "German"
- **THEN** the button "Add" is disabled
- **WHEN** the learner chooses the gender "Male" and clicks "Add"
- **THEN** the dialog closes and "Test Voice DE" is shown in the group "German"
- **AND** the product remembers exactly one voice: Test Voice DE for German, with the model Eleven v4, male and enabled
- **WHEN** the learner reloads the page
- **THEN** the row "Test Voice DE" shows the model "Eleven v4" and the gender "Male"

#### Scenario: Adding a voice with other choices

- **GIVEN** a signed-in learner without voices, who has opened the dialog "Add Voice Configuration"
- **WHEN** the learner chooses the voice "Multilingual Voice", the gender "Female", the language "Hungarian" and the model "Eleven v3", enters "  Evening voice  " as "Display Name (optional)", switches "Enabled" off and clicks "Add"
- **THEN** the group "Hungarian" shows "Evening voice" with the model "Eleven v3" and the gender "Female", switched off

#### Scenario: Adding a voice without a display name

- **GIVEN** a signed-in learner without voices, who has chosen "Test Voice DE" and the gender "Male" in the dialog
- **WHEN** the learner clears "Display Name (optional)" and clicks "Add"
- **THEN** the product remembers the voice without a display name
- **AND** the group "German" shows it as "Test Voice DE"

#### Scenario: Cancelling adds nothing

- **GIVEN** a signed-in learner without voices, who has chosen "Test Voice DE" and the gender "Male" in the dialog
- **WHEN** the learner clicks "Cancel"
- **THEN** the dialog closes and "No voice configurations yet" is shown
- **AND** the product remembers no voice

#### Scenario: Adding fails

- **GIVEN** a signed-in learner without voices, who has chosen "Test Voice DE" and the gender "Male" in the dialog
- **WHEN** the learner clicks "Add" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "No voice configurations yet" is shown and the product remembers no voice

#### Scenario: Can add a Gemini voice

- **GIVEN** a signed-in learner without voices, who has opened the dialog "Add Voice Configuration"
- **WHEN** the learner chooses the voice "Kore (Firm)" and the language "German" and opens the choice "Model"
- **THEN** "Gemini 3.1 Flash TTS" is offered, and neither "Eleven v3" nor "Eleven v4" is
- **WHEN** the learner chooses "Gemini 3.1 Flash TTS" and the gender "Female" and clicks "Add"
- **THEN** the dialog closes and the group "German" shows "Kore (Firm)" with the model "Gemini 3.1 Flash TTS"
- **AND** the product remembers exactly one voice: the Gemini voice Kore for German, with the model Gemini 3.1 Flash TTS, female and enabled

### Requirement: A voice is added once per language and model

The product SHALL refuse to add a voice that the learner already has for the same language and model,
with the reason "This voice has already been added for this language and model". The same voice MAY be
added for another language or with another model.

#### Scenario: The same voice twice

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v4, on the Voices page
- **WHEN** the learner adds "Test Voice DE" for German with the model "Eleven v4" and the gender "Female"
- **THEN** a notification shows "An error occurred." followed by "This voice has already been added for this language and model"
- **AND** the product still remembers exactly one voice

#### Scenario: The same voice with another model

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v3, on the Voices page
- **WHEN** the learner adds "Test Voice DE" for German with the model "Eleven v4" and the gender "Male"
- **THEN** the group "German" shows two rows "Test Voice DE", with the models "Eleven v3" and "Eleven v4"

### Requirement: Enabling and disabling a voice

Each row SHALL hold a switch, named "Disable voice" when it is on and "Enable voice" when it is off,
that is on when the voice is enabled. Clicking it SHALL change it at once, and the product SHALL
remember the choice and leave everything else about the voice, and all other voices, unchanged. When
saving fails, the app SHALL show its error notification and the switch SHALL go back.

#### Scenario: Can disable and enable a voice

- **GIVEN** a signed-in learner with the enabled German voices "Test Voice", male and of the model Eleven v3, and "Second Voice"
- **WHEN** the learner opens the Voices page and clicks "Disable voice" in the row "Test Voice"
- **THEN** the switch is off and named "Enable voice"
- **AND** the product remembers "Test Voice" as disabled, still male and with the model Eleven v3, and "Second Voice" as enabled
- **WHEN** the learner reloads the page and clicks "Enable voice" in the row "Test Voice"
- **THEN** the product remembers "Test Voice" as enabled

#### Scenario: The switch goes back when saving fails

- **GIVEN** a signed-in learner with the enabled German voice "Test Voice", on the Voices page
- **WHEN** the learner clicks "Disable voice" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the switch is on again, and the product still remembers the voice as enabled

### Requirement: Changing the gender of a voice

Each row SHALL hold a choice "Voice gender" that shows the voice's gender and offers "Male" and
"Female". Choosing one SHALL save it at once and leave everything else about the voice unchanged. A
chosen gender cannot be removed. When saving fails, the app SHALL show its error notification and the
choice SHALL go back.

#### Scenario: Can change the gender in the list

- **GIVEN** a signed-in learner with the disabled German voice "Test Voice", male and of the model Eleven v3, on the Voices page
- **WHEN** the learner chooses "Female" as its "Voice gender"
- **THEN** the product remembers "Test Voice" as female, still disabled and with the model Eleven v3
- **WHEN** the learner reloads the page
- **THEN** "Voice gender" of "Test Voice" shows "Female"

#### Scenario: The gender goes back when saving fails

- **GIVEN** a signed-in learner with the male German voice "Test Voice", on the Voices page
- **WHEN** the learner chooses "Female" as its "Voice gender" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Voice gender" shows "Male" again

### Requirement: A voice without a gender is never used

Only a voice that is enabled and has a gender SHALL be used to make audio for cards; every later item
that does so follows this rule. Previewing is possible with every voice (see "Hearing a voice"). A
stored voice without a gender SHALL be kept with its other choices, and the product SHALL NOT guess
the gender. Its row SHALL show the hint "Select before generating audio" at "Voice gender", and its
switch SHALL be disabled, until a gender is chosen.

#### Scenario: A stored voice needs a gender and keeps its other choices

- **GIVEN** stored data with one voice, Test Voice DE for German with the model Eleven v3, enabled and without a gender
- **THEN** the product has no voice it may use to make audio for cards
- **WHEN** a signed-in learner opens the Voices page
- **THEN** the row "Test Voice DE" shows the hint "Select before generating audio" and its switch is on but cannot be changed
- **WHEN** the learner chooses "Female" as its "Voice gender"
- **THEN** the product remembers the voice as female
- **AND** the hint is gone and the switch can be changed
- **WHEN** the learner reloads the page
- **THEN** "Voice gender" shows "Female"
- **AND** the only voice the product may use to make audio for cards is Test Voice DE for German, female, with the model Eleven v3 and enabled

### Requirement: Deleting a voice

"Delete voice", with the hint "Delete", SHALL ask in a dialog titled "Confirmation": Delete voice
"<name>" for <language>? "No" closes it and keeps the voice. "Yes" closes it and deletes the voice for
good; the list then no longer shows it, without reloading the page. Deleting a voice that is already
gone SHALL NOT be an error. When deleting fails, the app SHALL show its error notification and the
voice stays.

#### Scenario: Can delete a voice

- **GIVEN** a signed-in learner with only the German voice "Voice to Delete", on the Voices page
- **WHEN** the learner clicks "Delete voice"
- **THEN** a dialog titled "Confirmation" is shown with the text Delete voice "Voice to Delete" for German?
- **WHEN** the learner clicks "Yes"
- **THEN** "Voice to Delete" is no longer shown and "No voice configurations yet" is shown
- **AND** the product remembers no voice

#### Scenario: Answering No keeps the voice

- **GIVEN** a signed-in learner with only the German voice "Voice to Delete", on the Voices page
- **WHEN** the learner clicks "Delete voice" and then "No"
- **THEN** the dialog closes and "Voice to Delete" is still shown
- **AND** the product still remembers the voice

#### Scenario: A voice already deleted in another tab

- **GIVEN** a signed-in learner with only the German voice "Voice to Delete" and the Voices page open in two browser tabs, who has deleted the voice in the first tab
- **WHEN** the learner clicks "Delete voice" in the second tab and then "Yes"
- **THEN** "No voice configurations yet" is shown in the second tab
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: Deleting fails

- **GIVEN** a signed-in learner with only the German voice "Voice to Delete", on the Voices page
- **WHEN** the learner clicks "Delete voice", then "Yes", and deleting fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Voice to Delete" is still shown

### Requirement: Only valid voices are accepted

Even when asked to without the page, the product SHALL refuse as invalid, and change nothing, a new
voice or a change of a voice whose gender is missing, empty or neither male nor female. It SHALL also
refuse a new voice that is not offered, a language the voice does not speak and a model that is not
offered for voices of its provider. A stored voice that is no longer offered can still be enabled,
disabled, given a gender and deleted.

#### Scenario: Missing and unsupported genders are refused

- **GIVEN** a signed-in learner allowed to create decks, with only the male German voice Test Voice DE of the model Eleven v3
- **WHEN** requests from the app's own site ask to add Test Voice DE for German with the model Eleven v3, once without a gender, once with an empty gender and once with the gender "other"
- **THEN** each of the three requests is refused as invalid
- **WHEN** requests from the app's own site ask to change the existing voice in the same three ways
- **THEN** each of the three requests is refused as invalid
- **AND** the product still remembers exactly one voice, and it is male

#### Scenario: Voices, languages and models that are not offered are refused

- **GIVEN** a signed-in learner allowed to create decks, without voices
- **WHEN** requests from the app's own site ask to add, each time male, a voice "unknown-voice" for German with the model Eleven v4, Test Voice DE for Hungarian (which it does not speak) with the model Eleven v4, and Test Voice DE for German with the model "eleven_v1"
- **THEN** each of the three requests is refused as invalid
- **AND** the product remembers no voice

#### Scenario: A voice that is no longer offered can still be changed

- **GIVEN** a signed-in learner with the enabled male German voice "Retired Voice", which ElevenLabs no longer offers, on the Voices page
- **WHEN** the learner clicks "Disable voice" in its row
- **THEN** the product remembers "Retired Voice" as disabled
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: A voice needs a model of its own provider

- **GIVEN** a signed-in learner allowed to create decks, without voices
- **WHEN** requests from the app's own site ask to add, each time female and for German, the Gemini voice Kore with the model Eleven v4 and Test Voice DE with the model Gemini 3.1 Flash TTS
- **THEN** each of the two requests is refused as invalid
- **AND** the product remembers no voice

### Requirement: Voices on small screens

On a phone-sized screen the page and its dialog SHALL fit the screen width without the page scrolling
sideways. When a list is wider than the space for it, it SHALL scroll sideways inside its own part,
so that every control can be reached.

#### Scenario: Voices fits a phone screen

- **GIVEN** a signed-in learner with the enabled male German voice "German Voice", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Voices page
- **THEN** the navigation "Settings navigation", the heading "Voice", the button "Add voice", the name "German Voice" and, below the list, the heading "Preview" with its buttons are within the screen width
- **AND** the page does not scroll sideways
- **WHEN** the learner clicks "Disable voice" in the row "German Voice", scrolling the list if needed
- **THEN** the product remembers "German Voice" as disabled
- **WHEN** the learner clicks "Add voice" and chooses the voice "Test Voice HU"
- **THEN** every field of the dialog and the buttons "Cancel" and "Add" can be reached without scrolling sideways

### Requirement: Who may see and change voices

Seeing the learner's voices and those offered, and adding, changing and deleting a voice SHALL each
require a signed-in learner allowed to create decks. A learner without that permission is refused as
forbidden and nothing changes.

#### Scenario: Voices require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the enabled male German voice Test Voice DE of the model Eleven v4
- **WHEN** the learner's requests ask for the voices and for the voices offered
- **THEN** each request is refused as forbidden
- **WHEN** requests from the app's own site ask to add Test Voice HU for Hungarian as a female voice of the model Eleven v4, to disable Test Voice DE, to make it female and to delete it
- **THEN** each request is refused as forbidden
- **AND** the product still remembers only Test Voice DE, enabled and male

### Requirement: Gemini voices

The product SHALL offer Google's 30 Gemini voices, each speaking German and Hungarian and named with
its style as in the scenario below, in this order. They SHALL be offered whatever voices the
learner's ElevenLabs account has.

#### Scenario: The Gemini voices offered

- **GIVEN** a signed-in learner whose ElevenLabs account has no voices, on the Voices page
- **WHEN** the learner clicks "Add voice" and opens the choice "Voice"
- **THEN** exactly these 30 voices are offered, in this order, each with "(German, Hungarian)" and neither "default" nor "favorite": "Zephyr (Bright)", "Puck (Upbeat)", "Charon (Informative)", "Kore (Firm)", "Fenrir (Excitable)", "Leda (Youthful)", "Orus (Firm)", "Aoede (Breezy)", "Callirrhoe (Easy-going)", "Autonoe (Bright)", "Enceladus (Breathy)", "Iapetus (Clear)", "Umbriel (Easy-going)", "Algieba (Smooth)", "Despina (Smooth)", "Erinome (Clear)", "Algenib (Gravelly)", "Rasalgethi (Informative)", "Laomedeia (Upbeat)", "Achernar (Soft)", "Alnilam (Firm)", "Schedar (Even)", "Gacrux (Mature)", "Pulcherrima (Forward)", "Achird (Friendly)", "Zubenelgenubi (Casual)", "Vindemiatrix (Gentle)", "Sadachbia (Lively)", "Sadaltager (Knowledgeable)" and "Sulafat (Warm)"

### Requirement: Preview panel

The Voices page SHALL have a part headed "Preview" that shows one of the learner's cards at a time, so
that voices can be compared on real texts. It SHALL be shown with and without voices. On a wide screen
it SHALL stand beside the lists of voices, on a phone-sized screen below them.

#### Scenario: Displays the card preview

- **GIVEN** a signed-in learner without voices, on a screen 1400 pixels wide and 900 pixels high, with only the vocabulary card haus-haz for the word "Haus", translated as "ház" in Hungarian and "house" in English, with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy.")
- **WHEN** the learner opens the Voices page
- **THEN** the heading "Preview" is shown to the right of "No voice configurations yet"
- **AND** the position "1 / 1", the headings "Haus" and "ház" and the sentence "Das Haus ist groß." are shown

### Requirement: What the preview shows of a card

The preview SHALL show two parts. The one labelled "DE" holds the German word as a heading, in the
colour and with the gender text of a revealed flashcard (see `card-study`), its forms separated by
commas and the chosen example's German sentence. The one labelled "HU" holds the Hungarian
translation as a heading and the chosen example's Hungarian sentence. What the card does not have is
left out, and nothing else of the card is shown.

#### Scenario: A card with everything

- **GIVEN** a signed-in learner with only the vocabulary card haus-haz for the neuter noun "das Haus" with the forms "die Häuser" and "des Hauses", translated as "ház" in Hungarian and "house" in English, with the examples "Wir kaufen ein Haus." (Hungarian "Házat veszünk.") and the chosen "Das Haus ist groß." (Hungarian "A ház nagy.")
- **WHEN** the learner opens the Voices page
- **THEN** the part "DE" shows the heading "das Haus" in green with the text "Gender: Neuter", then "die Häuser, des Hauses" and "Das Haus ist groß."
- **AND** the part "HU" shows the heading "ház" and "A ház nagy."
- **AND** none of "house", "Wir kaufen ein Haus." and "Házat veszünk." is shown

#### Scenario: A card with only a German word

- **GIVEN** a signed-in learner with only the vocabulary card nur-deutsch for the word "Haus", without translations, gender and forms and with the example "Das Haus ist groß." that is not chosen
- **WHEN** the learner opens the Voices page
- **THEN** the part "DE" shows only the heading "Haus", in the regular text colour
- **AND** the part "HU" shows no text besides its label

### Requirement: Cards offered for the preview

The preview SHALL offer up to ten vocabulary cards that have a German word that is not blank, from
every source and whether they are drafts, in review, ready or known. The most recently reviewed come
first, then those never reviewed; equal ones are ordered by their identifier. Other card types SHALL
NOT take a place.

#### Scenario: Newer cards that cannot be used take no place

- **GIVEN** a signed-in learner with eleven simple cards reviewed today, with the front "Question" and the back "Answer", a vocabulary card whose German word is only spaces, a vocabulary card without a German word, and the vocabulary card haus-haz reviewed five days ago for "Haus" (Hungarian "ház")
- **WHEN** the learner opens the Voices page
- **THEN** the position "1 / 1" and the headings "Haus" and "ház" are shown

#### Scenario: Ten cards, recently reviewed first

- **GIVEN** a signed-in learner with twelve vocabulary cards: "Wort 1" to "Wort 9", each last reviewed as many days ago as its number says, and three never reviewed, birne-korte for "Birne", apfel-alma for "Apfel" and zitrone-citrom for "Zitrone"
- **WHEN** the learner opens the Voices page and clicks "Next card" nine times
- **THEN** the headings shown are, in this order, "Wort 1" to "Wort 9" and then "Apfel", at the positions "1 / 10" to "10 / 10"

#### Scenario: Cards of every source and readiness

- **GIVEN** a signed-in learner with four vocabulary cards never reviewed: the draft a-hund for "Hund" and the card b-katze for "Katze" waiting in review, both in the source "Goethe A1", and the ready card c-maus for "Maus" and the card d-pferd for "Pferd" marked as known, both in the source "Goethe A2"
- **WHEN** the learner opens the Voices page and clicks "Next card" three times
- **THEN** the headings shown are, in this order, "Hund", "Katze", "Maus" and "Pferd"

### Requirement: Moving between preview cards

The preview SHALL show the position of its card and the number of cards, such as "1 / 2", between the
buttons "Previous card" and "Next card". After the last card "Next card" SHALL show the first one, and
before the first "Previous card" SHALL show the last.

#### Scenario: Can navigate between preview cards

- **GIVEN** a signed-in learner with only two vocabulary cards, both never reviewed: test-card-1 for "Haus" (English "house") and test-card-2 for "Auto" (English "car")
- **WHEN** the learner opens the Voices page
- **THEN** "1 / 2" and the heading "Haus" are shown
- **WHEN** the learner clicks "Next card"
- **THEN** "2 / 2" and the heading "Auto" are shown
- **WHEN** the learner clicks "Previous card"
- **THEN** "1 / 2" and the heading "Haus" are shown
- **WHEN** the learner clicks "Previous card" again
- **THEN** "2 / 2" and the heading "Auto" are shown
- **WHEN** the learner clicks "Next card"
- **THEN** "1 / 2" and the heading "Haus" are shown

### Requirement: Loading new preview cards

A button "Load new cards", with the hint "Load new cards", SHALL choose the preview's cards again from
the learner's cards as they are now and show the first one, without reloading the page.

#### Scenario: A card reviewed meanwhile comes first

- **GIVEN** a signed-in learner with only the vocabulary cards test-card-1 for "Haus", reviewed yesterday, and test-card-2 for "Auto", reviewed two days ago, who has opened the Voices page and clicked "Next card", so that "2 / 2" is shown
- **WHEN** the learner grades test-card-2 in another browser tab and then clicks "Load new cards"
- **THEN** "1 / 2" and the heading "Auto" are shown

#### Scenario: Loading again with nothing new

- **GIVEN** a signed-in learner on the Voices page with only the vocabulary card haus-haz for "Haus"
- **WHEN** the learner clicks "Load new cards"
- **THEN** "1 / 1" and the heading "Haus" are shown

### Requirement: No card to preview

When there is no card for the preview, it SHALL show "No vocabulary cards with text available for
preview" and the position "0 / 0", and "Previous card", "Next card" and every "Preview voice" SHALL be
disabled. "Load new cards" SHALL stay available.

#### Scenario: Explained empty preview

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v4 and only a simple card with the front "Question" and the back "Answer"
- **WHEN** the learner opens the Voices page
- **THEN** "No vocabulary cards with text available for preview" and "0 / 0" are shown
- **AND** the buttons "Preview voice", "Next card" and "Previous card" are disabled
- **AND** the button "Load new cards" is available

### Requirement: Loading the preview

While its cards are loading, the preview SHALL show a placeholder instead of a card or the
explanation, and every "Preview voice" SHALL be disabled. When loading fails, the app SHALL show its
error notification (see `app-shell`) and the preview SHALL show neither; "Load new cards" tries again.
The lists of voices SHALL NOT be affected.

#### Scenario: Placeholder while the cards load

- **GIVEN** a signed-in learner with the German voice "German Voice" and only the vocabulary card haus-haz for "Haus", whose preview cards take a while to load
- **WHEN** the learner opens the Voices page
- **THEN** "German Voice" and a placeholder in the preview are shown, and "Preview voice" is disabled
- **AND** "No vocabulary cards with text available for preview" is not shown
- **WHEN** the cards have loaded
- **THEN** the heading "Haus" is shown, the placeholder is gone and "Preview voice" is available

#### Scenario: Loading the cards fails

- **GIVEN** a signed-in learner with the German voice "German Voice" and only the vocabulary card haus-haz for "Haus"
- **WHEN** the learner opens the Voices page and loading the preview cards fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "German Voice" is shown, and "No vocabulary cards with text available for preview" is not
- **WHEN** the learner clicks "Load new cards", which succeeds
- **THEN** the heading "Haus" is shown

### Requirement: Hearing a voice

"Preview voice", with the hint "Preview voice", SHALL have the voice of its row read the card shown in
the preview, in the voice's language and with its model: a German voice reads the German word and then
the chosen example's German sentence, a Hungarian voice the Hungarian translation and then the
Hungarian sentence. A text the card does not have is left out. Every voice in the lists can be
previewed, also one that is disabled or has no gender.

#### Scenario: A German and a Hungarian voice read the card

- **GIVEN** a signed-in learner with the German voice "German preview" (Test Voice DE, Eleven v4), the Hungarian voice "Hungarian preview" (Test Voice HU, Eleven v3) and only the vocabulary card haus-haz for "Haus" (Hungarian "ház", English "house") with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy.")
- **WHEN** the learner opens the Voices page and clicks "Preview voice" in the row "German preview"
- **THEN** Test Voice DE is heard reading "Haus" and then "Das Haus ist groß." in German, made with the model Eleven v4
- **WHEN** the learner reloads the page and clicks "Preview voice" in the row "Hungarian preview"
- **THEN** Test Voice HU is heard reading "ház" and then "A ház nagy." in Hungarian, made with the model Eleven v3

#### Scenario: A voice just added is heard

- **GIVEN** a signed-in learner without voices, on the Voices page, with only the vocabulary card v4-preview for "Haus" (English "house") without examples
- **WHEN** the learner adds "Test Voice DE" for German with the gender "Male", reloads the page and clicks "Preview voice"
- **THEN** Test Voice DE is heard reading only "Haus" in German, made with the model Eleven v4

#### Scenario: Every voice model reads

- **GIVEN** a signed-in learner with only the vocabulary card haus-haz for "Haus" and, in turn, one German voice: Test Voice DE with each of Eleven v4, Eleven v3 and Eleven Turbo v2.5, and the Gemini voice Kore with Gemini 3.1 Flash TTS
- **WHEN** the learner opens the Voices page and clicks "Preview voice"
- **THEN** that voice is heard reading "Haus" in German, made with that model

#### Scenario: A disabled voice without a gender can be heard

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v4, disabled and without a gender, and only the vocabulary card haus-haz for "Haus"
- **WHEN** the learner opens the Voices page and clicks "Preview voice"
- **THEN** Test Voice DE is heard reading "Haus"
- **AND** the voice is still disabled and without a gender

### Requirement: Spoken text

Audio SHALL hold exactly the text as written on the card, pronounced as the voice's language,
without any introduction or explanation, also when the text reads like an instruction. This applies
to every voice model and to all audio made for cards.

#### Scenario: The language is given with the text

- **GIVEN** a signed-in learner with the German voice Test Voice DE and the Hungarian voice Test Voice HU, both of the model Eleven v4, and the German and Hungarian Gemini voices Kore and Puck, and only the vocabulary card test-teszt for "Test" (Hungarian "teszt")
- **WHEN** the learner previews each of the four voices
- **THEN** ElevenLabs is asked to read "Test" as German with Test Voice DE and "teszt" as Hungarian with Test Voice HU
- **AND** Gemini is asked to read "Test" as German with Kore and "teszt" as Hungarian with Puck, and to speak only that text

### Requirement: Audio without silence

Before audio is played, the product SHALL remove the silence, sound quieter than -50 dB, at its
beginning, between its sounds and at its end. This applies to all audio the product makes.

#### Scenario: Silence around the word is removed

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v4 and only the vocabulary card haus-haz for "Haus"
- **WHEN** the learner clicks "Preview voice" and ElevenLabs answers with one second of silence, half a second of sound and another second of silence
- **THEN** the audio that is played lasts about half a second

### Requirement: No preview text for a language

When the card shown has no text in a voice's language that is not blank, neither the word or
translation nor the chosen example's sentence, "Preview voice" of that voice SHALL be disabled, with
the hint "No preview text for this language". It SHALL follow the card shown.

#### Scenario: Preview is disabled without text in the language

- **GIVEN** a signed-in learner with the Hungarian voice Test Voice HU of the model Eleven v3 and only two vocabulary cards, never reviewed: a-deutsch for "Haus" without a Hungarian translation or examples, and b-beide for "Auto" (Hungarian "autó")
- **WHEN** the learner opens the Voices page
- **THEN** the heading "Haus" is shown and "Preview voice" is disabled, with the hint "No preview text for this language"
- **WHEN** the learner clicks "Next card"
- **THEN** the heading "Auto" is shown and "Preview voice" is available, with the hint "Preview voice"

#### Scenario: Only the sentence is translated

- **GIVEN** a signed-in learner with the Hungarian voice Test Voice HU of the model Eleven v3 and only the vocabulary card satz-nur for "Haus", without a Hungarian translation and with the chosen example "Das Haus ist groß." (Hungarian "A ház nagy.")
- **WHEN** the learner opens the Voices page and clicks "Preview voice"
- **THEN** Test Voice HU is heard reading only "A ház nagy."

### Requirement: Course of a preview

From the click until all its texts are ready, the button SHALL be disabled and show that audio is
being made; then the texts SHALL play one after the other. While they play, the button SHALL be named
"Stop preview", and clicking it SHALL silence the preview at once and for good. Moving to another card
SHALL NOT interrupt a preview; leaving the page SHALL end it.

#### Scenario: Waiting, playing and finishing

- **GIVEN** a signed-in learner with the German voice "German preview" and only the vocabulary card haus-haz for "Haus" with the chosen example "Das Haus ist groß.", on the Voices page
- **WHEN** the learner clicks "Preview voice" and making the audio takes a while
- **THEN** the button is disabled, shows that audio is being made, and nothing is heard
- **WHEN** both texts are ready
- **THEN** "Haus" is heard and the button is named "Stop preview"
- **AND** "Das Haus ist groß." is heard only after "Haus" has ended
- **WHEN** both have been read
- **THEN** the button is named "Preview voice" again and is available

#### Scenario: Stopping a preview

- **GIVEN** a signed-in learner with the German voice "German preview", hearing it read "Haus", with "Das Haus ist groß." to follow
- **WHEN** the learner clicks "Stop preview"
- **THEN** the voice is silent at once and "Das Haus ist groß." is not heard
- **AND** the button is named "Preview voice"

#### Scenario: Leaving the page ends the preview

- **GIVEN** a signed-in learner with the German voice "German preview", hearing it read "Haus", with "Das Haus ist groß." to follow
- **WHEN** the learner clicks "Data Models" in the settings navigation
- **THEN** the voice is silent and "Das Haus ist groß." is not heard

### Requirement: One preview at a time

Starting the preview of another voice SHALL end the one that is playing or still being made, so that
only the voice clicked last is heard.

#### Scenario: Another voice while one is playing

- **GIVEN** a signed-in learner with the German voices "First voice" and "Second voice" and only the vocabulary card haus-haz for "Haus" with the chosen example "Das Haus ist groß.", hearing "First voice" read "Haus"
- **WHEN** the learner clicks "Preview voice" in the row "Second voice"
- **THEN** "First voice" is silent and its button is named "Preview voice"
- **AND** "Second voice" is heard reading "Haus" and then "Das Haus ist groß."

#### Scenario: Another voice while one is being made

- **GIVEN** a signed-in learner with the German voices "First voice", whose audio takes a while to make, and "Second voice", and only the vocabulary card haus-haz for "Haus"
- **WHEN** the learner clicks "Preview voice" in the row "First voice" and then in the row "Second voice"
- **THEN** only "Second voice" is heard, also after the audio of "First voice" is ready

### Requirement: Preview audio is reused while the page is open

While the page stays open, a text already made for the same voice, language and model SHALL be played
again without asking the provider. After the page is left or reloaded, it MAY be made anew. A preview
SHALL NOT change any card or add audio to it.

#### Scenario: Hearing a voice twice

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v4, only the vocabulary card haus-haz for "Haus" with the chosen example "Das Haus ist groß.", and no remembered AI calls
- **WHEN** the learner clicks "Preview voice", hears both texts, and clicks "Preview voice" again
- **THEN** "Haus" and "Das Haus ist groß." are heard again
- **AND** the product remembers exactly two AI calls
- **AND** haus-haz has no audio and is otherwise unchanged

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

### Requirement: Who may preview voices

Seeing the preview's cards and having audio made SHALL each require a signed-in learner allowed to
create decks. A learner without that permission is refused as forbidden, and no provider is asked.

#### Scenario: Previewing requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, the German voice Test Voice DE of the model Eleven v4, the vocabulary card haus-haz for "Haus", and no remembered AI calls
- **WHEN** the learner's requests ask for the preview's cards and, from the app's own site, to have Test Voice DE read "Haus"
- **THEN** each request is refused as forbidden
- **AND** the product remembers no AI call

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

### Requirement: When the cards missing audio are counted

The cards that miss audio SHALL be counted when the Cards In Review page is opened, again each time
approving or deleting a card leaves no listed card to approve, and when making audio has ended. Approving a
card while others remain SHALL NOT change the button. Until they are first counted, and when counting
fails, the button SHALL NOT be shown; a failure SHALL show the app's error notification (see `app-shell`)
and SHALL NOT affect the rest of the page.

#### Scenario: A card just approved is counted when the page is opened again

- **GIVEN** a signed-in learner with two vocabulary cards waiting in review, both without audio: hoeren-hallani for "hören" (Hungarian "hallani"), whose chosen example "Ich höre Musik." has a favourite picture, and sehen-latni for "sehen" (Hungarian "látni") without examples
- **WHEN** the learner opens the Cards In Review page, clicks "Mark as reviewed" of hoeren-hallani and, once "Card marked as reviewed" is shown, reloads the page
- **THEN** the button "Generate audio for 1 cards" is shown, and "sehen" is the only card listed

#### Scenario: Counting fails

- **GIVEN** a signed-in learner with the vocabulary card "sehen" waiting in review and the reviewed vocabulary card "hören" without audio
- **WHEN** the learner opens the Cards In Review page and finding the cards that miss audio fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the field "German translation" shows "sehen" and no button to generate audio is shown

#### Scenario: The button appears once the only card is reviewed

- **GIVEN** a signed-in learner whose only card is the vocabulary card review-then-audio for "hören" (Hungarian "hallani"), waiting in review and without audio, whose chosen example "Ich höre Musik." (Hungarian "Zenét hallgatok.") has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **AND** the button "Generate audio for 1 cards" is shown without reloading the page

#### Scenario: The button appears after the last of several cards

- **GIVEN** a signed-in learner with two vocabulary cards waiting in review, both without audio and each with a favourite picture of its chosen example: hoeren-hallani for "hören" (Hungarian "hallani") and sehen-latni for "sehen" (Hungarian "látni")
- **WHEN** the learner opens the Cards In Review page and clicks "Mark as reviewed" of hoeren-hallani
- **THEN** the message "Card marked as reviewed" is shown, the counter shows 1 and no button to generate audio is shown
- **WHEN** the learner clicks "Mark as reviewed" of sehen-latni
- **THEN** the button "Generate audio for 2 cards" is shown, and no counter

#### Scenario: Deleting the last card left to approve

- **GIVEN** a signed-in learner on the Cards In Review page with two vocabulary cards without audio, "hören" (Hungarian "hallani"), just approved, and "sehen" (Hungarian "látni"), waiting in review
- **THEN** no button to generate audio is shown
- **WHEN** the learner deletes "sehen"
- **THEN** the button "Generate audio for 1 cards" is shown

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

### Requirement: Newly ready cards join today's session

When all cards of a click on the button to generate audio are finished, the ready cards among them SHALL
join the study session their source has on the learner's current day (see `card-study`), unless they are in
it already or no card of the click got its audio (see "Cards that join when audio fails"). They have joined
once the message about the result is shown. A source without a session of today SHALL get none, and this is
no error.

#### Scenario: A new card joins the session of its source

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) without a learning partner, holding the ready vocabulary card existing-card for "lesen" (Hungarian "olvasni") with all its audio, and the reviewed vocabulary card new-card for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only existing-card
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** today's session of goethe-a1 holds exactly two cards, existing-card and then new-card

#### Scenario: No session today

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, no study sessions, and the source "Goethe A1" (identifier goethe-a1) holding only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, due yesterday, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown, and no error
- **AND** the product remembers no study session of goethe-a1
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the heading "Ready to study?" is shown

#### Scenario: Studying goes on with the card that joined

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) without a learning partner, holding the ready vocabulary card existing-card for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and the reviewed vocabulary card new-card for "verstehen" (Hungarian "érteni") without examples and audio, in the new state and due yesterday
- **AND** the learner has started a study session of goethe-a1 today, graded "olvasni" Correct and seen "All caught up!"
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **AND** opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "érteni"

#### Scenario: Every card joins the session of its own source

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and three sources, each with one ready vocabulary card with all its audio and one reviewed vocabulary card without examples and audio, all in the new state and due 2 days ago: "Goethe A1" with "lesen" and "verstehen" (Hungarian "érteni"), "Goethe A2" with "laufen" and "sprechen" (Hungarian "beszélni"), and "Goethe B1" with "gehen" and "hören" (Hungarian "hallani")
- **AND** "Goethe A1" and "Goethe A2" each have a study session started today and "Goethe B1" one started yesterday in the learner's time zone, each holding only the ready card of its source
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 3 cards" and all cards are finished
- **THEN** today's session of "Goethe A1" holds "lesen" and then "verstehen", and that of "Goethe A2" holds "laufen" and then "sprechen"
- **AND** the study page of "Goethe B1" shows "Ready to study?"

### Requirement: Cards that join when audio fails

When at least one card of the click got its audio, every card of the click that is ready afterwards SHALL
join, also one that was ready before and whose own audio failed. A failed card that is still only reviewed
SHALL NOT join. When no card of the click got its audio, none SHALL join.

#### Scenario: A reviewed card that fails joins only when its audio is made

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, all of ElevenLabs, and the source "Goethe A1" (identifier goethe-a1) with the ready vocabulary card lesen with all its audio and two reviewed vocabulary cards without examples and audio, haus-haz for "Haus" (Hungarian "ház") and hund-kutya for "Hund" (Hungarian "kutya"), all in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", and ElevenLabs refuses to read "kutya"
- **THEN** the message "Failed to generate audio for 1 card." is shown
- **AND** today's session of goethe-a1 holds exactly lesen and then haus-haz
- **WHEN** the learner clicks "Close" and then "Generate audio for 1 cards", and ElevenLabs reads both texts
- **THEN** today's session of goethe-a1 holds lesen, haus-haz and hund-kutya, in this order

#### Scenario: A ready card that fails joins beside one that succeeds

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, all of ElevenLabs, and the source "Goethe A1" (identifier goethe-a1) with three vocabulary cards without examples, all in the new state and due yesterday: the ready card lesen with all its audio, the reviewed card haus-haz for "Haus" (Hungarian "ház") without audio, and the ready card hund-kutya for "Hund" (Hungarian "kutya") without audio
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", and ElevenLabs refuses to read "kutya"
- **THEN** the messages "Audio generated successfully for 1 card!" and "Failed to generate audio for 1 card." are shown
- **AND** hund-kutya is still ready and has no audio
- **AND** today's session of goethe-a1 holds exactly lesen, haus-haz and hund-kutya, in this order

#### Scenario: No card joins when none got its audio

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, all of ElevenLabs, and the source "Goethe A1" (identifier goethe-a1) with two ready vocabulary cards without examples, both in the new state and due yesterday: lesen with all its audio, and hund-kutya for "Hund" (Hungarian "kutya") without audio
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and ElevenLabs refuses to read "kutya"
- **THEN** the message "Failed to generate audio for 1 card." is shown, and no message beginning with "Audio generated successfully"
- **AND** hund-kutya is still ready, and today's session of goethe-a1 still holds only lesen

### Requirement: Joining cards that are due later

A card SHALL join today's session whenever it is due, and SHALL count for the card limit like any other.
While it is not due before the end of the learner's day, it is neither shown (see "The card shown next" in
`card-study`) nor counted as due on the home page.

#### Scenario: A card already in the session and a card due later

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) with three ready vocabulary cards without examples: haus-haz for "Haus" (Hungarian "ház") without audio and lesen for "lesen" (Hungarian "olvasni") with all its audio, both in the new state and due yesterday, and hund-kutya for "Hund" (Hungarian "kutya") without audio, in the review state and due in 3 days
- **AND** a study session of goethe-a1 started today, holding haus-haz and then lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the message "Audio generated successfully for 2 cards!" is shown
- **AND** today's session of goethe-a1 holds exactly haus-haz, lesen and hund-kutya, in this order
- **WHEN** the learner clicks "Close" and follows the link "Learn language"
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New" and no count labelled "Review"
- **WHEN** the learner opens the study page of goethe-a1, presses "Continue study session" and answers every card shown "Correct" until "All caught up!" is shown
- **THEN** "kutya" has not been shown at any time

### Requirement: Place of joining cards in the session

Cards joining today's session SHALL come behind all cards already in it, also behind those graded or
skipped before. Among themselves, the cards that are not new SHALL come first, then the new ones, each
group in ascending order of the cards' identifiers, whatever their due dates.

#### Scenario: Joining cards come last, in the order of their identifiers

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) without a learning partner, with four vocabulary cards in the new state without examples: the ready cards lesen for "lesen" (Hungarian "olvasni"), due 5 days ago, and laufen for "laufen" (Hungarian "futni"), due 4 days ago, both with all their audio, and the reviewed cards verstehen for "verstehen" (Hungarian "érteni"), due 2 days ago, and sprechen for "sprechen" (Hungarian "beszélni"), due yesterday, both without audio
- **AND** the learner has started a study session of goethe-a1 today and graded "olvasni" Incorrect, so that it moved behind "futni"
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** the order of today's session of goethe-a1 is laufen, lesen, sprechen, verstehen

#### Scenario: Joining cards that are not new come before new ones

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 50) without a learning partner, with three vocabulary cards without examples: the ready card lesen with all its audio, in the new state and due 4 days ago, the reviewed card haus for "Haus" (Hungarian "ház") without audio, in the new state and due 3 days ago, and the ready card sprechen for "sprechen" (Hungarian "beszélni") without audio, in the review state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** the order of today's session of goethe-a1 is lesen, sprechen, haus

### Requirement: Limits for cards joining today's session

Joining cards SHALL be taken in ascending order of their identifiers while the session holds fewer cards,
those done today included, than the source's card limit. Of the cards taken, all that are not new join, and
new ones only while the session holds fewer cards still in the new state than the new-card limit; those left
out are not replaced. The limits are those the source has at that moment. A card left out SHALL stay ready,
and this is no error.

#### Scenario: One place is left in the session

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 50) with 49 ready vocabulary cards, "wort0" to "wort48", with all their audio, in the new state and due 3 days ago, and two reviewed vocabulary cards in the new state without audio: new-card-1 for "verstehen" (Hungarian "érteni"), due yesterday, and new-card-2 for "sprechen" (Hungarian "beszélni"), due 2 days ago
- **AND** a study session of goethe-a1 started today, holding the 49 ready cards
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the message "Audio generated successfully for 2 cards!" is shown, and no error
- **AND** today's session of goethe-a1 holds exactly 50 cards, the last one being new-card-1
- **AND** new-card-2 is ready and not in the session

#### Scenario: Cards already done today keep their places

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 1, new-card limit 50) with the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, in the new state and due yesterday
- **AND** the learner has started a study session of goethe-a1 today and graded "olvasni" Correct, so that no card is left to study
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** verstehen is ready, and today's session of goethe-a1 still holds only lesen

#### Scenario: Only cards still new count for the new-card limit

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 2) with four vocabulary cards in the new state without examples: the ready cards lesen for "lesen" (Hungarian "olvasni"), due 5 days ago, and laufen for "laufen" (Hungarian "futni"), due 4 days ago, both with all their audio, and the reviewed cards sprechen for "sprechen" (Hungarian "beszélni"), due yesterday, and verstehen for "verstehen" (Hungarian "érteni"), due 2 days ago, both without audio
- **AND** the learner has started a study session of goethe-a1 today and graded "olvasni" Correct once, so that lesen is in the learning state
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** today's session of goethe-a1 holds exactly three cards, laufen, lesen and sprechen
- **AND** verstehen is ready and not in the session

#### Scenario: The card limit is applied before the new-card limit

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 3, new-card limit 1) with four vocabulary cards without examples: the ready card lesen with all its audio, in the review state and due 4 days ago; the reviewed cards haus for "Haus" (Hungarian "ház"), due 2 days ago, and sprechen for "sprechen" (Hungarian "beszélni"), due 3 days ago, both in the new state and without audio; and the ready card verstehen for "verstehen" (Hungarian "érteni") without audio, in the review state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 3 cards" and all cards are finished
- **THEN** today's session of goethe-a1 holds exactly lesen and then haus
- **AND** sprechen and verstehen are ready and not in the session

#### Scenario: A card due later takes the last place

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 2, new-card limit 50) with three vocabulary cards without examples: the ready card lesen with all its audio, in the new state and due yesterday, the ready card haus for "Haus" (Hungarian "ház") without audio, in the review state and due in 3 days, and the reviewed card sprechen for "sprechen" (Hungarian "beszélni") without audio, in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** today's session of goethe-a1 holds exactly lesen and then haus
- **AND** sprechen is ready and not in the session

#### Scenario: A limit raised since the session started

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 1, new-card limit 50) with the ready vocabulary card lesen with all its audio and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner sets the "Card Limit" of goethe-a1 to 2, opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** today's session of goethe-a1 holds exactly lesen and then verstehen

### Requirement: Ready cards that miss today's session

When cards cannot be added to today's session because of a failure, they SHALL keep their audio and stay
ready, the messages about the result SHALL be the same as otherwise, and no error SHALL be shown. When the
learner leaves or reloads the page before all cards are finished, the cards already completed SHALL be
ready but SHALL NOT join. Both can still be part of the source's next session.

#### Scenario: Adding to the session fails

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) with the ready vocabulary card lesen with all its audio and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and adding the card to the session fails with the reason "Service unavailable"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** neither a message beginning with "Failed to generate audio" nor a notification beginning with "An error occurred." is shown
- **AND** verstehen is ready with audio for "verstehen" and "érteni", and today's session of goethe-a1 still holds only lesen

#### Scenario: Reloading before all cards are finished

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and the source "Goethe A1" (identifier goethe-a1) with three vocabulary cards in the new state without translations and examples: the ready card lesen with its audio, due 3 days ago, and the reviewed cards haus for "Haus", due 2 days ago, and hund for "Hund", due yesterday, both without audio, the reading of "Hund" taking a while
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and reloads the page once "Haus" is completed and before "Hund" is read
- **THEN** haus is ready, and today's session of goethe-a1 still holds only lesen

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

### Requirement: Names of cards in the progress dialog

The progress dialog SHALL name a vocabulary card by its German word, and a sentence or grammar card by its
German sentence as written on the card, the first one when it holds several, with the gaps of a grammar
card in brackets. A card without this text SHALL be named by its identifier.

#### Scenario: Names of the marks

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and four reviewed cards without audio: the grammar card hund-laeuft for "Der Hund [läuft] schnell.", due 4 days ago, the vocabulary card haus-haz for "Haus" (Hungarian "ház"), due 3 days ago, the sentence card guten-abend for "Guten Abend!" (Hungarian "Jó estét!"), due 2 days ago, and the sentence card ohne-deutsch without a German sentence (Hungarian "Szia!"), due yesterday
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 4 cards" and all cards are finished
- **THEN** the dialog shows "4 / 4" and the marks "Der Hund [läuft] schnell.", "Haus", "Guten Abend!" and "ohne-deutsch", in this order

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

Seeing which cards miss audio, having it made and added to a card, and having cards join today's session
(see "Newly ready cards join today's session") SHALL each require a signed-in learner allowed to create
decks. Anyone else is refused as forbidden: no provider is asked, and the card and the session stay
unchanged.

#### Scenario: Generating audio requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, the enabled male German voice Test Voice DE of the model Eleven v3, no remembered AI calls, and the reviewed vocabulary card haus for "Haus" without audio
- **WHEN** the learner's requests ask for the cards that miss audio and, from the app's own site, to have audio made for haus
- **THEN** each request is refused as forbidden
- **AND** haus is still reviewed and has no audio, and the product remembers no AI call

#### Scenario: Joining a session requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the source "Goethe A1" (identifier goethe-a1) with the ready vocabulary cards lesen and verstehen, both with all their audio, in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner's request, from the app's own site, asks to have verstehen join today's session
- **THEN** the request is refused as forbidden
- **AND** today's session of goethe-a1 still holds only lesen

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
