# card-images Specification Delta

## Purpose

The images that illustrate a card's examples, beginning with the learner's choice of image models: the "Image Models" settings page, how many images each model makes per example, and who may see and change these counts.

## ADDED Requirements

### Requirement: Image Models page

The Settings area (see `app-shell`) SHALL offer the page "Image Models", with the heading "Image
Models" and the browser tab title "Image Model Settings | Learn language". The page SHALL be
reachable directly by its address and SHALL survive a reload.

#### Scenario: Navigates to image model settings from settings page

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" holds a link "Image Models", below "Data Models" and above "Known Words"
- **WHEN** the learner clicks "Image Models"
- **THEN** the heading "Image Models" is shown
- **AND** the link "Image Models" is marked as the current page

#### Scenario: Opening the Image Models page by its address

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Image Models page directly by its address
- **THEN** the heading "Image Models" is shown
- **AND** the browser tab title is "Image Model Settings | Learn language"
- **WHEN** the learner reloads the page
- **THEN** the heading "Image Models" is shown again

### Requirement: Image models offered

The page SHALL show a table named "Image model settings" with the columns "Model" and "Images per
card" and one row per image model the product offers: "GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare",
"GPT Image 2.5 Sunburst" and "GPT Image 2.5 Flare", in this order. All four draw in medium quality;
the page SHALL NOT mention a quality.

#### Scenario: Displays the four image models

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Image Models page
- **THEN** the table "Image model settings" has the column headings "Model" and "Images per card"
- **AND** it has exactly four model rows, in this order: "GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare", "GPT Image 2.5 Sunburst", "GPT Image 2.5 Flare"

### Requirement: Image count of a model

Each model SHALL have an image count: how many images it makes for each example that is illustrated. A
model with the count 0 is disabled and makes none. Each row SHALL show the count in a number field
named "Image count for <model>", such as "Image count for GPT Image 2.6 Sunburst". A model whose count
the learner has never set SHALL have the count 0, also in a newly set up product.

#### Scenario: Every model starts disabled

- **GIVEN** a product that has just been set up and remembers no image counts
- **WHEN** a signed-in learner opens the Image Models page
- **THEN** the number fields "Image count for GPT Image 2.6 Sunburst", "Image count for GPT Image 2.6 Flare", "Image count for GPT Image 2.5 Sunburst" and "Image count for GPT Image 2.5 Flare" each show 0

#### Scenario: Displays the counts set before

- **GIVEN** a signed-in learner who has set the image counts of GPT Image 2.6 Sunburst to 2, GPT Image 2.6 Flare to 3 and GPT Image 2.5 Sunburst to 1, and never that of GPT Image 2.5 Flare
- **WHEN** the learner opens the Image Models page
- **THEN** the number fields show, from the first row to the last, 2, 3, 1 and 0

### Requirement: Changing an image count

When the learner finishes entering a count, by leaving the field, pressing Enter or using the field's
step controls, the product SHALL remember it. There is no separate save button. The field SHALL show
the new count at once, without waiting for it to be saved. Other models' counts SHALL NOT change.

#### Scenario: Preserves and updates the image count of each model

- **GIVEN** a signed-in learner, and each of the models "GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare", "GPT Image 2.5 Sunburst" and "GPT Image 2.5 Flare" in turn, each time with the count 3 for that model and 0 for the other three
- **WHEN** the learner opens the Image Models page
- **THEN** the model's number field, such as "Image count for GPT Image 2.6 Sunburst", shows 3
- **WHEN** the learner enters 2 and leaves the field
- **THEN** the product remembers the count 2 for that model
- **WHEN** the learner reloads the page
- **THEN** the model's number field shows 2 and the other three show 0

#### Scenario: Enter saves the count

- **GIVEN** a signed-in learner without image counts, on the Image Models page
- **WHEN** the learner enters 4 in "Image count for GPT Image 2.5 Flare" and presses Enter
- **THEN** the product remembers the count 4 for GPT Image 2.5 Flare

#### Scenario: Stepping the count up

- **GIVEN** a signed-in learner with the count 1 for GPT Image 2.6 Flare, on the Image Models page
- **WHEN** the learner raises "Image count for GPT Image 2.6 Flare" by one step with the arrow-up key and leaves the field
- **THEN** the field shows 2
- **AND** the product remembers the count 2 for GPT Image 2.6 Flare

#### Scenario: Setting a count to zero disables the model

- **GIVEN** a signed-in learner with the count 3 for GPT Image 2.6 Sunburst and 1 for GPT Image 2.5 Flare, on the Image Models page
- **WHEN** the learner enters 0 in "Image count for GPT Image 2.6 Sunburst" and leaves the field
- **THEN** the product remembers the count 0 for GPT Image 2.6 Sunburst and still 1 for GPT Image 2.5 Flare
- **WHEN** the learner reloads the page
- **THEN** "Image count for GPT Image 2.6 Sunburst" shows 0 and "Image count for GPT Image 2.5 Flare" shows 1

#### Scenario: The new count is shown on returning to the page

- **GIVEN** a signed-in learner with the count 3 for GPT Image 2.6 Sunburst, on the Image Models page
- **WHEN** the learner enters 2 in "Image count for GPT Image 2.6 Sunburst", leaves the field, clicks "Known Words" in the settings navigation and then "Image Models"
- **THEN** "Image count for GPT Image 2.6 Sunburst" shows 2

### Requirement: Counts changed in quick succession

Counts changed in quick succession SHALL all take effect, without waiting for earlier ones to be
saved. For a count changed repeatedly the last one counts.

#### Scenario: Several counts in quick succession

- **GIVEN** a signed-in learner without image counts, on the Image Models page, whose counts take a while to save
- **WHEN** the learner enters 1 for GPT Image 2.6 Sunburst, 2 for GPT Image 2.6 Flare and then 3 for GPT Image 2.6 Sunburst, leaving the field each time and without waiting in between
- **THEN** the number fields show, from the first row to the last, 3, 2, 0 and 0 while the counts are still being saved
- **WHEN** all counts are saved and the learner reloads the page
- **THEN** the number fields show 3, 2, 0 and 0

### Requirement: Valid image counts

An image count SHALL be a whole number of at least 0, and the page SHALL NOT set an upper limit. When
the learner leaves a field empty or with a number below 0, the product SHALL keep the count it
remembers and the field SHALL show that count again. Of a number with decimals only the whole part
SHALL count.

#### Scenario: An empty or negative count is not saved

- **GIVEN** a signed-in learner with the count 3 for GPT Image 2.6 Sunburst, on the Image Models page
- **WHEN** the learner clears "Image count for GPT Image 2.6 Sunburst" and leaves the field
- **THEN** the field shows 3 again
- **WHEN** the learner enters -1 in the field and leaves it
- **THEN** the field shows 3 again
- **AND** the product still remembers the count 3 for GPT Image 2.6 Sunburst
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: Decimals are dropped

- **GIVEN** a signed-in learner with the count 1 for GPT Image 2.6 Sunburst, on the Image Models page
- **WHEN** the learner enters 2.7 in "Image count for GPT Image 2.6 Sunburst" and leaves the field
- **THEN** the field shows 2
- **AND** the product remembers the count 2 for GPT Image 2.6 Sunburst

#### Scenario: A high count is accepted

- **GIVEN** a signed-in learner without image counts, on the Image Models page
- **WHEN** the learner enters 25 in "Image count for GPT Image 2.5 Sunburst" and leaves the field
- **THEN** the product remembers the count 25 for GPT Image 2.5 Sunburst

### Requirement: Loading the image counts

While the counts are loading, the page SHALL show a placeholder instead of the table, so that no model
looks disabled before its count is known. When loading fails, the app SHALL show its error
notification (see `app-shell`) and the page SHALL NOT show any number field.

#### Scenario: Placeholder while the counts load

- **GIVEN** a signed-in learner with the count 3 for GPT Image 2.6 Sunburst, whose counts take a while to load
- **WHEN** the learner opens the Image Models page
- **THEN** the heading "Image Models" and a placeholder are shown, and no number field is shown
- **WHEN** the counts have loaded
- **THEN** the placeholder is gone and "Image count for GPT Image 2.6 Sunburst" shows 3

#### Scenario: Loading the counts fails

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Image Models page and loading the counts fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no number field is shown

### Requirement: A count that cannot be saved is taken back

When saving a count fails, the app SHALL show its error notification (see `app-shell`) and the field
SHALL return to the count it had before that change. Nothing else changes.

#### Scenario: A count goes back when saving fails

- **GIVEN** a signed-in learner with the count 3 for GPT Image 2.6 Sunburst and 1 for GPT Image 2.5 Flare, on the Image Models page
- **WHEN** the learner enters 2 in "Image count for GPT Image 2.6 Sunburst", leaves the field, and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Image count for GPT Image 2.6 Sunburst" shows 3 again and "Image count for GPT Image 2.5 Flare" still shows 1
- **AND** the product still remembers the count 3 for GPT Image 2.6 Sunburst

### Requirement: Names of the image models

On the Model Usage page (see `ai-usage-tracking`) and in remembered counts, the four models SHALL be
named "gpt-image-2.6-sunburst-medium", "gpt-image-2.6-flare-medium", "gpt-image-2.5-sunburst-medium"
and "gpt-image-2.5-flare-medium", in the order of the settings page. Counts already stored under these
names SHALL be kept when the product is set up. Wherever else a learner sees one of these models
named, it SHALL have its name from the settings page, such as "GPT Image 2.6 Flare".

#### Scenario: Existing counts are kept at setup

- **GIVEN** stored data with the image counts 2 for "gpt-image-2.6-sunburst-medium", 3 for "gpt-image-2.6-flare-medium", 1 for "gpt-image-2.5-sunburst-medium" and 2 for "gpt-image-2.5-flare-medium"
- **WHEN** the product is set up on that data and a signed-in learner opens the Image Models page
- **THEN** the page shows 2 for "GPT Image 2.6 Sunburst", 3 for "GPT Image 2.6 Flare", 1 for "GPT Image 2.5 Sunburst" and 2 for "GPT Image 2.5 Flare"

### Requirement: Only offered image models

A remembered count for an image model that is not offered, including another quality of an offered
model, SHALL NOT be shown and SHALL NOT count for any offered model. The product SHALL refuse as
invalid a count for a model that is not offered, and a missing or negative count, even when asked to
without the page, and SHALL then change nothing.

#### Scenario: Displays only four OpenAI image models without quality labels

- **GIVEN** a signed-in learner for whom the product remembers only the image counts 2 for "gpt-image-2.5-flare-max", 3 for "gpt-image-2.6-sunburst-high" and 5 for "gemini-3-pro-image-preview", none of which it offers
- **WHEN** the learner opens the Image Models page
- **THEN** exactly four number fields with a name beginning with "Image count for " are shown
- **AND** they are named exactly "Image count for GPT Image 2.6 Sunburst", "Image count for GPT Image 2.6 Flare", "Image count for GPT Image 2.5 Sunburst" and "Image count for GPT Image 2.5 Flare", and each shows 0

#### Scenario: Unknown models and invalid counts are refused

- **GIVEN** a signed-in learner allowed to create decks, with only the count 3 for GPT Image 2.6 Sunburst
- **WHEN** requests from the app's own site ask to set the count 1 for the model "gpt-image-unknown", for a model with an empty name, for "gpt-image-2.6-sunburst-high" and for "gemini-3-pro-image-preview", and to set the count -1 and a missing count for GPT Image 2.6 Sunburst
- **THEN** each of the six requests is refused as invalid
- **AND** the product still remembers the count 3 for GPT Image 2.6 Sunburst, and no other count

### Requirement: Image Models on small screens

On a phone-sized screen the page SHALL fit the screen width, with every model name and its number
field in view, without scrolling sideways.

#### Scenario: Image Models fits a phone screen

- **GIVEN** a signed-in learner without image counts, on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Image Models page
- **THEN** the navigation "Settings navigation", the heading "Image Models", the four model names and their four number fields are all within the screen width
- **AND** the page does not scroll sideways
- **WHEN** the learner enters 2 in "Image count for GPT Image 2.5 Flare" and leaves the field
- **THEN** the product remembers the count 2 for GPT Image 2.5 Flare

### Requirement: Who may see and change image counts

Seeing and changing the image counts SHALL each require a signed-in learner allowed to create decks. A
learner without that permission is refused as forbidden and nothing changes.

#### Scenario: Image counts require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the count 3 for GPT Image 2.6 Sunburst
- **WHEN** the learner's request asks for the image counts
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to set the count of GPT Image 2.6 Sunburst to 2
- **THEN** the request is refused as forbidden
- **AND** the product still remembers the count 3 for GPT Image 2.6 Sunburst
