# Spec Delta

## MODIFIED Requirements

### Requirement: Failed requests are reported

When any request the app makes for data fails, the app SHALL show a notification beginning with
"An error occurred." followed by the reason. Only a failed check for billing alerts SHALL show no
notification: it is reported on the page (see `provider-billing-alerts`).

#### Scenario: A failed request is reported

- **GIVEN** a signed-in learner on a page that requests data (verified with the first such page a later item adds)
- **WHEN** any request the app makes for data fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by the reason "Service unavailable"

#### Scenario: A failed check for billing alerts shows no notification

- **GIVEN** a signed-in learner on the Sources page
- **WHEN** checking the billing status begins to fail with the reason "Service unavailable" and 30 seconds pass
- **THEN** the page shows "Could not check AI billing status."
- **AND** no notification beginning with "An error occurred." is shown
