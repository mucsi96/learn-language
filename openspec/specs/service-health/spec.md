# service-health Specification

## Purpose

What the service tells the platform that runs it: whether it is alive and whether it is ready, the regular check that the voices of the ElevenLabs account can be loaded and how its result is reported, and how the service recovers by itself.

## Requirements

### Requirement: Alive and ready are separate answers

The service SHALL tell the platform that runs it, as two separate answers, whether it is alive and whether it is
ready. It SHALL be ready when the data the product remembers can be reached, and not ready otherwise. Whether the
voices can be loaded SHALL NOT affect either answer, because most of the app works without them; the answer about
being ready only reports it (see "The answer names the cause").

#### Scenario: Everything works

- **GIVEN** a running service whose remembered data can be reached, and ElevenLabs listing the voices Test Voice DE and Test Voice HU
- **WHEN** a check of the voices has succeeded and the platform asks both questions
- **THEN** the service answers that it is alive and that it is ready, and says that the voices are working

#### Scenario: The remembered data cannot be reached

- **GIVEN** a running service that is ready
- **WHEN** the data the product remembers can no longer be reached, while ElevenLabs still lists the voices
- **THEN** the service answers that it is not ready
- **WHEN** the data can be reached again
- **THEN** the service answers that it is ready, without having been restarted

### Requirement: Regular check of the voices

The service SHALL check by itself that the voices of the ElevenLabs account can be loaded: first when it starts,
then again about 15 seconds after each check has ended, whether or not anyone uses the app.

#### Scenario: The voice provider fails and recovers

- **GIVEN** a running service that is ready
- **WHEN** ElevenLabs begins to answer requests for the voices with the fault "Provider unavailable"
- **THEN** within 30 seconds the service says that the voices are not working
- **AND** it still answers that it is alive and that it is ready
- **WHEN** ElevenLabs lists the voices again
- **THEN** within 30 seconds the service says that the voices are working, without having been restarted

### Requirement: When a check succeeds

A check SHALL succeed when the complete list of voices has been loaded within 3 seconds, also when it is empty. It
SHALL fail when ElevenLabs refuses, reports a fault, cannot be reached, gives an unusable answer or takes longer.
The limit of 3 seconds SHALL apply to the check only, not to a learner loading the voices.

#### Scenario: The voices take too long

- **GIVEN** a running service that is ready
- **WHEN** ElevenLabs begins to take 5 seconds to list the voices
- **THEN** within 30 seconds the service says that the voices are not working
- **WHEN** ElevenLabs lists the voices at once again
- **THEN** within 30 seconds the service says that the voices are working

#### Scenario: The key is refused

- **GIVEN** a running service that is ready
- **WHEN** ElevenLabs begins to refuse the product's key
- **THEN** within 30 seconds the service says that the voices are not working

#### Scenario: An account without voices

- **GIVEN** an ElevenLabs account that has no voices
- **WHEN** the service has checked the voices
- **THEN** the service says that the voices are working

### Requirement: Only a recent result counts

The service SHALL NOT report the voices as working until its first check has succeeded. Afterwards the latest
finished check SHALL decide, for at most 45 seconds after it ended. When it ended longer ago, the service SHALL
report the voices as not working, even if that check succeeded, until a new check succeeds.

#### Scenario: Before the first check has ended

- **GIVEN** a service that has just started, whose first check of the voices has not ended
- **WHEN** the platform asks whether it is ready
- **THEN** the service answers that it is ready, and says that the voices have not been checked yet
- **WHEN** the first check succeeds
- **THEN** the service says that the voices are working

#### Scenario: Started while the voice provider is down

- **GIVEN** ElevenLabs answering every request with a failure
- **WHEN** the service starts
- **THEN** it keeps running, and answers that it is alive and that it is ready
- **AND** once the first check has ended, it says that the voices are not working
- **WHEN** ElevenLabs lists the voices again
- **THEN** within 30 seconds the service says that the voices are working, without having been restarted

#### Scenario: A result that is too old

- **GIVEN** a service whose latest check of the voices succeeded, and no check has ended since
- **WHEN** the platform asks 44 seconds after that check ended
- **THEN** the service says that the voices are working
- **WHEN** the platform asks 46 seconds after that check ended
- **THEN** the service says that the voices are not working because the latest result is too old
- **WHEN** a new check succeeds
- **THEN** the service says that the voices are working

### Requirement: Asking does not trigger a check

The answer about being ready SHALL report the result of the latest check of the voices. However often the platform
asks, ElevenLabs SHALL NOT be asked more often for it.

#### Scenario: The platform asks often

- **GIVEN** a running service that is ready
- **WHEN** the platform asks 20 times within 10 seconds whether it is ready
- **THEN** all 20 answers say that the service is ready
- **AND** ElevenLabs was asked for the voices by at most one check in these 10 seconds

### Requirement: Being alive does not depend on others

Neither the voice provider nor the remembered data SHALL affect the answer whether the service is alive: a running
service that can answer SHALL be alive.

#### Scenario: Alive without the remembered data

- **GIVEN** a running service that is alive and ready
- **WHEN** the data the product remembers can no longer be reached
- **THEN** the service answers that it is alive and that it is not ready

#### Scenario: Alive during a long outage of the voice provider

- **GIVEN** a running service, and ElevenLabs answering every request with a failure for 60 seconds
- **WHEN** the platform asks every 5 seconds during that time whether the service is alive
- **THEN** every answer says that it is alive

### Requirement: The answer names the cause

The answer about being ready SHALL say separately for the voices and for the remembered data whether each is
working. When the voices are not, it SHALL also say whether the latest check failed, no check has ended yet or the
latest result is too old.

#### Scenario: Only the voices are the cause

- **GIVEN** a running service whose remembered data can be reached
- **WHEN** ElevenLabs answers requests for the voices with the fault "Provider unavailable" and a check has failed
- **THEN** the service answers that it is ready
- **AND** the answer says that the voices are not working because the latest check failed
- **AND** it says that the remembered data is working

#### Scenario: Only the remembered data is the cause

- **GIVEN** a running service whose latest check of the voices succeeded 5 seconds ago
- **WHEN** the data the product remembers cannot be reached and the platform asks whether the service is ready
- **THEN** the answer says that the remembered data is not working and that the voices are working

### Requirement: Who may ask

Both answers SHALL be given without signing in, because the platform has no user. They SHALL contain nothing about
learners and their cards, no key or password, and no text taken from the provider's answer.

#### Scenario: Asking without signing in

- **GIVEN** a running service, and ElevenLabs refusing to list the voices with "Incorrect key provided for account 4711"
- **WHEN** someone who is not signed in asks whether the service is alive and whether it is ready
- **THEN** the service answers that it is alive and that it is ready, and says that the voices are not working
- **AND** neither answer contains "Incorrect key provided" or "4711"

### Requirement: The app keeps working without the voices

While the voices cannot be loaded, the service SHALL still handle every request, and work that does not need the
voice provider SHALL succeed.

#### Scenario: Using the app while the voices cannot be loaded

- **GIVEN** a signed-in learner with the source "Goethe A1", while ElevenLabs answers every request with a failure
- **WHEN** the learner opens the Sources page
- **THEN** the source "Goethe A1" is shown and no error notification

### Requirement: Traces of a check

A check SHALL NOT be logged as an AI call (see `ai-usage-tracking`). A check that ElevenLabs refuses for billing
reasons SHALL raise or renew the billing alert of ElevenLabs like any other refused list of voices (see
`provider-billing-alerts`), also when no learner is using the app. A check that fails for another reason SHALL NOT
raise an alert, and a check that succeeds SHALL NOT end one.

#### Scenario: Checks are not AI calls

- **GIVEN** a signed-in learner and no remembered AI calls
- **WHEN** at least two checks of the voices have succeeded
- **THEN** the product still remembers no AI call

#### Scenario: A check meets billing trouble

- **GIVEN** a signed-in learner without billing alerts, who does not have the app open
- **WHEN** ElevenLabs refuses a check with the reason "quota_exceeded" and "This request exceeds your quota of characters.", and the learner then opens the home page
- **THEN** the alert "ElevenLabs billing needs attention" is shown
- **AND** the service says that the voices are not working
- **WHEN** ElevenLabs lists the voices again, the service says that they are working and the learner reloads the page
- **THEN** the alert is still shown
- **WHEN** the learner clicks "I've resolved billing"
- **THEN** the alert is gone, and is still gone when the page is reloaded after the next successful check

#### Scenario: Resolved while the trouble lasts

- **GIVEN** a signed-in learner who sees the alert "ElevenLabs billing needs attention", while ElevenLabs still refuses every check with the reason "quota_exceeded" and "This request exceeds your quota of characters."
- **WHEN** the learner clicks "I've resolved billing", and reloads the page after the next check has been refused
- **THEN** the alert "ElevenLabs billing needs attention" is shown

#### Scenario: Other failures raise no alert

- **GIVEN** a signed-in learner without billing alerts
- **WHEN** ElevenLabs answers a check with the fault "Provider unavailable" and the learner opens the home page
- **THEN** no billing alert is shown
