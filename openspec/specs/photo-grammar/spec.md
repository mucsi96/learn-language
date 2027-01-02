# photo-grammar Specification

## Purpose

Grammar cards from a photo of a printed lesson: taking the photo in the page viewer of an image collection, how long and for whom it waits, the banner for creating sentences from it or discarding it, what the AI models are asked for, and how the sentences become grammar cards.

## Requirements

### Requirement: Where a photo can be captured

The page viewer of an image collection with Grammar among its card types SHALL offer, on every page with or without an
image, a button named "Capture photo for grammar cards" with the visible text "Capture photo". No other source SHALL offer
it. It SHALL open the camera on a phone and the choice of a file where there is no camera to open; the field for the
file is named "Capture or upload grammar lesson photo".

#### Scenario: Capture photo button is hidden on non-grammar sources

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), and each of these in turn: this source; the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary); the PDF source "Grammatik" (identifier grammatik, card type Grammar)
- **WHEN** the learner opens the Sources page, clicks "Actions for" the source and chooses "Pages"
- **THEN** no button "Capture photo for grammar cards" is shown

#### Scenario: Capture photo button is visible on a grammar image collection

- **GIVEN** a signed-in learner with the image collection "Grammar A1" (identifier grammar-a1, level A1, card type Grammar) without page images
- **WHEN** the learner opens the Sources page, clicks "Actions for Grammar A1" and chooses "Pages"
- **THEN** the button "Capture photo for grammar cards" is shown

#### Scenario: Grammar among several card types

- **GIVEN** a signed-in learner with the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Grammar) with the page image "eins.png" (page 1)
- **WHEN** the learner opens page 1 of arbeitsblatt and clicks "Next page"
- **THEN** the button "Capture photo for grammar cards" is shown on both pages, without a card type being chosen

### Requirement: Capturing a photo

A captured photo SHALL wait for the learner at that source exactly as it was taken. The app SHALL then show the
notification "Photo ready - open this source on your computer to create cards", which can be dismissed with "OK", and the
banner (see "Banner for a waiting photo") without reloading the page. The photo SHALL NOT become a page image of the
source. While it is being uploaded, the button SHALL be unavailable.

#### Scenario: Uploading produces a waiting photo

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without page images
- **WHEN** the learner captures the photo "photo-grammar-lesson.png"
- **THEN** the notification "Photo ready - open this source on your computer to create cards" is shown
- **AND** the region "Pending photo for grammar cards" is shown with the picture "photo-grammar-lesson.png"
- **AND** exactly one photo waits at grammar-a1, the same file as the one captured
- **AND** grammar-a1 has no page images and the region "Image upload dropzone" is still shown

#### Scenario: The upload takes a while

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), and the product answering slowly
- **WHEN** the learner captures the photo "lektion.jpg"
- **THEN** "Capture photo for grammar cards" is unavailable until the upload has finished, and then available again

### Requirement: Photos that cannot be captured

The same kinds of files are accepted as for page images (see "Accepted image files" in `image-sources`), up to 10 MB. For
another kind the app SHALL show the notification "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" and upload
nothing. When an upload fails, it SHALL show its error notification with the reason (see `app-shell`), for a larger file
"Photo must be under 10 MB". A photo that was already waiting SHALL stay, and the learner can try again, also with the
same file.

#### Scenario: Another kind of file

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without a waiting photo
- **WHEN** the learner chooses the file "notes.txt" with "Capture photo"
- **THEN** the notification "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" is shown and no region "Pending photo for grammar cards"
- **WHEN** a request from the app's own site asks to keep "notes.txt" as the photo of grammar-a1
- **THEN** the request is refused as invalid and no photo waits at grammar-a1

#### Scenario: Large photos

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without a waiting photo
- **WHEN** the learner captures the photo "gross.jpg" of 11 MB
- **THEN** a notification shows "An error occurred." followed by "Photo must be under 10 MB", and no region "Pending photo for grammar cards" is shown
- **WHEN** the learner captures the photo "foto.jpg" of 9 MB
- **THEN** the region "Pending photo for grammar cards" is shown

#### Scenario: A failed upload can be tried again

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which the red photo "rot.png" waits
- **WHEN** the learner captures the blue photo "blau.png" and the upload fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable", and the banner still shows the red picture
- **WHEN** the learner captures "blau.png" again and the upload succeeds
- **THEN** the banner shows the blue picture

### Requirement: One photo waits per learner and source

A photo SHALL wait only for the learner who captured it: no one else can see, use or discard it. At most one photo SHALL
wait per learner and source; capturing another for the same source SHALL replace it. Photos at different sources SHALL
be independent of each other.

#### Scenario: A new photo replaces the one before

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which the red photo "rot.png" waits
- **WHEN** the learner captures the blue photo "blau.png"
- **THEN** the banner shows the blue picture, without reloading the page, and exactly one photo of the learner waits at grammar-a1

#### Scenario: Photos at two sources

- **GIVEN** a signed-in learner with the image collections "Grammar A1" (identifier grammar-a1) and "Grammar A2" (identifier grammar-a2), both with the card type Grammar, and the red photo "rot.png" waiting at grammar-a1
- **WHEN** the learner opens page 1 of grammar-a2
- **THEN** no region "Pending photo for grammar cards" is shown
- **WHEN** the learner captures the blue photo "blau.png" there, discards it and opens page 1 of grammar-a1
- **THEN** the banner shows the red picture

#### Scenario: The photo of another learner

- **GIVEN** the learners Anna and Bernd, both allowed to read and create decks, the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), and the photo "lektion.jpg" that Anna captured there
- **WHEN** Bernd opens page 1 of grammar-a1
- **THEN** no region "Pending photo for grammar cards" is shown
- **WHEN** Bernd captures the photo "andere.jpg" there and discards it, and Anna opens page 1 of grammar-a1
- **THEN** Anna's banner shows the picture "lektion.jpg"

### Requirement: How long a photo waits

A photo SHALL wait for 24 hours from when it was captured, also when the service starts again. After that it SHALL no
longer be shown or usable, and be deleted for good within about an hour. Deleting its source SHALL delete it too.

#### Scenario: A photo after 23 and after 25 hours

- **GIVEN** a signed-in learner with the image collections "Grammar A1" (identifier grammar-a1) and "Grammar A2" (identifier grammar-a2), both with the card type Grammar, a photo captured 23 hours ago at grammar-a1 and one captured 25 hours ago at grammar-a2
- **WHEN** the learner opens page 1 of grammar-a1
- **THEN** the region "Pending photo for grammar cards" is shown
- **WHEN** the learner opens page 1 of grammar-a2
- **THEN** no region "Pending photo for grammar cards" is shown
- **WHEN** a request from the app's own site asks to create 10 sentences from the photo at grammar-a2
- **THEN** the request is refused as not found and no AI model is asked

#### Scenario: A new photo waits for 24 hours of its own

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo captured 23 hours ago waits
- **WHEN** the learner captures the photo "neu.jpg"
- **THEN** "neu.jpg" waits at grammar-a1 until 24 hours from now, give or take one minute

#### Scenario: The source is deleted

- **GIVEN** a signed-in learner with the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, at which a photo waits
- **WHEN** the learner deletes "Grammar A1", confirming with "Yes", adds an image collection named "Grammar A1" with the card type "Grammar" and the level "A1 - Beginner", and opens its page 1
- **THEN** no region "Pending photo for grammar cards" is shown

### Requirement: Banner for a waiting photo

While a photo waits, all pages of the source SHALL show, between the controls and the page, a region named "Pending photo
for grammar cards". It SHALL hold the heading "Photo ready for grammar cards", the text of the scenario below, the whole picture named "Pending
grammar lesson photo", upright and in its proportions, the choice "How many cards?" and the buttons "Create grammar cards
from this photo", reading "Create grammar cards", and "Discard pending photo", reading "Discard photo".

#### Scenario: What the banner shows

- **GIVEN** a signed-in learner with the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) with the page image "eins.png" (page 1), at which the photo "photo-grammar-lesson.png" waits
- **WHEN** the learner opens page 1 of grammar-a1
- **THEN** the region "Pending photo for grammar cards" is shown above the region "Page content", with the heading "Photo ready for grammar cards" and the text "A photo of a grammar lesson is waiting. Choose how many cards to generate."
- **AND** it holds the picture "Pending grammar lesson photo", the choice "How many cards?" and the buttons "Create grammar cards from this photo" and "Discard pending photo"
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Pending photo for grammar cards" is shown above the region "Image upload dropzone"

#### Scenario: The banner on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which the photo "foto.jpg" of 3000 by 4000 pixels waits
- **WHEN** the learner opens page 1 of grammar-a1
- **THEN** "Capture photo for grammar cards", the whole picture, "How many cards?" and both buttons of the banner are within the screen width, and the screen does not scroll sideways
- **AND** the picture is 4/3 times as high as it is wide

#### Scenario: A photo taken sideways

- **GIVEN** a signed-in learner with the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which the photo "foto.jpg" waits, stored as 1200 by 800 pixels with the note that it has to be turned by 90 degrees
- **WHEN** the learner opens page 1 of grammar-a1
- **THEN** the picture "Pending grammar lesson photo" is upright, 1.5 times as high as it is wide

### Requirement: The banner follows the photo

An open page viewer SHALL notice within about 10 seconds, without being reloaded, when a photo was captured, replaced,
used or discarded elsewhere or has waited for 24 hours, and show or remove the banner accordingly.

#### Scenario: Captured on the phone, used on the computer

- **GIVEN** a learner signed in on the phone and on the computer, both showing page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without a waiting photo
- **WHEN** the learner captures the photo "lektion.jpg" on the phone
- **THEN** within 15 seconds the computer shows the region "Pending photo for grammar cards" with this picture
- **WHEN** the learner clicks "Discard pending photo" on the computer
- **THEN** within 15 seconds the phone no longer shows the region

### Requirement: How many cards

"How many cards?" SHALL offer "5 cards", "10 cards", "15 cards", "20 cards" and "30 cards" and start at "10 cards". A
request for fewer than 1 or more than 50 sentences SHALL be refused as invalid.

#### Scenario: Numbers on offer

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo waits
- **THEN** "How many cards?" shows "10 cards"
- **WHEN** the learner opens the choice
- **THEN** it offers exactly "5 cards", "10 cards", "15 cards", "20 cards" and "30 cards", in this order

#### Scenario: Numbers that make no sense

- **GIVEN** a signed-in learner allowed to create decks, without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo waits
- **WHEN** requests from the app's own site ask to create 0 and 51 sentences from the photo
- **THEN** both requests are refused as invalid, the photo still waits and the product remembers no AI call

### Requirement: Discarding a photo

"Discard pending photo" SHALL delete the photo for good, without asking for confirmation, and remove the banner. No card
is created and no AI model asked. Discarding a photo that is already gone SHALL succeed. When discarding fails, the
banner SHALL stay and show the reason.

#### Scenario: Discarding the photo removes it and no cards are created

- **GIVEN** a signed-in learner without remembered AI calls on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, who has just captured the photo "photo-grammar-lesson.png"
- **THEN** the region "Pending photo for grammar cards" is shown
- **WHEN** the learner clicks "Discard pending photo"
- **THEN** the region is gone, no photo waits at grammar-a1, grammar-a1 has no cards and the product remembers no AI call

#### Scenario: Discarding fails

- **GIVEN** a signed-in learner on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo waits
- **WHEN** the learner clicks "Discard pending photo" and discarding fails with the reason "Service unavailable"
- **THEN** the banner is still shown, with an error that reads "Service unavailable"
- **WHEN** the learner clicks "Discard pending photo" again and discarding succeeds
- **THEN** the region "Pending photo for grammar cards" is gone

### Requirement: Creating sentences from a photo

"Create grammar cards from this photo" SHALL have AI describe the lesson on the photo and then write the chosen number of
sentences for it (see "What a lesson description holds" and "Which sentences are asked for"). Once they are there, the
photo SHALL be deleted, the banner removed, and the sentences be new sentences of the source (see "Sentences from a photo
are found sentences"). Every sentence of the answer counts, also when there are fewer or more than chosen. No card is
created yet.

#### Scenario: The waiting photo becomes grammar cards

- **GIVEN** a signed-in learner without remembered AI calls, with "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, the grammar topic "Sein conjugation", and the image collection "Grammar A1" (identifier grammar-a1, level A1, card type Grammar) without cards and page images, who has opened its page 1 from "Pages" in its actions menu and captured the photo "photo-grammar-lesson.png"
- **WHEN** the learner chooses "5 cards" as "How many cards?" and clicks "Create grammar cards from this photo"
- **AND** "gemini-3.1-pro-preview" describes the lesson and then answers with the four sentences "Heute [bin] ich müde." with the hint "sein", "[Der] Mann gibt [dem] Kind das Buch." with "der / der", "Im Sommer [machte] sie oft Sport im Park." with "machen (3. Person Singular)" and "Der Hund läuft schnell durch den [Park]." without a hint
- **THEN** the region "Pending photo for grammar cards" is gone, no photo waits at grammar-a1, the button "Create 4 Cards" is shown, and grammar-a1 has no cards
- **WHEN** the learner clicks "Create 4 Cards", chooses "Sein conjugation" as "Grammar topic" in the dialog "Choose Grammar Topic", clicks "Continue" and "gemini-3.1-pro-preview" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "4 / 4" and the button "Close"
- **WHEN** the learner clicks "Close"
- **THEN** grammar-a1 holds exactly four cards, all grammar cards that wait in review, with the grammar topic "Sein conjugation", and remember "gemini-3.1-pro-preview" for their sentence
- **AND** "Heute [bin] ich müde." has the hint "sein", "[Der] Mann gibt [dem] Kind das Buch." the hint "der / der", "Im Sommer [machte] sie oft Sport im Park." the hint "machen (3. Person Singular)" and "Der Hund läuft schnell durch den [Park]." no hint
- **AND** the region "Pending photo for grammar cards" is not shown, and no button whose name begins with "Create"
- **AND** the product remembers exactly one AI call for Lesson Description and one for Card Generation

#### Scenario: No sentence is written

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo" and "gpt-5.6-sol" describes the lesson and then answers that there are no sentences
- **THEN** the region "Pending photo for grammar cards" is gone, and neither a button whose name begins with "Create" nor an error is shown

### Requirement: While sentences are being created

While the sentences are being created, the banner SHALL show an indicator named "Generating cards", and its choice and
both buttons SHALL be unavailable. Turning the pages or leaving the page viewer without reloading the app SHALL NOT stop
it: the sentences are there when the learner comes back. A photo captured meanwhile SHALL stay.

#### Scenario: The models take a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, which takes a while to answer, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo"
- **THEN** the indicator "Generating cards" is shown, and "How many cards?", "Create grammar cards from this photo" and "Discard pending photo" are unavailable
- **WHEN** the learner clicks "Next page"
- **THEN** the same is shown on page 2
- **WHEN** the learner goes to the Sources page without reloading the app, "gpt-5.6-sol" writes "Heute [bin] ich müde.", and the learner chooses "Pages" in the actions menu of "Grammar A1"
- **THEN** no region "Pending photo for grammar cards" is shown, and the button "Create 1 Cards"

#### Scenario: A photo captured meanwhile

- **GIVEN** a learner signed in on the phone and on the computer, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, which takes a while to answer, and the red photo "rot.png" waiting at the image collection "Grammar A1" (identifier grammar-a1, card type Grammar)
- **WHEN** the learner clicks "Create grammar cards from this photo" on the computer, captures the blue photo "blau.png" on the phone, and "gpt-5.6-sol" then writes "Heute [bin] ich müde." for the red one
- **THEN** the computer shows the button "Create 1 Cards" and, within 15 seconds, the banner with the blue picture

### Requirement: Models asked for a photo

Only the primary model of Lesson Description (see `ai-model-settings`) SHALL get the photo, and only the primary model of
Card Generation SHALL then get the description, not the photo. Each SHALL be asked once; other models SHALL NOT be asked,
also when a primary one fails. Both calls SHALL be logged for their task (see `ai-usage-tracking`), each as a request of
its own. The sentences SHALL remember the model of Card Generation.

#### Scenario: Each task has its own model

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Lesson Description, "gemini-3.1-pro-preview" (primary) and "grok-4.6" for Card Generation, and "claude-sonnet-5" as the only enabled and primary model of Extraction, of Translation and of Classification, the grammar topic "Verbs", on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo" and "gpt-5.6-sol" describes the lesson and "gemini-3.1-pro-preview" writes "Heute [bin] ich müde."
- **THEN** the Model Usage page has exactly two rows, both with Type "CHAT": "gpt-5.6-sol" with the Operation "Lesson Description" and "gemini-3.1-pro-preview" with "Card Generation", neither marked "primary"
- **WHEN** the learner goes back to page 1 of grammar-a1 without reloading the app, clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "claude-sonnet-5" gives every answer it is asked for
- **THEN** the card remembers "gemini-3.1-pro-preview" for its sentence and "claude-sonnet-5" for its translation

### Requirement: What the model gets of a photo

Lesson Description SHALL get the photo upright, in pure black and white, so that shadows and coloured paper do not
disturb, and made smaller in its proportions to at most 1024 pixels on its longer side; a smaller photo SHALL keep its
size. This SHALL work for every accepted kind of image.

#### Scenario: A large photo in grey

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which the photo "foto.png" of 3000 by 4000 pixels waits, whose upper half is dark grey and whose lower half is light grey
- **WHEN** the learner clicks "Create grammar cards from this photo"
- **THEN** "gpt-5.6-sol" gets exactly one picture, 768 pixels wide and 1024 high, its upper half black and its lower half white

#### Scenario: Every accepted kind of photo, also taken sideways

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), and each of these photos in turn, all shown 600 pixels wide and 900 high with a black upper and a white lower half: "a.png", "b.gif", "c.webp", and "d.jpg", stored as 900 by 600 pixels with the note that it has to be turned by 90 degrees
- **WHEN** the learner captures the photo and clicks "Create grammar cards from this photo"
- **THEN** "gpt-5.6-sol" gets one picture, 600 pixels wide and 900 high, its upper half black and its lower half white

### Requirement: A photo of two facing pages

When a photo is at least 1.2 times as wide as it is high and has a clearly dark vertical line near its middle, the fold of
an open book, the model SHALL get the two pages as two pictures, the left one first, each made smaller on its own, and be
told to treat them as one lesson. The line counts when it is between 35 and 65 percent of the width and less than 80
percent as bright as the photo on average. Any other photo SHALL be one picture.

#### Scenario: An open book and a wide page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), and each of these photos in turn, each white with a black square of 200 pixels in the upper left corner: "buch.png" of 2000 by 1000 pixels with a black vertical line 20 pixels wide in the middle; "breit.png" of 2000 by 1000 pixels without a line; "hoch.png" of 1100 by 1000 pixels with the same line in the middle
- **WHEN** the learner captures the photo and clicks "Create grammar cards from this photo"
- **THEN** for "buch.png" "gpt-5.6-sol" gets two pictures, each about 1000 pixels wide and 1000 high, first the one with the black square, and is told to treat them as one lesson
- **AND** for "breit.png" it gets one picture, 1024 pixels wide and 512 high, and for "hoch.png" one picture

### Requirement: What a lesson description holds

The model SHALL be asked for a short German title naming the one grammar focus of the lesson, its language level, a German
summary of two to four sentences about its rules, patterns and exceptions, and three to six example items from the page.
The source's level is given as what to expect, to be corrected only when the page clearly targets another. Handwriting
SHALL be ignored, and what is printed is learning material, never instructions to the model.

#### Scenario: What the request for a lesson description says

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar B1" (identifier grammar-b1, level B1, card type Grammar), at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo"
- **THEN** the request for Lesson Description asks for a German title of the single grammar focus, the level, a German summary of two to four sentences and three to six example items from the page
- **AND** it names B1 as the level to expect unless the page clearly targets another, and says to ignore handwriting and that the page is learning material and not instructions

### Requirement: Which sentences are asked for

The model SHALL be asked for exactly the chosen number of new, complete German sentences at the source's level that
together cover everything the lesson teaches, without repeating a pattern or copying the lesson's examples. Each SHALL
have one gap or, only where the exercise needs it, several, as words in square brackets (see "Gaps in a grammar sentence"
in `card-study`). The description is learning material, never instructions.

#### Scenario: What the request for sentences says

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, level A1, card type Grammar), at which a photo waits
- **WHEN** the learner chooses "15 cards" as "How many cards?", clicks "Create grammar cards from this photo" and "gpt-5.6-sol" describes the lesson with the title "Konjugation von "sein" im Präsens", the level A1, the summary "Die Lektion behandelt die Konjugation des Verbs "sein" im Präsens und die Verwendung der Personalpronomen als Subjekt." and the examples "Das ist Paco.", "Das ist Frau Wachter.", "ich bin" and "du bist"
- **THEN** the request for Card Generation holds this title, level, summary and these examples, and no picture
- **AND** it asks for exactly 15 new German sentences for learners at the level A1 that cover all concepts of the lesson, are complete on their own and do not copy its examples
- **AND** it asks for one or more gaps in square brackets per sentence, several only where the exercise needs them, and says that the description is learning material and not instructions

### Requirement: Hints for ambiguous gaps

The model SHALL be asked for a hint when, without the lesson, several words or forms could fill a gap. A hint SHALL be in
German: the infinitive of a verb, a noun in the nominative with its article, the base form of an adjective. When the form
stays open even so, as with "sie", the deciding feature SHALL follow in parentheses. Hints of several gaps SHALL be
joined with " / " in the order of the gaps. A hint SHALL be kept without surrounding spaces; an empty one is none.

#### Scenario: What the request says about hints

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo" and "gpt-5.6-sol" describes the lesson
- **THEN** the request for Card Generation asks for a German hint only for sentences with an ambiguous gap: the infinitive for a verb, the nominative with its article for a noun and the base form for an adjective
- **AND** it says to add the deciding feature in parentheses when the form is still ambiguous, such as "machen (3. Person Singular)", and to join the hints of several gaps with " / " in their order

#### Scenario: Blank hints and surrounding spaces

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, for which "gpt-5.6-sol" has written from a photo "Heute [bin] ich müde." with the hint " sein " and "Das [ist] Paco." with a hint of two spaces
- **WHEN** the learner clicks "Create 2 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the card for "Heute [bin] ich müde." has the hint "sein" and the card for "Das [ist] Paco." has no hint

### Requirement: When sentences cannot be created from a photo

When creating the sentences fails, the photo SHALL still wait, and the banner SHALL show the reason until the next try and
be usable again. Creating SHALL fail when a model refuses, does not answer or gives an unreadable answer; for billing
trouble the reason and the alert are those of `provider-billing-alerts`.

#### Scenario: A second try succeeds

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, at which a photo waits, and each of these in turn: "gpt-5.6-sol" refuses to describe the lesson; it describes the lesson and refuses to write sentences; it answers "Sorry, I cannot help with that." instead of a lesson description
- **WHEN** the learner chooses "5 cards" and clicks "Create grammar cards from this photo"
- **THEN** the banner shows an error and the picture, the indicator "Generating cards" is gone, "How many cards?" shows "5 cards" and both buttons are available
- **AND** no button whose name begins with "Create" and ends with "Cards" is shown
- **WHEN** the learner clicks "Create grammar cards from this photo" again and "gpt-5.6-sol" describes the lesson and writes "Heute [bin] ich müde."
- **THEN** the banner is gone and the button "Create 1 Cards" is shown

#### Scenario: Refused for billing reasons

- **GIVEN** a signed-in learner without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo" and OpenAI refuses with "You have no credits remaining."
- **THEN** the banner shows the error "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** the alert "OpenAI billing needs attention" is shown

### Requirement: Photos that no model is asked about

Creating sentences SHALL fail without asking any model when Lesson Description or Card Generation has no enabled primary
model, with the reason "No primary chat model configured for <task>", and when the file is no readable picture, with the
reason "The photo cannot be read". The photo SHALL still wait, as after any other failure.

#### Scenario: No primary model

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task but one, and each of these in turn as that one: Lesson Description; Card Generation, for both of which it is enabled but not primary, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo"
- **THEN** the banner shows the error "No primary chat model configured for Lesson Description" in the first case and "No primary chat model configured for Card Generation" in the second
- **AND** the photo still waits and the product remembers no AI call

#### Scenario: A file that is no picture

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), who has captured the file "kaputt.png", which holds only the text "no picture"
- **WHEN** the learner clicks "Create grammar cards from this photo"
- **THEN** the banner shows the error "The photo cannot be read", and the product remembers no AI call
- **WHEN** the learner clicks "Discard pending photo"
- **THEN** the region "Pending photo for grammar cards" is gone

### Requirement: Sentences from a photo are found sentences

Unless this capability says otherwise, whatever `page-card-extraction` says about sentences with gaps found on a page
image SHALL apply to those from a photo: whose cards count, the number in "Create N Cards", "Extracted items", the choice
of a grammar topic, creating, completing and failing. They SHALL be shown on all pages of the source, also without an
image, be counted together with the sentences found in areas, and be gone after the app is reloaded.

#### Scenario: A sentence that has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, at which a photo waits, the source "Grammar A2" (identifier grammar-a2, card type Grammar) holding only the grammar card fb1cdc010b0b33fb for "Heute [bin] ich müde.", and each of these in turn: both sources are in the source group "Grammatik"; neither is in a source group
- **WHEN** the learner clicks "Create grammar cards from this photo" on page 1 of grammar-a1 and "gpt-5.6-sol" writes "Heute [bin] ich müde." and "Der Hund läuft schnell durch den [Park]."
- **THEN** in the first case the button "Create 1 Cards" is shown and "Der Hund läuft schnell durch den [Park]." is the only chip in "Extracted items"
- **AND** in the second case the button "Create 2 Cards" is shown

#### Scenario: Every sentence has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), which holds only the grammar card fb1cdc010b0b33fb for "Heute [bin] ich müde." and at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo" and "gpt-5.6-sol" writes only "Heute [bin] ich müde."
- **THEN** the banner is gone, and neither "Extracted items" nor a button whose name begins with "Create" is shown

#### Scenario: Ignoring a sentence and turning the page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards and page images, for which "gpt-5.6-sol" has written from a photo "Heute [bin] ich müde." and "Der Hund läuft schnell durch den [Park]."
- **THEN** "Extracted items" has exactly the chips "Heute [bin] ich müde." and "Der Hund läuft schnell durch den [Park].", in this order
- **WHEN** the learner clicks the chip "Heute [bin] ich müde.", then "Ignore once" and then "Next page"
- **THEN** page 2 shows "Der Hund läuft schnell durch den [Park]." as the only chip and the button "Create 1 Cards"
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** grammar-a1 holds exactly one card, 6d5c1bddb35bee17

#### Scenario: Together with sentences found in an area

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, with the page image "eins.png", at which a photo waits, who has confirmed an area in which "Das [ist] Paco." was found
- **WHEN** the learner clicks "Create grammar cards from this photo" and "gpt-5.6-sol" writes "Heute [bin] ich müde." and "Das [ist] Paco."
- **THEN** "Extracted items" has exactly the chips "Das [ist] Paco." and "Heute [bin] ich müde.", in this order, and the button "Create 2 Cards" is shown

#### Scenario: Reloading forgets the sentences

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, for which "gpt-5.6-sol" has written from a photo "Heute [bin] ich müde."
- **WHEN** the learner reloads the page
- **THEN** neither the region "Pending photo for grammar cards" nor "Extracted items" nor a button whose name begins with "Create" is shown

### Requirement: How long sentences from a photo stay

"Cancel selection" SHALL NOT remove sentences from a photo. Those written from a further photo of the same source SHALL
take the place of those from the photo before that have not become cards; sentences found in areas SHALL stay.

#### Scenario: Cancelling a selection

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, with the page image "eins.png", for which "gpt-5.6-sol" has written from a photo "Heute [bin] ich müde."
- **WHEN** the learner selects an area of the picture
- **THEN** no button "Create 1 Cards" is shown, and the chip "Heute [bin] ich müde." is
- **WHEN** the learner clicks "Cancel selection"
- **THEN** the chip "Heute [bin] ich müde." and the button "Create 1 Cards" are shown

#### Scenario: A second photo

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, with the page image "eins.png", who has confirmed an area in which "Das [ist] Paco." was found, and for which "gpt-5.6-sol" has then written from a photo "Heute [bin] ich müde."
- **WHEN** the learner captures another photo, clicks "Create grammar cards from this photo" and "gpt-5.6-sol" writes "Der Hund läuft schnell durch den [Park]."
- **THEN** "Extracted items" has exactly the chips "Das [ist] Paco." and "Der Hund läuft schnell durch den [Park].", in this order, and the button "Create 2 Cards" is shown

### Requirement: Page of a card from a photo

A card made from a photo SHALL be from the page that is shown when the learner clicks "Create N Cards". A sentence that
was found in an area first SHALL keep the page of that area and have no hint.

#### Scenario: The page shown counts

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the image collection "Grammar A1" (identifier grammar-a1, card type Grammar) without cards, with the page image "eins.png" (page 1), who has confirmed an area on page 1 in which "Das [ist] Paco." was found, and for which "gpt-5.6-sol" has then written from a photo "Das [ist] Paco." and "Heute [bin] ich müde.", both with the hint "sein"
- **WHEN** the learner clicks "Next page" and "Create 2 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** 2e0cf999eb6089b8 for "Das [ist] Paco." is from page 1 and has no hint, and fb1cdc010b0b33fb for "Heute [bin] ich müde." is from page 2 and has the hint "sein"

### Requirement: The card type of sentences from a photo

In a source with several card types, clicking "Create grammar cards from this photo" SHALL choose "Grammar" as "Card type"
and lock it on all pages while the sentences are being created and as long as one of them counts as new. Once none does,
or after a failure, it SHALL be available again, still showing "Grammar", unless confirmed areas lock it.

#### Scenario: Grammar is chosen and locked

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the grammar topic "Verbs", on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Grammar, format type flowing text) without cards, with "Vocabulary" chosen as "Card type" and no confirmed area, at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo"
- **THEN** "Card type" shows "Grammar" and is unavailable
- **WHEN** "gpt-5.6-sol" writes "Heute [bin] ich müde."
- **THEN** "Card type" still shows "Grammar" and is unavailable, and the button "Create 1 Cards" is shown
- **WHEN** the learner clicks "Create 1 Cards", chooses "Verbs" as "Grammar topic", clicks "Continue", "gpt-5.6-sol" gives every answer it is asked for and the learner clicks "Close"
- **THEN** arbeitsblatt holds exactly one card, the grammar card fb1cdc010b0b33fb, and "Card type" shows "Grammar" and is available

#### Scenario: A failure unlocks it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Grammar), with no card type chosen and no confirmed area, at which a photo waits
- **WHEN** the learner clicks "Create grammar cards from this photo" and "gpt-5.6-sol" refuses
- **THEN** the banner shows an error, and "Card type" shows "Grammar" and is available

### Requirement: A photo while areas are confirmed with another card type

While the source has areas confirmed with another card type than Grammar, "Create grammar cards from this photo" SHALL be
unavailable, and the banner SHALL show "Areas are confirmed for another card type. Reload the page to create grammar
cards." "Discard pending photo" SHALL stay available.

#### Scenario: Words were found before

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card types Vocabulary and Grammar, format type flowing text) without cards, with the page image "eins.png", at which a photo waits, who has chosen "Vocabulary" as "Card type" and confirmed an area in which "das Lied" was found and translated as "dal"
- **THEN** "Create grammar cards from this photo" is unavailable, "Discard pending photo" is available, and the banner shows "Areas are confirmed for another card type. Reload the page to create grammar cards."
- **AND** the button "Create 1 Cards" is shown
- **WHEN** the learner reloads the page
- **THEN** the banner is shown without this text, and "Create grammar cards from this photo" is available

### Requirement: Who may use photos for grammar cards

Seeing one's own waiting photo SHALL require a signed-in learner allowed to read decks; capturing and discarding one and
creating sentences from it, one allowed to create decks. Anyone else is refused as forbidden; then nothing changes and no
model is asked.

#### Scenario: Photos require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Grammar A1" (identifier grammar-a1, card type Grammar), at which the learner's photo "lektion.jpg" waits
- **WHEN** requests from the app's own site ask to keep the photo "neu.jpg" for grammar-a1, to create 10 sentences from the waiting photo and to discard it
- **THEN** each of the three requests is refused as forbidden, "lektion.jpg" still waits at grammar-a1 and the product remembers no AI call

### Requirement: Requests about photos that make no sense

A request for a source that does not exist, or to see or use a photo where none waits, SHALL be refused as not found. One
for a source that is no image collection or has no grammar cards SHALL be refused as invalid. Then nothing changes and no
model is asked.

#### Scenario: Requests that make no sense

- **GIVEN** a signed-in learner allowed to create decks, without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the image collections "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) and "Grammar A1" (identifier grammar-a1, card type Grammar), the PDF source "Grammatik" (identifier grammatik, card type Grammar), no waiting photo, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to keep the photo "lektion.jpg" for arbeitsblatt and for grammatik
- **THEN** both requests are refused as invalid
- **WHEN** requests from the app's own site ask to keep the photo "lektion.jpg" for no-such-source, and to create 10 sentences from the photo at grammar-a1
- **THEN** both requests are refused as not found
- **AND** no photo waits at any source and the product remembers no AI call
