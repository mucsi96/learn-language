# card-approval Specification Delta

## MODIFIED Requirements

### Requirement: New pictures while reviewing

Pictures made with "Add example image" of a vocabulary card, "Add image" of a sentence card or "Add
image with context" of either (see `card-images`) on this page SHALL be changes like any other: they
SHALL NOT be saved by themselves, but with "Save card", "Mark as reviewed" or by scrolling past the
card. Pictures still being made at that moment are not included and can be saved once they are ready.

#### Scenario: A new picture is approved with the card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the vocabulary card verstehen-erteni waiting in review, whose chosen example "Ich verstehe Deutsch." has no pictures
- **WHEN** the learner opens the Cards In Review page and clicks "Add example image"
- **THEN** one picture is shown once it is ready, "Card updated successfully" is not shown, and verstehen-erteni has no saved picture
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** verstehen-erteni is reviewed and has this picture, marked as favourite

#### Scenario: A new picture is approved with a sentence card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the sentence card guten-abend waiting in review, for "Guten Abend!", without pictures
- **WHEN** the learner opens the Cards In Review page and clicks "Add image"
- **THEN** one picture is shown once it is ready, "Card updated successfully" is not shown, and guten-abend has no saved picture
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** guten-abend is reviewed and has this picture, marked as favourite

#### Scenario: A new picture with context is approved with the card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the vocabulary card verstehen-erteni waiting in review, whose chosen example "Ich verstehe Deutsch." has no pictures
- **WHEN** the learner opens the Cards In Review page, clicks "Add image with context", enters "A student nods while a teacher speaks" and clicks "Generate"
- **THEN** "gpt-5.6-sol" is asked for 1 scene for "A student nods while a teacher speaks"
- **AND** one picture is shown once it is ready, "Card updated successfully" is not shown, and verstehen-erteni has no saved picture
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** verstehen-erteni is reviewed and has this picture, marked as favourite
