# Spec Delta

## ADDED Requirements

### Requirement: Primary model of a task

Each AI task SHALL have at most one primary model: the enabled model whose answer counts for that
task. Beside each switch, the cell SHALL hold a primary choice named "Set <model> as primary for
<task>", such as "Set gpt-5.6-sol as primary for Translation". It SHALL be shown as selected for the
task's primary model and as not selected for every other model. For a model that is not enabled for
the task it SHALL be unavailable.

#### Scenario: Every model has a primary choice per task

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Data Models page
- **THEN** every model row holds nine primary choices, from "Set gpt-6.1-sol as primary for Translation" to "Set gpt-6.1-sol as primary for Card Generation" in the first row

#### Scenario: Shows primary model indicator for enabled model

- **GIVEN** a signed-in learner for whom "gpt-5.6-sol" and "grok-4.6" are enabled for Translation, "gpt-5.6-sol" is its primary model, and "gpt-5.6-sol" is enabled for Extraction, which has no primary model
- **WHEN** the learner opens the Data Models page
- **THEN** the primary choice "Set gpt-5.6-sol as primary for Translation" is selected
- **AND** every other primary choice is not selected

#### Scenario: Primary choice is unavailable when the model is not enabled

- **GIVEN** a signed-in learner for whom only "grok-4.6" is enabled for Translation
- **WHEN** the learner opens the Data Models page
- **THEN** the primary choice "Set gpt-5.6-sol as primary for Translation" is unavailable and not selected
- **AND** the primary choice "Set grok-4.6 as primary for Translation" is available and not selected
- **AND** the primary choice "Set grok-4.6 as primary for Extraction" is unavailable

### Requirement: Choosing the primary model

Selecting a model's primary choice SHALL make it the task's primary model in place of the one before,
which stays enabled. The page SHALL show this at once, without waiting for the choice to be saved,
and the product SHALL remember it. Other tasks SHALL NOT change. A model that has meanwhile been
disabled elsewhere SHALL be enabled for the task again when it is made primary.

#### Scenario: Can enable a model as the primary translation model

- **GIVEN** a signed-in learner without enabled models, on the Data Models page, and each of the models "gpt-6-astra", "gpt-6-sol", "gpt-6.1-sol" and "claude-opus-5-5" in turn, each time starting without enabled models
- **WHEN** the learner clicks the model's switch for Translation, such as "gpt-6-astra for Translation", and then its primary choice, such as "Set gpt-6-astra as primary for Translation"
- **THEN** the switch is on and the primary choice is selected
- **AND** the product remembers that the model is enabled for Translation and is its primary model
- **WHEN** the learner reloads the page
- **THEN** the switch is on and the primary choice is selected

#### Scenario: Can set the primary model of a task

- **GIVEN** a signed-in learner for whom "gpt-5.6-sol" and "gemini-3.1-pro-preview" are enabled for Translation and for Extraction, and "gemini-3.1-pro-preview" is the primary model of both tasks
- **WHEN** the learner opens the Data Models page
- **THEN** in the column "Translation" the primary choice of "gemini-3.1-pro-preview" is selected and that of "gpt-5.6-sol" is not
- **WHEN** the learner clicks "Set gpt-5.6-sol as primary for Translation"
- **THEN** in the column "Translation" the primary choice of "gpt-5.6-sol" is selected and that of "gemini-3.1-pro-preview" is not
- **AND** the product remembers "gpt-5.6-sol" as the only primary model of Translation
- **AND** both models are still enabled for Translation
- **AND** "gemini-3.1-pro-preview" is still the primary model of Extraction

#### Scenario: The primary choice changes before it is saved

- **GIVEN** a signed-in learner on the Data Models page, whose choices take a while to save, with "gpt-5.6-sol" and "grok-4.6" enabled for Translation and "grok-4.6" as its primary model
- **WHEN** the learner clicks "Set gpt-5.6-sol as primary for Translation"
- **THEN** that primary choice is selected and "Set grok-4.6 as primary for Translation" is not, while the choice is still being saved
- **AND** both stay so when the choice has been saved

#### Scenario: Primary choices in quick succession

- **GIVEN** a signed-in learner without enabled models, on the Data Models page, whose choices take a while to save
- **WHEN** the learner clicks "gpt-5.6-sol for Translation", "Set gpt-5.6-sol as primary for Translation", "grok-4.6 for Translation" and "Set grok-4.6 as primary for Translation", without waiting in between
- **THEN** both switches are on and only "Set grok-4.6 as primary for Translation" is selected
- **WHEN** all choices are saved and the learner reloads the page
- **THEN** both switches are on and only "Set grok-4.6 as primary for Translation" is selected

#### Scenario: Making a model primary that was disabled in another tab

- **GIVEN** a signed-in learner with "gpt-5.6-sol" enabled for Translation, which has no primary model, and the Data Models page open in two browser tabs
- **AND** the learner has switched off "gpt-5.6-sol for Translation" in the first tab
- **WHEN** the learner clicks "Set gpt-5.6-sol as primary for Translation" in the second tab, where the switch is still on
- **THEN** the primary choice is selected in the second tab and no notification beginning with "An error occurred." is shown
- **AND** the product remembers that "gpt-5.6-sol" is enabled for Translation and is its primary model

### Requirement: Only the learner chooses the primary model

Enabling a model or all models for a task SHALL NOT change which model is primary, also when the task
has none. Disabling the primary model SHALL leave the task without a primary model, and enabling it
again SHALL NOT make it primary again. Disabling another model SHALL NOT change the primary model.

#### Scenario: Enabling a model does not make it primary

- **GIVEN** a signed-in learner without enabled models, on the Data Models page
- **WHEN** the learner clicks the switch "gpt-5.6-sol for Translation"
- **THEN** the switch is on
- **AND** the primary choice "Set gpt-5.6-sol as primary for Translation" is available and not selected
- **AND** the product remembers no primary model for Translation

#### Scenario: Disabling the primary model

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "grok-4.6" enabled for Translation and "gpt-5.6-sol" as its primary model, on the Data Models page
- **WHEN** the learner clicks the switch "gpt-5.6-sol for Translation"
- **THEN** the primary choice "Set gpt-5.6-sol as primary for Translation" is unavailable and not selected
- **AND** "Set grok-4.6 as primary for Translation" is available and not selected
- **AND** the product remembers no primary model for Translation
- **WHEN** the learner clicks the switch "gpt-5.6-sol for Translation" again
- **THEN** the switch is on and no primary choice in the column "Translation" is selected
- **WHEN** the choice is saved and the learner reloads the page
- **THEN** the switch is on and no primary choice in the column "Translation" is selected

#### Scenario: Disabling another model keeps the primary model

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "grok-4.6" enabled for Translation and "gpt-5.6-sol" as its primary model, on the Data Models page
- **WHEN** the learner clicks the switch "grok-4.6 for Translation"
- **THEN** the switch is off and "Set gpt-5.6-sol as primary for Translation" is still selected
- **AND** the product still remembers "gpt-5.6-sol" as the primary model of Translation

#### Scenario: Enabling all models keeps the primary model

- **GIVEN** a signed-in learner with only "gpt-5.6-sol" enabled for Translation, as its primary model, and no model enabled for Extraction, on the Data Models page
- **WHEN** the learner clicks "Enable all models for Translation" and "Enable all models for Extraction"
- **THEN** all 19 primary choices of each of the two columns are available
- **AND** in the column "Translation" only "gpt-5.6-sol" is selected as primary, and in the column "Extraction" no model is
- **WHEN** the choices are saved and the learner reloads the page
- **THEN** in the column "Translation" only "gpt-5.6-sol" is selected as primary, and in the column "Extraction" no model is

## MODIFIED Requirements

### Requirement: A choice that cannot be saved is taken back

When saving a choice fails, the app SHALL show its error notification (see `app-shell`) and the
affected switches and primary choices SHALL return to the state they had before that choice. Nothing
else changes.

#### Scenario: A switch goes back when saving fails

- **GIVEN** a signed-in learner without enabled models, on the Data Models page
- **WHEN** the learner clicks "gpt-5.6-sol for Translation" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the switch "gpt-5.6-sol for Translation" is off again
- **AND** the product remembers no enabled model

#### Scenario: Enabling all models goes back when saving fails

- **GIVEN** a signed-in learner with only "gpt-5.6-sol" enabled for Translation, on the Data Models page
- **WHEN** the learner clicks "Enable all models for Translation" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** in the column "Translation" only "gpt-5.6-sol" is on
- **AND** the product remembers only "gpt-5.6-sol" as enabled for Translation

#### Scenario: A primary choice goes back when saving fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "grok-4.6" enabled for Translation and "grok-4.6" as its primary model, on the Data Models page
- **WHEN** the learner clicks "Set gpt-5.6-sol as primary for Translation" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** in the column "Translation" only "grok-4.6" is selected as primary
- **AND** the product still remembers "grok-4.6" as the primary model of Translation

#### Scenario: A first primary choice goes back when saving fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" enabled for Translation, which has no primary model, on the Data Models page
- **WHEN** the learner clicks "Set gpt-5.6-sol as primary for Translation" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no primary choice in the column "Translation" is selected

#### Scenario: Disabling the primary model goes back when saving fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" enabled for Translation, as its primary model, on the Data Models page
- **WHEN** the learner clicks the switch "gpt-5.6-sol for Translation" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the switch is on again and "Set gpt-5.6-sol as primary for Translation" is selected again

### Requirement: Starting choices

A product set up without any model choices SHALL start with "claude-opus-4-8" (primary) and "gpt-5.5"
enabled for Card Generation and "claude-haiku-4-5" (primary) for Answer Check, and nothing enabled
for the other tasks. These SHALL be given only once: a product that already remembers model choices
keeps exactly those, primary models included, and a starting choice the learner has changed SHALL NOT
come back, not even when the product is restarted or updated.

#### Scenario: A newly set up product

- **GIVEN** a product that has just been set up and remembers no model choices from before
- **WHEN** a signed-in learner opens the Data Models page
- **THEN** the switches "claude-opus-4-8 for Card Generation", "gpt-5.5 for Card Generation" and "claude-haiku-4-5 for Answer Check" are on
- **AND** every other switch is off
- **AND** the primary choices "Set claude-opus-4-8 as primary for Card Generation" and "Set claude-haiku-4-5 as primary for Answer Check" are selected, and no other

#### Scenario: Disabled starting choices stay disabled

- **GIVEN** a newly set up product, and a signed-in learner who has switched off "claude-opus-4-8 for Card Generation", "gpt-5.5 for Card Generation" and "claude-haiku-4-5 for Answer Check"
- **WHEN** the product is restarted and the learner opens the Data Models page
- **THEN** every switch is off
- **AND** no primary choice is selected

#### Scenario: A changed starting primary model stays changed

- **GIVEN** a newly set up product, and a signed-in learner who has made "gpt-5.5" the primary model of Card Generation
- **WHEN** the product is restarted and the learner opens the Data Models page
- **THEN** in the column "Card Generation" only "gpt-5.5" is selected as primary
- **AND** the switches "claude-opus-4-8 for Card Generation" and "gpt-5.5 for Card Generation" are on

#### Scenario: Existing choices are kept at setup

- **GIVEN** stored data in which only "grok-4.6" is enabled for Translation, as its primary model, and "claude-sonnet-5" for Extraction, which has no primary model
- **WHEN** the product is set up on that data and a signed-in learner opens the Data Models page
- **THEN** the switches "grok-4.6 for Translation" and "claude-sonnet-5 for Extraction" are on and every other switch is off
- **AND** the primary choice "Set grok-4.6 as primary for Translation" is selected, and no other

### Requirement: Only offered models and tasks

The product SHALL refuse as invalid a choice for a model or a task that the page does not offer, even
when asked to without the page, and remember nothing. This includes making a model primary. A
remembered choice for a model or task that is no longer offered SHALL NOT be shown and SHALL count
neither as an enabled model nor as a primary model.

#### Scenario: Unknown models and tasks are refused

- **GIVEN** a signed-in learner allowed to create decks, without enabled models
- **WHEN** requests from the app's own site ask to enable the model "gpt-unknown" for Translation, a model with an empty name for Translation, "gpt-5.6-sol" for the unknown task "poetry", "gpt-5.6-sol" for image generation, and all models for the unknown task "poetry"
- **THEN** each of the five requests is refused as invalid
- **AND** the product remembers no enabled model

#### Scenario: Unknown models and tasks cannot be made primary

- **GIVEN** a signed-in learner allowed to create decks, with only "grok-4.6" enabled for Translation, as its primary model
- **WHEN** requests from the app's own site ask to make "gpt-unknown" the primary model of Translation, and "gpt-5.6-sol" that of the unknown task "poetry"
- **THEN** both requests are refused as invalid
- **AND** the product still remembers "grok-4.6" as the primary model of Translation, and no other choice

#### Scenario: A model that is no longer offered

- **GIVEN** a signed-in learner for whom the product remembers "gpt-5-nano", which it no longer offers, and "gpt-5.6-sol" as enabled for Answer Check, with "gpt-5-nano" as its primary model
- **WHEN** the learner opens the Data Models page
- **THEN** no row "gpt-5-nano" is shown
- **AND** the switch "gpt-5.6-sol for Answer Check" is on and every other switch is off
- **AND** no primary choice is selected
- **WHEN** the learner clicks "Set gpt-5.6-sol as primary for Answer Check"
- **THEN** the product remembers "gpt-5.6-sol" as the only primary model of Answer Check

### Requirement: Data Models on small screens

When the table is wider than the space for it, it SHALL scroll sideways inside its own part while the
model names stay in view. The page itself SHALL NOT scroll sideways.

#### Scenario: Data Models fits a phone screen

- **GIVEN** a signed-in learner without enabled models, on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Data Models page
- **THEN** the navigation "Settings navigation", the heading "Data Models" and the model name "gpt-6.1-sol" are within the screen width
- **AND** the page does not scroll sideways
- **WHEN** the learner scrolls the table sideways to its end
- **THEN** the switch "gpt-6.1-sol for Card Generation", the primary choice "Set gpt-6.1-sol as primary for Card Generation" and the model name "gpt-6.1-sol" are all visible, without one covering another
- **WHEN** the learner clicks that switch and then that primary choice
- **THEN** the switch is on and the primary choice is selected

### Requirement: Who may see and change model choices

Seeing the model choices, enabling or disabling a model for a task, enabling all models for a task,
and choosing a task's primary model SHALL each require a signed-in learner allowed to create decks. A
learner without that permission is refused as forbidden and nothing changes.

#### Scenario: Model choices require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and only "gpt-5.6-sol" enabled for Translation, which has no primary model
- **WHEN** the learner's request asks for the model choices
- **THEN** the request is refused as forbidden
- **WHEN** requests from the app's own site ask to enable "grok-4.6" for Translation, to disable "gpt-5.6-sol" for Translation, to enable all models for Extraction and to make "gpt-5.6-sol" the primary model of Translation
- **THEN** each request is refused as forbidden
- **AND** the product still remembers only "gpt-5.6-sol" as enabled for Translation, and no primary model
