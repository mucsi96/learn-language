# Delta for card-study

## MODIFIED Requirements

### Requirement: Flashcard size

The flashcard SHALL take the same size on a given screen whatever card it shows, its type, its face
and whether it has pictures or not, so the card does not jump in size from one card to the next or
when it is revealed; content too long for the card scrolls inside the card (see "Long cards scroll
inside themselves").

#### Scenario: Grammar card without image keeps the same size as image cards

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-size-card from page 8, due now, without pictures, whose chosen sentence is the German "Ich [lese] ein Buch." translated as "Könyvet olvasok." in Hungarian
- **AND** the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card speech-size-card, due now, whose chosen sentence is the German "Ich lese ein Buch." translated as "Könyvet olvasok." in Hungarian, with a favourite yellow picture
- **WHEN** the learner opens the study page of grammar-a1, presses "Start study session" and sees the "Hungarian translation" "Könyvet olvasok."
- **AND** then, on the same screen, opens the study page of speech-a1, presses "Start study session" and sees the yellow picture on the flashcard
- **THEN** the sentence card's flashcard has exactly the same position, width and height as the grammar card's flashcard had

#### Scenario: Revealing a card does not change its size

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) on a screen 390 pixels wide and 844 pixels high, with the sentence card "Könyvet olvasok." shown and its answer hidden
- **WHEN** the learner reveals the card
- **THEN** the flashcard has exactly the same position, width and height as before

### Requirement: Sentence card front

Before a sentence card is revealed, the flashcard SHALL show the Hungarian translation of the card's
chosen sentence, as plain text exactly as written, together with the chosen sentence's favourite
pictures. The front SHALL NOT show the German sentence, nor its English or Swiss German translations.

#### Scenario: The front shows the Hungarian sentence and its picture

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card a1b2c3d4 from page 5, in the new state and due now, whose chosen sentence is the German "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian and "Good morning, how are you?" in English, with a favourite yellow picture
- **WHEN** the learner opens the study page of speech-a1 and presses "Start study session"
- **THEN** the flashcard shows "Jó reggelt, hogy van?"
- **AND** "Guten Morgen, wie geht es Ihnen?" is not shown
- **AND** "Good morning, how are you?" is not shown
- **AND** a picture named "Jó reggelt, hogy van?" is shown on the flashcard, and it is the yellow picture
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Pictures on sentence cards

A sentence card SHALL show every picture of its chosen sentence that the learner marked as a
favourite, and no other, on both faces: beside the sentence on wide screens and above it on phones
(see "Pictures beside the text on wide screens" and "Pictures above the text on phones"). Each is
named by the sentence the face shows: Hungarian on the front, German on the back. While a picture is
still loading, a placeholder is shown in its place. A card without favourite pictures shows none.

#### Scenario: Only favourite pictures are shown

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card wetter-heute, due now, whose chosen sentence is the German "Das Wetter ist heute sehr schön." translated as "Ma nagyon szép az idő." in Hungarian, with two pictures: a green one marked as favourite and a yellow one not marked as favourite
- **WHEN** the learner starts a study session of speech-a1
- **THEN** exactly one picture is shown on the flashcard, named "Ma nagyon szép az idő.", and it is the green picture
- **WHEN** the learner reveals the card
- **THEN** exactly one picture is shown on the flashcard, named "Das Wetter ist heute sehr schön.", and it is the green picture

#### Scenario: A sentence card without pictures shows only its sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card guten-abend, due now, whose chosen sentence is the German "Guten Abend!" translated as "Jó estét!" in Hungarian, without pictures
- **WHEN** the learner starts a study session of speech-a1
- **THEN** the flashcard shows "Jó estét!" and no picture
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "Guten Abend!" and no picture
- **AND** the buttons "Incorrect" and "Correct" are shown

## ADDED Requirements

### Requirement: The study page fits the screen

While a card is studied, the header, the flashcard and the grading controls SHALL together fill
exactly the visible screen, on every screen from a phone to a desktop, for every card type and on
both faces. The page SHALL NOT scroll in any direction: the header stays at the top and the grading
controls at the bottom, whatever the learner scrolls.

#### Scenario: A vocabulary card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Study layout" (identifier layout, card type Vocabulary) holding only the ready vocabulary card strategy-card, in the new state and due now, for the verb "abdecken" translated as "lefed, befed" (Hungarian) and "to cover" (English), with the forms "deckt ab", "deckte ab" and "hat abgedeckt", whose chosen example is "Die Tabelle deckte das Thema nicht ab." (Hungarian "A táblázat nem fedte le a témát.") with a favourite yellow picture
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "lefed, befed" and is entirely inside the visible screen
- **AND** the picture on the flashcard is entirely visible
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "lefed, befed" on the flashcard
- **THEN** the flashcard shows "abdecken", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A sentence card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Study layout" (identifier layout, card type Speech) holding only the ready sentence card strategy-card, in the new state and due now, whose chosen sentence is the German "Die Tabelle deckte das Thema nicht ab." translated as "A táblázat nem fedte le a témát." in Hungarian, with a favourite yellow picture
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "A táblázat nem fedte le a témát." and is entirely inside the visible screen
- **AND** the picture on the flashcard is entirely visible
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "A táblázat nem fedte le a témát." on the flashcard
- **THEN** the flashcard shows "Die Tabelle deckte das Thema nicht ab.", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A grammar card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Study layout" (identifier layout, card type Grammar) holding only the ready grammar card strategy-card, in the new state and due now, whose chosen sentence is the German "Er [würde] am liebsten nach Italien reisen." translated as "Legszívesebben Olaszországba utazna." in Hungarian
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "Legszívesebben Olaszországba utazna." and is entirely inside the visible screen
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "Legszívesebben Olaszországba utazna." on the flashcard
- **THEN** the flashcard shows "würde", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A simple card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the JSON source "Study layout" (identifier layout, card type Simple) holding only the ready simple card strategy-card, in the new state and due now, with the category "Core Concepts - 13%", the front "Run a **temporary** interactive busybox pod (deleted automatically when it exits) that runs `wget -O- 192.0.2.10:80`" and a back made of a bash code block holding `kubectl run busybox --image=busybox --rm -it --restart=Never -- wget -O- 192.0.2.10:80`, the paragraph "`--rm` deletes the pod right after it exits; `-it` shows the output interactively; `--restart=Never` sets `restartPolicy: Never` so the pod actually terminates when the command finishes (needed for `--rm` to kick in). Ideal for one-off connectivity checks and throwaway commands, e.g. `-- /bin/sh -c 'echo hello world'`.", and the link "kubectl run reference" to https://kubernetes.io/docs/reference/generated/kubectl/kubectl-commands#run
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "Run a temporary interactive busybox pod" and is entirely inside the visible screen
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "Run a temporary interactive busybox pod" on the flashcard
- **THEN** the flashcard shows "kubectl run reference", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

### Requirement: Room the flashcard takes

The flashcard SHALL take all the height left between the header and the grading controls, 16 pixels
from each, and the width of the screen less a margin of 16 pixels on each side, up to a width of
1168 pixels, centred on wider screens. Below the grading controls and the area of the dots, 16 pixels
SHALL stay free. The margins at the sides and at the bottom are measured from the part of the screen
that the device leaves free (see "Clear of the device's own areas"), not from the screen's edges.

#### Scenario: The flashcard's margins on each screen

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with the sentence card "Könyvet olvasok." shown
- **THEN** on a screen 1440 pixels wide and 900 pixels high the flashcard starts 136 pixels from the left edge and ends 136 pixels from the right edge
- **AND** on screens of 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels it starts 16 pixels from the left edge and ends 16 pixels from the right edge
- **WHEN** the learner reveals the card
- **THEN** on each of these screens the lowest of the grading controls, the area of the dots included, ends 16 pixels above the bottom of the screen

### Requirement: Clear of the device's own areas

On devices that keep part of the screen for themselves (a status bar, a camera cutout, rounded
corners or a home bar), the header's controls, the flashcard and the grading controls SHALL lie
outside those parts, at every edge. When the app installed on an iPhone or iPad is open, the device's
status bar with the clock and battery SHALL be above the header, never over it.

#### Scenario: Vocabulary study fits between the status bar and the home bar

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card layout-card from page 1, due now, for the feminine noun "die Entscheidung" translated as "döntés" (Hungarian) and "decision" (English), with the form "die Entscheidungen", whose chosen example is "Wir müssen heute eine wichtige Entscheidung treffen." (Hungarian "Ma egy fontos döntést kell hoznunk.") with a favourite picture 800 pixels wide and 600 pixels high
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session", on each of the screens 1024 by 768, 768 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows the heading "döntés" and the picture, and everything on it is visible without scrolling
- **AND** the page is exactly as wide and as high as the screen
- **WHEN** the learner clicks the heading "döntés"
- **THEN** the flashcard shows the heading "die Entscheidung", "die Entscheidungen" and the picture, and everything on it is visible without scrolling
- **AND** the page is exactly as wide and as high as the screen
- **AND** the button "Correct" is entirely visible and ends at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and the button "Profile menu" starts at least 24 pixels below the top of the screen
- **WHEN** the learner presses "Profile menu"
- **THEN** the menu opens and offers "Settings"

#### Scenario: A phone held sideways with a cutout

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with a revealed sentence card, on a screen 844 pixels wide and 390 pixels high, the device keeping 47 pixels at the left, 47 pixels at the right and 21 pixels at the bottom for itself
- **THEN** the link "Learn language", the button "Profile menu" and the buttons "Incorrect", "Correct" and "Card actions" are all at least 47 pixels from the left and right edges
- **AND** the flashcard starts 63 pixels from the left edge and ends 63 pixels from the right edge
- **AND** the lowest of the grading controls, the area of the dots included, ends 37 pixels above the bottom of the screen

### Requirement: Long cards scroll inside themselves

A card whose content is higher than the flashcard SHALL scroll up and down inside the flashcard, on
both faces, so that all of it can be read while the header and the grading controls stay in place.
Each card shown next SHALL start at its top. A line of code too long for the card scrolls sideways
inside its code block, without making the card or the page wider.

#### Scenario: A long vocabulary card scrolls on a phone

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Vocabulary) holding only the ready vocabulary card long-card, in the new state and due now, for the verb "abdecken" translated as "lefed, befed" (Hungarian) and "to cover" (English), with the forms "deckt ab", "deckte ab" and "hat abgedeckt", whose chosen example is "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende." (Hungarian "A táblázat nem fedte le a témát.") with a favourite yellow picture
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "lefed, befed" on the flashcard
- **THEN** the button "Correct" is entirely visible
- **AND** the picture on the flashcard is more than 100 pixels high
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long sentence card scrolls on a phone

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Speech) holding only the ready sentence card long-card, in the new state and due now, whose chosen sentence is the German "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende." translated as "A táblázat nem fedte le a témát." in Hungarian, with a favourite yellow picture
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "A táblázat nem fedte le a témát." on the flashcard
- **THEN** the button "Correct" is entirely visible
- **AND** the picture on the flashcard is more than 100 pixels high
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long grammar card scrolls on a phone

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Grammar) holding only the ready grammar card long-card, in the new state and due now, whose chosen sentence is the German "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende.", without a gap, translated as "Legszívesebben Olaszországba utazna." in Hungarian
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "Legszívesebben Olaszországba utazna." on the flashcard
- **THEN** the button "Correct" is entirely visible
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long simple card scrolls on a phone

- **GIVEN** a signed-in learner with the JSON source "Study layout" (identifier layout, card type Simple) holding only the ready simple card long-card, in the new state and due now, with the front "Run a **temporary** interactive busybox pod" and the back "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende."
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "Run a temporary interactive busybox pod" on the flashcard
- **THEN** the button "Correct" is entirely visible
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long front can be read before revealing

- **GIVEN** a signed-in learner with the JSON source "CKAD Scroll" (identifier ckad-scroll, card type Simple) holding only the ready simple card multi-container-pods with the topic "Multi-container pods", the category "Workloads", the back "The answer." and a front of 40 paragraphs, "Front line 1 with descriptive explanatory text." to "Front line 40 with descriptive explanatory text.", followed by the paragraph "END_OF_FRONT_MARKER", due now
- **WHEN** the learner opens the study page of ckad-scroll on a screen 1000 pixels wide and 600 pixels high and presses "Start study session"
- **THEN** "Front line 1 with descriptive explanatory text." is visible
- **WHEN** the learner scrolls to the end inside the flashcard
- **THEN** "END_OF_FRONT_MARKER" is inside the visible screen

#### Scenario: The next card starts at its top

- **GIVEN** a signed-in learner with the JSON source "CKAD Scroll" (identifier ckad-scroll, card type Simple) holding two ready simple cards in the review state, whose fronts each have 40 paragraphs: the first card's from "Pod line 1" to "Pod line 40", due two hours ago, and the second card's from "Job line 1" to "Job line 40", due one hour ago
- **WHEN** the learner starts a study session of ckad-scroll on a screen 390 pixels wide and 844 pixels high, reveals the first card, scrolls to its end and presses "Correct"
- **THEN** the second card is shown with "Job line 1" visible

#### Scenario: A long line of code stays inside the card

- **GIVEN** a signed-in learner with the JSON source "Study layout" (identifier layout, card type Simple) holding only the ready simple card code-card with the front "Run busybox" and a back made of a bash code block holding the single line `kubectl run busybox --image=busybox --rm -it --restart=Never -- wget -O- 192.0.2.10:80`, due now
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and reveals the card
- **THEN** neither the page nor the flashcard scrolls sideways
- **AND** scrolling sideways inside the code block brings "192.0.2.10:80" into view

### Requirement: Pictures beside the text on wide screens

On screens at least 768 pixels wide, vocabulary and sentence cards SHALL show their picture in the
left 55% of the flashcard, over its full height and up to its edges, and the text to the right of it.
The picture fills that area without being distorted; what does not fit is cut off at its edges. When
the text is too long, only the text scrolls and the picture stays in place. Several pictures share
the area.

#### Scenario: The picture fills the left part of the card

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Vocabulary) holding only the ready vocabulary card strategy-card, in the new state and due now, for the verb "abdecken" translated as "lefed, befed" (Hungarian) and "to cover" (English), with the forms "deckt ab", "deckte ab" and "hat abgedeckt", whose chosen example is "Die Tabelle deckte das Thema nicht ab." (Hungarian "A táblázat nem fedte le a témát.") with a favourite yellow picture
- **WHEN** the learner starts a study session of layout and reveals the card, on each of the screens 1440 by 900, 1024 by 768 and 768 by 1024 pixels
- **THEN** the picture starts at the left and top edges of the flashcard, is as high as the flashcard and 55% as wide
- **AND** the picture is not distorted
- **AND** nothing on the card needs scrolling
- **AND** the same is true for a sentence card with the German "Die Tabelle deckte das Thema nicht ab.", the Hungarian "A táblázat nem fedte le a témát." and a favourite yellow picture

#### Scenario: A long text scrolls beside its picture

- **GIVEN** a signed-in learner studying the source "Study layout" (identifier layout) on a screen 1024 pixels wide and 768 pixels high, with a revealed sentence card with a favourite yellow picture, whose German sentence is "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende."
- **WHEN** the learner scrolls down with the pointer over the text
- **THEN** "Ende." becomes visible
- **AND** the picture has not moved and still fills the left part of the card

### Requirement: Place of the text on wide screens

On screens at least 768 pixels wide, the word or sentence of a vocabulary or sentence card SHALL
start near the top of the area to the right of the picture, about 56 pixels below the top of the
flashcard, on both faces. The texts in that area are centred from left to right in it, not from top
to bottom.

#### Scenario: The word and the sentence start near the top

- **GIVEN** a signed-in learner on a screen 1024 pixels wide and 768 pixels high, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card bleiben-maradni for the verb "bleiben" translated as "maradni", and the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card with the German "Ich lese ein Buch." and the Hungarian "Könyvet olvasok.", both due now and with a favourite yellow picture
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the heading "maradni" starts between 40 and 80 pixels below the top of the flashcard and is centred from left to right in the area to the right of the picture
- **WHEN** the learner reveals the card
- **THEN** the same is true for the heading "bleiben"
- **WHEN** the learner starts a study session of speech-a1
- **THEN** the same is true for the sentence "Könyvet olvasok.", and for "Ich lese ein Buch." once the card is revealed

### Requirement: Pictures above the text on phones

On screens narrower than 768 pixels, vocabulary and sentence cards SHALL show their picture above
the text, over the full width of the flashcard, filling the height that the text leaves, without
being distorted. However long the text, the picture SHALL stay at least 160 pixels high, or a quarter
of the screen's height where that is less, and scrolls together with the text.

#### Scenario: Long vocabulary cards keep their picture while scrolling

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card long-layout-card from page 1, due now, for the feminine noun "die Entscheidung" translated as "döntés" (Hungarian) and "decision" (English), with the form "die Entscheidungen", whose chosen example is "Wir müssen heute eine wichtige Entscheidung treffen." repeated 12 times (Hungarian "Ma egy fontos döntést kell hoznunk.") with a favourite picture 800 pixels wide and 600 pixels high
- **WHEN** the learner starts a study session of goethe-a1 on a screen 390 pixels wide and 844 pixels high and clicks the heading "döntés"
- **THEN** the picture is entirely visible and at least 160 pixels high
- **WHEN** the learner scrolls down to the end of the card with the pointer over it
- **THEN** the picture has moved up together with the text, its top above the top of the screen
- **AND** the page has not scrolled, the button "Profile menu" is exactly where it was and the button "Correct" is entirely visible
- **WHEN** the learner scrolls back to the top of the card
- **THEN** the picture is entirely visible again and at least 160 pixels high

#### Scenario: A short text leaves the rest of the card to the picture

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Speech) holding only the ready sentence card strategy-card, in the new state and due now, whose chosen sentence is the German "Die Tabelle deckte das Thema nicht ab." translated as "A táblázat nem fedte le a témát." in Hungarian, with a favourite yellow picture
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high
- **THEN** the picture starts at the top of the flashcard and is as wide as the flashcard
- **AND** the sentence "A táblázat nem fedte le a témát." is below it, at the bottom of the flashcard, and nothing on the card needs scrolling

### Requirement: Text keeps its place without a picture

A vocabulary or sentence card without a favourite picture, or whose picture is still loading, SHALL
show its text in the same area of the flashcard as a card with a picture. Grammar and simple cards,
which have no pictures, SHALL use the full width of the flashcard for their text: a grammar card's
sentence is in the middle of the card, a simple card's text starts at the top.

#### Scenario: A sentence card without pictures

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card guten-abend, due now, whose chosen sentence is the German "Guten Abend!" translated as "Jó estét!" in Hungarian, without pictures
- **WHEN** the learner starts a study session of speech-a1 on a screen 1024 pixels wide and 768 pixels high
- **THEN** "Jó estét!" is shown in the right 45% of the flashcard, and the left part is empty
- **AND** "Jó estét!" starts between 40 and 80 pixels below the top of the flashcard and is centred from left to right in that right part
- **WHEN** the learner studies the same card on a screen 390 pixels wide and 844 pixels high
- **THEN** "Jó estét!" is shown at the bottom of the flashcard, and the part above it is empty

#### Scenario: Grammar and simple cards use the whole card

- **GIVEN** a signed-in learner on a screen 1024 pixels wide and 768 pixels high, with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding a ready grammar card with the German "Ich [lese] ein Buch." and the Hungarian "Könyvet olvasok.", and the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding a ready simple card with the front "What is a Pod?", both due now
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the sentence is centred in the flashcard from left to right, and the sentence with its translation from top to bottom
- **WHEN** the learner starts a study session of ckad-prep
- **THEN** "What is a Pod?" is shown at the top left of the flashcard

### Requirement: Place of the grading controls

The grading controls SHALL be in one row 16 pixels below the flashcard: "Incorrect", then "Correct",
then "Card actions", ending at the flashcard's right edge. On screens at least 768 pixels wide
"Incorrect" starts 16 pixels to the right of the picture area (see "Pictures beside the text on wide
screens"), for cards without pictures too; on narrower screens it starts at the flashcard's left
edge.

#### Scenario: Controls line up with the card on tablets and desktops

- **GIVEN** a signed-in learner studying a card of the source "Study layout" (identifier layout), which has one card left, on each of the screens 1440 by 900, 1024 by 768 and 768 by 1024 pixels
- **WHEN** the learner reveals the card
- **THEN** the buttons "Incorrect" and "Correct" are side by side at the same height, equally wide and equally high, at least 48 pixels high and 16 pixels below the flashcard
- **AND** "Incorrect" starts 16 pixels to the right of the point at 55% of the flashcard's width
- **AND** "Card actions" is to the right of "Correct" and ends at the right edge of the flashcard
- **AND** the area of the dots, and the first dot in it, start at the left edge of the flashcard; the area ends 8 pixels before "Incorrect" and is vertically centred on the buttons
- **AND** the area of the dots is exactly where it was before the card was revealed
- **AND** all this is the same for a vocabulary, a sentence, a grammar and a simple card

#### Scenario: Controls line up with the card on phones

- **GIVEN** a signed-in learner studying a card of the source "Study layout" (identifier layout), which has one card left, on each of the screens 767 by 1024 and 390 by 844 pixels
- **WHEN** the learner reveals the card
- **THEN** the buttons "Incorrect" and "Correct" are side by side at the same height, equally wide and equally high, at least 44 pixels high and 16 pixels below the flashcard
- **AND** "Incorrect" starts at the left edge of the flashcard
- **AND** "Card actions" is to the right of "Correct" and ends at the right edge of the flashcard
- **AND** the area of the dots is below the buttons, starts at the left edge of the flashcard with the first dot, and is exactly as wide as the flashcard
- **AND** the area of the dots is exactly where it was before the card was revealed
- **AND** all this is the same for a vocabulary, a sentence, a grammar and a simple card

### Requirement: Size of the grading buttons

"Incorrect" and "Correct" SHALL have exactly the same size, and be at least 44 pixels high, or at
least 48 pixels on screens at least 768 pixels wide, so they are easy to tap.

#### Scenario: Grading buttons are large enough to tap

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with a revealed sentence card
- **THEN** on a screen 390 pixels wide and 844 pixels high "Incorrect" and "Correct" are equally wide and equally high, at least 44 pixels high
- **AND** on a screen 768 pixels wide and 1024 pixels high they are equally wide and equally high, at least 48 pixels high

### Requirement: Room kept for the grading controls

While the answer is hidden, the room of the grading controls SHALL stay free, so that revealing or
hiding a card moves neither the flashcard nor the dots.

#### Scenario: Dots do not move when a card is revealed

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with a sentence card shown, its answer hidden, on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner reveals the card and then hides the answer again
- **THEN** the flashcard and the area of the dots have been in exactly the same place all the time
- **AND** the same is true on a screen 1024 pixels wide and 768 pixels high

### Requirement: Header stays while other study content scrolls

Before a session is started or continued and on the "All caught up!" page, content higher than the
screen SHALL scroll below the header, which stays at the top of the screen, and all of the content
SHALL be reachable by scrolling, clear of the device's own areas.

#### Scenario: Reading long statistics on a small phone

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", each having graded at least one card
- **WHEN** the learner continues the session on a screen 390 pixels wide and 568 pixels high and scrolls down to the end
- **THEN** the "Accuracy" of the group "Alice statistics" is entirely visible
- **AND** the button "Profile menu" is exactly where it was before scrolling
