## MODIFIED Requirements

### Requirement: Completing looked-up words

The drafts of looked-up words SHALL be completed from the Cards page like every vocabulary draft (see
`draft-completion`): the translation, the forms and the German example from the lookup stay, and what is missing
is filled in.

#### Scenario: Two looked-up words are completed

- **GIVEN** a signed-in learner without sources and without image counts, the dictionary token "Test Token", and "gemini-3.1-pro-preview" as the only enabled and primary model of Translation and of Classification
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the e-reader looks up "Hund" from "Der Hund läuft schnell." in the book "Test Buch" by "Test Author", into Hungarian, and the model answers for "der Hund" with "kutya", "Der Hund rennt im Park." and "A kutya a parkban szalad." with the form "die Hunde"
- **AND** the learner opens the draft view of the Cards page of test-buch
- **THEN** the header checkbox reads "Select all 1 cards"
- **WHEN** the e-reader looks up "Katze" from "Die Katze schläft gern." in the same book, into Hungarian, and the model answers for "die Katze" with "macska", "Die Katze liegt im Bett." and "A macska az ágyban fekszik." with the form "die Katzen"
- **AND** the learner reloads the draft view, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **AND** the model answers that both words are nouns, "der Hund" masculine and "die Katze" feminine, and gives every translation it is asked for
- **THEN** the message "2 card(s) completed" is shown
- **AND** test-buch holds exactly two cards, hund-kutya and katze-macska, both waiting in review
- **AND** hund-kutya has the Hungarian translation "kutya", the form "die Hunde" and the example "Der Hund rennt im Park.", and katze-macska has "macska", "die Katzen" and "Die Katze liegt im Bett."
- **AND** both have an English and a Swiss German translation, and their examples all three translations
