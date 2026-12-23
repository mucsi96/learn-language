## ADDED Requirements

### Requirement: Study page fits the safe viewport

While the study page is shown, the application SHALL be exactly as high as the dynamic viewport
and never scroll as a document. The header SHALL stay at the top below the top safe-area inset; the
page area SHALL take the remaining height and keep clear of the bottom and side insets. Only the
page area, or an element inside it such as a long flashcard's scrolling text column, SHALL scroll,
and none of them SHALL pass its scrolling on to the document. A vocabulary card that fits
SHALL show without anything in the page area or the flashcard scrolling, on both sides.

#### Scenario: vocabulary study fits the safe viewport at ${width}x${height}
- **GIVEN** a viewport of 1024x768, 768x1024 or 390x844 with safe-area insets of 24 px at the top,
  20 px at the bottom and none at the sides
- **AND** a ready NEW card `layout-card` in goethe-a1 (page 1) with word "die Entscheidung", type
  NOUN, gender FEMININE, translation en "decision", hu "döntés", forms "die Entscheidungen" and one
  selected example "Wir müssen heute eine wichtige Entscheidung treffen." / "Ma egy fontos döntést
  kell hoznunk." with the favorite image `layout-image`, an 800x600 teal SVG
- **WHEN** the user opens `/sources/goethe-a1/study`, activates "Start study session" and the
  flashcard (article "Flashcard") shows the heading "döntés"
- **THEN** the document's scroll width and scroll height equal the viewport's width and height
- **AND** the page's main area does not overflow (its scroll height is at most its client height)
- **AND** the flashcard and every element in it either do not overflow (scroll height at most
  client height + 1) or clip their content vertically
- **AND** the flashcard's image is visible
- **WHEN** the user clicks the heading "döntés"
- **THEN** the flashcard shows the heading "die Entscheidung" and the exact text "die
  Entscheidungen", and the four checks above hold again
- **AND** the button "Correct" is entirely in the viewport and its bottom edge is at most at
  viewport height − 20 px
- **WHEN** the user turns the mouse wheel by 600 px over the middle of the viewport
- **THEN** the window's vertical scroll position stays 0
- **AND** the top of the button "Profile menu" is at least 24 px from the top of the viewport
- **AND** activating the button "Profile menu" opens the profile menu (its "Settings" menu item is
  checked from F31 on, when the menu has it)

#### Scenario: Study page states without a card fit the safe viewport
- **GIVEN** a 390x844 viewport with safe-area insets of 24 px at the top and 20 px at the bottom
- **AND** the card `layout-card` of "vocabulary study fits the safe viewport at ${width}x${height}"
- **WHEN** the user opens `/sources/goethe-a1/study` and the button "Start study session" shows
- **THEN** the document's scroll width and scroll height equal the viewport's width and height
- **AND** the top of the button "Profile menu" is at least 24 px from the top of the viewport
- **WHEN** the user activates "Start study session" while the response for the session's card is
  held back
- **THEN** the button "Start study session" is gone, no article "Flashcard" shows yet (the loading
  placeholder is shown) and the document's scroll width and scroll height equal the viewport's
  width and height
- **WHEN** the held response is released
- **THEN** the flashcard shows the heading "döntés"
- **WHEN** the database has no card and the user opens `/sources/goethe-a1/study` and activates
  "Start study session"
- **THEN** the heading "All caught up!" shows and the document's scroll width and scroll height
  equal the viewport's width and height
- **AND** turning the mouse wheel by 600 px over the middle of the viewport leaves the window's
  vertical scroll position at 0

### Requirement: Vocabulary card layout

Below 768 px of width, the vocabulary flashcard SHALL show its image across the card's width above
the texts, filling the height the texts leave but at least min(10rem, 25 % of the dynamic viewport
height), cropped to cover. From 768 px wide, the image SHALL take 55 % of the card's width at its
full height, with the texts beside it scrolling on their own when they do not fit.

#### Scenario: Phone card
- **GIVEN** the card `layout-card` of "vocabulary study fits the safe viewport at ${width}x${height}"
  and a 390x844 viewport
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard's image is above the heading "döntés", spans the card's width and is at
  least 160 px high

#### Scenario: Tablet card
- **GIVEN** the card `layout-card` and a 1024x768 viewport
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard's image is left of the heading "döntés" and is as high as the flashcard

#### Scenario: Long tablet card scrolls its text column
- **GIVEN** the card `long-layout-card` of "long mobile vocabulary cards retain their image while
  scrolling" and a 1024x768 viewport
- **WHEN** the user starts the goethe-a1 study session and clicks the heading "döntés" in the
  flashcard
- **THEN** the flashcard's text column (the element containing the heading "die Entscheidung")
  overflows (its scroll height is greater than its client height) while the flashcard itself does
  not
- **WHEN** the user turns the mouse wheel by 2000 px over the text column
- **THEN** the text column's scroll position is greater than 0
- **AND** the flashcard's image has the same bounding box as before scrolling and is as high as the
  flashcard
- **AND** the window's vertical scroll position is 0 and the button "Correct" is entirely in the
  viewport

### Requirement: Long vocabulary cards scroll within the card

Below 768 px of width, a vocabulary card whose content is taller than the card SHALL scroll inside
the flashcard: the image scrolls away with the texts and back into view at its full height, while
the header, the window and the grading buttons stay where they are.

#### Scenario: long mobile vocabulary cards retain their image while scrolling
- **GIVEN** a 390x844 viewport with safe-area insets of 24 px at the top and 20 px at the bottom
- **AND** a ready NEW card `long-layout-card` in goethe-a1 (page 1) with word "die Entscheidung",
  type NOUN, gender FEMININE, translation en "decision", hu "döntés", forms "die Entscheidungen" and
  one selected example whose German sentence is "Wir müssen heute eine wichtige Entscheidung
  treffen. " repeated 12 times, Hungarian "Ma egy fontos döntést kell hoznunk.", with the favorite
  image `long-layout-image`, an 800x600 teal SVG with the white text "Vocabulary image"
- **WHEN** the user opens `/sources/goethe-a1/study`, activates "Start study session" and clicks
  the heading "döntés" in the flashcard
- **THEN** the flashcard's image is entirely in the viewport and more than 100 px high
- **WHEN** the user turns the mouse wheel by 2000 px at (200, 400)
- **THEN** the top of the flashcard's image moves above the viewport (y < 0)
- **AND** the button "Profile menu" has the same bounding box as before scrolling
- **AND** the window's vertical scroll position is 0
- **AND** the button "Correct" is entirely in the viewport
- **WHEN** the image is scrolled back into view
- **THEN** it is entirely in the viewport and more than 100 px high
