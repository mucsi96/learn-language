# source-pages Specification

## Purpose

Reading the pages of a learning source: opening a PDF source's page viewer, what it shows of a page, turning pages or going to a page by its number, reaching the source's cards, and remembering the last visited page.

## Requirements

### Requirement: Opening the pages of a PDF source

"Pages" in the actions menu of a PDF source SHALL open its page viewer at the last visited page or, when no page has
been visited yet, at the source's start page. Every page SHALL have its own address, naming the source's identifier
and the page number, that can be opened directly and survives a reload.

#### Scenario: Pages action navigates to the page viewer

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9) with a PDF of 29 pages, last visited at page 9
- **WHEN** the learner clicks "Actions for Goethe A1" on the Sources page and chooses "Pages"
- **THEN** the page viewer is shown, with its address naming the source goethe-a1 and the page 9

#### Scenario: A source that was never opened starts at its start page

- **GIVEN** a signed-in learner with the PDF source "Goethe B1" (identifier goethe-b1, start page 16) with a PDF of 104 pages, of which no page has been visited
- **WHEN** the learner clicks "Actions for Goethe B1" on the Sources page and chooses "Pages"
- **THEN** the field "Page" shows 16

#### Scenario: A page opened by its address survives a reload

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages, whose page 10 ends with "Seite 10"
- **WHEN** the learner opens page 10 of goethe-a1 directly by its address
- **THEN** the text "Seite 10" is shown and the field "Page" shows 10
- **WHEN** the learner reloads the page
- **THEN** the text "Seite 10" is shown again

### Requirement: Page viewer controls

For a PDF source, the page viewer SHALL show the source's name as its main heading and, above the page, in this order:
"Previous page", a number field "Page" holding the number of the page shown, "Next page", a link named "View all cards"
with the visible text "Cards", and a button named "Add PDF document" with the visible text "Add PDF". Before them come
"Card type" (see `page-card-extraction`) and "Document", when the source has them. For image collections see
`image-sources`.

#### Scenario: Displays the current page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9) with one PDF of 29 pages, last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the main heading is "Goethe A1"
- **AND** the number field "Page" shows 9
- **AND** "Previous page", "Page", "Next page", "View all cards" and "Add PDF document" are shown in this order

#### Scenario: View all cards is offered as text

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the link "View all cards" is shown with the visible text "Cards"

#### Scenario: Add PDF is offered as text

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the button "Add PDF document" is shown with the visible text "Add PDF"

#### Scenario: Card type and document come first

- **GIVEN** a signed-in learner with the PDF source "Kursbuch" (identifier kursbuch, card types Vocabulary and Grammar) with the PDFs "Teil 1.pdf" and "Teil 2.pdf"
- **WHEN** the learner opens page 1 of kursbuch
- **THEN** "Card type", "Document", "Previous page", "Page", "Next page", "View all cards" and "Add PDF document" are shown in this order

#### Scenario: Card type and document on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the PDF source "Kursbuch" (identifier kursbuch, card types Vocabulary and Grammar) with the PDFs "Teil 1.pdf" and "Teil 2.pdf"
- **WHEN** the learner opens page 1 of kursbuch
- **THEN** the screen does not scroll sideways
- **AND** "Card type", "Document", "Previous page", the field "Page", "Next page", "View all cards" and "Add PDF document" are entirely within the screen width

### Requirement: From the page viewer to the cards

"View all cards" SHALL be a link that opens the Cards page of the source (see `card-management`).

#### Scenario: Navigating to the cards from the page viewer

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and clicks "View all cards"
- **THEN** the Cards page of goethe-a1 is shown
- **AND** the browser tab title is "Cards | Learn language"

### Requirement: Page viewer title

The browser tab title of the page viewer SHALL be "<page number> / <source identifier> | Learn language" and SHALL
follow the page shown.

#### Scenario: Source page title

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages
- **WHEN** the learner opens page 9 of goethe-a1 by its address
- **THEN** the browser tab title is "9 / goethe-a1 | Learn language"
- **WHEN** the learner clicks "Next page"
- **THEN** the browser tab title is "10 / goethe-a1 | Learn language"

### Requirement: Text of a page

The page viewer SHALL show, in a region named "Page content", all text of the page, each piece where it stands on the
printed page. A piece is the text of one line up to a wide gap, such as the gap between two columns, and has a thin
frame. Pictures, drawings, colours and typefaces of the PDF SHALL NOT be shown. A page without text SHALL be shown as
an empty page.

#### Scenario: Displays the page content

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9), whose PDF has on page 9 the word "die Abfahrt" in one column, its example "Vor der Abfahrt rufe ich an." on the same line in the next column, and "Seite 9" at the bottom
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the region "Page content" shows "die Abfahrt", "Vor der Abfahrt rufe ich an." and "Seite 9" as three separate pieces of text
- **AND** "Vor der Abfahrt rufe ich an." is to the right of "die Abfahrt", at the same height, and "Seite 9" is below both

#### Scenario: A page without text

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages, whose page 29 has no text
- **WHEN** the learner opens page 29 of goethe-a1 by its address
- **THEN** the region "Page content" is shown without text, as high in proportion to its width as the printed page
- **AND** the field "Page" shows 29

### Requirement: Page fits the screen

The page SHALL take the available width and keep the proportions of the printed page, its text growing and shrinking
with it. On a phone-sized screen neither the page nor the controls above it SHALL make the screen scroll sideways.

#### Scenario: Reading on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the PDF source "Goethe A1" (identifier goethe-a1) with A4 pages in portrait
- **WHEN** the learner opens page 9 of goethe-a1
- **THEN** the screen does not scroll sideways
- **AND** "Previous page", the field "Page", "Next page" and "View all cards" are entirely within the screen width
- **AND** the region "Page content" is within the screen width and about 1.41 times as high as it is wide

### Requirement: Loading a page

While a page is being loaded, the page viewer SHALL show a loading indicator named "Loading page" instead of the
page's content.

#### Scenario: The next page takes a while

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), and the product answering slowly
- **WHEN** the learner clicks "Next page"
- **THEN** the indicator "Loading page" is shown and "Seite 9" is not
- **WHEN** the page has been loaded
- **THEN** "Seite 10" is shown and the indicator is gone

### Requirement: Turning pages

"Previous page" and "Next page" SHALL be links to the page before and the page after the one shown. "Previous page"
SHALL be disabled on page 1 and "Next page" on the last page of the PDF.

#### Scenario: Previous page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and clicks "Previous page"
- **THEN** the text "Seite 8" is shown and the field "Page" shows 8

#### Scenario: Next page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and clicks "Next page"
- **THEN** the text "Seite 10" is shown and the field "Page" shows 10

#### Scenario: Previous page is disabled on page 1

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages
- **WHEN** the learner opens page 1 of goethe-a1 by its address
- **THEN** the field "Page" shows 1
- **AND** "Previous page" is disabled and "Next page" is not

#### Scenario: Next page is disabled on the last page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages
- **WHEN** the learner opens page 29 of goethe-a1 by its address
- **THEN** "Next page" is disabled and "Previous page" is not

### Requirement: Going to a page by its number

Entering a number in the field "Page" and confirming it with Enter or by leaving the field SHALL open that page. A
number below 1, or an emptied field, SHALL open page 1, and a number above the PDF's page count SHALL open the last
page. The field then shows the number of the page opened.

#### Scenario: Typing a page number

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages
- **WHEN** the learner enters 11 in "Page" and presses Enter
- **THEN** the text "Seite 11" is shown, and the address names the page 11

#### Scenario: Numbers outside the PDF

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages
- **WHEN** the learner enters 500 in "Page" and presses Enter
- **THEN** the field "Page" shows 29 and "Next page" is disabled
- **WHEN** the learner enters 0 in "Page" and presses Enter
- **THEN** the field "Page" shows 1 and "Previous page" is disabled
- **WHEN** the learner enters 9 in "Page" and presses Enter, then empties the field and presses Enter
- **THEN** the field "Page" shows 1

### Requirement: Addresses outside the PDF

Opening an address whose page number is above the PDF's page count SHALL show the last page, and one whose page number
is below 1 SHALL show page 1. The field "Page", the browser tab title and the remembered page SHALL be those of the
page shown.

#### Scenario: A page number beyond the end

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages
- **WHEN** the learner opens page 999 of goethe-a1 by its address
- **THEN** the field "Page" shows 29, "Next page" is disabled and the browser tab title is "29 / goethe-a1 | Learn language"
- **WHEN** the learner clicks "Previous page"
- **THEN** the text "Seite 28" is shown

#### Scenario: Page number 0

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with a PDF of 29 pages
- **WHEN** the learner opens page 0 of goethe-a1 by its address
- **THEN** the field "Page" shows 1 and "Previous page" is disabled

### Requirement: Last visited page

Each source SHALL remember the page shown last and the PDF it belongs to, however the learner reached it and on
whichever device, and "Pages" SHALL open that page of that PDF from then on. Each source has its own. It is one page
per source, not one per PDF. While no page has been visited yet, "Pages" SHALL open the PDF the source got first.

#### Scenario: Remembers the last visited page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9), last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and clicks "Next page"
- **THEN** the text "Seite 10" is shown
- **WHEN** the learner clicks "Next page" again
- **THEN** the text "Seite 11" is shown
- **WHEN** the learner opens the Sources page again and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the text "Seite 11" is shown

#### Scenario: Sources remember their pages separately

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1), last visited at page 9, and "Goethe A2" (identifier goethe-a2), last visited at page 8
- **WHEN** the learner opens page 11 of goethe-a1 by its address, then the Sources page, and chooses "Pages" in the actions menu of "Goethe A2"
- **THEN** the field "Page" shows 8

#### Scenario: Preserves the last used document on revisit

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9 of "A1_SD1_Wortliste_02.pdf", which also has the PDF "Goethe-Zertifikat_A2_Wortliste.pdf", whose page 1 has the texts "GOETHE-ZERTIFIKAT A2" and "DEUTSCHPRÜFUNG FÜR"
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and chooses "Goethe-Zertifikat_A2_Wortliste.pdf" as "Document"
- **THEN** the text "GOETHE-ZERTIFIKAT A2" is shown
- **WHEN** the learner opens the Sources page and chooses "Pages" in the actions menu of "Goethe A1" again
- **THEN** the text "DEUTSCHPRÜFUNG FÜR" is shown and "Document" shows "Goethe-Zertifikat_A2_Wortliste.pdf"
- **AND** the product remembers "Goethe-Zertifikat_A2_Wortliste.pdf" as the PDF of goethe-a1 shown last

#### Scenario: A source with several PDFs that was never opened

- **GIVEN** a signed-in learner with the PDF source "Kursbuch" (identifier kursbuch, start page 3), of which no page has been visited, with the PDFs "Teil 2.pdf", added first, and "Teil 1.pdf", added second, both of 10 pages
- **WHEN** the learner chooses "Pages" in the actions menu of "Kursbuch"
- **THEN** "Document" shows "Teil 2.pdf" and the field "Page" shows 3

### Requirement: Scroll position between pages

When the learner turns to another page, or leaves the page viewer and comes back to it without reloading the app, the
viewer SHALL be scrolled down as far as it last was, or as far as the page allows. After a reload of the app it starts
at the top.

#### Scenario: Turning the page keeps the scroll position

- **GIVEN** a signed-in learner on a screen of 1280 by 720 pixels, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), scrolled down by 400 pixels
- **WHEN** the learner follows "Next page" with the keyboard, without scrolling
- **THEN** page 10 is shown, scrolled down by 400 pixels

#### Scenario: Coming back from the cards

- **GIVEN** a signed-in learner on a screen of 1280 by 720 pixels, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), scrolled down by 400 pixels
- **WHEN** the learner follows "View all cards" with the keyboard, without scrolling, and goes back in the browser
- **THEN** page 9 is shown, scrolled down by 400 pixels

### Requirement: Pages that cannot be shown

When a page cannot be loaded, because the source does not exist or its file is not a readable PDF, the app SHALL show
its notification beginning with "An error occurred." (see `app-shell`) and no text of a page. The remembered page
SHALL stay as it was.

#### Scenario: A file that is not a readable PDF

- **GIVEN** a signed-in learner with the PDF source "Test Source" (identifier test-source, start page 1), whose file "test-file.pdf" holds only the text "PDF content" and is not a readable PDF
- **WHEN** the learner chooses "Pages" in the actions menu of "Test Source"
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** no text is shown in place of the page

#### Scenario: A source that does not exist

- **GIVEN** a signed-in learner without a source with the identifier no-such-source
- **WHEN** the learner opens page 1 of no-such-source by its address
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** no text is shown in place of the page

### Requirement: Who may read pages

Reading the pages of a source SHALL require a signed-in learner allowed to create decks. Anyone else SHALL be refused
as forbidden, and the remembered page stays as it was.

#### Scenario: Reading pages requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9
- **WHEN** the learner's request asks for page 10 of goethe-a1
- **THEN** the request is refused as forbidden
- **AND** the product still remembers page 9 as the last visited page of goethe-a1

### Requirement: Choosing between the PDFs of a source

When a source has more than one PDF, the page viewer SHALL offer the choice "Document", which lists the file names of
all its PDFs in the order they were added and shows the one the page belongs to. With a single PDF it SHALL NOT be
offered. On a phone-sized screen a long file name SHALL NOT make the screen scroll sideways.

#### Scenario: Displays the document selector with multiple PDFs

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with the PDF "A1_SD1_Wortliste_02.pdf", last visited at page 9, to which "Goethe-Zertifikat_A2_Wortliste.pdf" was added later
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the choice "Document" is shown before "Previous page" and shows "A1_SD1_Wortliste_02.pdf"
- **WHEN** the learner opens the choice "Document"
- **THEN** it offers exactly "A1_SD1_Wortliste_02.pdf" and "Goethe-Zertifikat_A2_Wortliste.pdf", in this order

#### Scenario: Does not show the document selector with a single PDF

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with one PDF, last visited at page 9, which has the text "die Abfahrt"
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the text "die Abfahrt" is shown
- **AND** no choice "Document" is shown

#### Scenario: Several PDFs on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the PDF source "Goethe A1" (identifier goethe-a1) with the PDFs "A1_SD1_Wortliste_02.pdf" and "Goethe-Zertifikat_A2_Wortliste_mit_Beispielen_und_Formen_2016.pdf"
- **WHEN** the learner opens page 9 of goethe-a1 and chooses the second PDF as "Document"
- **THEN** the screen does not scroll sideways
- **AND** "Document", "Previous page", the field "Page", "Next page", "View all cards" and "Add PDF document" are entirely within the screen width

### Requirement: Switching to another PDF

Choosing another PDF as "Document" SHALL open its page 1, whichever page was shown before, and remember both. From
then on "Previous page", "Next page" and the field "Page" SHALL move within that PDF, up to its own last page. The
scroll position is kept as when turning pages.

#### Scenario: Switches between documents

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9 of "A1_SD1_Wortliste_02.pdf", which has the text "die Abfahrt", and with the PDF "Goethe-Zertifikat_A2_Wortliste.pdf", whose page 1 has the text "GOETHE-ZERTIFIKAT A2"
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the text "die Abfahrt" is shown
- **WHEN** the learner chooses "Goethe-Zertifikat_A2_Wortliste.pdf" as "Document"
- **THEN** the text "GOETHE-ZERTIFIKAT A2" is shown and "die Abfahrt" is not
- **AND** "Document" shows "Goethe-Zertifikat_A2_Wortliste.pdf"

#### Scenario: Resets the page to 1 when switching documents

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9 of "A1_SD1_Wortliste_02.pdf", and with the PDF "Goethe-Zertifikat_A2_Wortliste.pdf"
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1" and clicks "Next page"
- **THEN** the field "Page" shows 10
- **WHEN** the learner chooses "Goethe-Zertifikat_A2_Wortliste.pdf" as "Document"
- **THEN** the field "Page" shows 1, the address names the page 1 and "Previous page" is disabled
- **AND** the browser tab title is "1 / goethe-a1 | Learn language"

#### Scenario: Resets the remembered page when switching documents

- **GIVEN** a signed-in learner on page 10 of "A1_SD1_Wortliste_02.pdf" in the PDF source "Goethe A1" (identifier goethe-a1), which also has the PDF "Goethe-Zertifikat_A2_Wortliste.pdf"
- **WHEN** the learner chooses "Goethe-Zertifikat_A2_Wortliste.pdf" as "Document"
- **THEN** the field "Page" shows 1
- **AND** the product remembers page 1 as the last visited page of goethe-a1

#### Scenario: Turning pages stays in the chosen PDF

- **GIVEN** a signed-in learner with the PDF source "Kursbuch" (identifier kursbuch) with the PDFs "Teil 1.pdf" of 29 pages and "Teil 2.pdf" of 3 pages, whose page 2 has the text "Teil 2, Seite 2", on page 9 of "Teil 1.pdf"
- **WHEN** the learner chooses "Teil 2.pdf" as "Document" and clicks "Next page"
- **THEN** the text "Teil 2, Seite 2" is shown and "Document" shows "Teil 2.pdf"
- **WHEN** the learner enters 20 in "Page" and presses Enter
- **THEN** the field "Page" shows 3 and "Next page" is disabled

#### Scenario: Going back to the first PDF starts at its page 1

- **GIVEN** a signed-in learner on page 9 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch), which also has the PDF "Teil 2.pdf"
- **WHEN** the learner chooses "Teil 2.pdf" as "Document", and then "Teil 1.pdf"
- **THEN** the field "Page" shows 1 and "Document" shows "Teil 1.pdf"

#### Scenario: Switching keeps the scroll position

- **GIVEN** a signed-in learner on a screen of 1280 by 720 pixels, on page 9 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch), scrolled down by 400 pixels, which also has the PDF "Teil 2.pdf" with A4 pages in portrait
- **WHEN** the learner chooses "Teil 2.pdf" as "Document" with the keyboard, without scrolling
- **THEN** page 1 of "Teil 2.pdf" is shown, scrolled down by 400 pixels

### Requirement: Addresses in a source with several PDFs

The address of a page opened by switching to or adding a PDF SHALL also name that PDF, so that opening it directly or
reloading shows the same page of the same PDF, even after another PDF was shown. An address that names no PDF SHALL
open its page in the PDF of the source shown last. An address naming a PDF that the source does not have is a page
that cannot be shown (see "Pages that cannot be shown").

#### Scenario: The address after switching leads to the same PDF

- **GIVEN** a signed-in learner on page 9 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch), which also has the PDF "Teil 2.pdf", whose page 1 has the text "Teil 2, Seite 1"
- **WHEN** the learner chooses "Teil 2.pdf" as "Document" and reloads the page
- **THEN** the text "Teil 2, Seite 1" is shown
- **WHEN** the learner notes the address, chooses "Teil 1.pdf" as "Document" and then opens the noted address
- **THEN** the text "Teil 2, Seite 1" is shown and "Document" shows "Teil 2.pdf"

#### Scenario: An address without a PDF opens the PDF shown last

- **GIVEN** a signed-in learner with the PDF source "Kursbuch" (identifier kursbuch) with the PDFs "Teil 1.pdf" and "Teil 2.pdf", whose page 2 has the text "Teil 2, Seite 2", last visited at page 1 of "Teil 2.pdf"
- **WHEN** the learner opens page 2 of kursbuch by an address that names no PDF
- **THEN** the text "Teil 2, Seite 2" is shown

#### Scenario: A PDF of another source

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1), last visited at page 9 of "A1_SD1_Wortliste_02.pdf", its only PDF, and "Goethe B1" with the PDF "Goethe-Zertifikat_B1_Wortliste.pdf"
- **WHEN** the learner opens page 1 of goethe-a1 by an address that names the PDF "Goethe-Zertifikat_B1_Wortliste.pdf" of "Goethe B1"
- **THEN** a notification beginning with "An error occurred." is shown and no text of a page
- **AND** the product still remembers page 9 of "A1_SD1_Wortliste_02.pdf" for goethe-a1

### Requirement: Adding a PDF to a source

"Add PDF" SHALL let the learner pick one PDF file, upload it at once and add it to the source after those it has. The
viewer SHALL then open page 1 of the added PDF without reloading and remember both. Closing the file choice without
picking a file SHALL change nothing.

#### Scenario: Uploads an additional PDF to a source

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) with the only PDF "A1_SD1_Wortliste_02.pdf", last visited at page 9, which has the text "die Abfahrt"
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the text "die Abfahrt" is shown and no choice "Document"
- **WHEN** the learner clicks "Add PDF" and picks the file "Goethe-Zertifikat_A2_Wortliste.pdf", whose page 1 has the text "GOETHE-ZERTIFIKAT A2"
- **THEN** the choice "Document" is shown and shows "Goethe-Zertifikat_A2_Wortliste.pdf"
- **AND** the text "GOETHE-ZERTIFIKAT A2" is shown and the field "Page" shows 1
- **AND** goethe-a1 has exactly two PDFs, "A1_SD1_Wortliste_02.pdf" and "Goethe-Zertifikat_A2_Wortliste.pdf"

#### Scenario: The added PDF is remembered

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1) with one PDF
- **WHEN** the learner adds the PDF "Teil 2.pdf", whose page 1 has the text "Teil 2, Seite 1", then opens the Sources page and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the text "Teil 2, Seite 1" is shown and "Document" shows "Teil 2.pdf"

### Requirement: While a PDF is being added

While the PDF is being uploaded, the page viewer SHALL show an indicator named "Uploading" and disable "Add PDF". The
page shown before stays readable.

#### Scenario: The upload takes a while

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), which has the text "Seite 9", and the product answering slowly
- **WHEN** the learner clicks "Add PDF" and picks the file "Teil 2.pdf"
- **THEN** the indicator "Uploading" is shown, "Add PDF document" is disabled and "Seite 9" is still shown
- **WHEN** the upload has finished
- **THEN** page 1 of "Teil 2.pdf" is shown, the indicator is gone and "Add PDF document" is enabled

### Requirement: PDFs that cannot be added

The rules for file names and size when adding a source (see `source-management`) SHALL also apply to "Add PDF". For a
file whose name does not end in ".pdf" the viewer SHALL show "Only PDF files are allowed" and upload nothing. When an
upload fails, the app SHALL show its notification beginning with "An error occurred." (see `app-shell`). Either way
the page shown, the source's PDFs and what it remembers stay as they were, and the learner can try again.

#### Scenario: Another kind of file is rejected

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1) with one PDF
- **WHEN** the learner clicks "Add PDF" and picks the file "notes.txt"
- **THEN** the message "Only PDF files are allowed" is shown and the field "Page" still shows 9
- **AND** no choice "Document" is shown and goethe-a1 still has exactly one PDF
- **WHEN** the learner clicks "Add PDF" and picks the file "WORTLISTE.PDF"
- **THEN** "Document" shows "WORTLISTE.PDF" and the message is gone

#### Scenario: A failed upload can be tried again

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1) with one PDF
- **WHEN** the learner clicks "Add PDF", picks the file "Teil 2.pdf" and the upload fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the field "Page" still shows 9, no choice "Document" is shown and "Add PDF document" is enabled
- **WHEN** the learner clicks "Add PDF", picks the file "Teil 2.pdf" again and the upload succeeds
- **THEN** "Document" shows "Teil 2.pdf" and the field "Page" shows 1

#### Scenario: A PDF that is too large

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1) with one PDF
- **WHEN** the learner clicks "Add PDF" and picks the file "big.pdf" of 11 MB
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** goethe-a1 still has exactly one PDF

### Requirement: Adding a PDF under a file name already in use

A source SHALL list each file name once. Adding a PDF under the name of one the source already has SHALL replace that
PDF's content, keep its place in "Document" and open its page 1. As PDFs are told apart by their file name (see
`source-management`), any other source with a PDF of that name shows the new content too.

#### Scenario: A newer edition of a PDF of the source

- **GIVEN** a signed-in learner on page 2 of "Teil 2.pdf" in the PDF source "Kursbuch" (identifier kursbuch) with the PDFs "Teil 1.pdf", whose page 1 has the text "Ausgabe 2012", and "Teil 2.pdf", in this order
- **WHEN** the learner clicks "Add PDF" and picks another file "Teil 1.pdf", whose page 1 has the text "Ausgabe 2026"
- **THEN** the text "Ausgabe 2026" is shown and the field "Page" shows 1
- **AND** "Document" shows "Teil 1.pdf" and offers exactly "Teil 1.pdf" and "Teil 2.pdf", in this order

#### Scenario: The only PDF is replaced

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1) with the only PDF "Wortliste.pdf", and the PDF source "Goethe A1 neu" (identifier goethe-a1-neu) with the PDF "Wortliste.pdf" as well
- **WHEN** the learner clicks "Add PDF" and picks another file "Wortliste.pdf", whose page 1 has the text "Ausgabe 2026"
- **THEN** the text "Ausgabe 2026" is shown and no choice "Document"
- **WHEN** the learner opens page 1 of goethe-a1-neu by its address
- **THEN** the text "Ausgabe 2026" is shown

### Requirement: An unreadable PDF among several

A file that is not a readable PDF is added like any other, but its pages cannot be shown (see "Pages that cannot be
shown"), and the PDF and page remembered before SHALL stay remembered. "Document" and "Add PDF" SHALL stay usable, so
that the learner can go on with another PDF.

#### Scenario: Adding a file that is not a readable PDF

- **GIVEN** a signed-in learner on page 9 of "A1_SD1_Wortliste_02.pdf", the only PDF of the source "Goethe A1" (identifier goethe-a1), whose page 1 has the text "Seite 1"
- **WHEN** the learner clicks "Add PDF" and picks the file "test-file.pdf", which holds only the text "PDF content" and is not a readable PDF
- **THEN** a notification beginning with "An error occurred." is shown and no text of a page
- **AND** "Document" shows "test-file.pdf" and also offers "A1_SD1_Wortliste_02.pdf"
- **AND** the product still remembers page 9 of "A1_SD1_Wortliste_02.pdf" for goethe-a1
- **WHEN** the learner chooses "A1_SD1_Wortliste_02.pdf" as "Document"
- **THEN** the text "Seite 1" is shown

### Requirement: Who may add PDFs to a source

Adding a PDF to a source SHALL require a signed-in learner allowed to create decks; anyone else is refused as
forbidden. A PDF can be added only to an existing PDF source: for a source of another type the request is refused as
invalid, and for one that does not exist as not found. When refused, nothing is added or replaced.

#### Scenario: Adding a PDF requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the PDF source "Goethe A1" (identifier goethe-a1) with one PDF
- **WHEN** a request from the app's own site asks to add the PDF "Teil 2.pdf" to goethe-a1
- **THEN** the request is refused as forbidden
- **AND** goethe-a1 still has exactly one PDF

#### Scenario: Only PDF sources take PDFs

- **GIVEN** a signed-in learner allowed to create decks, with the JSON source "CKAD Prep" (identifier ckad-prep) and without a source with the identifier no-such-source
- **WHEN** a request from the app's own site asks to add the PDF "Teil 2.pdf" to ckad-prep
- **THEN** the request is refused as invalid and ckad-prep has no PDF
- **WHEN** a request from the app's own site asks to add the PDF "Teil 2.pdf" to no-such-source
- **THEN** the request is refused as not found

### Requirement: Source switcher on the page viewer

The page viewer SHALL show in the header, next to the elements every page's header has, a source switcher: a button
whose name and text is the name of the source whose page is shown. It SHALL stay while the learner turns pages.

#### Scenario: The switcher names the source shown

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2)
- **WHEN** the learner opens page 9 of goethe-a1 by its address
- **THEN** the header shows a button named "Goethe A1" and none named "Goethe A2"
- **WHEN** the learner clicks "Next page"
- **THEN** the text "Seite 10" is shown and the header still shows a button named "Goethe A1"

### Requirement: Sources in the switcher of the page viewer

Pressing the switcher SHALL open a menu with one entry per source of the learner, including the one shown, named after
the source and in ascending order of the sources' identifiers. Unlike on the study page, the entries SHALL show no due
counts. Pressing Escape or clicking outside the menu SHALL close it without changing the page.

#### Scenario: Every source is listed

- **GIVEN** a signed-in learner with the PDF sources "Goethe B1" (identifier goethe-b1), "Goethe A2" (identifier goethe-a2) and "Goethe A1" (identifier goethe-a1), added in that order
- **WHEN** the learner opens page 9 of goethe-a1 by its address and presses the button "Goethe A1"
- **THEN** the menu shows exactly the entries "Goethe A1", "Goethe A2" and "Goethe B1", from top to bottom

#### Scenario: No due counts on the page viewer

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens page 9 of goethe-a1 and presses the button "Goethe A1"
- **THEN** the menu entry "Goethe A1" shows the name of the source and no count

#### Scenario: Escape closes the menu

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the PDF source "Goethe A2" (identifier goethe-a2)
- **WHEN** the learner presses the button "Goethe A1" and then Escape
- **THEN** no menu entry "Goethe A2" is shown
- **AND** the field "Page" still shows 9 and the main heading is "Goethe A1"

### Requirement: Switching to another PDF source

Choosing a PDF source in the switcher SHALL open its page viewer as "Pages" in its actions menu does: at its last
visited page or, when no page has been visited yet, at its start page. The app SHALL NOT reload, and the switcher then
names the chosen source. Going back in the browser SHALL return to the page the learner came from.

#### Scenario: Source switcher opens another PDF source

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1), whose page 9 has the text "die Abfahrt", and "Goethe A2" (identifier goethe-a2), last visited at page 8, which has the text "die Adresse"
- **WHEN** the learner opens page 9 of goethe-a1 by its address
- **THEN** the text "die Abfahrt" is shown
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** the address names the source goethe-a2 and the page 8
- **AND** the text "die Adresse" is shown, the main heading is "Goethe A2" and the field "Page" shows 8
- **AND** the header shows a button named "Goethe A2" and none named "Goethe A1"
- **WHEN** the learner goes back in the browser
- **THEN** the text "die Abfahrt" is shown and the header shows a button named "Goethe A1"

#### Scenario: From a source of sentences to one of words

- **GIVEN** a signed-in learner with the PDF sources "Speech A1" (identifier speech-a1, card type Speech, start page 1), of which no page has been visited, and "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9, which has the text "die Abfahrt"
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1"
- **THEN** the field "Page" shows 1
- **WHEN** the learner presses the button "Speech A1" and chooses "Goethe A1"
- **THEN** the address names the source goethe-a1 and the page 9
- **AND** the text "die Abfahrt" is shown

#### Scenario: A source that was never opened

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the PDF source "Goethe B1" (identifier goethe-b1, start page 16) with a PDF of 104 pages, of which no page has been visited
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe B1"
- **THEN** the main heading is "Goethe B1" and the field "Page" shows 16

### Requirement: Switching to a source without a PDF

Choosing an image collection in the switcher SHALL open its page viewer (see `image-sources`) at its last visited page,
or at page 1 when none has been visited yet. Choosing a JSON source SHALL open its JSON page (see `json-card-import`), a
word triage source its Import Words page (see `word-triage`), an audio collection its Stories page (see
`story-listening`), and a source added by an e-book lookup, which has no pages, the draft view of its Cards page (see
`card-management`).

#### Scenario: To a JSON source

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the JSON source "CKAD Prep" (identifier ckad-prep)
- **WHEN** the learner presses the button "Goethe A1" and chooses "CKAD Prep"
- **THEN** the browser tab title is "JSON / ckad-prep | Learn language"
- **AND** the button "Import JSON" is shown

#### Scenario: To the source of an e-book

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the source "Level Book" (identifier level-book) added by an e-book lookup, holding the draft card haus-haz and the card baum-fa that is ready to study
- **WHEN** the learner presses the button "Goethe A1" and chooses "Level Book"
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** in the "Readiness" filter only "DRAFT" is chosen, and the "Cards" table has exactly one row, with ID "haus-haz"

#### Scenario: To an image collection and back

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9, which has the text "die Abfahrt", and the image collection "Arbeitsblatt" (identifier arbeitsblatt) with the page images "eins.png" (page 1) and "zwei.png" (page 2), last visited at page 2
- **WHEN** the learner opens page 9 of goethe-a1 by its address, presses the button "Goethe A1" and chooses "Arbeitsblatt"
- **THEN** the address names the source arbeitsblatt and the page 2
- **AND** the picture "zwei.png" is shown, the main heading is "Arbeitsblatt" and the header shows a button named "Arbeitsblatt"
- **WHEN** the learner presses the button "Arbeitsblatt" and chooses "Goethe A1"
- **THEN** the text "die Abfahrt" is shown and the field "Page" shows 9

#### Scenario: To an image collection that was never opened

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the image collection "Arbeitsblatt" (identifier arbeitsblatt) without page images, of which no page has been visited
- **WHEN** the learner presses the button "Goethe A1" and chooses "Arbeitsblatt"
- **THEN** the region "Image upload dropzone" is shown and the field "Page" shows 1

#### Scenario: To a word triage source

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner presses the button "Goethe A1" and chooses "Word Triage A1"
- **THEN** the browser tab title is "Word Triage | Learn language" and the address names the source word-triage-a1
- **AND** the name "Word Triage A1" and the heading "Drop a word list" are shown

#### Scenario: To an audio collection

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the audio collection "Other stories" (identifier other-stories), whose folder holds the story "Ein gutes Haus"
- **WHEN** the learner presses the button "Goethe A1" and chooses "Other stories"
- **THEN** the browser tab title is "Source Content | Learn language" and the address names the source other-stories
- **AND** the main heading "Other stories" and the link "Ein gutes Haus" are shown

### Requirement: Returning to a source by switching

Switching away from a source and back SHALL show the page of the PDF that was shown last, with the areas selected there
(see `page-card-extraction`). Choosing the source whose page is shown SHALL keep that page.

#### Scenario: Back to the page shown last

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1), who also has the PDF source "Goethe A2" (identifier goethe-a2)
- **WHEN** the learner clicks "Next page", so that "Seite 10" is shown, switches to "Goethe A2" and then, from the switcher, back to "Goethe A1"
- **THEN** the text "Seite 10" is shown and the field "Page" shows 10

#### Scenario: Back to the PDF shown last

- **GIVEN** a signed-in learner on page 9 of "Teil 1.pdf" in the PDF source "Kursbuch" (identifier kursbuch), which also has the PDF "Teil 2.pdf", whose page 1 has the text "Teil 2, Seite 1", and with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Teil 2.pdf" as "Document", switches to "Goethe A1" and then, from the switcher, back to "Kursbuch"
- **THEN** the text "Teil 2, Seite 1" is shown and "Document" shows "Teil 2.pdf"

#### Scenario: Selected areas stay with their source

- **GIVEN** a signed-in learner with the PDF sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both with the card type Vocabulary, on page 9 of goethe-a1 with "Selected area 1" around "aber"
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** no selected area and no "Confirm selection" is shown
- **WHEN** the learner presses the button "Goethe A2" and chooses "Goethe A1"
- **THEN** page 9 is shown with "Selected area 1" around "aber"

#### Scenario: Choosing the source shown

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9
- **WHEN** the learner opens page 11 of goethe-a1 by its address, and once "Seite 11" is shown presses the button "Goethe A1" and chooses "Goethe A1"
- **THEN** the text "Seite 11" is shown and the field "Page" shows 11

### Requirement: Source switcher while loading or for an unknown source on the page viewer

While the learner's sources are still being found out, the page viewer SHALL show a placeholder of similar size in the
switcher's place and no switcher button. When the address names no source of the learner, the button SHALL read "Select
source", and its menu SHALL still lead to the learner's sources.

#### Scenario: A placeholder while the sources are found out

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) and the product answering slowly
- **WHEN** the learner opens page 9 of goethe-a1 by its address
- **THEN** a placeholder is shown in the header and no button named "Goethe A1", until that button appears in its place

#### Scenario: From an unknown source to an existing one

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1), last visited at page 9, and without a source with the identifier no-such-source
- **WHEN** the learner opens page 1 of no-such-source by its address
- **THEN** the header shows a button named "Select source"
- **WHEN** the learner presses it and chooses "Goethe A1"
- **THEN** the text "Seite 9" is shown and the header shows a button named "Goethe A1"

### Requirement: Source switcher of the page viewer on a phone

On a phone-sized screen the source switcher SHALL stay in the header, entirely visible, alongside the "Learn language"
link and the "Profile menu" button, also when the source has a long name.

#### Scenario: A long name on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the PDF source "Goethe-Zertifikat B1 Wortliste mit Beispielen" (identifier goethe-zertifikat-b1-wortliste-mit-beispielen)
- **WHEN** the learner opens page 1 of the source by its address
- **THEN** the button named "Goethe-Zertifikat B1 Wortliste mit Beispielen", the link "Learn language" and the button "Profile menu" are entirely within the screen width
- **AND** the screen does not scroll sideways
