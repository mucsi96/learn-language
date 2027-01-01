## ADDED Requirements

### Requirement: Finding a failed word again

A failed translation SHALL NOT be tried again by itself, also not when the learner comes back to the page. When several
confirmed areas around a piece gave the same word and it was translated for at least one of them, the piece SHALL stand
for the translated word and not for the failed one as well, whichever came first.

#### Scenario: A second try translates the word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", and "gpt-5.6-sol" finds "aber" and refuses to translate it
- **THEN** "aber" has the description "Hungarian translation failed"
- **WHEN** the learner selects an area around "aber" again, clicks "Confirm selection", and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** "aber" is no button and has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: A later failure does not take the translation away

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner selects an area around "aber" again, clicks "Confirm selection", and "gpt-5.6-sol" finds "aber" and refuses to translate it
- **THEN** "aber" is no button and has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Coming back does not try again

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "aber" and refused to translate it
- **WHEN** the learner clicks "View all cards", "gpt-5.6-sol" would translate again, and the learner goes back in the browser
- **THEN** "aber" has the description "Hungarian translation failed"
- **AND** the product remembers exactly one AI call, for Extraction

### Requirement: Pictures of created cards

Each example of a created card SHALL get as many pictures from each image model as its image count says, and none from a
model with the count zero (see "Pictures of a completed card" in `draft-completion`). Each picture made SHALL be in the
usage log (see `ai-usage-tracking`).

#### Scenario: A model with the count zero makes none

- **GIVEN** a signed-in learner with the image count 2 for GPT Image 2.6 Sunburst and 0 for every other image model, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" and translates it as "elindulni", and the learner clicks "Create 1 Cards" and "gpt-5.6-sol" answers that it is a verb and gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "1 / 1" and the button "Close", and abfahren-elindulni has the German word "abfahren"
- **AND** each of its two examples has exactly two pictures, all named "GPT Image 2.6 Sunburst"

#### Scenario: Pictures are in the usage log

- **GIVEN** a signed-in learner without remembered AI calls, with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" with the example "Wir fahren um zwölf Uhr ab." and translates it as "elindulni", the learner clicks "Create 1 Cards", "gpt-5.6-sol" answers that it is a verb and gives every other answer it is asked for, and the learner clicks "Close" and opens the Model Usage page
- **THEN** exactly four rows of the table "Usage Logs" have the Type "IMAGE", each with the Operation "Image Generation" and the Usage "1 image(s)", one with the Model "gpt-image-2.6-sunburst-medium" and three with "gpt-image-2.6-flare-medium"
- **AND** exactly one row has the Operation "Image Description"

### Requirement: Creating cards when the daily image limit leaves too little room

The pictures needed are the examples of all new words (see "Words that are counted as new") times the sum of all image
counts. With a daily image limit (see `card-images`), when any are needed and exceed it together with today's image calls,
"Create N Cards" SHALL be unavailable and "Daily image limit reached (<today's image calls>/<limit> used, <pictures
needed> needed)" be shown with it, readable without pointing at anything. Otherwise the text SHALL NOT be shown.

#### Scenario: The pictures just fit

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, four remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **WHEN** the learner clicks "Create 2 Cards", and "gpt-5.6-sol" answers that "abfahren" is a verb and "die Abfahrt" a feminine noun and gives every other answer it is asked for
- **THEN** each of the three examples has two pictures, and the product remembers exactly ten image calls of today

#### Scenario: One picture too many

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is shown and unavailable, and "Daily image limit reached (5/10 used, 6 needed)" is shown with it

#### Scenario: The counts of all image models are added up

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, the daily image limit 11, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is unavailable, and "Daily image limit reached (0/11 used, 12 needed)" is shown

#### Scenario: Words of all pages need pictures, words with a card do not

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 5, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahrt-indulas for "Abfahrt", translated as "indulás", and whose page 10 has "ankommen" and, below it, "die Ankunft"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 1 Cards" is available
- **WHEN** the learner clicks "Next page", selects an area around "ankommen", clicks "Confirm selection", and "gpt-5.6-sol" finds "ankommen" with the example "Wann kommt der Zug an?" and translates it as "megérkezni"
- **THEN** "Create 2 Cards" is unavailable, and "Daily image limit reached (0/5 used, 6 needed)" is shown
- **WHEN** the learner clicks "Previous page"
- **THEN** "Create 2 Cards" is unavailable there too, with the same text

#### Scenario: No pictures needed

- **GIVEN** a signed-in learner with the daily image limit 2, three remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, and each of these in turn: every image count is 0, and "gpt-5.6-sol" finds "aber" with the example "Heute nicht, aber morgen."; only GPT Image 2.6 Flare has the image count 2, and "gpt-5.6-sol" finds "aber" without examples
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", and "gpt-5.6-sol" answers so and translates "aber" as "de"
- **THEN** "Create 1 Cards" is available, and no text beginning with "Daily image limit reached" is shown

#### Scenario: No daily limit

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 0, 50 remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown

#### Scenario: The reason on a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translated them as "elindulni" and "indulás"
- **WHEN** the learner scrolls to the end of the page
- **THEN** "Create 2 Cards" and "Daily image limit reached (5/10 used, 6 needed)" are within the screen, neither covers the other, and the page does not scroll sideways

### Requirement: When the room left in the daily image limit is checked

Whether the daily image limit leaves room for the pictures SHALL be up to date, without reloading the app, when a page of
the source is opened, when words were found and when creating cards has ended. When it cannot be checked, the app SHALL
show its error notification with the reason (see `app-shell`) and "Create N Cards" SHALL be available.

#### Scenario: The limit is used up by creating cards

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 3, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the example "Wir fahren um zwölf Uhr ab." and translated it as "elindulni"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner clicks "Create 1 Cards", "gpt-5.6-sol" answers that it is a verb and gives every other answer it is asked for, and the learner clicks "Close"
- **AND** the learner selects an area around "die Abfahrt", clicks "Confirm selection", and "gpt-5.6-sol" finds "die Abfahrt" with the example "Vor der Abfahrt rufe ich an." and translates it as "indulás"
- **THEN** "Create 1 Cards" is unavailable, and "Daily image limit reached (2/3 used, 2 needed)" is shown

#### Scenario: Raising the image limit or clearing the log makes room

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls made just now, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translated them as "elindulni" and "indulás", so that "Create 2 Cards" is unavailable with "Daily image limit reached (5/10 used, 6 needed)", and each of these in turn: the learner sets "Image daily limit" to 11 on the Image Models page; the learner clicks "Clear logs" for "Today" on the Model Usage page
- **WHEN** the learner then returns to page 9 without reloading the app
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown

#### Scenario: The room cannot be checked

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 10, five remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** checking the daily image limit fails with the reason "Service unavailable" from the moment the learner opens the page, and the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", and "gpt-5.6-sol" finds "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and translates them as "elindulni" and "indulás"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **AND** a notification shows "An error occurred." followed by "Service unavailable"

### Requirement: The daily image limit is reached after the check

When other work uses up the daily image limit after the check, "Create N Cards" SHALL still create and complete the
cards, with the pictures the limit allows (see "Pictures that cannot be made while completing" in `draft-completion`).

#### Scenario: A picture was made in another tab

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, the daily image limit 2, no remembered AI calls, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gpt-5.6-sol" found "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?" and translated it as "elindulni"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** a picture is made in another browser tab, the learner clicks the still available "Create 1 Cards", and "gpt-5.6-sol" answers that "abfahren" is a verb and gives every other answer it is asked for
- **THEN** the dialog shows "1 / 1" and no "Some cards could not be created", and no notification beginning with "An error occurred." is shown
- **AND** abfahren-elindulni waits in review with exactly one picture, and the product remembers exactly two image calls of today

### Requirement: Billing trouble while creating cards

When a provider refuses for billing reasons while cards are created, the dialog "Creating Cards" SHALL give the billing
message as the reason of each card that fails because of it, and the provider's alert SHALL be shown (see
`provider-billing-alerts`). A refused picture SHALL NOT make its card fail.

#### Scenario: Translating a new card is refused

- **GIVEN** a signed-in learner without billing alerts and without image counts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Classification and "gpt-5.6-sol" as that of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "abfahren" was found, without examples, and translated as "elindulni"
- **WHEN** the learner clicks "Create 1 Cards", "gemini-3.1-pro-preview" answers that it is a verb, and OpenAI refuses to translate with "You have no credits remaining."
- **THEN** the dialog shows "0 / 1" and, under "Some cards could not be created", "abfahren: Error - OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **WHEN** the learner clicks "Close"
- **THEN** the alert "OpenAI billing needs attention" is shown
- **AND** abfahren-elindulni is a draft with the Hungarian translation "elindulni" and no other translation

#### Scenario: Pictures of a new card are refused

- **GIVEN** a signed-in learner without billing alerts, with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "gemini-3.1-pro-preview" found "abfahren" with the example "Wir fahren um zwölf Uhr ab." and translated it as "elindulni"
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the learner clicks "Create 1 Cards", "gemini-3.1-pro-preview" answers that it is a verb and gives every other answer it is asked for, and OpenAI refuses to draw the picture with "You have no credits remaining."
- **THEN** the dialog shows "1 / 1" and no "Some cards could not be created", and abfahren-elindulni waits in review without pictures
- **WHEN** the learner clicks "Close"
- **THEN** the alert "OpenAI billing needs attention" is shown

## MODIFIED Requirements

### Requirement: Confirming finds the words

"Confirm selection" SHALL have the words in the selected areas of all pages of the source found by AI, all areas
together as one request, whichever page is shown. The models SHALL get exactly the selected parts of the pages as
pictures, as printed and in the order of their numbers, each from the page and PDF it was selected on. The areas SHALL
lose their numbers and buttons and stay outlined on their pages, each as a region named "Extracted region".

#### Scenario: Two areas are one request

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" from "aber" to "Vor der Abfahrt rufe ich an." and "Selected area 2" from "der Absender" to "Können Sie mir seine Adresse sagen?"
- **WHEN** the learner clicks "Confirm selection"
- **THEN** two regions "Extracted region" are shown where the areas were, and no "Selected area 1", "Confirm selection" or "Cancel selection"
- **AND** "gpt-5.6-sol" is asked once, with the picture of the first area before that of the second, and nothing of the page outside them

#### Scenario: The PDF shown is read

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne" at the same place, open at page 1 of "Teil 1.pdf" in one browser tab and then at page 1 of "Teil 2.pdf" in another
- **WHEN** the learner selects the text's place in the first tab and clicks "Confirm selection"
- **THEN** the picture "gpt-5.6-sol" gets shows "der Apfel"

#### Scenario: Areas of different pages are one request

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has the text "hören" on page 1 and "das Lied" on page 2
- **WHEN** the learner selects an area around "hören", clicks "Next page", selects an area around "das Lied", clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **THEN** "gpt-5.6-sol" was asked once to find words, with the picture of "hören" before that of "das Lied", and nothing of the pages outside the areas
- **AND** "das Lied" has the description "Card does not exist", and one region "Extracted region" is shown around it
- **WHEN** the learner clicks "Previous page"
- **THEN** "hören" has the description "Card does not exist", and one region "Extracted region" is shown around it

#### Scenario: The order of selecting counts, not that of the pages

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft", with "Selected area 1" around "ankommen" on page 10 and "Selected area 2" around "aber" on page 9
- **WHEN** the learner enters 11 in "Page", presses Enter and clicks "Confirm selection"
- **THEN** "gpt-5.6-sol" is asked once, with the picture of "ankommen" before that of "aber"
- **AND** page 11 shows no region "Extracted region"

#### Scenario: Areas of two PDFs of a source

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "der Apfel", and "Teil 2.pdf", whose page 1 has the text "die Birne" at the same place, on page 1 of "Teil 1.pdf"
- **WHEN** the learner selects an area around "der Apfel", chooses "Teil 2.pdf" as "Document", selects an area around "die Birne" and clicks "Confirm selection"
- **THEN** "gpt-5.6-sol" is asked once, with the picture of "der Apfel" before that of "die Birne"

### Requirement: While words are being found

While the models are being asked for the words or their translations, the page viewer SHALL show an indicator named
"Loading regions" on every page of the source. The page SHALL stay readable, and the learner can already turn pages,
and select and confirm further areas. The words of one request SHALL be highlighted all at once, when each has been
translated or has failed to be; those found meanwhile when the learner comes back to their page.

#### Scenario: The models take a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an." and clicks "Confirm selection"
- **THEN** the indicator "Loading regions" is shown and "aber" is still shown, without the description "Card does not exist"
- **WHEN** the learner drags around "der Absender"
- **THEN** the region "Selected area 1" is shown around it
- **WHEN** "gpt-5.6-sol" answers with the word "aber" and translates it as "de"
- **THEN** the indicator is gone, "aber" has the description "Card does not exist" and "Selected area 1" is still shown

#### Scenario: Turning the page while the models are being asked

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and then "Next page"
- **THEN** page 10 is shown with the indicator "Loading regions" and without a region "Extracted region"
- **WHEN** "gpt-5.6-sol" answers with the word "aber" and translates it as "de"
- **THEN** the indicator is gone
- **WHEN** the learner clicks "Previous page"
- **THEN** "aber" has the description "Card does not exist", one region "Extracted region" is shown, and "gpt-5.6-sol" was asked only once to find words

#### Scenario: A translation takes a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" and "abfahren", translates "abfahren" as "elindulni" and takes a while to translate "aber"
- **THEN** the indicator "Loading regions" is shown, and neither "aber" nor "abfahren" is highlighted
- **WHEN** "gpt-5.6-sol" translates "aber" as "de"
- **THEN** the indicator is gone, "abfahren" is a link with the description "Card exists" and "aber" has the description "Card does not exist"

### Requirement: Found words are highlighted

Each piece of text of the page that stands for a found word SHALL be highlighted and have, for assistive technology,
the description "Card does not exist", "Card exists" (see "Words that already have a card") or "Hungarian translation
failed" (see "Words that cannot be translated"). A piece belongs to a confirmed area when its upper left corner is
inside it. Pieces outside the confirmed areas and pieces that stand for no found word SHALL look as before.

#### Scenario: Drag to select words highlights matching words

- **GIVEN** a signed-in learner without cards, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has the pieces "aber", "Ab morgen muss ich arbeiten.", "abfahren", "Wir fahren um zwölf Uhr ab.", "die Abfahrt" and "Vor der Abfahrt rufe ich an.", and further down "der Absender"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber", "abfahren" and "die Abfahrt" are highlighted and each has the description "Card does not exist"
- **AND** "Ab morgen muss ich arbeiten.", "Vor der Abfahrt rufe ich an." and "der Absender" are not highlighted and have no such description

#### Scenario: A found word that is also printed elsewhere

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "aber" at the top and again at the bottom
- **WHEN** the learner selects an area around the upper "aber" only, clicks "Confirm selection" and "gpt-5.6-sol" finds "aber"
- **THEN** the upper "aber" is highlighted and the lower one is not

### Requirement: Which text stands for a found word

A piece SHALL stand for a found word when the word contains the piece's text, upper and lower case being the same. Of
the piece's text only the part before its first comma, slash, opening parenthesis or hyphen SHALL count, without the
spaces around it. When nothing is left, the piece stands for no word.

#### Scenario: Printed hints are ignored

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe B1" (identifier goethe-b1, card type Vocabulary) that has the pieces "das Angebot, -e", "Aufzug (Lift)", "ANKOMMEN" and "-e"
- **WHEN** the learner selects an area around all four, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Angebot", "der Aufzug" and "ankommen" and translates them as "ajánlat", "lift" and "megérkezni"
- **THEN** "das Angebot, -e", "Aufzug (Lift)" and "ANKOMMEN" are highlighted, each with its whole text and the description "Card does not exist"
- **AND** "-e" is not highlighted

### Requirement: A piece that stands for several words

A piece that stands for several found words SHALL be highlighted as a button. Clicking it SHALL list those words, one
with a card as a link to it, each with its description (see "Found words are highlighted"). Words that give the same
card identifier, or are the same without a translation, are listed once. The button SHALL have the description "Card
exists" when all its words have a card, "Hungarian translation failed" when one was not translated, otherwise "Card
does not exist".

#### Scenario: One piece, two words

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren", "abfahren" and "der Zug" and translates them as "menni", "elindulni" and "vonat"
- **THEN** "fahren" is shown as a button
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" and "abfahren" are listed, each with the description "Card does not exist"

#### Scenario: One of two words has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren" and "abfahren" and translates them as "menni" and "elindulni"
- **THEN** "fahren" is shown as a button with the description "Card does not exist"
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" with the description "Card does not exist" and the link "abfahren" with the description "Card exists" are listed
- **WHEN** the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"

#### Scenario: Both words have a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", and the vocabulary card fahren-menni for "fahren", translated as "menni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren" and "abfahren" and translates them as "menni" and "elindulni"
- **THEN** "fahren" is shown as a button with the description "Card exists"
- **WHEN** the learner clicks it
- **THEN** exactly the links "fahren" and "abfahren" are listed, each with the description "Card exists"

#### Scenario: One of two words is not translated

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gpt-5.6-sol" finds "fahren" and "abfahren", translates "abfahren" as "elindulni" and refuses to translate "fahren"
- **THEN** "fahren" is shown as a button with the description "Hungarian translation failed"
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" with the description "Hungarian translation failed", which is no link, and the link "abfahren" with the description "Card exists" are listed

### Requirement: Selecting more after words were found

After confirming, the learner SHALL be able to select and confirm further areas, also ones that overlap confirmed
areas. Each confirmation SHALL be a request of its own for its areas only. The words found before stay highlighted, and
a piece inside several confirmed areas SHALL stand for the words found in any of them.

#### Scenario: Drag to select multiple areas highlights matching words

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber" has the description "Card does not exist"
- **WHEN** the learner selects the area from "der Absender" to "Können Sie mir seine Adresse sagen?"
- **THEN** it is shown as "Selected area 1"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender", "Achtung" and "die Adresse" and translates them as "feladó", "figyelem" and "cím"
- **THEN** "aber", "abfahren", "die Abfahrt", "der Absender", "Achtung" and "die Adresse" each have the description "Card does not exist"
- **AND** two regions "Extracted region" are shown, and "gpt-5.6-sol" was asked twice to find words, the second time only with the second area

### Requirement: Known words are left out

A found word that is one of the learner's known words (see `known-words`) when the models have answered SHALL be left
out: it is not highlighted. The whole word is compared, with its article, ignoring upper and lower case and surrounding
spaces.

#### Scenario: A known word is not highlighted

- **GIVEN** a signed-in learner with the known words "aber" and "abfahrt", "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "Aber", "abfahren" and "die Abfahrt" and translates the last two as "elindulni" and "indulás"
- **THEN** "abfahren" and "die Abfahrt" have the description "Card does not exist"
- **AND** "aber" is not highlighted and has no such description

#### Scenario: A known noun with its article

- **GIVEN** a signed-in learner with the known word "die abfahrt", "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "die Abfahrt", clicks "Confirm selection" and "gpt-5.6-sol" finds "die Abfahrt"
- **THEN** "die Abfahrt" is not highlighted

### Requirement: Every enabled Extraction model answers

Each request SHALL go to every model enabled for Extraction (see `ai-model-settings`) at the same time and to no other
model, and no AI task but Extraction and, for the words found, Translation (see "Found words are translated into
Hungarian") SHALL be asked. The product SHALL wait until every model has answered or failed, and use the primary
model's answer. Every answer SHALL be logged for the task Extraction (see `ai-usage-tracking`).

#### Scenario: Word extraction only uses enabled models

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol", "grok-4.6" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, and only "gemini-3.1-pro-preview" for Classification and for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", all three models find "aber", "abfahren" and "die Abfahrt", and "gemini-3.1-pro-preview" translates them as "de", "elindulni" and "indulás"
- **THEN** these three words have the description "Card does not exist"
- **AND** the product remembers exactly three AI calls for Extraction, one each by "gpt-5.6-sol", "grok-4.6" and "gemini-3.1-pro-preview", three for Translation, all by "gemini-3.1-pro-preview", and no others
- **AND** none by "claude-sonnet-4-5" or "gpt-5.5"

#### Scenario: The primary model's words count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction and "gpt-5.6-sol" as the only enabled and primary model of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds only "aber" and later "gemini-3.1-pro-preview" finds only "abfahren", and "gpt-5.6-sol" translates "abfahren" as "elindulni"
- **THEN** "abfahren" has the description "Card does not exist" and "aber" has not

### Requirement: When the primary Extraction model fails

When the primary model fails, the answer of the first model that succeeded SHALL be used, in the order of the Data
Models page. A model fails when it refuses, does not answer, or its answer cannot be read as a list of words with their
forms and examples.

#### Scenario: Another model takes over

- **GIVEN** a signed-in learner with "gpt-5.5", "claude-sonnet-5" and "grok-4.6" (primary) enabled for Extraction and "gpt-5.6-sol" as the only enabled and primary model of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "grok-4.6" answers "Sorry, I cannot help with that.", "claude-sonnet-5" finds only "aber" and later "gpt-5.5" finds only "abfahren", and "gpt-5.6-sol" translates "abfahren" as "elindulni"
- **THEN** "abfahren" has the description "Card does not exist" and "aber" has not
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Selecting again after a failure

After a failure the areas of the failed request SHALL no longer be outlined on any page, and nothing in them is
highlighted because of it. Words found by earlier requests SHALL stay highlighted, and the learner can select the same
parts of the pages again.

#### Scenario: A second try succeeds

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner selects an area around "der Absender", clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, the indicator "Loading regions" is gone and exactly one region "Extracted region" is shown, around "aber"
- **AND** "aber" still has the description "Card does not exist" and "der Absender" has not
- **WHEN** the learner selects the area around "der Absender" again, clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender" and translates it as "feladó"
- **THEN** "der Absender" has the description "Card does not exist"

#### Scenario: A failed request over two pages

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 10 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft", with "Selected area 1" around "aber" on page 9 and "Selected area 2" around "ankommen" on page 10
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, and page 10 has no region "Extracted region"
- **WHEN** the learner clicks "Previous page"
- **THEN** page 9 has no region "Extracted region" or "Selected area 1", and "aber" has no description "Card does not exist"

### Requirement: Areas are kept while turning pages

Selected areas, confirmed areas and highlighted words of a source SHALL be kept, with their places and numbers, however
the learner moves between its pages and PDFs, and also when the learner leaves the page viewer without reloading the
app and comes back. Each source SHALL have its own: on the pages of another source they are neither shown nor counted
nor confirmed.

#### Scenario: Selections persist across page navigation

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** "Confirm selection" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** page 10 is shown and "Confirm selection" is still shown
- **WHEN** the learner clicks "Previous page"
- **THEN** the region "Selected area 1" is shown and encloses "aber" and "Vor der Abfahrt rufe ich an."

#### Scenario: Confirmed areas persist when finding words on the next page

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose page 10 has "ankommen" and, below it, "die Ankunft"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** one region "Extracted region" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** "ankommen" is shown and no region "Extracted region"
- **WHEN** the learner drags from "ankommen" to "die Ankunft"
- **THEN** it is shown as "Selected area 1"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "die Ankunft" and translates them as "megérkezni" and "érkezés"
- **THEN** one region "Extracted region" is shown, and "ankommen" and "die Ankunft" have the description "Card does not exist"
- **WHEN** the learner clicks "Previous page"
- **THEN** exactly one region "Extracted region" is shown, and "aber", "abfahren" and "die Abfahrt" have the description "Card does not exist"
- **AND** "gpt-5.6-sol" was asked twice to find words, once for each page

#### Scenario: Going to a page by its number

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" around "aber"
- **WHEN** the learner enters 20 in "Page" and presses Enter, then enters 9 and presses Enter
- **THEN** "Selected area 1" is shown around "aber"

#### Scenario: Another PDF of the source

- **GIVEN** a signed-in learner on page 1 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary), which has the text "der Apfel" with "Selected area 1" around it, and whose second PDF is "Teil 2.pdf"
- **WHEN** the learner chooses "Teil 2.pdf" as "Document"
- **THEN** page 1 of "Teil 2.pdf" is shown without a region "Selected area 1", and "Confirm selection" shows the number 1
- **WHEN** the learner chooses "Teil 1.pdf" as "Document"
- **THEN** "Selected area 1" is shown around "der Apfel"

#### Scenario: Coming back from the cards

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), who has confirmed an area in which "aber" was found and translated as "de" and then selected another around "der Absender"
- **WHEN** the learner clicks "View all cards"
- **THEN** the Cards page is shown without "Confirm selection"
- **WHEN** the learner goes back in the browser
- **THEN** "aber" has the description "Card does not exist", and "Selected area 1" is shown around "der Absender"

#### Scenario: Another source has its own areas

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both with the card type Vocabulary, on page 9 of goethe-a1 with "Selected area 1" around "aber"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A2"
- **THEN** no selected area, no "Confirm selection" and no "Cancel selection" is shown
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 is shown with "Selected area 1" around "aber", and "Confirm selection" shows the number 1

### Requirement: Pages of different sizes

An area SHALL enclose the part of its page that the learner dragged over, also when the pages of the PDF differ in size
or proportions.

#### Scenario: A wider page follows

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the PDF source "Selection Test" (identifier selection-test, card type Vocabulary), whose page 1 is 600 points wide and 800 high and has "aber" and further down "Adresse", and whose page 2 is 800 points wide and 800 high and has "ankommen" and below it "Ankunft"
- **WHEN** the learner selects the area from "aber" to "Adresse", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and "die Adresse" and translates them as "de" and "cím"
- **AND** the learner clicks "Next page", selects the area from "ankommen" to "Ankunft", clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "die Ankunft" and translates them as "megérkezni" and "érkezés"
- **THEN** "ankommen" has the description "Card does not exist"
- **AND** the region "Extracted region" begins to the left of and above "ankommen" and ends to the right of it
- **WHEN** the learner clicks "Previous page"
- **THEN** the region "Extracted region" encloses "aber" and "Adresse"

### Requirement: Words found in areas of several pages

The words found by one request SHALL count for all its areas, on whichever page they are: a piece of text in any of
these areas is highlighted when it stands for one of the words. Pieces outside the areas stay as they are, also when
they stand for a word found on another page.

#### Scenario: A word printed on both pages

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, card type Vocabulary), whose pages 1, 2 and 3 each have the text "das Lied"
- **WHEN** the learner selects an area around "das Lied" on page 1 and another on page 2, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Lied" once and translates it as "dal"
- **THEN** "das Lied" on page 2 has the description "Card does not exist"
- **WHEN** the learner clicks "Previous page"
- **THEN** "das Lied" on page 1 has the description "Card does not exist"
- **WHEN** the learner enters 3 in "Page" and presses Enter
- **THEN** "das Lied" is not highlighted and has no such description

### Requirement: Words that cannot be translated

A found word whose translation fails, because every model failed or Translation has no enabled primary model, SHALL have
the description "Hungarian translation failed", be no link and look different from words with and without a card. This
SHALL NOT count as a failure to find words: the other words are compared with the cards as usual, the areas stay
outlined and no error notification is shown. A refusal for billing reasons SHALL still raise the provider's alert (see
`provider-billing-alerts`).

#### Scenario: No word is translated

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Classification, "gpt-5.6-sol" as that of Translation, the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt", and "gpt-5.6-sol" refuses every translation
- **THEN** "aber", "abfahren" and "die Abfahrt" each have the description "Hungarian translation failed"
- **AND** no button whose name begins with "Create" is shown

#### Scenario: One word is not translated

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt", translates "abfahren" as "elindulni" and "die Abfahrt" as "indulás", and refuses to translate "aber"
- **THEN** "abfahren" is a link with the description "Card exists", "die Abfahrt" has the description "Card does not exist", and "aber" is no link and has the description "Hungarian translation failed"
- **AND** one region "Extracted region" is shown and no notification beginning with "An error occurred."

#### Scenario: No model for Translation

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and no model enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt"
- **THEN** all three words have the description "Hungarian translation failed" and no notification beginning with "An error occurred." is shown
- **AND** the product remembers exactly one AI call, for Extraction

#### Scenario: Translating is refused for billing reasons

- **GIVEN** a signed-in learner without cards and without billing alerts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and "gpt-5.6-sol" as that of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber" and OpenAI refuses to translate it with "You have no credits remaining."
- **THEN** "aber" has the description "Hungarian translation failed"
- **AND** the alert "OpenAI billing needs attention" is shown
