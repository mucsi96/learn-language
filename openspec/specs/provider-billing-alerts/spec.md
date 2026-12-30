# provider-billing-alerts Specification

## Purpose

Telling the learner when an AI provider refuses work for billing reasons: which refusals count, the persistent alert per provider with its link to the provider's billing page, how it is resolved, and the reason given for the work that failed.

## Requirements

### Requirement: Refusals that are billing trouble

A refusal by OpenAI, Anthropic or ElevenLabs SHALL count as billing trouble when the provider gives as its
reason that payment is required, that credits, balance or the paid quota are used up or too low, or that a
spending or billing limit is reached. For ElevenLabs, a refusal because the work needs a paid or higher
subscription SHALL count as well. This SHALL hold for all work asked of the provider: chat answers, pictures,
audio and the list of voices.

#### Scenario: Reasons that count

- **GIVEN** a signed-in learner without billing alerts, and each of these refusals in turn: OpenAI with the reason "insufficient_quota" and "You have no credits remaining.", or with "You exceeded your current quota, please check your plan and billing details."; Anthropic with "Your credit balance is too low to access the Anthropic API.", with "Your organization has reached its monthly spend cap.", or by requiring payment with "Check your payment method."; ElevenLabs with the reason "quota_exceeded" and "This request exceeds your quota of characters.", with the reason "subscription_required", or by requiring payment with "Not enough credits."
- **WHEN** the provider refuses work with it
- **THEN** exactly one alert is shown, "OpenAI billing needs attention", "Anthropic billing needs attention" or "ElevenLabs billing needs attention", that of the provider that refused

#### Scenario: The list of voices is refused

- **GIVEN** a signed-in learner without billing alerts
- **WHEN** the learner opens the Voices page and ElevenLabs refuses to list the voices with the reason "quota_exceeded" and "This request exceeds your quota of characters."
- **THEN** the alert "ElevenLabs billing needs attention" is shown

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

- **GIVEN** a signed-in learner without billing alerts, and each of these failures of OpenAI, Anthropic and ElevenLabs in turn: refusing with "Invalid API key", with "Permission denied", with "Invalid input" and with "Rate limit exceeded. Retry in 30 seconds.", failing with a fault of its own, and not answering
- **WHEN** work asked of the provider fails in this way
- **THEN** no billing alert is shown, also after the page is reloaded

### Requirement: Billing alert

Billing trouble SHALL be shown as an alert, announced to assistive technology and named "<provider> billing
needs attention", with the texts of the scenario below, the provider's name in each. "Last reported" SHALL
give the time of the provider's latest billing refusal in the learner's time zone, in the form
"Mar 5, 2026, 2:30:00 PM".

#### Scenario: What the alert says

- **GIVEN** a signed-in learner in the time zone Europe/Budapest, and OpenAI having last refused work for billing reasons on March 5, 2026 at 14:30:00 in that time zone
- **WHEN** the learner opens the home page
- **THEN** an alert named "OpenAI billing needs attention" is shown with this name as its heading
- **AND** it says "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** it says "AI operations using OpenAI may fail until this is resolved."
- **AND** it says "Last reported Mar 5, 2026, 2:30:00 PM. This alert stays visible across visits until marked resolved."
- **AND** it offers the link "Open OpenAI billing" and the button "I've resolved billing"

### Requirement: Link to the provider's billing page

Each alert SHALL offer the link "Open <provider> billing", which opens that provider's billing page in a new
tab and leaves the app open: https://platform.openai.com/settings/organization/billing/ for OpenAI,
https://platform.claude.com/settings/billing for Anthropic and https://elevenlabs.io/app/subscription for
ElevenLabs. Following it SHALL NOT resolve the alert.

#### Scenario: Every provider has its own link

- **GIVEN** a signed-in learner, and billing trouble at OpenAI, Anthropic and ElevenLabs
- **WHEN** the learner opens the home page
- **THEN** the link "Open OpenAI billing" leads to https://platform.openai.com/settings/organization/billing/
- **AND** the link "Open Anthropic billing" leads to https://platform.claude.com/settings/billing
- **AND** the link "Open ElevenLabs billing" leads to https://elevenlabs.io/app/subscription
- **AND** each of the three opens in a new tab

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

### Requirement: One alert per provider

Each provider SHALL have at most one alert, whatever work and however often it refused; a further billing
refusal only renews the time last reported. Alerts of different providers are independent of each other.
They SHALL be shown in the order in which the trouble of each began, earliest first.

#### Scenario: Repeated trouble renews the alert

- **GIVEN** a signed-in learner in the time zone Europe/Budapest, and today is March 5, 2026
- **WHEN** OpenAI refuses to translate at 14:30:00, Anthropic to translate at 14:35:00 and OpenAI to draw a picture at 14:40:00, all for billing reasons, and the learner opens the home page
- **THEN** exactly two alerts are shown: "OpenAI billing needs attention" with "Last reported Mar 5, 2026, 2:40:00 PM", then "Anthropic billing needs attention" with "Last reported Mar 5, 2026, 2:35:00 PM"

#### Scenario: Providers are resolved independently

- **GIVEN** a signed-in learner without billing alerts, with "claude-sonnet-5" as the only enabled and primary model of Translation, one German voice, Test Voice DE of the model Eleven v3, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card abfahren for "Wann fährt der Zug ab?" without a translation, and the vocabulary card haus for "Haus"
- **WHEN** the learner completes abfahren and Anthropic refuses with "Your credit balance is too low to access the Anthropic API.", and the learner clicks "Preview voice" on the Voices page, with haus shown for the preview, and ElevenLabs refuses with "This request exceeds your quota of characters."
- **THEN** the alerts "Anthropic billing needs attention" and "ElevenLabs billing needs attention" are both shown
- **WHEN** the learner clicks "I've resolved billing" in the alert of Anthropic
- **THEN** only the alert of ElevenLabs is shown, also after the page is reloaded

### Requirement: When alerts appear and disappear

An open page SHALL show new trouble and drop resolved alerts without a reload: at once when AI work started
on it fails for billing reasons, when the learner returns to the page or the device is online again; otherwise
within 15 seconds while the page is visible.

#### Scenario: Trouble noticed in another window

- **GIVEN** a signed-in learner with the home page visible in two windows, without billing alerts
- **WHEN** OpenAI refuses work for billing reasons that was started elsewhere
- **THEN** within 15 seconds both windows show the alert "OpenAI billing needs attention"
- **WHEN** the learner clicks "I've resolved billing" in the first window
- **THEN** the alert is gone there at once and in the second window within 15 seconds

#### Scenario: Returning to the page

- **GIVEN** a signed-in learner with the home page open in a browser tab in the background, without billing alerts, and OpenAI having refused work for billing reasons since the learner left it
- **WHEN** the learner returns to the tab
- **THEN** the alert "OpenAI billing needs attention" is shown without waiting 15 seconds

### Requirement: Marking billing as resolved

"I've resolved billing" SHALL end the trouble that this alert showed, and the button SHALL be unavailable
while this is being saved. When the provider has refused again since the time the alert shows, the newer
trouble SHALL stay and the alert SHALL show its time. Trouble already resolved elsewhere is no failure.

#### Scenario: Resolving an older occurrence keeps a newer one

- **GIVEN** a signed-in learner in the time zone Europe/Budapest, on the Sources page with the alert "OpenAI billing needs attention" saying "Last reported Mar 5, 2026, 2:30:00 PM"
- **WHEN** OpenAI refuses work for billing reasons again at 14:31:00 that day, and the learner clicks "I've resolved billing" before the page shows the new time
- **THEN** the alert is still shown, now with "Last reported Mar 5, 2026, 2:31:00 PM", also after the page is reloaded
- **WHEN** the learner clicks "I've resolved billing" again
- **THEN** the alert is gone, also after the page is reloaded

#### Scenario: Already resolved in another window

- **GIVEN** a signed-in learner with the alert "OpenAI billing needs attention" shown in two windows
- **WHEN** the learner clicks "I've resolved billing" in the first window and, before the alert disappears from the second, there too
- **THEN** the alert is gone in both windows and no failure is shown

### Requirement: Resolving that fails

When marking as resolved cannot be saved, the alert SHALL stay and say "Could not mark this issue resolved.
Please try again.", in addition to the app's error notification (see `app-shell`), and its button SHALL be
available again.

#### Scenario: Resolving fails and is tried again

- **GIVEN** a signed-in learner on the home page with the alerts "OpenAI billing needs attention" and "Anthropic billing needs attention"
- **WHEN** the learner clicks "I've resolved billing" in the alert of OpenAI, and saving fails with the reason "Service unavailable"
- **THEN** the alert of OpenAI says "Could not mark this issue resolved. Please try again.", its button is available, and the alert of Anthropic is still shown
- **AND** a notification shows "An error occurred." followed by "Service unavailable"
- **WHEN** the learner clicks the button again and saving succeeds
- **THEN** only the alert of Anthropic is shown

### Requirement: Billing status that cannot be checked

When the app cannot find out whether there is billing trouble, the page SHALL say "Could not check AI billing
status." with a button "Retry billing status", announced to assistive technology without interrupting, in
addition to the app's error notification for each failed check (see `app-shell`). Alerts already shown SHALL
stay, and the rest of the page SHALL stay usable. The text SHALL disappear as soon as a check succeeds, by the
button or by itself.

#### Scenario: Checking fails and is tried again

- **GIVEN** a signed-in learner, and billing trouble at OpenAI
- **WHEN** the learner opens the Sources page and checking the billing status fails with the reason "Service unavailable"
- **THEN** the heading "Sources", the text "Could not check AI billing status." and the button "Retry billing status" are shown, and no alert
- **AND** a notification shows "An error occurred." followed by "Service unavailable"
- **WHEN** checking works again and the learner clicks "Retry billing status"
- **THEN** the text and the button are gone and the alert "OpenAI billing needs attention" is shown

#### Scenario: Alerts stay while checking fails

- **GIVEN** a signed-in learner on the home page with the alert "OpenAI billing needs attention"
- **WHEN** checking the billing status begins to fail and 15 seconds pass
- **THEN** the alert and the text "Could not check AI billing status." are both shown
- **WHEN** checking works again and 15 more seconds pass
- **THEN** the alert is shown and the text is gone

### Requirement: Billing trouble as the reason

Wherever the app gives a reason for AI work that failed, and billing trouble was among the causes, the reason
SHALL, except as "Voices refused when making audio starts" says, be "<provider> reported an API credit or
billing problem. Review credits, payment settings and spending limits, then retry the failed operation." It
SHALL take the place of the reason given otherwise. When several providers refused for billing reasons, one of
them SHALL be named.

#### Scenario: The scene for a picture is refused

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Sunburst, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the Edit Card page of abfahren-elindulni open, whose only example "Wann fährt der Zug ab?" has no pictures
- **WHEN** the learner clicks "Add example image" and OpenAI refuses to describe the scene with "You have no credits remaining."
- **THEN** exactly one notification shows "An error occurred." followed by "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** no picture is shown and "Add example image" is available

### Requirement: Voices refused when making audio starts

When ElevenLabs refuses the list of voices for billing reasons as making audio for cards starts, the message
SHALL stay "Batch audio creation failed: Failed to fetch voice configurations" (see "Voices that cannot be
loaded" in `card-audio`), and the alert SHALL be raised all the same.

#### Scenario: The voices are refused for billing reasons

- **GIVEN** a signed-in learner without billing alerts, with the enabled male German voice Test Voice DE of the model Eleven v3, no remembered AI calls, and only the reviewed vocabulary card haus for "Haus" without translations, examples and audio
- **WHEN** the learner opens the Cards In Review page, ElevenLabs begins to refuse to list the voices with the reason "quota_exceeded" and "This request exceeds your quota of characters.", and the learner clicks "Generate audio for 1 cards"
- **THEN** the message "Batch audio creation failed: Failed to fetch voice configurations" is shown, marked as an error
- **AND** no text is read, haus is still reviewed and has no audio, and the product remembers no AI call
- **WHEN** the learner clicks "Close"
- **THEN** the alert "ElevenLabs billing needs attention" is shown

### Requirement: Billing alerts on small screens and while studying

On a phone-sized screen alerts SHALL fit the screen width without scrolling the page sideways. While a card is
studied, the header, the flashcard and the grading controls SHALL stay in view however many alerts there are
(see "The study page fits the screen" in `card-study`), and the link and the button of every alert SHALL stay
within reach.

#### Scenario: Alerts on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, and billing trouble at OpenAI and ElevenLabs
- **WHEN** the learner opens the Sources page
- **THEN** both alerts with their links and buttons are within the screen width, and the page does not scroll sideways

#### Scenario: Studying with alerts on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, billing trouble at OpenAI and ElevenLabs, and the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding the ready vocabulary card lernen, translated as "tanulni", in the new state and due now
- **WHEN** the learner starts a study session of goethe-a1 and clicks "tanulni" on the flashcard
- **THEN** the buttons "Profile menu", "Incorrect" and "Correct" are entirely visible, the flashcard shows "lernen", if needed after scrolling inside the card, and the page does not scroll
- **AND** the learner can bring the link and the button "I've resolved billing" of each of the two alerts into view and use them

### Requirement: Who may see and resolve billing alerts

Seeing billing alerts SHALL require a signed-in learner allowed to read decks or to create them. Marking as
resolved SHALL require one allowed to create decks; others SHALL see the alert without the button "I've
resolved billing". Anyone else is refused as forbidden and nothing changes.

#### Scenario: A learner who may only read decks

- **GIVEN** a signed-in learner who may read decks but not create them, and billing trouble at OpenAI
- **WHEN** the learner opens the home page
- **THEN** the alert "OpenAI billing needs attention" is shown with the link "Open OpenAI billing" and without a button "I've resolved billing"
- **WHEN** a request from the app's own site asks to mark this trouble as resolved
- **THEN** the request is refused as forbidden, and the alert is still shown after a reload

#### Scenario: A learner without permission

- **GIVEN** a signed-in learner who may neither read nor create decks, and billing trouble at OpenAI
- **WHEN** the learner's request asks for the billing alerts
- **THEN** the request is refused as forbidden
