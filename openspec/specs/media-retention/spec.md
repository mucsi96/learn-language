# media-retention Specification

## Purpose

Which audio and pictures the product keeps and which it removes for good: what no card refers to, pictures of reviewed and ready cards that are not favourites, and all pictures of known cards, each time the service starts.

## Requirements

### Requirement: Unused media is removed when the service starts

Each time the service starts, it SHALL by itself remove the audio, pictures and documents that the other requirements
here call unused, for good and without anyone asking for it. It SHALL NOT remove them for these reasons at any other
time: until the next start, a card keeps the pictures it has, whatever becomes of its readiness or favourite marks.
Documents are the uploaded PDFs and page images of sources; a page image is not one of the pictures meant here.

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

#### Scenario: The PDF of a deleted source stays until the next start

- **GIVEN** a signed-in learner with two PDF sources without cards: "Goethe A1" (identifier goethe-a1) with the PDF "A1_SD1_Wortliste_02.pdf" and "Goethe B1" (identifier goethe-b1) with the PDF "Goethe-Zertifikat_B1_Wortliste.pdf"
- **WHEN** the learner deletes "Goethe B1" on the Sources page, confirming with "Yes"
- **THEN** the product still keeps "Goethe-Zertifikat_B1_Wortliste.pdf"
- **WHEN** the service starts again
- **THEN** "Goethe-Zertifikat_B1_Wortliste.pdf" no longer exists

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

### Requirement: Documents without a source

When the service starts, uploaded PDFs and page images that belong to no source SHALL be removed, such as the PDF of a
deleted source and one uploaded for a source that could not be added. Whether the file is readable SHALL NOT matter.

#### Scenario: A document no source has is removed

- **GIVEN** three PDF sources: "Goethe A1" with the PDF "A1_SD1_Wortliste_02.pdf", "Goethe A2" with "Goethe-Zertifikat_A2_Wortliste.pdf" and "Goethe B1" with "Goethe-Zertifikat_B1_Wortliste.pdf"
- **AND** the product also keeps the uploaded file "orphan-document.pdf", which belongs to no source and is not a readable PDF
- **WHEN** the service starts
- **THEN** "A1_SD1_Wortliste_02.pdf", "Goethe-Zertifikat_A2_Wortliste.pdf" and "Goethe-Zertifikat_B1_Wortliste.pdf" still exist
- **AND** "orphan-document.pdf" no longer exists

#### Scenario: All PDFs of a deleted source are removed

- **GIVEN** a signed-in learner with two PDF sources without cards: "Goethe A1" (identifier goethe-a1) with the PDF "A1_SD1_Wortliste_02.pdf", whose page 9 has the text "die Abfahrt", and "Kursbuch" (identifier kursbuch) with the PDFs "Teil 1.pdf" and "Teil 2.pdf"
- **WHEN** the learner deletes "Kursbuch" on the Sources page, confirming with "Yes", and the service starts again
- **THEN** neither "Teil 1.pdf" nor "Teil 2.pdf" exists any more
- **WHEN** the learner opens page 9 of goethe-a1
- **THEN** the text "die Abfahrt" is shown

#### Scenario: A PDF whose source could not be added is removed

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with the PDF "A1_SD1_Wortliste_02.pdf", who filled in the "Add Source" dialog with the name "Test Source", the source type "PDF Document", the file "test-file.pdf", the card type "Speech" and the level "A1 - Beginner"
- **WHEN** the learner clicks "Create", "test-file.pdf" is uploaded but adding the source then fails, and the service starts again
- **THEN** "test-file.pdf" no longer exists, and "A1_SD1_Wortliste_02.pdf" still does

#### Scenario: No page image of a deleted source is left

- **GIVEN** a signed-in learner with two image collections without cards: "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png" (page 1) and "Lesetext" (identifier lesetext) with the page image "text.png" (page 1)
- **WHEN** the learner deletes "Arbeitsblatt" on the Sources page, confirming with "Yes", and the service starts again
- **THEN** the page image "eins.png" no longer exists
- **WHEN** the learner opens page 1 of lesetext
- **THEN** the picture "text.png" is shown

### Requirement: Documents of existing sources

When the service starts, every document that belongs to a source SHALL be kept: each of its PDFs, not only the one shown
last, and each of its page images, readable or not, and also when the source has become one of another type. A PDF that
several sources have SHALL be kept as long as one of them exists. The last visited page and the remembered areas SHALL
stay as they were.

#### Scenario: A source keeps all its PDFs and what is remembered about them

- **GIVEN** a signed-in learner with the PDF source "Kursbuch" (identifier kursbuch, card type Vocabulary) with the PDFs "Teil 1.pdf", whose page 1 has the text "Teil 1, Seite 1", and "Teil 2.pdf", whose page 2 has the text "Teil 2, Seite 2", last visited at page 2 of "Teil 2.pdf", with one remembered area on that page
- **WHEN** the service starts again and the learner chooses "Pages" in the actions menu of "Kursbuch"
- **THEN** the text "Teil 2, Seite 2" and one region "Extracted region" are shown, and "Document" shows "Teil 2.pdf"
- **WHEN** the learner chooses "Teil 1.pdf" as "Document"
- **THEN** the text "Teil 1, Seite 1" is shown

#### Scenario: A PDF shared with a deleted source is kept

- **GIVEN** a signed-in learner with two PDF sources without cards, "Goethe A1" (identifier goethe-a1) and "Goethe A1 neu" (identifier goethe-a1-neu), each with the only PDF "Wortliste.pdf", whose page 1 has the text "Ausgabe 2026"
- **WHEN** the learner deletes "Goethe A1" on the Sources page, confirming with "Yes", the service starts again, and the learner opens page 1 of goethe-a1-neu
- **THEN** the text "Ausgabe 2026" is shown

#### Scenario: Page images of a source that became another type are kept

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png" (page 1)
- **WHEN** the learner adds a JSON source named "Arbeitsblatt" with the card type "Speech" and the level "A1 - Beginner", which takes the place of the image collection, and the service starts again
- **AND** the learner then adds a source named "Arbeitsblatt" with the source type "Image Collection", the card type "Speech" and the level "A1 - Beginner" and chooses "Pages" in its actions menu
- **THEN** page 1 shows the picture "eins.png"

#### Scenario: An unreadable PDF of a source is kept

- **GIVEN** the PDF source "Test Source" (identifier test-source) with the only PDF "test-file.pdf", which holds only the text "PDF content" and is not a readable PDF
- **WHEN** the service starts
- **THEN** "test-file.pdf" still exists and belongs to test-source

### Requirement: No document is deleted when no source has one

When no source has any document, neither a PDF nor a page image, as the service starts, it SHALL delete no document, so
that a start with missing sources does not destroy the uploads. As soon as it starts with at least one document that
belongs to a source, unused documents SHALL be removed as usual.

#### Scenario: Starting while no source has a document

- **GIVEN** a signed-in learner with only the JSON source "CKAD Prep" (identifier ckad-prep), and the uploaded file "orphan-document.pdf", which belongs to no source
- **WHEN** the service starts
- **THEN** "orphan-document.pdf" still exists
- **WHEN** the learner adds a PDF source named "Goethe A1" with the file "A1_SD1_Wortliste_02.pdf", the card type "Speech" and the level "A1 - Beginner", and the service starts again
- **THEN** "orphan-document.pdf" no longer exists, and "A1_SD1_Wortliste_02.pdf" still does

#### Scenario: The only source with a PDF was deleted

- **GIVEN** a signed-in learner with only the PDF source "Goethe A1" (identifier goethe-a1) with the PDF "A1_SD1_Wortliste_02.pdf", without cards
- **WHEN** the learner deletes "Goethe A1" on the Sources page, confirming with "Yes", and the service starts again
- **THEN** "A1_SD1_Wortliste_02.pdf" still exists

#### Scenario: A page image counts as a document

- **GIVEN** only the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page image "eins.png" (page 1), and the uploaded file "orphan-document.pdf", which belongs to no source
- **WHEN** the service starts
- **THEN** "orphan-document.pdf" no longer exists, and page 1 of arbeitsblatt still has "eins.png"

### Requirement: Cards and documents are judged separately

Missing cards SHALL NOT keep unused documents from being removed, and missing documents SHALL NOT keep unused audio and
pictures from being removed.

#### Scenario: Unused documents are removed without any cards

- **GIVEN** the PDF source "Goethe A1" (identifier goethe-a1) with the PDF "A1_SD1_Wortliste_02.pdf", no cards in any source, a yellow picture that no card has, and the uploaded file "orphan-document.pdf", which belongs to no source
- **WHEN** the service starts
- **THEN** "orphan-document.pdf" no longer exists
- **AND** "A1_SD1_Wortliste_02.pdf" and the yellow picture still exist

#### Scenario: Unused pictures are removed without any documents

- **GIVEN** only the JSON source "Goethe A1" (identifier goethe-a1) holding the vocabulary card baum for "Baum" without pictures, a yellow picture that no card has, and the uploaded file "orphan-document.pdf", which belongs to no source
- **WHEN** the service starts
- **THEN** the yellow picture no longer exists
- **AND** "orphan-document.pdf" still exists
