# Spec Delta

## ADDED Requirements

### Requirement: Image limits on the Image Models page

Below the table, the Image Models page SHALL show the heading "Rate Limit" and three number fields, labelled "Requests per
minute", "Max concurrent requests" and "Daily limit (0 = no limit)", and named "Image rate limit per minute", "Image max
concurrent requests" and "Image daily limit" for assistive technology. On a phone-sized screen they SHALL fit the screen
width without scrolling sideways.

#### Scenario: Displays the image rate limit

- **GIVEN** a signed-in learner who has set the image limit per minute to 10
- **WHEN** the learner opens the Image Models page
- **THEN** the heading "Rate Limit" is shown below the table "Image model settings"
- **AND** the number field "Image rate limit per minute", labelled "Requests per minute", shows 10

#### Scenario: Displays the image max concurrent requests

- **GIVEN** a signed-in learner who has set the maximum of concurrent image requests to 5
- **WHEN** the learner opens the Image Models page
- **THEN** the number field "Image max concurrent requests", labelled "Max concurrent requests", shows 5

#### Scenario: Displays the image daily limit

- **GIVEN** a signed-in learner who has set the daily image limit to 50
- **WHEN** the learner opens the Image Models page
- **THEN** the number field "Image daily limit", labelled "Daily limit (0 = no limit)", shows 50

#### Scenario: The limits on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Image Models page
- **THEN** the heading "Rate Limit" and the three number fields with their labels are within the screen width, and the page does not scroll sideways

### Requirement: Limits that were never set

A limit of 0 SHALL mean that there is no such limit. Limits the learner never set SHALL be 6 pictures per minute, no
maximum of concurrent requests and no daily limit.

#### Scenario: Limits of a newly set up product

- **GIVEN** a product that has just been set up and remembers no limits
- **WHEN** a signed-in learner opens the Image Models page
- **THEN** "Image rate limit per minute" shows 6, "Image max concurrent requests" shows 0 and "Image daily limit" shows 0

### Requirement: Limits kept at setup

Limits already stored under the names "image-per-minute", "image-max-concurrent" and "image-daily-limit" SHALL be kept
when the product is set up.

#### Scenario: Existing limits are kept at setup

- **GIVEN** stored data with the limits 10 for "image-per-minute", 5 for "image-max-concurrent" and 50 for "image-daily-limit"
- **WHEN** the product is set up on that data and a signed-in learner opens the Image Models page
- **THEN** "Image rate limit per minute" shows 10, "Image max concurrent requests" shows 5 and "Image daily limit" shows 50

### Requirement: Changing an image limit

A limit SHALL be remembered, shown, and taken back when it cannot be saved, by the same rules as an image count (see
"Changing an image count", "Counts changed in quick succession" and "A count that cannot be saved is taken back"). The
other limits and the image counts SHALL NOT change. A changed limit SHALL apply to every picture asked for afterwards, on
all pages, without reloading them.

#### Scenario: Updates the image rate limit

- **GIVEN** a signed-in learner with the image limits 6 per minute, 2 concurrent and 20 per day, on the Image Models page
- **WHEN** the learner enters 15 in "Image rate limit per minute" and leaves the field
- **THEN** the product remembers the limit of 15 pictures per minute
- **WHEN** the learner reloads the page
- **THEN** the three fields show 15, 2 and 20

#### Scenario: Updates the image max concurrent requests

- **GIVEN** a signed-in learner with the maximum of 0 concurrent image requests, on the Image Models page
- **WHEN** the learner enters 4 in "Image max concurrent requests" and presses Enter
- **THEN** the product remembers the maximum of 4 concurrent image requests

#### Scenario: Updates the image daily limit

- **GIVEN** a signed-in learner with the daily image limit 0, on the Image Models page
- **WHEN** the learner enters 30 in "Image daily limit" and leaves the field
- **THEN** the product remembers the daily image limit 30

#### Scenario: Limits in quick succession

- **GIVEN** a signed-in learner with the image limits 6 per minute, 0 concurrent and 0 per day, on the Image Models page, whose limits take a while to save
- **WHEN** the learner enters 15 in "Image rate limit per minute", 4 in "Image max concurrent requests", 30 in "Image daily limit" and then 12 in "Image rate limit per minute", leaving the field each time and without waiting in between
- **THEN** the three fields show 12, 4 and 30 while the limits are still being saved
- **WHEN** all are saved and the learner reloads the page
- **THEN** the three fields show 12, 4 and 30

#### Scenario: A limit goes back when saving fails

- **GIVEN** a signed-in learner with the image limits 6 per minute and 20 per day, on the Image Models page
- **WHEN** the learner enters 30 in "Image daily limit", leaves the field, and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "Image daily limit" shows 20 again and "Image rate limit per minute" still shows 6
- **AND** the product still remembers the daily image limit 20

### Requirement: Valid image limits

Each limit SHALL be a whole number of at least 0. Empty fields, negative numbers and decimals SHALL be treated like those
of an image count (see "Valid image counts"). The product SHALL refuse as invalid a negative limit, a limit without a
number and a limit of an unknown kind, even when asked to without the page, and SHALL then change nothing.

#### Scenario: An empty or negative limit is not saved

- **GIVEN** a signed-in learner with the daily image limit 20, on the Image Models page
- **WHEN** the learner clears "Image daily limit" and leaves the field
- **THEN** the field shows 20 again
- **WHEN** the learner enters -1 in the field and leaves it
- **THEN** the field shows 20 again, and the product still remembers the daily image limit 20
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: Decimals of a limit are dropped

- **GIVEN** a signed-in learner with the image limit 6 per minute, on the Image Models page
- **WHEN** the learner enters 12.7 in "Image rate limit per minute" and leaves the field
- **THEN** the field shows 12 and the product remembers the limit of 12 pictures per minute

#### Scenario: Invalid limits are refused

- **GIVEN** a signed-in learner allowed to create decks, with the image limits 6 per minute, 2 concurrent and 20 per day
- **WHEN** requests from the app's own site ask to set the daily image limit to -1, to set it without a number, and to set an image limit per week to 5
- **THEN** each of the three requests is refused as invalid
- **AND** the limits are still 6 per minute, 2 concurrent and 20 per day, and no other limit is remembered

### Requirement: Who may see and change image limits

Seeing and changing the image limits SHALL each require a signed-in learner allowed to create decks. A learner without that
permission is refused as forbidden and nothing changes.

#### Scenario: Image limits require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the daily image limit 20
- **WHEN** the learner's request asks for the image limits
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to set the daily image limit to 30
- **THEN** the request is refused as forbidden, and the product still remembers the daily image limit 20

### Requirement: Pictures per minute

In any 60 seconds the product SHALL ask image models for at most as many pictures as the limit per minute says, whether
or not they can be made, counting all pages, cards and models together. Further pictures SHALL wait and be asked for
without any action of the learner as soon as the limit allows. Asking for scenes SHALL NOT count.

#### Scenario: The third picture waits for the next minute

- **GIVEN** a signed-in learner with only the image count 3 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the image limit 2 per minute, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image" and every picture asked for is made at once
- **THEN** two pictures and one placeholder, named "GPT Image 2.6 Flare", are shown, and "Add example image" is unavailable
- **AND** GPT Image 2.6 Flare has been asked for two pictures only
- **WHEN** 60 seconds have passed since the first two were asked for
- **THEN** the third picture is asked for and shown in place of the placeholder, and "Card updated successfully" is shown

#### Scenario: Examples share the limit

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the image limit 1 per minute, and the Edit Card page of abfahren-elindulni open, whose two examples have no pictures
- **WHEN** the learner clicks "Add example image" of the first example and, once its picture is shown, that of the second
- **THEN** the second example shows a placeholder until 60 seconds have passed since the first picture was asked for, and then its picture

#### Scenario: No limit per minute

- **GIVEN** a signed-in learner with only the image count 8 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the image limit 0 per minute, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image"
- **THEN** all 8 pictures are asked for without waiting

### Requirement: Pictures at the same time

At any time image models SHALL be making at most as many pictures as the maximum of concurrent requests says, counting all
pages, cards and models together. Further pictures SHALL wait until one is made or has failed.

#### Scenario: One picture after the other

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the maximum of 1 concurrent image request, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image"
- **THEN** two placeholders are shown, and only GPT Image 2.6 Sunburst is asked for a picture
- **WHEN** GPT Image 2.6 Sunburst has made its picture
- **THEN** that picture is shown, and GPT Image 2.6 Flare is asked for the second one

#### Scenario: A failed picture makes room

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the maximum of 1 concurrent image request, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image" and GPT Image 2.6 Sunburst fails
- **THEN** GPT Image 2.6 Flare is asked for its picture, and that picture is shown and saved with the card

### Requirement: Waiting pictures

A waiting picture SHALL show its placeholder like one being made. The pictures of one click SHALL take their turns in the
order they are shown. Waiting SHALL never make a picture fail: the 10 minutes a picture may take begin when its model is
asked. When the learner leaves or reloads the page, pictures of the click that still wait SHALL NOT be asked for.

#### Scenario: Leaving while pictures wait

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, no remembered AI calls, the image limit 1 per minute, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image", goes to the home page once the first picture is shown, and 2 minutes pass
- **THEN** GPT Image 2.6 Flare was asked for one picture only, and the product remembers exactly one AI call for Image Generation
- **AND** abfahren-elindulni has no picture

### Requirement: Daily image limit

The product SHALL NOT ask for a picture when today's image calls and the pictures being made together have reached the daily
limit. Today's image calls are those in the usage log (see `ai-usage-tracking`) made since midnight UTC, whatever their
model; a call that is not logged, such as a refused one, does not count. Pictures of a click beyond the limit SHALL fail; those before them, in the order
they are shown, SHALL be made.

#### Scenario: Only the pictures within the limit are made

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 5, three remembered image calls of today, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image"
- **THEN** two pictures are shown, named "GPT Image 2.6 Sunburst" and "GPT Image 2.6 Flare", and no placeholder
- **AND** exactly one notification shows "An error occurred." followed by "Daily image generation limit of 5 reached"
- **AND** the message "Card updated successfully" is shown, and the product remembers exactly five image calls of today

#### Scenario: A failed picture does not count

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 1, no remembered AI calls, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image" and GPT Image 2.6 Flare fails
- **THEN** "Add example image" is available again
- **WHEN** the learner clicks it again and GPT Image 2.6 Flare makes its picture
- **THEN** the picture is shown, and "Add example image" is unavailable

### Requirement: Buttons once the daily limit is reached

While today's image calls have reached the daily limit, "Add example image", "Add image" and "Add image with context" SHALL
be unavailable, also on the Cards In Review page, and "Daily image limit reached (<today's image calls>/<limit>)" SHALL be
shown with them, readable without pointing at anything. This SHALL be up to date when the page is opened and whenever the
pictures of a click are finished. Otherwise the text SHALL NOT be shown.

#### Scenario: The limit is reached while making pictures

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 3, two remembered image calls of today, and the Edit Card page of abfahren-elindulni open, whose examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" have no pictures
- **THEN** all buttons "Add example image" and "Add image with context" are available, and no text beginning with "Daily image limit reached" is shown
- **WHEN** the learner clicks "Add example image" of the first example and its picture is ready
- **THEN** the buttons "Add example image" and "Add image with context" of both examples are unavailable, and "Daily image limit reached (3/3)" is shown with them
- **AND** "Update" and "Toggle favorite" are available

#### Scenario: A sentence card with the limit exceeded

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 3, four remembered image calls of today, and the sentence card guten-abend for "Guten Abend!" without pictures
- **WHEN** the learner opens its Edit Card page
- **THEN** "Add image" and "Add image with context" are unavailable, and "Daily image limit reached (4/3)" is shown

#### Scenario: The limit is reached while reviewing

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 2, two remembered image calls of today, and the vocabulary card verstehen-erteni waiting in review, whose chosen example "Ich verstehe Deutsch." has a favourite picture
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Add example image" and "Add image with context" are unavailable, "Daily image limit reached (2/2)" is shown, and "Mark as reviewed" is available

#### Scenario: The day begins at midnight UTC

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, three remembered image calls, two made yesterday at 23:59 UTC and one today at 00:00 UTC, ten remembered chat calls of today, and the vocabulary card abfahren-elindulni, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the daily image limit is 2 and the learner opens its Edit Card page
- **THEN** "Add example image" is available
- **WHEN** the daily image limit is 1 and the learner opens the page again
- **THEN** "Add example image" is unavailable, and "Daily image limit reached (1/1)" is shown

#### Scenario: Raising the limit or clearing the log makes room

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 2, two remembered image calls made just now, the vocabulary card abfahren-elindulni with the example "Wann fährt der Zug ab?", and each of these in turn: the learner sets "Image daily limit" to 3; the learner sets it to 0; the learner clicks "Clear logs" for "Today" on the Model Usage page
- **WHEN** the learner then opens the Edit Card page of abfahren-elindulni
- **THEN** "Add example image" is available, and no text beginning with "Daily image limit reached" is shown

### Requirement: Asking for pictures past the daily limit

When pictures are asked for although the daily limit is reached, for example on a page opened before, no AI model SHALL be
asked, also not for scenes. The app SHALL show its error notification with the reason "Daily image generation limit of
<limit> reached" at once, no placeholder SHALL stay, and the card SHALL NOT be saved.

#### Scenario: The limit was reached in another tab

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 2, one remembered image call of today and no other AI calls, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **AND** meanwhile a second picture was made in another browser tab, with one call for its scene
- **WHEN** the learner clicks "Add example image"
- **THEN** within 5 seconds a notification shows "An error occurred." followed by "Daily image generation limit of 2 reached"
- **AND** no picture and no placeholder is shown, and "Card updated successfully" is not shown
- **AND** "Add example image" is unavailable, and "Daily image limit reached (2/2)" is shown
- **AND** the product remembers no further AI call

## MODIFIED Requirements

### Requirement: Loading the image counts

While the counts or the limits are loading, the page SHALL show a placeholder instead of the table and
the limits, so that no model looks disabled and nothing looks unlimited before it is known. When loading
either fails, the app SHALL show its error notification (see `app-shell`) and the page SHALL NOT show any
number field.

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

#### Scenario: Loading the limits fails

- **GIVEN** a signed-in learner with the count 3 for GPT Image 2.6 Sunburst and the daily image limit 20
- **WHEN** the learner opens the Image Models page and loading the limits fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no number field is shown

### Requirement: Pictures that cannot be made

When a model fails to make a picture, takes over 10 minutes or the daily limit forbids it, its placeholder
SHALL disappear. Once all pictures of the click are finished, one error notification SHALL show the first
reason that applies: the billing message (see `provider-billing-alerts`), "Daily image generation limit of
<limit> reached" or "Image generation failed". The other pictures SHALL be kept and saved with the card.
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

#### Scenario: One picture fails and one is beyond the daily limit

- **GIVEN** a signed-in learner with only the image count 3 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, the daily image limit 2, the maximum of 1 concurrent image request, one remembered image call of today, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image", GPT Image 2.6 Flare fails to make the first picture and makes the second
- **THEN** exactly one notification shows "An error occurred." followed by "Daily image generation limit of 2 reached"
- **AND** one picture and no placeholder is shown, and the message "Card updated successfully" is shown
