# Spec Delta

## MODIFIED Requirements

### Requirement: Cards the models cannot complete

A card's completion SHALL fail when it needs Classification or Translation and that task has no enabled
primary model, whatever other models are enabled, with the reason "No primary chat model configured
for <task>"; no model is then asked for that task. It SHALL also fail when every model asked for that
task failed, with the reason "Primary model <model> failed and no other models succeeded" or, if one
refused for billing reasons, the billing message (see `provider-billing-alerts`).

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

#### Scenario: The only model is refused for billing reasons

- **GIVEN** a signed-in learner without billing alerts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Classification and "gpt-5.6-sol" as that of Translation, and the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding the draft vocabulary card billing-draft for "abfahren" without translations and examples
- **WHEN** the learner completes billing-draft, "gemini-3.1-pro-preview" answers that it is a verb and OpenAI refuses to translate with "You have no credits remaining."
- **THEN** the progress dialog shows "billing-draft: Error - OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** billing-draft is still a draft without translations
- **WHEN** the learner clicks "Close"
- **THEN** the alert "OpenAI billing needs attention" is shown

#### Scenario: One of several failed models is refused for billing reasons

- **GIVEN** a signed-in learner with "grok-4.6" (primary) and "claude-sonnet-5" enabled for Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **WHEN** the learner completes gehen, "grok-4.6" does not answer, and Anthropic refuses with "Your credit balance is too low to access the Anthropic API."
- **THEN** the progress dialog shows "gehen: Error - Anthropic reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
