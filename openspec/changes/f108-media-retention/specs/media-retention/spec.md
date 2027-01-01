## MODIFIED Requirements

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

## ADDED Requirements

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
