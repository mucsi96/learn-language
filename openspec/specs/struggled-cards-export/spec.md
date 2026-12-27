# struggled-cards-export Specification

## Purpose

The printable sheet of a day's struggled cards: after a study session the learner downloads a PDF of the cards answered wrong today, to practise them on paper. Covers when the download is offered, which cards it holds, what it shows of each card type, and the separate pages for each person after studying together.

## Requirements

### Requirement: Export offered after a session

When the source's session of the learner's current day has at least one struggled result (see "Good,
struggled and accuracy" in `card-study`), of either person when studied together, the "All caught
up!" page SHALL show, below the session statistics, a button with the visible text "Export struggled
cards", named "Export struggled cards as PDF" for assistive technology. Without a struggled result,
and while a card is shown, the button SHALL NOT be shown.

#### Scenario: Export button appears on the celebration page when there are struggled cards

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding two ready vocabulary cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered: the masculine noun "Erfolg" translated as "siker" (Hungarian), "success" (English) and "Erfolg" (Swiss German), with the chosen example "Das ist ein Erfolg." (Hungarian "Ez egy siker."), due two hours ago, and the masculine noun "Fehler" translated as "hiba" (Hungarian), "mistake" (English) and "Fehler" (Swiss German), with the chosen example "Ich habe einen Fehler gemacht." (Hungarian "Hibát követtem el."), due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **AND** clicks the heading "siker" and presses "Correct"
- **AND** clicks the heading "hiba" and presses "Incorrect"
- **THEN** the flashcard shows the heading "hiba" again and no button "Export struggled cards as PDF" is shown
- **WHEN** the learner clicks the heading "hiba" and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the button "Export struggled cards as PDF" is shown below the region "Session statistics", with the visible text "Export struggled cards"

#### Scenario: No export button when all cards were answered correctly

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding only the ready vocabulary card for the adjective "Richtig" translated as "helyes" (Hungarian), "correct" (English) and "richtig" (Swiss German), with the chosen example "Das ist richtig." (Hungarian "Ez helyes."), in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered, due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, clicks the heading "helyes" and presses "Correct"
- **THEN** the text "All caught up!" and the region "Session statistics" are shown
- **AND** no button "Export struggled cards as PDF" is shown

### Requirement: Export offered when returning the same day

Under the same condition the "Welcome back!" page SHALL show the same button below "Continue study
session", whether or not the session still has cards left. The "Ready to study?" page never shows it.

#### Scenario: Export button is shown when returning after the session

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding only the ready vocabulary card for the neuter noun "Haus" translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), with the chosen example "Das ist mein Haus." (Hungarian "Ez az én házam."), in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered, due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, clicks the heading "ház" and presses "Incorrect", then clicks the heading "ház" again and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **WHEN** the learner opens the study page of goethe-a1 again
- **THEN** the heading "Welcome back!" is shown
- **AND** the button "Export struggled cards as PDF" is shown below the button "Continue study session", with the visible text "Export struggled cards"
- **WHEN** the learner presses "Export struggled cards as PDF"
- **THEN** a file named "struggled-cards.pdf" is downloaded and the heading "Welcome back!" is still shown

#### Scenario: No export button when returning without struggled cards

- **GIVEN** a signed-in learner who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone, whose only card, "Richtig" translated as "helyes", was graded once, Correct
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the heading "Welcome back!" and the button "Continue study session" are shown
- **AND** no button "Export struggled cards as PDF" is shown

#### Scenario: Export button is shown in the middle of a session

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding two ready simple cards in the new state, "What is a Pod?" due two hours ago and "What is a Service?" due one hour ago
- **AND** the learner has started a study session of ckad-prep today and graded only "What is a Pod?", Incorrect
- **WHEN** the learner reloads the page
- **THEN** the buttons "Continue study session" and "Export struggled cards as PDF" are shown

#### Scenario: Yesterday's struggled cards are not offered

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple), whose last study session was yesterday, with the card "What is a Pod?" graded Incorrect in it
- **WHEN** the learner opens the study page of ckad-prep today
- **THEN** the button "Start study session" is shown
- **AND** no button "Export struggled cards as PDF" is shown

### Requirement: Downloading the PDF

Pressing "Export struggled cards as PDF" SHALL download a PDF file named "struggled-cards.pdf", made
at that moment from the gradings remembered so far today and from the cards as they are now. The
page stays as it is and the button can be pressed again. Exporting SHALL change no card, schedule,
grading or session.

#### Scenario: Export button downloads the PDF

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding only the ready vocabulary card for the verb "Laden" translated as "letölteni" (Hungarian), "to download" (English) and "lade" (Swiss German), with the chosen example "Ich lade die Datei herunter." (Hungarian "Letöltöm a fájlt."), in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered, due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, clicks the heading "letölteni" and presses "Incorrect", then clicks the heading "letölteni" again and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **WHEN** the learner presses "Export struggled cards as PDF"
- **THEN** a PDF file named "struggled-cards.pdf" is downloaded, with a row for "Laden"
- **AND** the text "All caught up!" and the button "Export struggled cards as PDF" are still shown
- **AND** the product still remembers exactly two gradings of the card, and its schedule is unchanged

#### Scenario: A corrected card is printed as it is now

- **GIVEN** a signed-in learner who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone, in which the vocabulary card "Haus" translated as "haz" was graded Incorrect and then Correct
- **WHEN** the learner changes the card's Hungarian translation to "ház" on its Edit Card page, returns to the study page of goethe-a1 and presses "Export struggled cards as PDF"
- **THEN** the PDF shows "ház" and not "haz"

### Requirement: Cards in the export

The PDF SHALL list every card with a struggled result in the source's session of the day, counting
gradings exactly as "Gradings the statistics count" in `card-study` does, each card once, however
often it was answered wrong and even if it was answered correctly afterwards. Cards SHALL be in the
order in which they were first graded today. Cards answered only correctly, not graded today or
belonging to another source's session SHALL NOT be listed.

#### Scenario: Only struggled cards, in the order they were graded

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) and the JSON source "Goethe B1" (identifier goethe-b1, card type Vocabulary), neither with a learning partner
- **AND** goethe-a1 holds the vocabulary cards "Haus" translated as "ház", "Baum" translated as "fa", "Tisch" translated as "asztal" and "Stuhl" translated as "szék", and goethe-b1 the vocabulary card "bleiben" translated as "maradni", all in Hungarian and without forms and examples
- **AND** today's session of goethe-a1 has these gradings, in this order: "Haus" Incorrect, "Baum" Correct, "Tisch" Incorrect, "Haus" Incorrect, "Tisch" Correct, "Haus" Correct
- **AND** the session of goethe-a1 also holds "Stuhl", graded Incorrect yesterday and not graded today
- **AND** today's session of goethe-b1 has "bleiben" graded Incorrect
- **WHEN** the learner opens the study page of goethe-a1 and presses "Export struggled cards as PDF"
- **THEN** the PDF has exactly two card rows: "ház" with "Haus" and below it "asztal" with "Tisch"
- **AND** "Baum", "Stuhl" and "bleiben" are not in the PDF

### Requirement: Pages of the PDF

The pages SHALL be A4 in landscape. Every page SHALL show, centred at the top, the source's name and
the title date (see "Title date"), as year, month and day, such as "Goethe A1 - 2026-03-04", and below it a
table with its column headings. All German and Hungarian letters, such as "ß", "ő" and "ű", are
printed correctly.

#### Scenario: German and Hungarian letters

- **GIVEN** a signed-in learner who has today graded the vocabulary card "Straße" translated as "gyűrődő út" Incorrect in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the card's row shows "gyűrődő út" and "Straße"

### Requirement: Title date

The title date SHALL be the calendar date in UTC at the moment the learner's current day began,
which is midnight in their time zone. In a time zone ahead of UTC, such as Europe/Budapest, it is
therefore the day before the learner's own date, all day long; in UTC and in time zones behind it, it
is the learner's own date. Which gradings count still follows the learner's own day.

#### Scenario: Title in a time zone ahead of UTC

- **GIVEN** a signed-in learner in the time zone Europe/Budapest, whose clock shows 00:30 on 5 March 2026, who has since midnight graded the card "Haus" Incorrect in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone
- **WHEN** the learner reloads the study page of goethe-a1 and presses "Export struggled cards as PDF"
- **THEN** the PDF has one page, A4 in landscape, titled "Goethe A1 - 2026-03-04"
- **AND** no person's name is on the page

#### Scenario: Title in a time zone behind UTC

- **GIVEN** a signed-in learner in the time zone America/New_York, whose clock shows 21:00 on 5 March 2026, who has earlier that day graded the card "Haus" Incorrect in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone
- **WHEN** the learner reloads the study page of goethe-a1 and presses "Export struggled cards as PDF"
- **THEN** the PDF is titled "Goethe A1 - 2026-03-05"

### Requirement: Tables longer than a page

A table that does not fit on one page SHALL continue on as many further pages as needed, each with
the same title, column headings and, after studying together, person's name. No row is split between
pages.

#### Scenario: Many struggled cards continue on further pages

- **GIVEN** a signed-in learner who has today graded 40 vocabulary cards Incorrect, "wort1" to "wort40" translated as "szó1" to "szó40", in that order, in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the PDF has more than one page
- **AND** every page shows the title "Goethe A1 - " followed by the title date (see "Title date") and the column headings "Hungarian", "Hungarian Example", "German", "Forms" and "German Example"
- **AND** across the pages each of "wort1" to "wort40" has exactly one row, in that order

### Requirement: A table for each card type

Cards of different types SHALL be in separate tables, each starting on a new page. The tables follow
the order in which a card of their type was first graded today, struggled cards only; within a table
the cards keep their order.

#### Scenario: Two card types in one session

- **GIVEN** a signed-in learner with the JSON source "Mixed Deutsch" (identifier mixed-deutsch, card types Vocabulary and Grammar) without a learning partner, whose session of today has these gradings, in this order: the grammar card "Ich gehe [jeden] Tag in die Schule." Incorrect, the vocabulary card "Haus" Incorrect, the grammar card "Wir [fahren] nach Hause." Incorrect
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of mixed-deutsch
- **THEN** the PDF has two pages, both titled "Mixed Deutsch - " followed by the title date (see "Title date")
- **AND** the first page has the column headings "German (Front)", "English" and "Answer" and two rows, with the answers "jeden" and then "fahren"
- **AND** the second page has the column headings of vocabulary cards and one row, for "Haus"

### Requirement: Vocabulary cards in the PDF

The table of vocabulary cards SHALL have the columns "Hungarian" (the Hungarian translation),
"Hungarian Example" (the example's Hungarian sentence), "German" (the German word), "Forms" (its
forms, separated by a comma and a space) and "German Example" (the example's German sentence). The
example is the chosen one or, when none is chosen, the card's first.

#### Scenario: A vocabulary card with forms and two examples

- **GIVEN** a signed-in learner who has today graded Incorrect, in a session of the JSON source "Goethe A1" (identifier goethe-a1) studied alone, the vocabulary card for the verb "abfahren" with the forms "fährt ab", "fuhr ab" and "abgefahren", translated as "elindulni" (Hungarian), "to leave" (English) and "abfahra" (Swiss German), with the examples "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.") and the chosen "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?")
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the table has the column headings "Hungarian", "Hungarian Example", "German", "Forms" and "German Example"
- **AND** the card's row reads "elindulni", "Mikor indul a vonat?", "abfahren", "fährt ab, fuhr ab, abgefahren" and "Wann fährt der Zug ab?"
- **AND** "Wir fahren um zwölf Uhr ab.", "to leave" and "abfahra" are not in the PDF

#### Scenario: No example is chosen

- **GIVEN** a signed-in learner who has today graded Incorrect, in a session of the JSON source "Goethe A1" (identifier goethe-a1) studied alone, the vocabulary card "Haus" translated as "ház", with the examples "Das ist mein Haus." (Hungarian "Ez az én házam.") and "Das Haus ist alt." (Hungarian "A ház régi."), neither chosen
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the card's row reads "ház", "Ez az én házam.", "Haus", an empty cell and "Das ist mein Haus."

### Requirement: Sentence cards in the PDF

The table of sentence cards SHALL have the columns "Hungarian (Front)", "German (Back)" and
"English", with the three versions of the card's chosen sentence or, when none is chosen, its first.

#### Scenario: A sentence card

- **GIVEN** a signed-in learner who has today graded Incorrect, in a session of the source "Speech A1" (identifier speech-a1) studied alone, the sentence card whose chosen sentence is the German "Ich lese ein Buch." translated as "Könyvet olvasok." (Hungarian) and "I am reading a book." (English)
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of speech-a1
- **THEN** the table has the column headings "Hungarian (Front)", "German (Back)" and "English"
- **AND** the card's row reads "Könyvet olvasok.", "Ich lese ein Buch." and "I am reading a book."

### Requirement: Grammar cards in the PDF

The table of grammar cards SHALL have the columns "German (Front)", "English" and "Answer", made from
the card's chosen sentence or, when none is chosen, its first. "German (Front)" shows the German
sentence with every gap (see "Gaps in a grammar sentence" in `card-study`) replaced, brackets
included, by one underscore for each character between the brackets. "Answer" shows the words of the
gaps in their order, separated by a comma and a space.

#### Scenario: A grammar card with two gaps

- **GIVEN** a signed-in learner who has today graded Incorrect, in a session of the source "Grammar A1" (identifier grammar-a1) studied alone, the grammar card whose chosen sentence is the German "Ich [habe] gestern Pizza [gegessen]." translated as "Tegnap pizzát ettem." (Hungarian) and "I ate pizza yesterday." (English)
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of grammar-a1
- **THEN** the table has the column headings "German (Front)", "English" and "Answer"
- **AND** the card's row reads "Ich ____ gestern Pizza ________.", "I ate pizza yesterday." and "habe, gegessen"
- **AND** "Tegnap pizzát ettem." is not in the PDF

### Requirement: Simple cards in the PDF

Simple cards SHALL have a table of their own with the same column headings as vocabulary cards, one
row for each struggled card and all five cells of the row empty. The card's front, back, category
and topic are not printed.

#### Scenario: A simple card is an empty row

- **GIVEN** a signed-in learner who has today graded Incorrect, in a session of the JSON source "CKAD Prep" (identifier ckad-prep) studied alone, only the simple card with the topic "Pods", the category "Workloads", the front "What is a **Pod**?" and the back "The smallest unit."
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of ckad-prep
- **THEN** the table has the column headings "Hungarian", "Hungarian Example", "German", "Forms" and "German Example"
- **AND** it has one card row, with all five cells empty
- **AND** "What is a", "The smallest unit.", "Pods" and "Workloads" are not in the PDF

### Requirement: Long and missing texts in the PDF

Every text SHALL stay inside its cell, wrapped between words onto at most two lines. A text that needs
more SHALL be cut at the end of the second line and end in "...". A part the card does not have is
an empty cell; the card is listed all the same.

#### Scenario: A long example is cut after two lines

- **GIVEN** a signed-in learner who has today graded Incorrect, in a session of the JSON source "Goethe A1" (identifier goethe-a1) studied alone, the vocabulary card "Haus" translated as "ház", whose chosen example is the German sentence "Das Haus steht am Ende der Straße." repeated ten times, with the Hungarian "Ez az én házam."
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the cell "German Example" shows two lines, beginning with "Das Haus steht" and ending in "..."
- **AND** the cell "Hungarian Example" shows "Ez az én házam." in full

#### Scenario: A card with only a word

- **GIVEN** a signed-in learner who has today graded Incorrect, in a session of the JSON source "Goethe A1" (identifier goethe-a1) studied alone, the vocabulary card "obwohl" without translations, forms and examples
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the PDF has one card row, with "obwohl" under "German" and the other four cells empty

### Requirement: Separate pages for each person

For a session studied together with a learning partner, the PDF SHALL give each person with a
struggled result pages of their own, the learner's first, listing only the cards that person
struggled with, in the order that person first graded them today. A person without a struggled result
has no page. A card both people struggled with is on both people's pages.

#### Scenario: Each person gets a page with their own cards

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) together with the learning partner "Alice", in which "Alice" graded "Allein" Incorrect first, then the learner graded "Zusammen" Incorrect, and then both cards were graded Correct by the same people
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the PDF has two pages, both titled "Goethe A1 - " followed by the title date (see "Title date")
- **AND** the first page shows the name "Test" and one card row, for "Zusammen"
- **AND** the second page shows the name "Alice" and one card row, for "Allein"

#### Scenario: Only the partner struggled

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) together with the learning partner "Alice", in which the learner graded "Zusammen" only Correct, and "Alice" graded "Allein" Incorrect and then Correct
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the PDF has one page, showing the name "Alice" and one card row, for "Allein"
- **AND** "Zusammen" and "Test" are not in the PDF

#### Scenario: Both people struggled with a card that changed hands

- **GIVEN** a learner signed in as "Test User" with a session of today of the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) together with the learning partner "Alice", in which the card "lernen" translated as "tanulni" was graded, in this order, Incorrect and Correct by the learner, and Incorrect and Correct by "Alice"
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the page with the name "Test" and the page with the name "Alice" each have one card row, for "lernen"

#### Scenario: A deleted partner's struggled cards are the learner's

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) together with the learning partner "Alice", in which "Alice" graded "Allein" Incorrect and then Correct, and the learner graded "Zusammen" only Correct
- **WHEN** the learner deletes "Alice" on the Learning Partners page, returns to the study page of goethe-a1 and presses "Export struggled cards as PDF"
- **THEN** the PDF has one page, showing the name "Test" and one card row, for "Allein"

### Requirement: Names on the pages

After studying together, every page SHALL show at the top right the name of the person it belongs
to: the partner's name, or the learner's first name as the turn indicator shows it (see "Name shown
for the learner's turn" in `learning-partners`). After studying alone no name is shown.

#### Scenario: The learner's first name is on their page

- **GIVEN** a learner whose sign-in provides the first name "Anna" and the full name "Anna Maria Schmidt", who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", each having graded one card Incorrect and then Correct
- **WHEN** the learner presses "Export struggled cards as PDF" on the study page of goethe-a1
- **THEN** the first page shows "Anna" at the top right and the second page "Alice"

### Requirement: The export button on every screen size

From a phone to a desktop, on the "All caught up!" page as on the "Welcome back!" page, the button
SHALL lie entirely within the width of the screen and be reachable by scrolling when the page is
higher than the screen. On the "All caught up!" page it SHALL be at least 48 pixels high.

#### Scenario: The celebration page after studying together stays usable on every screen

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered: the adverb "Zusammen" translated as "együtt" (Hungarian), "together" (English) and "zäme" (Swiss German), with the chosen example "Wir lernen zusammen." (Hungarian "Együtt tanulunk."), due two hours ago, and the adverb "Allein" translated as "egyedül" (Hungarian), "alone" (English) and "elei" (Swiss German), with the chosen example "Ich bin allein." (Hungarian "Egyedül vagyok."), due one hour ago
- **WHEN** on a screen of 1024 by 768, 768 by 1024, 375 by 667 or 844 by 390 pixels, the learner starts a study session of goethe-a1, grades each of the two cards "Incorrect" and, when they are shown again, each of them "Correct"
- **THEN** the text "All caught up!", the region "Session statistics" and the button "Export struggled cards as PDF" are shown
- **AND** the button is at least 48 pixels high, and neither its left nor its right edge is outside the screen
- **AND** the button can be scrolled into view
- **WHEN** the learner presses the button
- **THEN** a file named "struggled-cards.pdf" is downloaded

#### Scenario: The welcome page on a phone

- **GIVEN** a signed-in learner who has today graded the card "Haus" Incorrect in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone
- **WHEN** the learner opens the study page of goethe-a1 on a screen 375 pixels wide and 667 pixels high
- **THEN** the button "Export struggled cards as PDF" lies entirely within the width of the screen

### Requirement: A failed export

If the PDF cannot be made or fetched, the failure SHALL be reported as every failed request is (see
"Failed requests are reported" in `app-shell`), no file is downloaded, and the page SHALL stay as it
is, the button ready to be pressed again.

#### Scenario: The download fails and is tried again

- **GIVEN** a signed-in learner who has today graded the card "Haus" Incorrect in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone, on the "Welcome back!" page of goethe-a1
- **WHEN** the learner presses "Export struggled cards as PDF" and the request fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no file is downloaded
- **WHEN** the learner presses "Export struggled cards as PDF" again and the request succeeds
- **THEN** a file named "struggled-cards.pdf" is downloaded

### Requirement: When struggled cards cannot be looked up

If it cannot be found out whether there are struggled cards, the failure SHALL be reported as every
failed request is, and the page SHALL stay usable without the export button.

#### Scenario: The welcome page without knowing about struggled cards

- **GIVEN** a signed-in learner who has today graded the card "Haus" Incorrect in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone, with the card still left in the session
- **WHEN** the learner opens the study page of goethe-a1 and loading today's results fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the heading "Welcome back!" is shown and no button "Export struggled cards as PDF" is shown
- **WHEN** the learner presses "Continue study session"
- **THEN** the flashcard is shown

### Requirement: Nothing left to export

If no struggled card is left when the export button is pressed, no file SHALL be downloaded and
the page stays as it is. The button stays until the study page is opened again.

#### Scenario: The only struggled card was deleted meanwhile

- **GIVEN** a signed-in learner who has today graded the card "Haus" Incorrect and no other card in a session of the JSON source "Goethe A1" (identifier goethe-a1), studied alone, and has the "Welcome back!" page of goethe-a1 open with the button "Export struggled cards as PDF"
- **WHEN** the learner deletes the card "Haus" in another browser tab and then presses "Export struggled cards as PDF" in the first tab
- **THEN** no file is downloaded
- **AND** the button "Export struggled cards as PDF" is still shown
- **WHEN** the learner opens the study page of goethe-a1 again
- **THEN** no button "Export struggled cards as PDF" is shown

### Requirement: Who may export struggled cards

Exporting the struggled cards of a session SHALL require a signed-in learner allowed to read their
decks; anyone else is refused as forbidden.

#### Scenario: Exporting requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "Goethe A1" (identifier goethe-a1) with a study session of today in which the card "Haus" was graded Incorrect
- **WHEN** the learner's request asks for the PDF of the struggled cards of today's session of goethe-a1
- **THEN** the request is refused as forbidden
