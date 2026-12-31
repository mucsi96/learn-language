## MODIFIED Requirements

### Requirement: Adding a PDF source under a taken identifier

When a PDF source is added whose identifier already belongs to another source (see "Adding a source under a taken
identifier"), its start page and format type SHALL replace that source's too, and the page and PDF shown last are
forgotten. The source's PDFs are kept and the new one is added after them, unless it has one of that file name. The
source then opens the PDF it got first; the others can be chosen in the page viewer (see `source-pages`).

#### Scenario: A JSON source becomes a PDF source

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) holding the vocabulary card lernen-tanulni
- **WHEN** the learner adds a source named "goethe a1" with the source type "PDF Document", a PDF of 29 pages, the start page 9, the card type "Vocabulary", the format type "Flowing text" and the level "A1 - Beginner"
- **THEN** the Sources page lists exactly one source with the identifier goethe-a1, which still holds the card lernen-tanulni
- **AND** "Pages" in its actions menu opens the page viewer at page 9

#### Scenario: A PDF source is added again

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9) with the PDF "A.pdf", whose page 2 has the text "Buch A", last visited at page 11
- **WHEN** the learner adds a PDF source named "Goethe A1" with the file "B.pdf", whose page 2 has the text "Buch B", and the start page 2
- **THEN** "Pages" in the actions menu of "Goethe A1" opens page 2, showing "Buch A"
- **AND** the choice "Document" shows "A.pdf" and offers exactly "A.pdf" and "B.pdf", in this order

#### Scenario: Adding again forgets the PDF shown last

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with the PDFs "A.pdf", whose page 2 has the text "Buch A", and "B.pdf", in this order, last visited at page 5 of "B.pdf"
- **WHEN** the learner adds a PDF source named "Goethe A1" with the same file "B.pdf" and the start page 2
- **THEN** "Pages" in the actions menu of "Goethe A1" opens page 2, showing "Buch A"
- **AND** the choice "Document" offers exactly "A.pdf" and "B.pdf", in this order
