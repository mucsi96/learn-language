# Spec Delta

## MODIFIED Requirements

### Requirement: Sources that offer selecting

Selecting SHALL be offered only for PDF sources whose card types include Vocabulary, Speech or Grammar, alone or among
others. On the pages of other sources, image collections included (see `image-sources`), dragging SHALL select nothing,
and no choice "Card type" SHALL be shown.

#### Scenario: A source for sentences

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is available

#### Scenario: A source for grammar

- **GIVEN** a signed-in learner on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is available

#### Scenario: A source for simple cards

- **GIVEN** a signed-in learner on page 1 of the PDF source "Fragen" (identifier fragen, card type Simple), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown

#### Scenario: Several card types with Vocabulary

- **GIVEN** a signed-in learner on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), which has the texts "aber" and, further down on the right, "Vor der Abfahrt rufe ich an."
- **WHEN** the learner, without having chosen a card type, drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** the region "Selected area 1" is shown around both texts

#### Scenario: Several card types without Vocabulary

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card types Speech and Grammar), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is unavailable
- **WHEN** the learner chooses "Speech" as "Card type"
- **THEN** "Confirm selection" is available

#### Scenario: Several card types without Vocabulary and Speech

- **GIVEN** a signed-in learner on page 1 of the PDF source "Grammatik" (identifier grammatik, card types Grammar and Simple), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is unavailable
- **WHEN** the learner chooses "Grammar" as "Card type"
- **THEN** "Confirm selection" is available

#### Scenario: An image collection

- **GIVEN** a signed-in learner on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Grammar) with the page image "eins.png"
- **THEN** no choice "Card type" is shown
- **WHEN** the learner drags from the middle of the picture 200 pixels to the right and 100 pixels down
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown
