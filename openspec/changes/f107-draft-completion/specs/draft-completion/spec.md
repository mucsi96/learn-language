# Spec Delta

## MODIFIED Requirements

### Requirement: Completed cards wait in review

A vocabulary, sentence or grammar draft completed with "Complete N cards" (see `card-management`)
SHALL wait in review and SHALL NOT be offered for study. Completing SHALL change only what this
capability names: the card's learning state, repetitions, due date and flag, a vocabulary card's
German word and forms, a grammar card's pictures, and recorded audio stay as they were.

#### Scenario: A completed card is in review

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding only the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen.", flagged, in the new state and due yesterday
- **AND** "gpt-5.6-sol" translates the sentence as "Hazamentem."
- **WHEN** the learner completes gehen-perfekt on the draft view of the Cards page of grammatik
- **THEN** the message "1 card(s) completed" is shown and the draft view has no rows
- **WHEN** the learner opens the Cards page of grammatik by its plain address
- **THEN** the row gehen-perfekt shows the Readiness "IN REVIEW", the State "NEW" and the Reps "0"
- **AND** gehen-perfekt is still flagged and still due yesterday
- **AND** the home page counts no due card of "Grammatik"

#### Scenario: Forms and pictures stay

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification, and the source "Goethe A1" (identifier goethe-a1, card types Vocabulary and Grammar) holding two drafts: the vocabulary card fahren for "fahren" with the forms "fährt", "fuhr" and "gefahren", all three translations and no examples, and the grammar card hund-laeuft for "Der Hund [läuft] schnell." with the translation "A kutya gyorsan fut." and a yellow picture marked as favourite
- **WHEN** the learner completes both, and "gpt-5.6-sol" answers that fahren is a verb
- **THEN** both wait in review
- **AND** fahren still has its three forms in this order, and hund-laeuft its yellow picture, still a favourite

### Requirement: Nothing is asked for what is there

What a card already has SHALL NOT be asked for, except pictures (see "Pictures of a completed card").
So a grammar draft with its translation, and a sentence draft with all its translations while every
image model has the count 0, is completed without asking any model, also when no model is enabled.
Everything missing in one language SHALL be one request, a vocabulary card's word and examples together.

#### Scenario: A complete sentence needs no model

- **GIVEN** a signed-in learner without enabled models and without remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag
- **THEN** the message "1 card(s) completed" is shown and tag waits in review
- **AND** the product remembers no AI call

### Requirement: Every enabled model answers

Each request for a word type, a gender or translations SHALL go to every model enabled for its task at
the same time, and to no other model: Classification for word type and gender, Translation for
translations. The primary model's answer SHALL be used. The product SHALL wait until every asked model
has answered or failed.

#### Scenario: The primary model's answer is used

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation and "grok-4.6" enabled for Classification only, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt, "gpt-5.6-sol" answers "Hazaértem." and then "gemini-3.1-pro-preview" answers "Hazamentem."
- **THEN** gehen-perfekt has the Hungarian translation "Hazamentem."
- **AND** the product remembers exactly two AI calls, one by "gpt-5.6-sol" and one by "gemini-3.1-pro-preview", both for Translation

#### Scenario: Each task asks its own models

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Classification and only "gemini-3.1-pro-preview" (primary) for Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations and examples
- **WHEN** the learner completes haus, and every model answers that it is a neuter noun and translates it
- **THEN** the product remembers exactly four calls for Classification, two by each model, and three for Translation, all by "gemini-3.1-pro-preview"

### Requirement: Cards the models cannot complete

A card's completion SHALL fail when it needs Classification or Translation and that task has no enabled
primary model, whatever other models are enabled, with the reason "No primary chat model configured
for <task>"; no model is then asked for that task. It SHALL also fail when every model asked for that
task failed, with the reason "Primary model <model> failed and no other models succeeded".

#### Scenario: No primary model

- **GIVEN** a signed-in learner with "gpt-5.6-sol" enabled for Translation but not as its primary model, no remembered AI calls, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt
- **THEN** the progress dialog shows "gehen-perfekt: Error - No primary chat model configured for Translation"
- **AND** gehen-perfekt is still a draft without a translation and the product remembers no AI call

#### Scenario: No primary model for Classification

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation and no model enabled for Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" with all three translations
- **WHEN** the learner completes haus
- **THEN** the progress dialog shows "haus: Error - No primary chat model configured for Classification" and haus is still a draft

#### Scenario: Every model fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt and both models refuse
- **THEN** the progress dialog shows "gehen-perfekt: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** gehen-perfekt is still a draft without a translation

### Requirement: What a card is waiting for

Pointing at a card's mark SHALL show "<identifier>: Queued" while waiting, then its German word or
sentence (a simple card's front) with the step: "Detecting word type...", "Detecting gender...",
"Translating to multiple languages..." for a vocabulary card, "Translating to Hungarian..." or
"Translating to English..." for others, "Generating images..." while pictures are made; at the end
"Done" or the failure (see below). Assistive technology SHALL get this too.

#### Scenario: Steps of a vocabulary card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, whose answers each take a while, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations
- **WHEN** the learner completes haus and points at its mark
- **THEN** the hint reads "Haus: Detecting word type...", then "Haus: Detecting gender..." once "gpt-5.6-sol" has answered noun, then "Haus: Translating to multiple languages..." once it has answered neuter, and "Haus: Done" at the end

#### Scenario: Step of a grammar card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation, whose answer takes a while, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **WHEN** the learner completes gehen and points at its mark
- **THEN** the hint reads "Ich gehe.: Translating to Hungarian..." and, after the answer "Megyek.", "Ich gehe.: Done"

#### Scenario: Step while pictures are made

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Translation and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card danke for "Vielen Dank!" with the Hungarian translation "Nagyon köszönöm!" and no English one
- **AND** each model takes a while to answer
- **WHEN** the learner completes danke and points at its mark
- **THEN** the hint reads "Vielen Dank!: Translating to English...", then "Vielen Dank!: Generating images..." once "gpt-5.6-sol" has answered "Thank you very much!", and "Vielen Dank!: Done" once the picture is ready

### Requirement: Completion calls in the usage log

Every call a model answered SHALL be logged (see `ai-usage-tracking`), also when another model's answer
is used or the card fails in the end: word type and gender for the task Classification, translations
for the task Translation, scenes for the task Image Description and pictures for Image Generation.

#### Scenario: Completing a noun is logged

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation and no remembered AI calls, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations and examples
- **WHEN** the learner completes haus, "gpt-5.6-sol" answers noun, neuter, "ház", "Huus" and "house", each time with 100 input and 50 output tokens, and the learner opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly five rows, all with Type "CHAT", Model "gpt-5.6-sol", Usage "100 / 50 tokens" and Per $1 "500"
- **AND** two have the Operation "Classification" and three "Translation"

#### Scenario: A refused call is not logged

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation and no remembered AI calls, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **WHEN** the learner completes gehen, "gpt-5.6-sol" refuses and "grok-4.6" answers "Megyek."
- **THEN** the product remembers exactly one AI call, by "grok-4.6" for Translation

#### Scenario: Pictures made while completing are logged

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag, all models answer, and the learner opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly three rows
- **AND** one has Type "CHAT", Model "gpt-5.6-sol" and Operation "Image Description"
- **AND** two have Type "IMAGE", Operation "Image Generation" and Usage "1 image(s)", one with Model "gpt-image-2.6-sunburst-medium" and one with "gpt-image-2.6-flare-medium"

## ADDED Requirements

### Requirement: Pictures of a completed card

Completing SHALL make pictures for each example of a vocabulary draft and for the sentence of a
sentence draft, with every enabled image model, as many per model as its image count says (see
`card-images`), in the order of the models on the Image Models page. They SHALL be like those made on
the Edit Card page: square, remembered with their model's name, and none marked as favourite.

#### Scenario: Every example of a vocabulary card is illustrated

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **AND** every image model draws a yellow picture for "Wir fahren um zwölf Uhr ab." and a red one for "Wann fährt der Zug ab?"
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** the message "1 card(s) completed" is shown and abfahren waits in review
- **WHEN** the learner opens the Edit Card page of abfahren
- **THEN** the first example has four yellow pictures and the second four red ones
- **AND** the pictures of each example are named, in this order, "GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare", "GPT Image 2.6 Flare" and "GPT Image 2.6 Flare"
- **AND** none of the eight pictures is marked as favourite

#### Scenario: Models with the count zero make none

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Sunburst, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** each of its two examples has exactly two pictures, all by "GPT Image 2.6 Sunburst"

#### Scenario: Only the sentence that stays is illustrated

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card gruesse with two sentences, "Guten Morgen!" and "Guten Abend!", both with Hungarian and English translations
- **WHEN** the learner completes gruesse
- **THEN** gruesse waits in review with the only sentence "Guten Morgen!", which has one picture, by "GPT Image 2.6 Flare" and not a favourite
- **AND** the product remembers exactly two AI calls, one for Image Description and one for Image Generation

### Requirement: Cards completed without pictures

Completing a grammar or simple draft SHALL make no pictures. While every image model has the count 0,
completing SHALL make none for any card. In both cases, and for a vocabulary draft without examples,
no scene SHALL be asked for.

#### Scenario: Grammar and simple cards get no pictures

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, no remembered AI calls, and the source "Goethe A1" (identifier goethe-a1, card types Grammar and Simple) holding two drafts: the grammar card hund-laeuft for "Der Hund [läuft] schnell." with the translation "A kutya gyorsan fut.", and the simple card pod with the front "What is a Pod?" and the back "The smallest deployable unit."
- **WHEN** the learner completes both
- **THEN** the message "2 card(s) completed" is shown, and neither card has a picture
- **AND** the product remembers no AI call

#### Scenario: No image model is enabled

- **GIVEN** a signed-in learner without image counts, "gpt-5.6-sol" as the only enabled and primary model of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag
- **THEN** tag waits in review without pictures and the product remembers no AI call

#### Scenario: A word without examples

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, no remembered AI calls, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card laufen for "laufen" with all three translations and no examples
- **WHEN** the learner completes laufen, and "gpt-5.6-sol" answers that it is a verb
- **THEN** laufen waits in review, and the product remembers exactly one AI call, for Classification

### Requirement: New pictures replace earlier ones

After completing a vocabulary or sentence draft, its examples SHALL have only the pictures made by this
completion. Pictures the draft had before, favourites included, SHALL be gone, also when no new
picture was made.

#### Scenario: A new picture takes the place of the earlier one

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!" and a blue picture marked as favourite
- **AND** the image model draws a red picture for "Guten Tag!"
- **WHEN** the learner completes tag
- **THEN** tag has exactly one picture, the red one, and it is not a favourite

#### Scenario: Earlier pictures are gone without new ones

- **GIVEN** a signed-in learner without image counts, "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card fahren for "fahren" with all three translations and the example "Wir fahren." with all three translations and a yellow picture marked as favourite
- **WHEN** the learner completes fahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** fahren waits in review and its example "Wir fahren." has no picture

### Requirement: Scenes for the pictures of a completed card

For each example to illustrate, the primary model of the task Image Description, and no other chat
model, SHALL be asked once to describe one scene per picture of that example, by the rules of "Scenes
for the pictures" in `card-images`. Each picture SHALL be drawn from a scene of its own.

#### Scenario: Each example gets its own scenes

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Image Description, "gpt-5.6-sol" also as the only enabled and primary model of Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb and describes four different scenes each time it is asked for scenes
- **THEN** "gpt-5.6-sol" was asked for scenes exactly twice, once for 4 scenes for "Wir fahren um zwölf Uhr ab." and once for 4 scenes for "Wann fährt der Zug ab?", and "grok-4.6" not at all
- **AND** each of the eight scenes was drawn exactly once

### Requirement: Pictures come last

Scenes and pictures SHALL be asked for only after everything else of the card was filled in, so a card
that fails before costs no picture. The card SHALL be completed only when each of its pictures is made
or has failed. Leaving or reloading the page before that leaves it an unchanged draft with the
pictures it had.

#### Scenario: No pictures for a card that fails

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Translation and of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card danke for "Vielen Dank!" without translations and with a blue picture
- **WHEN** the learner completes danke and "gpt-5.6-sol" refuses both translations
- **THEN** the progress dialog shows "danke: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** danke is still a draft with its blue picture, and the product remembers no AI call

#### Scenario: Leaving while pictures are made

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Translation and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card danke for "Vielen Dank!" with a blue picture, the Hungarian translation "Nagyon köszönöm!" and no English one
- **WHEN** the learner completes danke, "gpt-5.6-sol" answers "Thank you very much!", and the learner reloads the page before the new picture is ready
- **THEN** also after it would have been ready, danke is a draft with only its blue picture and without an English translation

### Requirement: Pictures that cannot be made while completing

A picture that its image model fails to make, or does not make within 10 minutes, SHALL be left out.
When the scenes of an example cannot be described (see `card-images`), also because Image Description
has no enabled primary model, that example SHALL get no picture. In all these cases the other pictures
SHALL be kept, and the card SHALL be completed and shown without a failure.

#### Scenario: One image model fails

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag, GPT Image 2.6 Sunburst fails and GPT Image 2.6 Flare makes its picture
- **THEN** the message "1 card(s) completed" is shown, and the dialog shows "1 / 1" and no "Some cards could not be created"
- **AND** no notification beginning with "An error occurred." is shown
- **AND** tag waits in review with exactly one picture, by "GPT Image 2.6 Flare"

#### Scenario: Scenes of one example cannot be described

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb, describes only one scene for "Wir fahren um zwölf Uhr ab." and two different ones for "Wann fährt der Zug ab?"
- **THEN** abfahren waits in review, its first example without pictures and its second with two
- **AND** the dialog shows no "Some cards could not be created"

#### Scenario: No primary model for Image Description

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" enabled for Image Description but not as its primary model, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag
- **THEN** the message "1 card(s) completed" is shown and the dialog shows no "Some cards could not be created"
- **AND** tag waits in review without pictures, and the product remembers no AI call

### Requirement: Image calls in the progress dialog

Below the cards, the progress dialog SHALL show under the heading "Image API" how many pictures, of all
cards together, are being made by an image model, as "<n> active", and how many have their scene but
wait for their image model to be asked, as "<n> waiting", also when none are. Every picture SHALL be
asked for as soon as its scene is known, without waiting for others.

#### Scenario: Running image calls are counted

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and 2 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence cards tag for "Guten Tag!" and abend for "Guten Abend!", both with Hungarian and English translations
- **AND** GPT Image 2.6 Sunburst takes longer than GPT Image 2.6 Flare
- **WHEN** the learner completes both, and "gpt-5.6-sol" has described the scenes of both
- **THEN** the dialog shows "Image API" with "6 active" and "0 waiting", and "0 / 2" cards
- **WHEN** the four pictures of GPT Image 2.6 Flare are ready
- **THEN** the dialog shows "2 active" and "0 waiting", and still "0 / 2"
- **WHEN** the two pictures of GPT Image 2.6 Sunburst are ready
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2"

#### Scenario: Completing without pictures

- **GIVEN** a signed-in learner without image counts, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." with the translation "Megyek."
- **WHEN** the learner completes gehen
- **THEN** the dialog shows "1 / 1" and, under "Image API", "0 active" and "0 waiting"
