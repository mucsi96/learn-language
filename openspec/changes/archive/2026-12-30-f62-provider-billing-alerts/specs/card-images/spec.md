# Spec Delta

## MODIFIED Requirements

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
