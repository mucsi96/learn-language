## ADDED Requirements

### Requirement: The alert names the provider that refused

The alert and the reason SHALL name the provider that refused for billing reasons, by the name "OpenAI",
"Anthropic", "xAI", "Google Gemini" or "ElevenLabs", whatever kind of work it refused. Another provider that failed
for a different reason at the same time SHALL get no alert. Everything Google is asked for, chat answers and
audio, SHALL share the one alert of Google Gemini.

#### Scenario: Chat models of each provider

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Classification, the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation, and in turn one of these as the only enabled and primary model of Translation: "claude-sonnet-5", which Anthropic refuses with "Your credit balance is too low to access the Anthropic API."; "grok-4.6", which xAI refuses with "Your team doesn't have any credits yet. Please purchase credits to use the API."; and "gemini-3.1-pro-preview", which Google Gemini refuses with "Billing is disabled for this project. Please enable billing."
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen
- **THEN** the progress dialog shows "gehen: Error - " followed by "Anthropic reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation.", or by the same text with "xAI" or "Google Gemini" in place of "Anthropic"
- **WHEN** the learner closes the dialog, opens the Sources page and reloads it
- **THEN** exactly one alert is shown, in turn "Anthropic billing needs attention" with the link "Open Anthropic billing" to https://platform.claude.com/settings/billing, "xAI billing needs attention" with the link "Open xAI billing" to https://console.x.ai/team/default/billing, and "Google Gemini billing needs attention" with the link "Open Google Gemini billing" to https://aistudio.google.com/usage?tab=billing
- **WHEN** the learner clicks "I've resolved billing"
- **THEN** the alert is gone
- **WHEN** the learner reloads the page
- **THEN** the heading "Sources" is shown and no alert

#### Scenario: Voices of each provider

- **GIVEN** a signed-in learner without billing alerts, with only the reviewed vocabulary card haus for "Haus" without translations, examples and audio, and in turn one enabled German voice and refusal: the Gemini voice Kore, refused by Google Gemini with "Billing is disabled for this project. Please enable billing."; Test Voice DE of the model Eleven v3, refused by ElevenLabs with the reason "quota_exceeded" and "This request exceeds your quota of characters."; and the same voice, refused by ElevenLabs by requiring payment with "Not enough credits."
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Failed to generate audio for 1 card." is shown, and the hint of the card's mark reads "Haus: Error - Google Gemini reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation." for Kore, and the same text with "ElevenLabs" in place of "Google Gemini" for Test Voice DE
- **WHEN** the learner clicks "Close", opens the Sources page and reloads it
- **THEN** exactly one alert is shown: for Kore "Google Gemini billing needs attention" with the link "Open Google Gemini billing" to https://aistudio.google.com/usage?tab=billing, for Test Voice DE "ElevenLabs billing needs attention" with the link "Open ElevenLabs billing" to https://elevenlabs.io/app/subscription
- **WHEN** the learner clicks "I've resolved billing" and reloads the page
- **THEN** the heading "Sources" is shown and no alert

#### Scenario: Previewing a Gemini voice

- **GIVEN** a signed-in learner without billing alerts, with the enabled female German Gemini voice Kore on the Voices page, and only the vocabulary card haus for "Haus"
- **WHEN** the learner clicks "Preview voice", and Google Gemini refuses with "Billing is disabled for this project. Please enable billing."
- **THEN** exactly one notification shows "An error occurred." followed by "Google Gemini reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** the alert "Google Gemini billing needs attention" is shown without a reload

#### Scenario: The scene for a picture is refused by another provider

- **GIVEN** a signed-in learner without billing alerts, with only the image count 1 for GPT Image 2.6 Sunburst, the Edit Card page of the vocabulary card abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures, and in turn one of these as the only enabled and primary model of Image Description: "grok-4.6", which xAI refuses with "Your team doesn't have any credits yet. Please purchase credits to use the API.", and "gemini-3.1-pro-preview", which Google Gemini refuses with "Billing is disabled for this project. Please enable billing."
- **WHEN** the learner clicks "Add example image"
- **THEN** exactly one alert is shown without a reload, in turn "xAI billing needs attention" and "Google Gemini billing needs attention", and none for OpenAI

#### Scenario: Only the provider with billing trouble is named

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Classification, "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen, OpenAI refuses to translate with the reason "rate_limit_exceeded" and "Rate limit reached for requests per minute. Please try again later.", and xAI refuses with "Your team doesn't have any credits yet. Please purchase credits to use the API."
- **THEN** the progress dialog shows "gehen: Error - xAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **WHEN** the learner closes the dialog
- **THEN** exactly one alert is shown, "xAI billing needs attention"

#### Scenario: Chat and audio of Google share one alert

- **GIVEN** a signed-in learner in the time zone Europe/Budapest without billing alerts, and today is March 5, 2026
- **WHEN** Google Gemini refuses to translate at 14:30:00 and to read a text at 14:40:00, both with "Billing is disabled for this project. Please enable billing.", and the learner opens the home page
- **THEN** exactly one alert is shown, "Google Gemini billing needs attention" with "Last reported Mar 5, 2026, 2:40:00 PM"

### Requirement: Billing that is not active at Google Gemini

For Google Gemini, a refusal SHALL count as billing trouble also when the reason is that billing is not enabled,
that the billing account is disabled, closed, suspended or not active, or that a paid plan is required.

#### Scenario: Reasons of Google Gemini that count

- **GIVEN** a signed-in learner without billing alerts, and each of these refusals by Google Gemini in turn: "Billing is disabled for this project. Please enable billing.", the reason "BILLING_DISABLED" with "This API method requires billing to be enabled.", "Billing is not enabled.", "Please enable billing on your Google Cloud project.", "The billing account is disabled.", "The billing account is closed.", "The billing account is suspended.", "The billing account is not active.", "A paid plan is required.", and requiring payment with "Check your payment method."
- **WHEN** Google Gemini refuses work with it
- **THEN** exactly one alert is shown, "Google Gemini billing needs attention"

### Requirement: Temporary limits of Google Gemini

A refusal by Google Gemini because a quota is used up SHALL NOT raise a billing alert, also when its message
points to the plan and billing details, because Google reports temporary limits in this way. It SHALL stay the
ordinary failure of the work it belongs to. It SHALL count only when Google also names another reason of
"Refusals that are billing trouble" or one of "Billing that is not active at Google Gemini".

#### Scenario: A used-up quota for translating

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Classification, "gemini-3.1-pro-preview" as the only enabled and primary model of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen, and Google Gemini refuses with the reason "RESOURCE_EXHAUSTED" and "You exceeded your current quota, please check your plan and billing details. Retry in 30 seconds."
- **THEN** the progress dialog shows "gehen: Error - Primary model gemini-3.1-pro-preview failed and no other models succeeded"
- **AND** the product remembers no billing trouble
- **WHEN** the learner opens the Sources page and reloads it
- **THEN** the heading "Sources" is shown and no billing alert

#### Scenario: A used-up quota for reading aloud

- **GIVEN** a signed-in learner without billing alerts, with the enabled female German Gemini voice Kore, and only the reviewed vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and Google Gemini refuses with the reason "RESOURCE_EXHAUSTED" and "You exceeded your current quota, please check your plan and billing details. Retry in 30 seconds."
- **THEN** the message "Failed to generate audio for 1 card." is shown, and the hint of the card's mark reads "Haus: Error - Audio generation failed"
- **WHEN** the learner clicks "Close" and reloads the page
- **THEN** no billing alert is shown

## MODIFIED Requirements

### Requirement: Refusals that are billing trouble

A refusal by any provider, of any work, SHALL count as billing trouble when its reason is that payment is
required, that credits, balance or the paid quota are missing, used up or too low, or that a spending or billing
limit is reached. For ElevenLabs, needing a paid or higher subscription SHALL count as well. For Google Gemini, a
used-up quota alone SHALL NOT count (see "Temporary limits of Google Gemini"). Work is chat answers, pictures,
audio and the list of voices.

#### Scenario: Reasons that count

- **GIVEN** a signed-in learner without billing alerts, and each of these refusals in turn: OpenAI with the reason "insufficient_quota" and "You have no credits remaining.", or with "You exceeded your current quota, please check your plan and billing details."; Anthropic with "Your credit balance is too low to access the Anthropic API.", with "Your organization has reached its monthly spend cap.", or by requiring payment with "Check your payment method."; ElevenLabs with the reason "quota_exceeded" and "This request exceeds your quota of characters.", with the reason "subscription_required", or by requiring payment with "Not enough credits."
- **WHEN** the provider refuses work with it
- **THEN** exactly one alert is shown, "OpenAI billing needs attention", "Anthropic billing needs attention" or "ElevenLabs billing needs attention", that of the provider that refused

#### Scenario: The list of voices is refused

- **GIVEN** a signed-in learner without billing alerts
- **WHEN** the learner opens the Voices page and ElevenLabs refuses to list the voices with the reason "quota_exceeded" and "This request exceeds your quota of characters."
- **THEN** the alert "ElevenLabs billing needs attention" is shown

#### Scenario: Reasons of xAI that count

- **GIVEN** a signed-in learner without billing alerts, and each of these refusals by xAI in turn: "Your team doesn't have any credits yet. Please purchase credits to use the API.", "You have exhausted your credits.", "You have exceeded your spending limit.", "You have reached your spending limit.", and requiring payment with "Check your payment method."
- **WHEN** xAI refuses work with it
- **THEN** exactly one alert is shown, "xAI billing needs attention"

### Requirement: Failures that are no billing trouble

Being asked to slow down or to try again later, a refused key, missing permission that no payment or
subscription would give, invalid input, a fault on the provider's side and no answer at all SHALL NOT raise a
billing alert. They stay the failures they are without this capability.

#### Scenario: Temporary rate limiting is no billing trouble

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **WHEN** the learner completes gehen, and OpenAI refuses with the reason "rate_limit_exceeded" and "Rate limit reached for requests per minute. Please try again later."
- **THEN** the progress dialog shows "gehen: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** the product remembers no billing trouble
- **WHEN** the learner opens the Sources page and reloads it
- **THEN** the heading "Sources" is shown and no billing alert

#### Scenario: Other failures

- **GIVEN** a signed-in learner without billing alerts, and each of these failures of OpenAI, Anthropic, xAI, Google Gemini and ElevenLabs in turn: refusing with "Invalid API key", with "Permission denied", with "Invalid input" and with "Rate limit exceeded. Retry in 30 seconds.", failing with a fault of its own, and not answering
- **WHEN** work asked of the provider fails in this way
- **THEN** no billing alert is shown, also after the page is reloaded

### Requirement: Link to the provider's billing page

Each alert SHALL offer the link "Open <provider> billing", which opens that provider's billing page in a new
tab and leaves the app open: https://platform.openai.com/settings/organization/billing/ for OpenAI,
https://platform.claude.com/settings/billing for Anthropic, https://console.x.ai/team/default/billing for xAI,
https://aistudio.google.com/usage?tab=billing for Google Gemini and https://elevenlabs.io/app/subscription for
ElevenLabs. Following it SHALL NOT resolve the alert.

#### Scenario: Every provider has its own link

- **GIVEN** a signed-in learner, and billing trouble at OpenAI, Anthropic, xAI, Google Gemini and ElevenLabs
- **WHEN** the learner opens the home page
- **THEN** the link "Open OpenAI billing" leads to https://platform.openai.com/settings/organization/billing/
- **AND** the link "Open Anthropic billing" leads to https://platform.claude.com/settings/billing
- **AND** the link "Open xAI billing" leads to https://console.x.ai/team/default/billing
- **AND** the link "Open Google Gemini billing" leads to https://aistudio.google.com/usage?tab=billing
- **AND** the link "Open ElevenLabs billing" leads to https://elevenlabs.io/app/subscription
- **AND** each of the five opens in a new tab
