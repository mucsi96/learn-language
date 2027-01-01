# Spec Delta

## MODIFIED Requirements

### Requirement: Source and page of a created card

A created card SHALL belong to the source whose pages are shown and remember the page its word was found on: that of
the first area of the request, in the order of their numbers, that has a piece of text standing for the word. When no
area has one, it is the page of the request's first area. The page shown when the learner clicks "Create N Cards"
SHALL make no difference. For the page of a card made from a photo see `photo-grammar`.

#### Scenario: Source and page

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** abfahren-elindulni belongs to the source "Goethe A1" (goethe-a1) and is from page 9

#### Scenario: Words of several pages in one request

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, and the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has no cards and has the texts "hören" on page 1 and "das Lied" and, below it, "Er hieß Jan." on page 2
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects an area around "hören" on page 1 and another around "das Lied" and "Er hieß Jan." on page 2, clicks "Confirm selection", and "gpt-5.6-sol" finds "hören", "das Lied" and "heißen", each with one example, and translates them as "hallani", "dal" and "hívni"
- **AND** the learner enters 3 in "Page", presses Enter, clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "das Lied" is a neuter noun and the other two are verbs, and gives every translation it is asked for
- **THEN** horen-hallani is from page 1, lied-dal from page 2 and heien-hivni from page 1

### Requirement: The card type is locked while areas are confirmed

From clicking "Confirm selection" on, "Card type" SHALL be unavailable on all pages of the source, also while the words
are being found and after cards were created from them. Once the source has no confirmed area left, such as after "Cancel
selection" or a failure, it SHALL be available again, still showing the chosen type, unless sentences from a photo lock it
(see `photo-grammar`). Areas that are only remembered (see "Remembered areas on later visits") SHALL NOT lock it.

#### Scenario: Locked while the words are being found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, which takes a while to answer, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), with "Vocabulary" chosen as "Card type" and "Selected area 1" around "aber"
- **THEN** the choice "Card type" is available
- **WHEN** the learner clicks "Confirm selection"
- **THEN** the indicator "Loading regions" is shown, and "Card type" shows "Vocabulary" and is unavailable
- **WHEN** the learner clicks "Next page"
- **THEN** "Card type" shows "Vocabulary" and is unavailable on page 10 too

#### Scenario: Cancelling the selection unlocks it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), who has chosen "Vocabulary" as "Card type" and confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner selects an area around "der Absender" and clicks "Cancel selection"
- **THEN** no region "Extracted region" is shown, and "Card type" shows "Vocabulary" and is available

#### Scenario: A failure unlocks it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), with "Vocabulary" chosen as "Card type", "Selected area 1" around "aber" and no confirmed area
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification beginning with "An error occurred." is shown, and "Card type" shows "Vocabulary" and is available

#### Scenario: Still locked after creating cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar) without cards, who has chosen "Vocabulary" as "Card type" and confirmed an area in which "aber" was found, without examples, and translated as "de"
- **WHEN** the learner clicks "Create 1 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close"
- **THEN** multi-a1 holds exactly one card, the vocabulary card aber-de, and "Card type" is unavailable
- **WHEN** the learner reloads the page
- **THEN** one region "Extracted region" is shown, and "Card type" is available and shows none of the card types

### Requirement: A grammar card for every new sentence with gaps

After "Continue", one grammar card SHALL be added to the source for each new sentence, first as a draft with only the
German sentence with its gaps, the chosen grammar topic and, from a photo, its hint (see `photo-grammar`); others have no
hint. It SHALL then be completed by the rules for grammar drafts in `draft-completion`, without English translation and
pictures, and wait in review. It SHALL remember which model's answer gave its sentence and which its translation.

#### Scenario: Grammar cards are created with sentences with gaps

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, the image count 1 for GPT Image 2.6 Flare, no remembered AI calls, the grammar topic "Verbs", and the PDF source "Grammar A1" (identifier grammar-a1, level A1, card type Grammar) without cards, last visited at page 1, which has the pieces "Das ___ Paco." and, below it, "Und ___ ist Frau Wachter."
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the learner chooses "Pages" in the actions menu of "Grammar A1", selects an area around both, clicks "Confirm selection" and "gemini-3.1-pro-preview" finds "Das [ist] Paco." and "Und [das] ist Frau Wachter."
- **THEN** the button "Create 2 Cards" is shown
- **WHEN** the learner clicks "Create 2 Cards"
- **THEN** the dialog "Choose Grammar Topic" is shown
- **WHEN** the learner chooses "Verbs" as "Grammar topic", clicks "Continue", and the model translates "Das [ist] Paco." as "Ez Paco." and "Und [das] ist Frau Wachter." as "És ez Wachter asszony."
- **THEN** the dialog "Creating Cards" shows "2 / 2" and the button "Close"
- **AND** grammar-a1 holds exactly two cards, both grammar cards from page 1 that wait in review, in the new state with 0 repetitions and due at the time of the click on "Continue", give or take one minute
- **AND** one has the only sentence "Das [ist] Paco.", chosen, with the Hungarian translation "Ez Paco.", and the other the only sentence "Und [das] ist Frau Wachter.", chosen, with "És ez Wachter asszony."
- **AND** both have the grammar topic "Verbs", no English and no Swiss German translation, no hint and no picture
- **AND** both remember "gemini-3.1-pro-preview" for their sentence and for their translation

#### Scenario: Each task of a grammar card has its own model

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, "gemini-3.1-pro-preview" as that of Translation and "grok-4.6" as that of Classification, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, which has the piece "Ich ___ Mutter."
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gpt-5.6-sol" finds "Ich [bin] Mutter.", and the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic" and clicks "Continue", "gemini-3.1-pro-preview" answers "Anya vagyok." and "grok-4.6" answers that the speaker is female
- **THEN** the card remembers "gpt-5.6-sol" for its sentence and "gemini-3.1-pro-preview" for its translation, and its sentence is noted to be read aloud by a female speaker
- **AND** the product remembers exactly three AI calls: one for Extraction, one for Translation and one for Classification

#### Scenario: The daily image limit is reached

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, the daily image limit 7 and seven remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar) without cards, who has confirmed an area in which "Ich [bin] müde." was found
- **THEN** "Create 1 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "1 / 1", the card waits in review, and the product still remembers exactly seven image calls of today
