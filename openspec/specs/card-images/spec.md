# card-images Specification

## Purpose

The images that illustrate a card's examples, beginning with the learner's choice of image models: the "Image Models" settings page, how many images each model makes per example, and who may see and change these counts.

## Requirements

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

### Requirement: Buttons for making pictures

On the Edit Card page (see `card-editing`), each example of a vocabulary card SHALL offer a button
named "Add example image". A sentence card SHALL show, below its fields, the heading "Images" with a
button named "Add image", also while it has no pictures. Grammar and simple cards SHALL offer neither.

#### Scenario: Every example has its own button

- **GIVEN** a signed-in learner with the vocabulary card abfahren-elindulni, whose examples are "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?"
- **WHEN** the learner opens its Edit Card page
- **THEN** two buttons "Add example image" are shown, one with each example

#### Scenario: Only cards with pictures offer to make them

- **GIVEN** a signed-in learner with the sentence card guten-abend for "Guten Abend!" without pictures, the grammar card grammar-edit-card for "Der Hund [läuft] schnell." and the simple card ckad-pod with the front "What is a Pod?"
- **WHEN** the learner opens the Edit Card page of guten-abend
- **THEN** the heading "Images" and one button "Add image" are shown
- **WHEN** the learner opens the Edit Card pages of grammar-edit-card and ckad-pod
- **THEN** neither page shows a button "Add image" or "Add example image"

### Requirement: Making pictures for an example

Clicking the button SHALL make new pictures for that example with every enabled image model, as many
per model as its image count says at that moment. They SHALL be added after the pictures the example
already has, in the order of the models on the Image Models page. New pictures are square and SHALL
NOT be marked as favourite. Other examples SHALL NOT change.

#### Scenario: Example image addition

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the vocabulary card abfahren-elindulni whose only example "Wir fahren um zwölf Uhr ab." has a blue picture
- **AND** every image model draws a yellow picture for this sentence
- **WHEN** the learner opens its Edit Card page and clicks "Add example image"
- **THEN** 5 pictures described as "Wir fahren um zwölf Uhr ab." are shown: the blue one first, then four yellow ones
- **AND** "GPT Image 2.6 Sunburst" is shown once, with the second picture, and "GPT Image 2.6 Flare" three times, with the third to fifth
- **AND** none of the 5 pictures is marked as favourite

#### Scenario: Generates an image with GPT Image 2.6 Flare only

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the vocabulary card abfahren-elindulni whose only example "Wann fährt der Zug ab?" has a blue picture
- **AND** the image model draws a red picture for this sentence
- **WHEN** the learner opens its Edit Card page and clicks "Add example image"
- **THEN** 2 pictures described as "Wann fährt der Zug ab?" are shown, the second one red
- **AND** "GPT Image 2.6 Flare" is shown exactly once
- **AND** the message "Card updated successfully" is shown

#### Scenario: Generates images with both models of a version

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Image Description, the vocabulary card abfahren-elindulni whose only example "Wann fährt der Zug ab?" has a blue picture, and each of the versions 2.6 and 2.5 in turn, each time with the image count 1 for its Sunburst and its Flare model and 0 for the other two
- **AND** the image models draw a red picture for this sentence
- **WHEN** the learner opens the Edit Card page and clicks "Add example image"
- **THEN** 3 pictures are shown, the second one red
- **AND** the names of both models, such as "GPT Image 2.6 Sunburst" and "GPT Image 2.6 Flare", are shown exactly once each
- **AND** the message "Card updated successfully" is shown

#### Scenario: Making a picture for a sentence card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.5 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the sentence card guten-abend for "Guten Abend!" without pictures
- **WHEN** the learner opens its Edit Card page and clicks "Add image"
- **THEN** one picture described as "Guten Abend!" is shown, with the name "GPT Image 2.5 Flare"
- **AND** the message "Card updated successfully" is shown
- **WHEN** the learner reloads the page
- **THEN** the picture and the name "GPT Image 2.5 Flare" are shown again

### Requirement: Scenes for the pictures

For each click, the primary model of the task Image Description, and no other chat model, SHALL be
asked once to describe one scene per picture, all different, that show what the example's German
sentence, as it reads on the page, means. Descriptions are in English and show no writing. Each
picture SHALL be drawn from a scene of its own, as a photorealistic image without text.

#### Scenario: Every picture shows its own scene

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Image Description, and the vocabulary card abfahren-elindulni with the example "Wann fährt der Zug ab?"
- **AND** "gpt-5.6-sol" describes the scenes "A woman asks a conductor beside a waiting train" and "A man checks his watch on an empty platform"
- **WHEN** the learner opens its Edit Card page and clicks "Add example image"
- **THEN** "gpt-5.6-sol" is asked once, for 2 scenes for "Wann fährt der Zug ab?", and "grok-4.6" is not asked
- **AND** GPT Image 2.6 Sunburst is asked to draw the first scene and GPT Image 2.6 Flare the second, once each

#### Scenario: The sentence as it reads on the page is illustrated

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example is "Wir fahren um zwölf Uhr ab."
- **WHEN** the learner changes the example's German sentence to "Wann fährt der Zug ab?" without clicking "Update" and clicks "Add example image"
- **THEN** the scene is asked for "Wann fährt der Zug ab?"

### Requirement: While pictures are being made

As soon as the button is clicked, the example SHALL show a placeholder for each picture to come, with
the name of its model, and each picture SHALL replace its placeholder when it is ready. Until all are
finished, that example's button SHALL be unavailable. The rest of the page SHALL stay usable,
including the buttons of other examples.

#### Scenario: Placeholders until the pictures are ready

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" have no pictures
- **AND** GPT Image 2.6 Flare takes longer than GPT Image 2.6 Sunburst
- **WHEN** the learner clicks "Add example image" of the first example
- **THEN** the first example shows two placeholders, named "GPT Image 2.6 Sunburst" and "GPT Image 2.6 Flare", and no picture
- **AND** its button "Add example image" is unavailable and that of the second example is available
- **WHEN** the picture of GPT Image 2.6 Sunburst is ready
- **THEN** it is shown in place of the first placeholder, and the button is still unavailable
- **WHEN** the picture of GPT Image 2.6 Flare is ready too
- **THEN** two pictures and no placeholder are shown, and the button is available again

#### Scenario: Two examples at the same time

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose two examples have no pictures
- **WHEN** the learner clicks "Add example image" of the first example and, before its picture is ready, that of the second
- **THEN** each example ends up with one picture
- **WHEN** the learner reloads the page after both are ready
- **THEN** each example still has its one picture

### Requirement: The card is saved with its new pictures

When all pictures of a click are finished and at least one was made, the product SHALL save the card
as "Update" does, with everything changed on the page so far, and show "Card updated successfully".
A picture still being made for another example is saved when that example is finished. When this save
fails, the new pictures SHALL stay on the page so that "Update" can save them.

#### Scenario: New pictures and other changes are saved together

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the vocabulary card abfahren-elindulni with the Hungarian translation "elindulni, elhagyni", the English translation "to leave", the chosen example "Wir fahren um zwölf Uhr ab." with a blue picture and the example "Wann fährt der Zug ab?" with a yellow picture
- **AND** the image models draw red pictures for "Wann fährt der Zug ab?"
- **WHEN** the learner opens its Edit Card page, changes the Hungarian translation to "elindulni, elutazni" and the English translation to "to depart", and clicks "Add example image" of the second example
- **THEN** 6 pictures are shown and the message "Card updated successfully" is shown, without a click on "Update"
- **AND** abfahren-elindulni has the translations "elindulni, elutazni" and "to depart", and still shows the first example while studying
- **WHEN** the learner selects the second example's radio button, clicks "Update" and reloads the page
- **THEN** the second example is the chosen one
- **AND** the first example has its one blue picture, and the second has five: a yellow one, then red ones by GPT Image 2.6 Sunburst, GPT Image 2.6 Flare, GPT Image 2.6 Flare and GPT Image 2.6 Flare

#### Scenario: Saving the new pictures fails

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image", the picture is made, and saving the card fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable", and the picture stays on the page
- **WHEN** the learner clicks "Update", which succeeds, and reloads the page
- **THEN** the example has the picture

#### Scenario: New pictures wait for the German word

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner empties the field "German translation" and clicks "Add example image", and the picture is made
- **THEN** the picture is shown, and abfahren-elindulni still has the German word "abfahren" and no picture
- **WHEN** the learner types "abfahren" into the field "German translation" and clicks "Update"
- **THEN** abfahren-elindulni has the picture

### Requirement: Leaving while pictures are being made

When the learner leaves or reloads the Edit Card page before the pictures of a click are finished,
none of them SHALL be added to the card, and the card SHALL stay as it was last saved.

#### Scenario: Leaving before the picture is ready

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has one blue picture
- **WHEN** the learner clicks "Add example image", goes to the home page before the picture is ready, and opens the Edit Card page again after it would have been
- **THEN** the example has only its blue picture

### Requirement: Nothing to make

While every image model has the count 0, clicking the button SHALL ask no AI model and add no picture;
the card is still saved as "Update" does. While the example's German sentence is empty or holds only
spaces, clicking the button SHALL do nothing.

#### Scenario: No image model is enabled

- **GIVEN** a signed-in learner without image counts, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has one blue picture
- **WHEN** the learner clicks "Add example image"
- **THEN** the message "Card updated successfully" is shown and the example still has only its blue picture
- **AND** the product remembers no AI call

#### Scenario: The example has no sentence

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example is "Wann fährt der Zug ab?"
- **WHEN** the learner empties the field "Example in German" and clicks "Add example image"
- **THEN** no placeholder, no picture and no message is shown
- **AND** the product remembers no AI call

### Requirement: Scenes that cannot be described

Without an enabled primary model for Image Description, or when that model fails or does not return
exactly one different, non-empty description per picture, no picture SHALL be made. The app SHALL show
its error notification (see `app-shell`), the placeholders SHALL disappear, the button SHALL be
available again, and the card SHALL NOT be saved; changes stay on the page.

#### Scenario: No primary model for Image Description

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" enabled for Image Description but not as its primary model, and the Edit Card page of abfahren-elindulni open, with the Hungarian translation "elindulni" and the only example "Wann fährt der Zug ab?" without pictures
- **WHEN** the learner changes the Hungarian translation to "elutazni" and clicks "Add example image"
- **THEN** a notification shows "An error occurred." followed by "No primary chat model configured for Image Description"
- **AND** no picture and no placeholder is shown, and "Add example image" is available
- **AND** the field "Hungarian translation" shows "elutazni" and abfahren-elindulni still has "elindulni"
- **AND** the product remembers no AI call

#### Scenario: Too few or equal scenes

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the primary model of Image Description, the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures, and each of these answers of "gpt-5.6-sol" in turn: only the scene "A train leaves a station"; the scenes "A train leaves a station" and "a train leaves a station "; the scenes "A train leaves a station" and an empty one
- **WHEN** the learner clicks "Add example image"
- **THEN** a notification beginning with "An error occurred." is shown and no picture is shown
- **AND** no image model is asked

### Requirement: Pictures that cannot be made

When an image model fails to make a picture, or takes longer than 10 minutes, its placeholder SHALL
disappear and, once all pictures of the click are finished, the app SHALL show one error notification
with the reason "Image generation failed" or, if one was refused for billing reasons, the billing message
(see `provider-billing-alerts`). The other pictures SHALL be kept and saved with the card.
When none was made, the card SHALL NOT be saved.

#### Scenario: One of two models fails

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image", GPT Image 2.6 Sunburst fails and GPT Image 2.6 Flare makes its picture
- **THEN** a notification shows "An error occurred." followed by "Image generation failed"
- **AND** one picture, named "GPT Image 2.6 Flare", and no placeholder is shown, and "Add example image" is available
- **AND** the message "Card updated successfully" is shown
- **WHEN** the learner reloads the page
- **THEN** the example has that one picture

#### Scenario: Every model fails

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has one blue picture
- **WHEN** the learner clicks "Add example image" and GPT Image 2.6 Flare fails both times
- **THEN** exactly one notification shows "An error occurred." followed by "Image generation failed"
- **AND** only the blue picture is shown, and "Add example image" is available
- **AND** "Card updated successfully" is not shown

#### Scenario: A picture is refused for billing reasons

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image", GPT Image 2.6 Sunburst fails with a fault of its own, and OpenAI refuses the picture of GPT Image 2.6 Flare with "You have no credits remaining."
- **THEN** exactly one notification shows "An error occurred." followed by "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** no picture and no placeholder is shown, and "Add example image" is available

### Requirement: Model name on a picture

On the Edit Card page, each picture SHALL show below it the name of the model that made it, as
remembered with the picture, also when that model is no longer offered. A picture without a remembered
model SHALL show no name.

#### Scenario: Image model name displayed below image

- **GIVEN** a signed-in learner with the vocabulary card abfahren-elindulni whose only example "Wir fahren um zwölf Uhr ab." has three pictures: a yellow one made by "GPT Image 1", a red one made by "Gemini 3 Pro" and a blue one without a remembered model
- **WHEN** the learner opens its Edit Card page
- **THEN** "GPT Image 1" is shown below the yellow picture and "Gemini 3 Pro" below the red one
- **AND** no model name is shown below the blue one

### Requirement: Marking favourite pictures

On the Edit Card page, each picture SHALL offer a button named "Toggle favorite" that marks it as a
favourite or takes the mark away, and shows, visibly and for assistive technology, whether it is
marked. Any number of an example's pictures MAY be favourites. The button SHALL also work by touch and
keyboard. A placeholder SHALL NOT offer it. Marks are saved with "Update".

#### Scenario: Favourite pictures are saved

- **GIVEN** a signed-in learner with the vocabulary card abfahren-elindulni for "abfahren" with the Hungarian translation "elindulni, elhagyni" and the form "fährt ab", whose example "Wir fahren um zwölf Uhr ab." has a yellow picture marked as favourite and whose example "Wann fährt der Zug ab?" has a red picture not marked
- **WHEN** the learner opens its Edit Card page
- **THEN** the first "Toggle favorite" button is on and the last one is off
- **WHEN** the learner clicks the last one and then the first one
- **THEN** the last one is on and the first one is off
- **WHEN** the learner clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the red picture is a favourite and the yellow one is not
- **AND** abfahren-elindulni still has the word "abfahren", the translation "elindulni, elhagyni" and the form "fährt ab"

#### Scenario: Favourite toggle on a newly generated image

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the vocabulary card abfahren-elindulni whose only example "Wir fahren um zwölf Uhr ab." has a blue picture not marked as favourite
- **WHEN** the learner opens its Edit Card page, clicks "Add example image" and, when 5 pictures are shown, clicks "Toggle favorite" of the second picture
- **THEN** that button is on and the button of the first picture is off
- **WHEN** the learner clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the second picture is a favourite and the first one is not

#### Scenario: Marks are not saved without Update

- **GIVEN** a signed-in learner on the Edit Card page of the sentence card wetter-heute, whose only picture, a green one, is not marked as favourite
- **WHEN** the learner moves the keyboard focus to "Toggle favorite" and presses Enter
- **THEN** the button is on
- **WHEN** the learner reloads the page without clicking "Update"
- **THEN** the button is off

#### Scenario: A new favourite is shown while studying

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card abfahren-elindulni, due now, whose chosen example "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?") has no pictures
- **AND** the image model draws a red picture for this sentence
- **WHEN** the learner makes a picture on its Edit Card page, marks it as favourite, clicks "Update" and starts a study session of goethe-a1
- **THEN** the flashcard shows one picture named "Mikor indul a vonat?", and it is red

### Requirement: Making pictures on a phone

On a phone-sized screen the buttons for making pictures, the pictures, their model names and their
"Toggle favorite" buttons SHALL fit the screen width without scrolling the page sideways.

#### Scenario: Pictures on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wir fahren um zwölf Uhr ab." has no pictures
- **WHEN** the learner taps "Add example image"
- **THEN** four pictures with their model names and "Toggle favorite" buttons are shown within the screen width, and the page does not scroll sideways
- **WHEN** the learner taps "Toggle favorite" of the last picture
- **THEN** that button is on

### Requirement: Who may make pictures

Having scenes described and pictures made SHALL require a signed-in learner allowed to create decks. A
learner without that permission is refused as forbidden, and no AI model is asked.

#### Scenario: Making pictures requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and the vocabulary card abfahren-elindulni with the example "Wann fährt der Zug ab?"
- **WHEN** a request from the app's own site asks to make pictures for "Wann fährt der Zug ab?"
- **THEN** the request is refused as forbidden
- **AND** the product remembers no AI call
