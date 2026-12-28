# source-management Delta

## ADDED Requirements

### Requirement: Reasons a source needs attention

The "Attention" column SHALL show, for each of these reasons that applies to at least one card of the
source, the number of cards and the reason, in this order: "<N> flagged" (flagged cards of any
readiness), "<N> draft" (see "Draft count of a source"), "<N> suggested known" (see "Cards suggested
as known" in `card-management`) and "<N> unhealthy" (see `card-health`). The words are the same for
any number. A card SHALL be counted under every reason that applies to it.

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

### Requirement: Attention counts link to the cards

Every count under "Attention" SHALL be a link, which can also be opened in a new tab, to the view of
the source's Cards page that lists the counted cards: the flagged, draft, suggested known or
unhealthy view (see "Views of the Cards page" in `card-management`). For assistive technology it
SHALL be named "<source name>: <N> <reason> cards", for example "Goethe A1: 2 flagged cards".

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

### Requirement: All clear

A source to which no reason for attention applies SHALL show "All clear" under "Attention", as plain
text and not as a link. A source that shows any attention count SHALL NOT show it.

#### Scenario: Shows all clear when a source needs no attention

- **GIVEN** a signed-in learner with the source "Goethe A1" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" shows "All clear" under "Attention"

#### Scenario: Cards that need nothing leave a source all clear

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (card type Simple) holding three simple cards, none flagged: ckad-pod, ready, complete and in the new state; ckad-node, complete, marked as known and in the review state with a stability of 50 days, 8 repetitions and 0 lapses; and ckad-volume, waiting in review and without a back
- **WHEN** the learner opens the Sources page
- **THEN** the row "CKAD Prep" shows "3" under "Cards" and "All clear" under "Attention"

### Requirement: Attention follows the cards

What a source shows under "Attention" SHALL follow every change the learner makes to its cards in the
app, including removing a flag and editing a card's content: coming back to the Sources page SHALL
show the new counts, or "All clear", without reloading the page.

#### Scenario: Removing the last flag makes a source all clear

- **GIVEN** a signed-in learner with the source "Goethe A1" holding only the ready vocabulary card hund-kutya in the new state, for the masculine noun "Hund" translated as "kutya" (Hungarian), "dog" (English) and "Hund" (Swiss German), flagged
- **WHEN** the learner opens the Sources page, clicks "1 flagged" in the row "Goethe A1", clicks the row hund-kutya, clicks "Remove flag" and sees "Flag removed successfully"
- **AND** goes back to the Sources page
- **THEN** the row "Goethe A1" shows "All clear" under "Attention"

#### Scenario: Repairing a card lowers the unhealthy count

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two ready vocabulary cards in the new state, haus-luecke for the noun "Haus" translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), and baum-luecke for the noun "Baum" translated as "fa" (Hungarian), "tree" (English) and "Baum" (Swiss German), both without a gender
- **WHEN** the learner opens the Sources page, clicks "2 unhealthy" in the row "Goethe A1", clicks the row haus-luecke, chooses "Neuter" as the gender, clicks "Update" and sees "Card updated successfully"
- **AND** goes back to the Sources page
- **THEN** the row "Goethe A1" shows "1 unhealthy" under "Attention"

#### Scenario: Marking the suggested cards as known makes a source all clear

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (card type Simple) holding two complete ready simple cards, ckad-pod and ckad-node, both in the review state with a stability of 50 days, 8 repetitions and 0 lapses
- **WHEN** the learner opens the Sources page, clicks "2 suggested known" in the row "CKAD Prep", clicks the header checkbox "Select all 2 cards" and clicks "Mark 2 as known"
- **AND** goes back to the Sources page
- **THEN** the row "CKAD Prep" shows "Known 2" under "Readiness" and "All clear" under "Attention"

### Requirement: Needs attention only switch

When the learner has at least one source, the Sources page SHALL offer, next to "Add Source", a switch
"Needs attention only". It SHALL be off each time the page is opened or reloaded, and all sources are
listed then. While it is on, the table SHALL list only the sources that show an attention count, in
the usual order. Without any source the switch SHALL NOT be shown.

#### Scenario: Needs attention only filter hides clear sources

- **GIVEN** a signed-in learner with the source "Goethe A1" holding the ready vocabulary card attention-only-card from page 9, for the noun "Hund" translated as "dog" (English), flagged, and the source "Goethe A2" without cards
- **WHEN** the learner opens the Sources page
- **THEN** the switch "Needs attention only" is off and the rows "Goethe A1" and "Goethe A2" are shown
- **WHEN** the learner turns on "Needs attention only"
- **THEN** the row "Goethe A1" is shown and the row "Goethe A2" is not
- **WHEN** the learner turns "Needs attention only" off again
- **THEN** the rows "Goethe A1" and "Goethe A2" are shown

#### Scenario: Any reason keeps a source listed

- **GIVEN** a signed-in learner with five JSON sources (card type Simple), each holding one simple card: "Quelle A" a complete flagged ready card in the new state, "Quelle B" a complete draft, "Quelle C" a complete ready card in the review state with a stability of 50 days, 8 repetitions and 0 lapses, "Quelle D" a ready card in the new state without a back, and "Quelle E" a complete ready card in the new state, not flagged
- **WHEN** the learner opens the Sources page and turns on "Needs attention only"
- **THEN** the rows are, from top to bottom, "Quelle A", "Quelle B", "Quelle C", "Quelle D"

#### Scenario: The switch starts off again

- **GIVEN** a signed-in learner on the Sources page with "Needs attention only" turned on, with the source "Goethe A1" holding a flagged card and the source "Goethe A2" without cards
- **WHEN** the learner reloads the page
- **THEN** "Needs attention only" is off and the rows "Goethe A1" and "Goethe A2" are shown
- **WHEN** the learner turns it on, clicks "1 flagged" in the row "Goethe A1" and goes back to the Sources page
- **THEN** "Needs attention only" is off and the rows "Goethe A1" and "Goethe A2" are shown

#### Scenario: No switch without sources

- **GIVEN** a signed-in learner without any source
- **WHEN** the learner opens the Sources page
- **THEN** the heading "No sources yet" is shown and no "Needs attention only" switch

#### Scenario: The switch on a phone-sized screen

- **GIVEN** a signed-in learner with the source "Goethe A1" holding a flagged card
- **WHEN** the learner opens the Sources page on a screen of 390 by 844 pixels
- **THEN** the page does not scroll sideways, and the switch "Needs attention only" and the "Add Source" button are entirely visible

### Requirement: No sources need attention

While "Needs attention only" is on and every source is all clear, the Sources page SHALL show the text
"No sources need attention." instead of the "Sources" table. The switch and the "Add Source" button
SHALL stay, and "No sources yet" SHALL NOT be shown.

#### Scenario: Needs attention only filter shows a message when nothing matches

- **GIVEN** a signed-in learner with the source "Goethe A1" without cards and no other source
- **WHEN** the learner opens the Sources page
- **THEN** the row "Goethe A1" is shown
- **WHEN** the learner turns on "Needs attention only"
- **THEN** the text "No sources need attention." is shown
- **AND** neither the row "Goethe A1", the "Sources" table nor the heading "No sources yet" is shown
- **AND** the switch "Needs attention only" and the "Add Source" button are still shown
- **WHEN** the learner turns "Needs attention only" off again
- **THEN** the row "Goethe A1" is shown and the text "No sources need attention." is not

#### Scenario: A source added while the switch is on stays hidden until it needs attention

- **GIVEN** a signed-in learner on the Sources page with "Needs attention only" turned on, with the source "Goethe A1" without cards and no other source
- **WHEN** the learner adds a JSON source named "CKAD Prep" with the card type "Simple" and the level "A1"
- **THEN** the "Add New Source" dialog closes and the text "No sources need attention." is still shown
- **WHEN** the learner turns "Needs attention only" off
- **THEN** the rows "CKAD Prep" and "Goethe A1" are shown

#### Scenario: Deleting the last source that needs attention

- **GIVEN** a signed-in learner on the Sources page with "Needs attention only" turned on, with the source "Goethe A1" without cards and the source "Goethe B1" holding only a draft that has never been graded
- **WHEN** the learner clicks "Actions for Goethe B1", chooses "Delete" and then "Yes"
- **THEN** the row "Goethe B1" is no longer shown
- **AND** the text "No sources need attention." is shown

## MODIFIED Requirements

### Requirement: Sources table

When at least one source exists, the Sources page SHALL show a table named "Sources", one row per
source unless "Needs attention only" is on, with the columns "Name", "Level" (for example "A1"),
"Cards", "States", "Readiness" and "Attention", in this order, before the actions. Rows SHALL be in
ascending order of the sources' identifiers (see "Readable source identifier"). On a phone-sized
screen the page SHALL NOT scroll sideways; a table wider than the screen scrolls inside itself.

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
- **THEN** the row "Goethe B1" shows "0" under "Cards" and nothing under "States" and "Readiness"
