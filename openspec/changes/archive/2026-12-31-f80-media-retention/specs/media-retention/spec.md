# media-retention Specification

## Purpose

Which audio and pictures the product keeps and which it removes for good: what no card refers to, pictures of reviewed and ready cards that are not favourites, and all pictures of known cards, each time the service starts.

## ADDED Requirements

### Requirement: Unused media is removed when the service starts

Each time the service starts, it SHALL by itself remove the audio and pictures that the requirements below call
unused, for good and without anyone asking for it. It SHALL NOT remove them for these reasons at any other time:
until the next start, a card keeps the pictures it has, whatever becomes of its readiness or favourite marks.

#### Scenario: Pictures stay until the next start

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card tisch for "Tisch", whose chosen example "Der Tisch ist rund." has a yellow picture marked as favourite and a red one that is not
- **WHEN** the learner marks tisch as known on the Cards page of goethe-a1 and opens its Edit Card page
- **THEN** the yellow and the red picture are shown
- **WHEN** the service starts again and the learner reloads the page
- **THEN** no picture is shown

#### Scenario: A known card moved back to draft in time keeps its pictures

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card tisch for "Tisch", marked as known since the service last started, whose chosen example "Der Tisch ist rund." has a yellow picture marked as favourite and a red one that is not
- **WHEN** the learner moves tisch back to draft on the Cards page of goethe-a1, confirming with "Yes", and the service then starts again
- **THEN** tisch still has the yellow picture, as a favourite, and the red one

### Requirement: Audio without a card

When the service starts, audio that belongs to no card SHALL be removed. All audio of an existing card SHALL be kept,
whatever the card's kind and readiness, and whether or not it is the audio chosen for its text.

#### Scenario: Audio of a deleted card is removed

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two vocabulary cards with audio made with the model Eleven v3: haus for the noun "Haus" (Hungarian "ház", English "house"), with "Haus" in German, and hund for "Hund", with "Hund" in German
- **WHEN** the learner deletes hund on the Cards page of goethe-a1, confirming with "Yes", and the service starts again
- **THEN** haus still has its audio for "Haus", which can be played
- **AND** the audio for "Hund" no longer exists

#### Scenario: Cards keep all their audio

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) holding four vocabulary cards: haus for "Haus", ready, with two audios for "Haus", the chosen one by Multilingual Voice and one by Test Voice DE that is not chosen; and, each with one audio for its word, maus for "Maus", reviewed, vogel for "Vogel", marked as known, and katze for "Katze", a draft
- **WHEN** the service starts
- **THEN** haus still has both audios, the one by Multilingual Voice being the chosen one, and maus, vogel and katze still have theirs

### Requirement: Pictures without a card

When the service starts, pictures that no example of any card has SHALL be removed, such as those of deleted cards
and those made but never saved with a card. A picture that a card has SHALL be removed only as "Pictures of reviewed
and ready cards" and "Pictures of known cards" say.

#### Scenario: A picture no card has is removed

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card baum for the noun "Baum" (Hungarian "fa", English "tree"), whose chosen example "Der Baum ist groß." (Hungarian "A fa nagy.", English "The tree is big.") has a yellow picture marked as favourite
- **AND** the product also keeps another yellow picture that no card has
- **WHEN** the service starts
- **THEN** baum still has its yellow picture, which can be seen
- **AND** the other picture no longer exists

#### Scenario: Pictures of a deleted card are removed

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards, each with a picture of its chosen example marked as favourite: baum for "Baum" with a yellow one and schule for "Schule" with a red one
- **WHEN** the learner deletes schule on the Cards page of goethe-a1, confirming with "Yes", and the service starts again
- **THEN** baum still has its yellow picture, and the red picture no longer exists

#### Scenario: A picture that was never saved is removed

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gemini-3.1-pro-preview" as the primary model of Image Description, and only the vocabulary card buch for "Buch" waiting in review, whose chosen example "Das Buch ist interessant." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page, clicks "Add example image", leaves the page once the new picture is shown, without saving, and the service starts again
- **THEN** buch still has its yellow picture and no other
- **AND** the new picture no longer exists

### Requirement: Pictures of reviewed and ready cards

When the service starts, every reviewed card and every ready card SHALL keep only the pictures marked as favourite, in
the order they had. This applies to all its examples, chosen or not, and to every kind of card with pictures. The
other pictures SHALL be taken off the card and removed. An example without a favourite SHALL be left without pictures.

#### Scenario: A reviewed card keeps only its favourite

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) holding the reviewed vocabulary card schule for the noun "Schule" (Hungarian "iskola", English "school"), whose chosen example "Die Schule ist groß." (Hungarian "Az iskola nagy.", English "The school is big.") has a yellow picture marked as favourite and a red one that is not
- **WHEN** the service starts
- **THEN** schule has exactly one picture, the yellow one, still a favourite
- **AND** the red picture no longer exists

#### Scenario: A ready card is treated alike, in all its examples

- **GIVEN** a signed-in learner with the ready vocabulary card abfahren-elindulni for "abfahren" with three examples: the chosen "Wir fahren um zwölf Uhr ab." with a red picture that is not a favourite, followed by a yellow and a green one that are; "Wann fährt der Zug ab?" with a yellow picture marked as favourite and a red one that is not; and "Der Bus fährt ab." with only a red picture, not a favourite
- **WHEN** the service starts and the learner opens the Edit Card page of abfahren-elindulni
- **THEN** the first example has the yellow and the green picture, in this order, the second has its yellow one, all three marked as favourite, and the third has none
- **AND** none of the three red pictures exists any more

#### Scenario: A ready sentence card

- **GIVEN** the source "Speech A1" (identifier speech-a1) holding the ready sentence card wetter-heute for "Das Wetter ist heute sehr schön.", with a green picture marked as favourite and a yellow one that is not
- **WHEN** the service starts
- **THEN** wetter-heute has exactly one picture, the green one, still a favourite, and the yellow picture no longer exists

### Requirement: Pictures of known cards

When the service starts, every known card SHALL lose all pictures of all its examples, favourites included, and they
SHALL be removed.

#### Scenario: A known card loses its favourites too

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card tisch for the noun "Tisch" (Hungarian "asztal", English "table"), marked as known, whose chosen example "Der Tisch ist rund." (Hungarian "Az asztal kerek.", English "The table is round.") has a yellow picture marked as favourite and a red one that is not
- **WHEN** the service starts
- **THEN** tisch has no pictures
- **AND** neither the yellow nor the red picture exists any more

### Requirement: Pictures of cards in review and drafts

Cards that wait in review and drafts SHALL keep all their pictures, marked as favourite or not, when the service starts.

#### Scenario: A card in review keeps every picture

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card buch for the noun "Buch" (Hungarian "könyv", English "book"), waiting in review, whose chosen example "Das Buch ist interessant." (Hungarian "A könyv érdekes.", English "The book is interesting.") has a yellow picture marked as favourite and a red one that is not
- **WHEN** the service starts
- **THEN** buch still has both pictures, which can be seen, the yellow one as a favourite and the red one not

#### Scenario: A draft keeps every picture

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) holding the draft vocabulary card lampe for "Lampe", whose chosen example "Die Lampe ist hell." has a yellow picture marked as favourite and a red one that is not
- **WHEN** the service starts
- **THEN** lampe still has both pictures, the yellow one as a favourite and the red one not

### Requirement: Nothing is deleted without any cards

When the product holds no card of any source as the service starts, it SHALL delete no audio and no pictures, so that a
start with missing cards does not destroy their media. As soon as it starts with at least one card, unused media SHALL
be removed as usual.

#### Scenario: Starting without cards

- **GIVEN** the source "Goethe A1" (identifier goethe-a1) without cards, no other source, and a yellow picture that no card has
- **WHEN** the service starts
- **THEN** the yellow picture still exists
- **WHEN** goethe-a1 then gets the vocabulary card baum for "Baum" without pictures, and the service starts again
- **THEN** the yellow picture no longer exists

### Requirement: What removing media keeps

Removing pictures from a card SHALL change nothing else about it: its texts, examples and chosen example, audio,
readiness, flag, learning state, schedule and remembered gradings stay as they were. The AI calls that made removed
audio or pictures SHALL stay in the usage log (see `ai-usage-tracking`) and still count for the daily limits.

#### Scenario: A studied card changes only in its pictures

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card schule for "Schule" (Hungarian "iskola"), flagged, in the review state with a stability of 12.4 days, 5 repetitions and 1 lapse, due in 3 days, graded Good yesterday and Good today, with audio for "Schule", whose second example "Die Schule ist groß." is the chosen one and has a yellow picture marked as favourite and a red one that is not
- **WHEN** the service starts and the learner opens the Cards page of goethe-a1
- **THEN** the row schule shows the Readiness "READY", the State "REVIEW", the Stability "12d", the Reps "5", the Lapses "1", the Streak "2", the Last review "Today" and the Score "100%"
- **AND** schule is still flagged and due in 3 days, and still has the translation "iskola", its audio for "Schule" and both examples, "Die Schule ist groß." being the chosen one with only the yellow picture

#### Scenario: Removed pictures still count for the daily limit

- **GIVEN** a signed-in learner with the daily image limit 2, two remembered image calls of today, which made the yellow and the red picture of the chosen example "Die Schule ist groß." of the reviewed vocabulary card schule, only the yellow one being a favourite
- **WHEN** the service starts
- **THEN** the red picture no longer exists
- **AND** the product still remembers exactly two image calls of today
