# Spec Delta

## MODIFIED Requirements

### Requirement: Sources table

When at least one source exists, the Sources page SHALL show a table named "Sources" with one row per
source and the columns "Name", "Level" (the language level, for example "A1"), "Cards", "States",
"Readiness" and "Attention", in this order, before the actions. Rows SHALL be in ascending order of
the sources' identifiers (see "Readable source identifier"). On a phone-sized screen the page SHALL
NOT scroll sideways; a table wider than the screen scrolls sideways inside itself.

#### Scenario: Sources are listed

- **GIVEN** a signed-in learner with the sources "Goethe A1" (level A1), "Goethe A2" (level A2) and "Goethe B1" (level B1)
- **WHEN** the learner opens the Sources page
- **THEN** the main heading "Sources" is shown
- **AND** the "Sources" table has a row for "Goethe A1", a row for "Goethe A2" and a row for "Goethe B1"
- **AND** the rows show the levels "A1", "A2" and "B1" respectively

#### Scenario: Sources are listed in order of their identifiers

- **GIVEN** a signed-in learner with the sources "Zahlen und Farben" (identifier zahlen-und-farben, level A1), "Alltag Deutsch" (identifier alltag-deutsch, level B2) and "Beruf" (identifier beruf, level C1), added in that order
- **WHEN** the learner opens the Sources page
- **THEN** the rows are, from top to bottom, "Alltag Deutsch", "Beruf", "Zahlen und Farben"

#### Scenario: Columns of the table

- **GIVEN** a signed-in learner with the source "Goethe A1" (level A1)
- **WHEN** the learner opens the Sources page
- **THEN** the "Sources" table shows the columns "Name", "Level", "Cards", "States", "Readiness" and "Attention", in that order
- **AND** the row "Goethe A1" ends with the button "Actions for Goethe A1"

#### Scenario: Sources table on a phone-sized screen

- **GIVEN** a signed-in learner with the source "Goethe A1" (level A1) holding eight vocabulary cards: four ready ones, one in each of the new, learning, review and relearning states, one marked as known, one waiting in review, one reviewed and one draft
- **WHEN** the learner opens the Sources page on a screen of 390 by 844 pixels
- **THEN** the page does not scroll sideways, and the heading "Sources" and the "Add Source" button are entirely visible
- **AND** every count of the row "Goethe A1" and its button "Actions for Goethe A1" can be reached, scrolling the table sideways if needed

## ADDED Requirements

### Requirement: Card count of a source

The "Cards" column SHALL show how many cards the source holds that are not drafts, whatever their
type, learning state or due date, and "0" when there are none.

#### Scenario: Displays card count for sources

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two ready vocabulary cards, test-card-1 for "lernen" (English "to learn") from page 9 and test-card-2 for "sprechen" (English "to speak") from page 10, the source "Goethe A2" holding one ready vocabulary card, test-card-3 for "hören" (English "to hear") from page 8, and the source "Goethe B1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "2" under "Cards" and "Ready 2" under "Readiness"
- **AND** the row "Goethe A2" shows "1" under "Cards" and "Ready 1" under "Readiness"
- **AND** the row "Goethe B1" shows "0" under "Cards"

#### Scenario: Displays card counts excluding drafts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding three vocabulary cards from page 9: test-card-1 for "test1" and test-card-2 for "test2", both ready to study, and the draft test-card-draft for "draft1"
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "2" under "Cards"
- **AND** "Ready 2" under "Readiness"
- **AND** "1 draft" under "Attention"

#### Scenario: Cards of every readiness except drafts are counted

- **GIVEN** a signed-in learner with the source "Goethe A1" holding five cards: hund ready to study and due in 10 days, katze waiting in review, maus reviewed, vogel marked as known and entwurf a draft
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "4" under "Cards"

### Requirement: Draft count of a source

The "Attention" column SHALL show how many drafts the source holds as "<N> draft", with the same word
for any number, for example "1 draft" and "3 draft". For a source without drafts it SHALL NOT show a
draft count.

#### Scenario: Several drafts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding only the three drafts entwurf-1, entwurf-2 and entwurf-3, and the source "Goethe A2" holding only the ready card hund
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "0" under "Cards" and "3 draft" under "Attention"
- **AND** the row "Goethe A2" shows no draft count

### Requirement: Learning state counts of a source

The "States" column SHALL show, for each learning state that at least one ready card of the source is
in, how many of its ready cards are in it, whenever they are due: a coloured count labelled "New" in
blue, "Learning" in green, "Review" in amber or "Relearning" in red, in this order. Other cards (known,
in review, reviewed or drafts) SHALL NOT be counted. States without a ready card SHALL NOT be shown.

#### Scenario: Displays card state counts only for ready cards

- **GIVEN** a signed-in learner with the source "Goethe A1" holding five vocabulary cards from page 9: test-new-1 for "neu1" and test-new-2 for "neu2", ready and in the new state, test-review-1 for "review1", ready and in the review state, test-known-new for "known1", marked as known and in the new state, and test-in-review-new for "inreview1", waiting in review and in the new state
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "Ready 3", "Known 1" and "In Review 1" under "Readiness"
- **AND** under "States" a count of 2 labelled "New" and a count of 1 labelled "Review"
- **AND** no count labelled "Learning" or "Relearning"

#### Scenario: State counts appear in the order of the learning states

- **GIVEN** a signed-in learner with the source "Goethe A1" holding ten ready cards: one relearning, two in review, three learning and four new
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows under "States", from left to right, a count of 4 labelled "New" in blue, 3 labelled "Learning" in green, 2 labelled "Review" in amber and 1 labelled "Relearning" in red

#### Scenario: Due dates and session limits make no difference

- **GIVEN** a signed-in learner with the source "Goethe A1", with a card limit of 2 and a new-card limit of 1, holding five ready cards: three in the new state due yesterday and two in the review state due in 10 days
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows under "States" a count of 3 labelled "New" and a count of 2 labelled "Review"

#### Scenario: No ready cards, no state counts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding only the card vogel, marked as known and in the review state, and the draft entwurf in the new state
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows no count under "States"

### Requirement: Readiness breakdown of a source

The "Readiness" column SHALL show how many of the source's cards have each readiness, as the label
followed by the number, in the order "Ready", "Known", "In Review", "Reviewed", for example "Ready 3".
A readiness that no card has SHALL NOT be shown, and drafts SHALL NOT appear here. The numbers add up
to the source's "Cards" count.

#### Scenario: Displays readiness breakdown for sources

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two vocabulary cards from page 9: test-ready-1 for "ready1", ready to study, and test-known-1 for "known1", marked as known
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "Ready 1" and "Known 1" under "Readiness"
- **AND** neither "In Review" nor "Reviewed" is shown in that row

#### Scenario: All four kinds of readiness in order

- **GIVEN** a signed-in learner with the source "Goethe A1" holding eleven cards: one reviewed, two waiting in review, three marked as known, four ready to study and one draft
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows under "Readiness", from left to right, "Ready 4", "Known 3", "In Review 2" and "Reviewed 1"
- **AND** "10" under "Cards"

#### Scenario: A source without cards has no breakdown

- **GIVEN** a signed-in learner with the source "Goethe B1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe B1" shows "0" under "Cards" and nothing under "States", "Readiness" and "Attention"

### Requirement: Card counts are up to date

The card counts SHALL follow every change the learner makes to a source's cards in the app, such as
importing, completing, marking as known, deleting or grading them: coming back to the Sources page
SHALL show the new counts without reloading the page.

#### Scenario: Counts follow an import

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without cards, whose row on the Sources page shows "0" under "Cards"
- **WHEN** the learner opens "Pages" from "Actions for CKAD Prep", imports one simple card with id "ckad-pod", frontText "What is a Pod?" and backText "The smallest deployable unit.", and follows "Back to sources"
- **THEN** the row "CKAD Prep" shows "0" under "Cards" and "1 draft" under "Attention"

#### Scenario: Counts follow cards marked as known

- **GIVEN** a signed-in learner with the source "Goethe A1" holding the ready cards hund and katze, both in the new state, who has seen "Ready 2" in its row on the Sources page
- **WHEN** the learner opens "Cards" from "Actions for Goethe A1", marks hund as known and goes back to the Sources page
- **THEN** the row "Goethe A1" shows "2" under "Cards", "Ready 1" and "Known 1" under "Readiness", and a count of 1 labelled "New" under "States"
