## MODIFIED Requirements

### Requirement: Alert on every page until resolved

Alerts SHALL be shown on every page, between the header and the page's content. The product SHALL remember
billing trouble until the learner marks it as resolved: neither reloading, a later visit nor work that
succeeds in the meantime ends an alert.

#### Scenario: A failed picture raises an alert that stays

- **GIVEN** a signed-in learner without billing alerts, with only the image count 1 for GPT Image 2.6 Sunburst, "gpt-5.6-sol" as the only enabled and primary model of Image Description, the source "Goethe A1" (identifier goethe-a1) with the vocabulary card abfahren-elindulni for "abfahren" whose only example is "Wann fährt der Zug ab?", and in turn OpenAI refusing to describe the scene and OpenAI refusing to draw the picture, each time with "You have no credits remaining."
- **WHEN** the learner opens the card's Edit Card page and clicks "Add example image"
- **THEN** the alert "OpenAI billing needs attention" is shown without a reload, with the link "Open OpenAI billing" and the text "AI operations using OpenAI may fail until this is resolved."
- **WHEN** the learner reloads the page, and then opens the Sources page
- **THEN** the alert is shown each time
- **WHEN** the learner clicks "I've resolved billing"
- **THEN** the alert is gone
- **WHEN** the learner reloads the page
- **THEN** the heading "Sources" is shown and no alert
- **WHEN** the learner opens the card's Edit Card page and clicks "Add example image" again, and OpenAI refuses again
- **THEN** the alert "OpenAI billing needs attention" is shown again

#### Scenario: A later success does not hide the alert

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card abfahren for "Wann fährt der Zug ab?" without a translation
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes abfahren, OpenAI refuses with "You have no credits remaining.", and the learner closes the dialog and reloads the page
- **THEN** the alert "OpenAI billing needs attention" is shown
- **WHEN** the learner completes abfahren again, "gpt-5.6-sol" answers "Mikor indul a vonat?", and the learner reloads the page
- **THEN** abfahren waits in review with this translation, and the alert is still shown

### Requirement: Billing trouble while the work succeeds

Billing trouble SHALL raise the alert also when the work it belongs to does not fail, because another model
took over or because a card is completed without the missing pictures.

#### Scenario: Another model takes over

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" (primary) and "claude-sonnet-5" enabled for Translation, "gemini-3.1-pro-preview" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen, OpenAI refuses with "You have no credits remaining." and "claude-sonnet-5" answers "Megyek."
- **THEN** the message "1 card(s) completed" is shown and no failure, and gehen waits in review with "Megyek."
- **AND** the alert "OpenAI billing needs attention" is shown once the learner has closed the dialog

#### Scenario: A card is completed without its picture

- **GIVEN** a signed-in learner without billing alerts, with only the image count 1 for GPT Image 2.6 Flare, "claude-sonnet-5" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "claude-sonnet-5" finds no clear speaker in any sentence
- **WHEN** the learner completes tag, "claude-sonnet-5" describes the scene and OpenAI refuses to draw it with "You have no credits remaining."
- **THEN** the message "1 card(s) completed" is shown and no failure, and tag waits in review without pictures
- **AND** the alert "OpenAI billing needs attention" is shown once the learner has closed the dialog
