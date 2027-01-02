# source-management Specification Delta

## MODIFIED Requirements

### Requirement: Reasons a source needs attention

The "Attention" column SHALL show, for each reason that applies, the number and the reason, in this order: "<N> to
triage" (see "Words to triage on the Sources page" in `word-triage`), then for the source's cards "<N> flagged" (of any
readiness), "<N> draft" (see "Draft count of a source"), "<N> suggested known" (see "Cards suggested as known" in
`card-management`) and "<N> unhealthy" (see `card-health`). The words are the same for any number. A card SHALL count
under every reason that applies.

#### Scenario: Displays flagged and unhealthy card counts

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two ready vocabulary cards from page 9, both flagged: test-flagged-1 for the noun "flagged1" translated as "flagged1" (English) and test-flagged-2 for the noun "flagged2" translated as "flagged2" (English), both without a gender and without a Hungarian or Swiss German translation
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "2 flagged" and then "2 unhealthy" under "Attention"
- **AND** neither a draft count, a suggested known count nor "All clear" is shown in that row

#### Scenario: All four reasons in order, with cards counted more than once

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (card type Simple) holding four simple cards: ckad-a, a complete draft, flagged; ckad-b, a complete draft, not flagged; ckad-c, ready to study, flagged, without a back, in the review state with a stability of 50 days, 8 repetitions and 0 lapses; and ckad-d, ready to study, complete, not flagged and in the new state
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" shows under "Attention", from left to right, "2 flagged", "2 draft", "1 suggested known" and "1 unhealthy"

#### Scenario: Only the source's own cards are counted

- **GIVEN** a signed-in learner with the JSON sources "CKAD Prep" and "Docker Basics" (both card type Simple), "CKAD Prep" holding one complete ready simple card in the new state, flagged, and "Docker Basics" holding one ready simple card in the new state, not flagged and without a back
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" shows only "1 flagged" under "Attention"
- **AND** the row "Docker Basics" shows only "1 unhealthy" under "Attention"

#### Scenario: Words to triage come first

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which "sehen" and "denken" wait, holding one complete draft vocabulary card, haus-haz, flagged, and the source "Goethe A1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Word Triage A1" shows under "Attention", from left to right, "2 to triage", "1 flagged" and "1 draft"
- **AND** the row "Goethe A1" shows "All clear"
- **WHEN** the learner turns on "Needs attention only"
- **THEN** the row "Word Triage A1" is shown and the row "Goethe A1" is not

#### Scenario: Words to triage alone need attention

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "sehen" waits
- **WHEN** the learner opens the Sources page and turns on "Needs attention only"
- **THEN** the row "Word Triage A1" is shown with "1 to triage" under "Attention", and not "All clear"

### Requirement: Attention counts link to the cards

Every count of cards under "Attention" SHALL be a link, which can also be opened in a new tab, to the view of the
source's Cards page that lists the counted cards: the flagged, draft, suggested known or unhealthy view (see "Views of
the Cards page" in `card-management`). For assistive technology it SHALL be named "<source name>: <N> <reason> cards",
for example "Goethe A1: 2 flagged cards". For words to triage see "Words to triage on the Sources page" in
`word-triage`.

#### Scenario: Attention badge links to prefiltered cards page

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card flagged-link-card from page 9, for the noun "Hund" translated as "dog" (English), flagged
- **WHEN** the learner opens the Sources page and clicks "1 flagged" in the row "Goethe A1"
- **THEN** the Cards page of goethe-a1 is shown, with the address of its flagged view
- **AND** the "Cards" table has exactly one row, with ID "flagged-link-card"

#### Scenario: Every count opens its own view

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding four simple cards: ckad-flag, ready, complete, flagged and in the new state; ckad-draft, a complete draft; ckad-known, ready, complete and in the review state with a stability of 50 days, 8 repetitions and 0 lapses; and ckad-gap, ready, in the new state and without a back
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" has the links "CKAD Prep: 1 flagged cards", "CKAD Prep: 1 draft cards", "CKAD Prep: 1 suggested known cards" and "CKAD Prep: 1 unhealthy cards"
- **WHEN** the learner follows each of them from the Sources page
- **THEN** the first opens the flagged view of ckad-prep with only the row ckad-flag, the second the draft view with only the row ckad-draft, the third the suggested known view with only the row ckad-known, and the fourth the unhealthy view with only the row ckad-gap
