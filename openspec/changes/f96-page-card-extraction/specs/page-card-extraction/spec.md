# Spec Delta

## ADDED Requirements

### Requirement: Extracted items of flowing text

While at least one new word is found in a source with the format type "Flowing text", all its pages SHALL show the region
"Extracted items" with one chip, a small button that reads the word as found, for each word counted as new (see "Words
that are counted as new"). Found words without a chip are those that are not counted. The chips SHALL also be shown while
an area is selected and not yet confirmed, and on a page without an image.

#### Scenario: Extracted items appear as chips for flowing text format after selection

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Chips Image Source" (identifier chips-image-source, level A1, card type Vocabulary, format type flowing text) without cards and page images
- **WHEN** the learner opens page 1 of chips-image-source and picks the file "menschen-a1-1-9.png" with "browse"
- **THEN** the region "Page content" is shown and no region "Extracted items"
- **WHEN** the learner drags over a part of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **THEN** the region "Extracted items" has exactly two chips, "hören" and then "das Lied", and the button "Create 2 Cards" is shown

#### Scenario: Only new words have a chip

- **GIVEN** a signed-in learner with the known word "und", with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which holds only the vocabulary cards horen-hallani for "hören", translated as "hallani", and abfahren-tavozni for "abfahren", translated as "távozni"
- **WHEN** the learner selects an area, clicks "Confirm selection", "gpt-5.6-sol" finds "hören", "und", "das Lied", "heißen" and "abfahren", translates "hören" as "hallani", "das Lied" as "dal" and "abfahren" as "elindulni", and refuses to translate "heißen"
- **THEN** "Extracted items" has exactly the chips "das Lied" and "abfahren", in this order, and the button "Create 2 Cards" is shown

#### Scenario: Word lists have no chips

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and each of these in turn: the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards has the format type word list with examples; it has the format type word list with forms and examples
- **WHEN** the learner opens page 9 of goethe-a1, selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** in both cases "aber" has the description "Card does not exist", the button "Create 1 Cards" is shown and no region "Extracted items"

#### Scenario: Chips stay while another area is selected

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner selects another area
- **THEN** "Confirm selection" and the chips "hören" and "das Lied" are shown, and no button whose name begins with "Create"
- **WHEN** the learner clicks "Cancel selection"
- **THEN** no region "Extracted items" is shown

#### Scenario: Created words lose their chips

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks "Create 2 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close"
- **THEN** lesebuch holds exactly two cards, horen-hallani and lied-dal, and no region "Extracted items" is shown

### Requirement: Order of the extracted items

The chips SHALL list the new words found on all pages and PDFs of the source, whichever page is shown: first those of
the selection confirmed first, and within one selection in the order of the model's answer. A word found several times
SHALL have one chip, where and as it was found first. Words of other sources SHALL NOT be listed.

#### Scenario: Words of several pages are listed on every page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards and with three pages
- **WHEN** the learner enters 2 in "Page", presses Enter, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **AND** the learner clicks "Previous page", selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Lied", "ankommen" and "hören" and translates them as "dal", "megérkezni" and "hallani"
- **THEN** page 1 shows exactly the chips "hören", "das Lied" and "ankommen", in this order
- **WHEN** the learner enters 3 in "Page" and presses Enter
- **THEN** page 3 shows the same three chips in the same order, and the button "Create 3 Cards"

#### Scenario: Words of several page images are listed on every page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary, format type flowing text) without cards, with the page images "eins.png" (page 1) and "zwei.png" (page 2), who has confirmed an area on page 1, in which "hören" was found and translated as "hallani"
- **WHEN** the learner clicks "Next page", selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "das Lied" and translates it as "dal"
- **THEN** page 2 shows exactly the chips "hören" and "das Lied", in this order
- **WHEN** the learner clicks "Next page"
- **THEN** the region "Image upload dropzone" and the same two chips are shown

#### Scenario: Another source has its own chips

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", and the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary, format type flowing text) without cards, with the page image "eins.png"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Arbeitsblatt"
- **THEN** no region "Extracted items" is shown

### Requirement: Place of the extracted items

"Extracted items" SHALL be at the bottom of the screen, also while the page is scrolled, its chips wrapping onto further
lines. It SHALL NOT cover "Confirm selection", "Cancel selection" or "Create N Cards", nor take more than half of the
screen's height; further chips are reached by scrolling inside it. The end of the page SHALL stay reachable above it.

#### Scenario: Many chips on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards
- **WHEN** the learner selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds the 60 words "Wort01" to "Wort60" and translates them as "szó01" to "szó60"
- **THEN** "Extracted items" is within the screen and at most 422 pixels high, and the page does not scroll sideways
- **AND** the button "Create 60 Cards" is within the screen and not covered
- **WHEN** the learner scrolls inside "Extracted items" to its end
- **THEN** the chip "Wort60" is visible
- **WHEN** the learner scrolls the page to its end
- **THEN** the lower edge of the region "Page content" is above "Extracted items"

### Requirement: Actions of an extracted item

Clicking a chip, of a word or a sentence, SHALL open a menu with "Add to known words" and "Ignore once". Closing it in
any other way, such as with Escape, SHALL change nothing. The menu SHALL work with the keyboard too.

#### Scenario: Closing the menu

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "hören"
- **THEN** a menu with exactly "Add to known words" and "Ignore once" is shown
- **WHEN** the learner presses Escape
- **THEN** the menu is gone, the chips "hören" and "das Lied" and the button "Create 2 Cards" are still shown, and the product remembers no known word

#### Scenario: Ignoring with the keyboard

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner moves the focus to the chip "hören", presses Enter, moves to "Ignore once" with the arrow keys and presses Enter
- **THEN** "das Lied" is the only chip

### Requirement: Adding an extracted item to the known words

"Add to known words" SHALL add the whole word as found, with its article, to the learner's known words by the rules of
`known-words`: in lowercase, once, here without a Hungarian translation. A comma in it SHALL stay part of the word. Once
it is saved, the word SHALL be removed from the found words of the source (see "Removing a possible duplicate"). No AI
model SHALL be asked.

#### Scenario: Can add word to known words from chip context menu

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Known Words Source" (identifier known-words-source, level A1, card type Vocabulary, format type flowing text) without cards and page images
- **WHEN** the learner opens page 1 of known-words-source, picks the file "menschen-a1-1-9.png" with "browse", drags over a part of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **AND** the learner clicks the chip "hören" and then "Add to known words"
- **THEN** the chip "hören" is gone, the chip "das Lied" is still shown, and so is the button "Create 1 Cards"
- **AND** the product remembers exactly one known word, "hören", without a translation

#### Scenario: A noun is added with its article

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, which has the pieces "hören" and, below it, "das Lied", who has confirmed an area around both in which "hören" and "das Lied" were found and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "das Lied" and then "Add to known words"
- **THEN** the piece "das Lied" is not highlighted, and the piece "hören" has the description "Card does not exist"
- **WHEN** the learner opens the Known Words page without reloading the app
- **THEN** the heading "Known Words (1)" is shown, and the table shows exactly one row, with "das lied" as "German" and "-" as "Hungarian"

#### Scenario: An expression with a comma

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "nicht nur, sondern auch" was found and translated as "nem csak, hanem is"
- **WHEN** the learner clicks the chip "nicht nur, sondern auch" and then "Add to known words"
- **THEN** the product remembers exactly one known word, "nicht nur, sondern auch", without a translation, and no region "Extracted items" is shown

#### Scenario: The word is known by then

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", who has since imported "hören, hall" as a known word in another browser tab
- **WHEN** the learner clicks the chip "hören" and then "Add to known words"
- **THEN** "das Lied" is the only chip, and no notification beginning with "An error occurred." is shown
- **AND** the product remembers exactly one known word, "hören" translated as "hall"

#### Scenario: The word is left out from then on

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", who has added "hören" to the known words from its chip
- **WHEN** the learner reloads the page, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates "das Lied" as "dal"
- **THEN** "das Lied" is the only chip, and the button "Create 1 Cards" is shown

### Requirement: When adding to the known words fails

When the word cannot be added to the known words, the app SHALL show its error notification with the reason (see
`app-shell`). The word SHALL keep its chip and still count as new, and the learner can try again.

#### Scenario: Trying again

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "hören" and then "Add to known words", and adding fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the chips "hören" and "das Lied" and the button "Create 2 Cards" are shown, and the product remembers no known word
- **WHEN** the learner clicks the chip "hören" and then "Add to known words" again, and adding succeeds
- **THEN** "das Lied" is the only chip, and the product remembers exactly one known word, "hören"

### Requirement: Ignoring an extracted item once

"Ignore once" SHALL remove the word from the found words of the source without adding it to the known words, by the rules
of "Removing a possible duplicate" and "How long a word stays removed". A word removed in any other way, such as with
"Remove" or by skipping it as a duplicate, SHALL lose its chip too.

#### Scenario: Can ignore word once from chip context menu

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the image collection "Ignore Word Source" (identifier ignore-word-source, level A1, card type Vocabulary, format type flowing text) without cards and page images
- **WHEN** the learner opens page 1 of ignore-word-source, picks the file "menschen-a1-1-9.png" with "browse", drags over a part of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and "das Lied" and translates them as "hallani" and "dal"
- **AND** the learner clicks the chip "hören" and then "Ignore once"
- **THEN** the chip "hören" is gone, the chip "das Lied" is still shown, and so is the button "Create 1 Cards"
- **AND** the product remembers no known word

#### Scenario: An ignored word gets no card

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal"
- **WHEN** the learner clicks the chip "hören", then "Ignore once" and then "Create 1 Cards", and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** lesebuch holds exactly one card, lied-dal

#### Scenario: Ignoring the only word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which only "hören" was found and translated as "hallani"
- **WHEN** the learner clicks the chip "hören" and then "Ignore once"
- **THEN** no region "Extracted items" and no button whose name begins with "Create" is shown, and one region "Extracted region" is shown

#### Scenario: Ignored until the app is reloaded

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed an area in which "hören" and "das Lied" were found, without examples, and translated as "hallani" and "dal", who has ignored "hören" once
- **WHEN** the learner selects another area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and translates it as "hallani"
- **THEN** "das Lied" is the only chip
- **WHEN** the learner reloads the page, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and translates it as "hallani"
- **THEN** "hören" is the only chip

#### Scenario: One of two meanings

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text) without cards, who has confirmed two areas one after the other, in which "die Bank" was found and translated as "pad" in the first and as "bank" in the second
- **THEN** "Extracted items" has exactly two chips, both "die Bank"
- **WHEN** the learner clicks the first of them and then "Ignore once"
- **THEN** exactly one chip "die Bank" and the button "Create 1 Cards" are shown

#### Scenario: Removing a possible duplicate on the page

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has the piece "abfahren" and holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", who has confirmed an area around it in which "abfahren" and "das Lied" were found and translated as "elindulni" and "dal"
- **WHEN** the learner clicks the piece "abfahren" and then "Remove"
- **THEN** "das Lied" is the only chip

### Requirement: Extracted items that are sentences

Sentences found in a source with the format type "Flowing text", also one that is remembered as flowing text because it
has no vocabulary cards (see `source-management`), SHALL be listed as chips by the same rules, those with gaps with their
square brackets. Their menu SHALL offer the same two entries. A long sentence SHALL NOT make the page scroll sideways.

#### Scenario: Ignoring a sentence

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Dialoge" (identifier dialoge, card type Speech, format type flowing text) without cards, with the page image "eins.png"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** "Extracted items" has exactly the chips "Hören Sie." and "Wie heißt das Lied?", in this order
- **WHEN** the learner clicks the chip "Hören Sie."
- **THEN** a menu with exactly "Add to known words" and "Ignore once" is shown
- **WHEN** the learner clicks "Ignore once" and then "Create 1 Cards", and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** dialoge holds exactly one card, the sentence card d1a5463f2d36ff61 for "Wie heißt das Lied?"

#### Scenario: Sentences with gaps on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar, format type flowing text) without cards
- **WHEN** the learner selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Das [ist] Paco." and "Am Wochenende [bin] ich mit meiner Schwester und ihren Kindern an den See [gefahren]."
- **THEN** exactly these two sentences are shown as chips, with their square brackets, and the page does not scroll sideways

#### Scenario: Sentences of a source for word lists

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Speech, format type word list with examples) without cards
- **WHEN** the learner chooses "Speech" as "Card type", selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Vor der Abfahrt rufe ich an."
- **THEN** the button "Create 1 Cards" is shown and no region "Extracted items"

### Requirement: Adding a sentence to the known words

"Add to known words" on the chip of a sentence SHALL do the same as for a word (see "Adding an extracted item to the
known words" and "When adding to the known words fails"): the whole sentence is added as its chip reads, in lowercase.
Known words SHALL NOT leave out sentences (see "Rules for words that do not apply to sentences"), so an added sentence
SHALL be found again once the app is reloaded.

#### Scenario: An added sentence is found again after a reload

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Dialoge" (identifier dialoge, card type Speech, format type flowing text) without cards, with the page image "eins.png", who has confirmed an area in which "Hören Sie." and "Wie heißt das Lied?" were found
- **WHEN** the learner clicks the chip "Hören Sie." and then "Add to known words"
- **THEN** "Wie heißt das Lied?" is the only chip, and the button "Create 1 Cards" is shown
- **AND** the product remembers exactly one known word, "hören sie.", without a translation
- **WHEN** the learner reloads the page, selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** "Extracted items" has exactly the chips "Hören Sie." and "Wie heißt das Lied?", in this order, and the button "Create 2 Cards" is shown

#### Scenario: Adding a sentence with a gap and a comma

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar, format type flowing text) without cards, who has confirmed an area in which "Ja, das [ist] Paco." was found
- **WHEN** the learner clicks the chip "Ja, das [ist] Paco." and then "Add to known words"
- **THEN** the product remembers exactly one known word, "ja, das [ist] paco.", without a translation, and no region "Extracted items" is shown

## MODIFIED Requirements

### Requirement: Words that are counted as new

A new word SHALL be a found word with a Hungarian translation and without a card (see "When a found word has a card" and
"Whose cards count"), also a possible duplicate, that the learner has not removed (see "Removing a possible duplicate"
and "Actions of an extracted item"). Those of all pages and PDFs of the source SHALL count, also of pages not shown.
Found words that give the same card identifier SHALL count once, as the one found first. Words of other sources SHALL
NOT count.

#### Scenario: Words of several pages count together

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards and whose page 10 has "ankommen" and, below it, "die Ankunft", who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Next page", selects an area around "ankommen", clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "abfahren" and translates them as "megérkezni" and "elindulni"
- **THEN** the button "Create 4 Cards" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** page 11 shows the button "Create 4 Cards"

#### Scenario: Words of another source do not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) and the PDF source "Goethe A2" (identifier goethe-a2, card type Vocabulary), both without cards, on page 9 of goethe-a1, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A2"
- **THEN** no button whose name begins with "Create" is shown

#### Scenario: A word that could not be translated does not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt", translates "abfahren" as "elindulni" and "die Abfahrt" as "indulás", and refuses to translate "aber"
- **THEN** the button "Create 2 Cards" is shown

#### Scenario: Only one new word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** the button "Create 1 Cards" is shown

#### Scenario: A possible duplicate counts

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-tavozni for "abfahren", translated as "távozni", from page 9, who has confirmed the area from "aber" to "Vor der Abfahrt rufe ich an.", in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni" and "indulás"
- **WHEN** the learner clicks "Next page"
- **THEN** page 10 shows the button "Create 3 Cards"

### Requirement: What was found on a page image

A page image has no text that could be highlighted, be a link or offer "Remove". What was found in it SHALL show in the
number of "Create N Cards" and, for flowing text, in "Extracted items" (see "Extracted items of flowing text"). Words and
sentences that have a card, known words and words that could not be translated are therefore neither counted nor listed,
by the same rules as for a PDF, and no notification is shown because of them.

#### Scenario: Only new words are counted

- **GIVEN** a signed-in learner with the known word "und", with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png", which holds only the vocabulary card horen-hallani for "hören", translated as "hallani"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection", "gpt-5.6-sol" finds "hören", "und", "das Lied" and "heißen", translates "hören" as "hallani" and "das Lied" as "dal", and refuses to translate "heißen"
- **THEN** the button "Create 1 Cards" and one region "Extracted region" are shown, and the region "Page content" has no link
- **AND** no notification beginning with "An error occurred." is shown

#### Scenario: Every word has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png", which holds only the vocabulary card horen-hallani for "hören", translated as "hallani"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "hören" and translates it as "hallani"
- **THEN** the indicator "Loading regions" is gone, one region "Extracted region" is shown and no button whose name begins with "Create"

#### Scenario: A possible duplicate is left out in the review

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the image collection "Arbeitsblatt" (identifier arbeitsblatt, card type Vocabulary) with the page image "eins.png", which holds only the vocabulary card abfahren-elhagyni for "abfahren", translated as "elhagyni"
- **WHEN** the learner selects an area of the picture, clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and "abfahren", without examples, and translates them as "de" and "elindulni"
- **THEN** the button "Create 2 Cards" is shown
- **WHEN** the learner clicks "Create 2 Cards", "gpt-5.6-sol" answers that abfahren-elindulni may be a duplicate of abfahren-elhagyni because "Both mean to leave.", the learner ticks "Skip new card abfahren-elindulni" and clicks "Continue (1 new, 1 skipped)", and "gpt-5.6-sol" gives every other answer it is asked for
- **THEN** arbeitsblatt holds exactly two cards, abfahren-elhagyni and aber-de

### Requirement: The card type decides what is found

With the card type Vocabulary, chosen or the source's only one, "Confirm selection" SHALL have words found. With Speech
it SHALL have the German sentences in the selected areas found instead, and with Grammar the German sentences with their
blanks filled in (see "Which sentences with gaps the models are asked for"). The source's format type SHALL make no
difference to which sentences are found, only to whether they are listed (see "Extracted items that are sentences").

#### Scenario: Selecting on the page of a source for sentences

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and the PDF source "Speech A1" (identifier speech-a1, level A1, card type Speech) without cards, last visited at page 1, which has the piece "Hören Sie." and, below it, "Wie heißt das Lied?"
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1"
- **THEN** the region "Page content" is shown and no choice "Card type"
- **WHEN** the learner drags from just above and left of "Hören Sie." to just below and right of "Wie heißt das Lied?"
- **THEN** the region "Selected area 1" is shown around both, and "Confirm selection" is available
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** both pieces are highlighted with the description "Card does not exist", one region "Extracted region" is shown, and the button "Create 2 Cards"

#### Scenario: From a source for sentences to one for words

- **GIVEN** a signed-in learner with the PDF source "Speech A1" (identifier speech-a1, card type Speech), last visited at page 1, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9, which has the text "die Abfahrt"
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1"
- **THEN** the field "Page" shows 1
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** page 9 of goethe-a1 is shown with the text "die Abfahrt"

#### Scenario: Sentences of a source with several card types

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Speech, format type word list with examples) without cards, which has the pieces "die Abfahrt" and, to its right, "Vor der Abfahrt rufe ich an."
- **WHEN** the learner chooses "Speech" as "Card type", selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds only "Vor der Abfahrt rufe ich an."
- **THEN** "gpt-5.6-sol" was asked for sentences and not for vocabulary
- **AND** "Card type" shows "Speech" and is unavailable, and the button "Create 1 Cards" is shown

#### Scenario: Sentences with gaps of a source with several card types

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and no remembered AI calls, on page 1 of the PDF source "Kursbuch" (identifier kursbuch, card types Vocabulary, Speech and Grammar) without cards, which has the piece "Ich ___ müde."
- **WHEN** the learner chooses "Grammar" as "Card type", selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "Ich [bin] müde."
- **THEN** "gpt-5.6-sol" was asked once, for sentences with filled blanks
- **AND** "Card type" shows "Grammar" and is unavailable, and the button "Create 1 Cards" is shown
