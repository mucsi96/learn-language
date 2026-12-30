# Spec Delta

## MODIFIED Requirements

### Requirement: Pictures that cannot be made while completing

A picture that its image model fails to make or does not make within 10 minutes, or that the daily limit
(see `card-images`) does not allow, SHALL be left out. An example whose scenes cannot be described, also
because Image Description has no enabled primary model, SHALL get no picture. While the daily limit is
reached, no scene SHALL be asked for. In all these cases the other pictures SHALL be kept, and the card
SHALL be completed and shown without a failure.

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

#### Scenario: The daily limit allows only some pictures

- **GIVEN** a signed-in learner with only the image count 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, the daily image limit 5, three remembered image calls of today, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag
- **THEN** the message "1 card(s) completed" is shown and the dialog shows no "Some cards could not be created"
- **AND** no notification beginning with "An error occurred." is shown
- **AND** tag waits in review with exactly two pictures, and the product remembers exactly five image calls of today

#### Scenario: The daily limit is already reached

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, the daily image limit 2, two remembered image calls of today and no other AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag
- **THEN** the message "1 card(s) completed" is shown and the dialog shows no "Some cards could not be created"
- **AND** tag waits in review without pictures, and the product remembers no further AI call

### Requirement: Image calls in the progress dialog

Below the cards, the progress dialog SHALL show under the heading "Image API" how many pictures, of all
cards together, are being made by an image model, as "<n> active", and how many have their scene but
wait for their image model to be asked, as "<n> waiting", also when none are. Every picture SHALL be
asked for as soon as its scene is known and the limits per minute and of concurrent requests (see
`card-images`) allow it. Waiting SHALL NOT make a card or a picture fail.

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

#### Scenario: Pictures beyond the maximum of concurrent requests wait

- **GIVEN** a signed-in learner with only the image count 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, the maximum of 2 concurrent image requests, no limit per minute, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence cards tag for "Guten Tag!" and abend for "Guten Abend!", both with Hungarian and English translations
- **WHEN** the learner completes both, and "gpt-5.6-sol" has described the scenes of both
- **THEN** the dialog shows "Image API" with "2 active" and "4 waiting"
- **WHEN** one of the two pictures is ready
- **THEN** the dialog shows "2 active" and "3 waiting"
- **WHEN** all pictures are ready
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2", and both cards have three pictures

#### Scenario: Pictures beyond the limit per minute wait

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, the image limit 1 per minute, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence cards tag for "Guten Tag!" and abend for "Guten Abend!", both with Hungarian and English translations
- **WHEN** the learner completes both, and the first picture asked for is made at once
- **THEN** the dialog shows "0 active", "1 waiting" and "1 / 2"
- **WHEN** 60 seconds have passed since the first picture was asked for, and the second one is made
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2", and each card has one picture

#### Scenario: Leaving while pictures of drafts wait

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, the image limit 1 per minute, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag, reloads the page while the dialog shows "0 active" and "1 waiting", and 2 minutes pass
- **THEN** tag is still a draft without pictures, and the product remembers exactly one AI call for Image Generation
