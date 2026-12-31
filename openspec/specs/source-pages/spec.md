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

The page viewer SHALL show the source's name as its main heading and, above the page, in this order: "Previous page",
a number field "Page" holding the number of the page shown, "Next page", and a link named "View all cards" with the
visible text "Cards".

#### Scenario: Displays the current page

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, start page 9) with a PDF of 29 pages, last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the main heading is "Goethe A1"
- **AND** the number field "Page" shows 9
- **AND** "Previous page", "Page", "Next page" and "View all cards" are shown in this order

#### Scenario: View all cards is offered as text

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the link "View all cards" is shown with the visible text "Cards"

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

Each source SHALL remember the page shown last, however the learner reached it and on whichever device, and "Pages"
SHALL open it from then on. Each source has its own.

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
