# card-audio Specification Delta

## Purpose

The voices that read cards aloud, beginning with the learner's choice of text-to-speech voices per language: the "Voices" settings page, the voices and voice models offered, adding, enabling, disabling and deleting voices, the gender every used voice needs, and who may see and change them.

## ADDED Requirements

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
one row per voice that ends with the button "Delete voice".

#### Scenario: Displays the voices grouped by language

- **GIVEN** a signed-in learner with two enabled male voices of the model Eleven v3: Test Voice DE for German with the display name "German Voice", and Test Voice HU for Hungarian with the display name "Hungarian Voice"
- **WHEN** the learner opens the Voices page
- **THEN** the heading "German" is shown above the heading "Hungarian"
- **AND** the group "German" has exactly one row, "German Voice", and the group "Hungarian" exactly one, "Hungarian Voice"
- **AND** each table has the column headings "Name", "Type", "Model", "Voice gender" and "Enabled"
- **AND** "No voice configurations yet" is not shown

#### Scenario: A language without voices has no group

- **GIVEN** a signed-in learner who added, for German only, a voice named "Zora" and then one named "Anna"
- **WHEN** the learner opens the Voices page
- **THEN** the group "German" shows "Zora" and then "Anna"
- **AND** no heading "Hungarian" is shown

### Requirement: Name of a voice in the list

"Name" SHALL show the voice's display name, or without one the name the voice has at ElevenLabs. For
a voice that ElevenLabs no longer offers and that has no display name, it SHALL show the identifier
the voice has at ElevenLabs.

#### Scenario: Names with and without a display name

- **GIVEN** a signed-in learner with three German voices: Test Voice DE with the display name "Morning voice", Multilingual Voice without a display name, and one without a display name that ElevenLabs knew as "retired-voice" and no longer offers
- **WHEN** the learner opens the Voices page
- **THEN** the group "German" shows the names "Morning voice", "Multilingual Voice" and "retired-voice"

### Requirement: Category of a voice

"Type" SHALL show the category ElevenLabs gives the voice, such as "cloned" or "professional", except
that the category "premade" is shown as "default". It SHALL be empty for a voice without a category
or no longer offered.

#### Scenario: Displays voice categories

- **GIVEN** a signed-in learner with the German voice Test Voice DE, which ElevenLabs lists as premade, and the Hungarian voice Test Voice HU, which it lists as cloned
- **WHEN** the learner opens the Voices page
- **THEN** the row "Test Voice DE" shows the type "default"
- **AND** the row "Test Voice HU" shows the type "cloned"

### Requirement: Voice models

The product SHALL offer three voice models, in this order: "Eleven v4", the default, "Eleven v3" and
"Eleven Turbo v2.5". In remembered voices and on the Model Usage page (see `ai-usage-tracking`) they
are named "eleven_v4", "eleven_v3" and "eleven_turbo_v2_5". The column "Model" SHALL show the name of
the voice's model, or the remembered name for a model that is not offered.

#### Scenario: Displays the model name in the list

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v3
- **WHEN** the learner opens the Voices page
- **THEN** the row "Test Voice DE" shows the model "Eleven v3"

#### Scenario: Stored voices are kept at setup

- **GIVEN** stored data with four enabled male German voices: "Voice A" with the model "eleven_v4", "Voice B" with "eleven_v3", "Voice C" with "eleven_turbo_v2_5" and "Voice D" with "eleven_v1", which is not offered
- **WHEN** the product is set up on that data and a signed-in learner opens the Voices page
- **THEN** the rows show the models "Eleven v4" for "Voice A", "Eleven v3" for "Voice B", "Eleven Turbo v2.5" for "Voice C" and "eleven_v1" for "Voice D"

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
ElevenLabs account that speaks German or Hungarian, in the order ElevenLabs lists them, also voices
already added. A voice speaks the languages ElevenLabs has verified for it and the one it is labelled
with. Each option SHALL show the voice's name, "default" for a premade or "favorite" for a cloned
voice, and in brackets those of the two languages it speaks.

#### Scenario: Voices of the account that speak German or Hungarian

- **GIVEN** an ElevenLabs account with Test Voice DE (premade, German), Test Voice HU (cloned, Hungarian), Multilingual Voice (premade, verified for German and Hungarian), Label Voice (professional, only labelled as German) and English Voice (premade, only English)
- **AND** a signed-in learner who has already added Test Voice DE for German
- **WHEN** the learner clicks "Add voice" and opens the choice "Voice"
- **THEN** exactly four voices are offered, in this order: "Test Voice DE" with "default" and "(German)", "Test Voice HU" with "favorite" and "(Hungarian)", "Multilingual Voice" with "default" and "(German, Hungarian)", and "Label Voice" with "(German)" and neither "default" nor "favorite"

### Requirement: Details of a new voice

At first the dialog SHALL offer only "Voice". Once a voice is chosen it SHALL also offer "Voice
gender" (Male, Female), "Language" with the languages the voice speaks, "Model" with every voice
model, "Display Name (optional)" and a switch "Enabled". Choosing a voice SHALL set the model to the
default, the display name to the voice's name and the language to the only one it speaks, or none if
it speaks both, and leave the gender open. "Enabled" SHALL start on.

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

Only a voice that is enabled and has a gender SHALL be used to make audio; every later item that uses
voices follows this rule. A stored voice without a gender SHALL be kept with its other choices, and
the product SHALL NOT guess the gender. Its row SHALL show the hint "Select before generating audio"
at "Voice gender", and its switch SHALL be disabled, until a gender is chosen.

#### Scenario: A stored voice needs a gender and keeps its other choices

- **GIVEN** stored data with one voice, Test Voice DE for German with the model Eleven v3, enabled and without a gender
- **THEN** the product has no voice it may use to make audio
- **WHEN** a signed-in learner opens the Voices page
- **THEN** the row "Test Voice DE" shows the hint "Select before generating audio" and its switch is on but cannot be changed
- **WHEN** the learner chooses "Female" as its "Voice gender"
- **THEN** the product remembers the voice as female
- **AND** the hint is gone and the switch can be changed
- **WHEN** the learner reloads the page
- **THEN** "Voice gender" shows "Female"
- **AND** the only voice the product may use to make audio is Test Voice DE for German, female, with the model Eleven v3 and enabled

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
refuse a new voice that ElevenLabs does not offer, a language the voice does not speak and a model
that is not offered. A stored voice that is no longer offered can still be enabled, disabled, given a
gender and deleted.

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

### Requirement: Voices on small screens

On a phone-sized screen the page and its dialog SHALL fit the screen width without the page scrolling
sideways. When a list is wider than the space for it, it SHALL scroll sideways inside its own part, so
that every control can be reached.

#### Scenario: Voices fits a phone screen

- **GIVEN** a signed-in learner with the enabled male German voice "German Voice", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Voices page
- **THEN** the navigation "Settings navigation", the heading "Voice", the button "Add voice" and the name "German Voice" are within the screen width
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
