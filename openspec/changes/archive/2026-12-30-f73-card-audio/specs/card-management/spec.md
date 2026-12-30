## MODIFIED Requirements

### Requirement: Completing simple drafts

"Complete N cards" SHALL complete every selected draft, showing its progress (see `draft-completion`,
also for other card types). A simple draft SHALL become ready to study at once, with its
front, back, topic, category, learning state, repetitions and due date unchanged. Afterwards the page
SHALL report "N card(s) completed" (those actually completed), clear the selection and refresh the
table, so completed cards leave the draft view, appear in the default view and count on the JSON page.

#### Scenario: Bulk completion moves simple draft cards straight to ready state

- **GIVEN** a signed-in learner with the JSON source "CKAD Complete" (identifier ckad-complete, card type Simple, level A1) holding two draft simple cards: ckad-complete-pod with front "What is a Pod?" and back "The smallest deployable unit.", and ckad-complete-service with front "What is a Service?" and back "A stable endpoint for a set of pods."
- **WHEN** the learner opens the draft view of the Cards page of ckad-complete, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **THEN** the message "2 card(s) completed" is shown
- **AND** the source ckad-complete still holds exactly two cards, ckad-complete-pod and ckad-complete-service, both ready to study
- **AND** ckad-complete-pod still has the front "What is a Pod?" and ckad-complete-service still has the back "A stable endpoint for a set of pods."

#### Scenario: Completed cards leave the draft view and become ready

- **GIVEN** a signed-in learner who imported into the JSON source "CKAD Prep" (identifier ckad-prep), which had no cards, one simple card with id "ckad-pod", frontText "What is a Pod?", backText "The smallest deployable unit.", topic "Pods" and category "Workloads"
- **WHEN** the learner opens the draft view of the Cards page of ckad-prep, clicks the checkbox of the row ckad-pod and clicks "Complete 1 cards"
- **THEN** the message "1 card(s) completed" is shown
- **AND** the "Cards" table of the draft view has no rows and no card is selected
- **WHEN** the learner opens the Cards page of ckad-prep by its plain address
- **THEN** the "Cards" table has exactly one row, with ID "ckad-pod", Readiness "READY", State "NEW" and Reps "0"
- **AND** ckad-pod still has the front "What is a Pod?", the back "The smallest deployable unit.", the topic "Pods" and the category "Workloads"
- **WHEN** the learner opens the JSON page of ckad-prep
- **THEN** the page shows "1 cards in this source"

#### Scenario: Only the selected drafts are completed

- **GIVEN** a signed-in learner on the draft view of the Cards page of the JSON source "CKAD Prep" (identifier ckad-prep), which holds the draft simple cards ckad-pod and ckad-service
- **WHEN** the learner clicks the checkbox of the row ckad-pod and clicks "Complete 1 cards"
- **THEN** the message "1 card(s) completed" is shown
- **AND** the draft view has exactly one row, with ID "ckad-service" and Readiness "DRAFT"

#### Scenario: Drafts of several card types are completed together

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification, and the source "Goethe A1" (identifier goethe-a1, card types Simple and Speech) holding two drafts: the simple card pod with the front "What is a Pod?" and the back "The smallest deployable unit.", and the sentence card tag for "Guten Tag!" translated as "Jó napot!" (Hungarian) and "Good day!" (English)
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **THEN** the message "2 card(s) completed" is shown and the draft view has no rows
- **WHEN** the learner opens the Cards page of goethe-a1 by its plain address
- **THEN** the row pod shows the Readiness "READY" and the row tag "IN REVIEW"
