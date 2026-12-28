# known-words Specification

## Purpose

The German words the learner already knows, kept on the "Known Words" settings page: importing pasted words with optional Hungarian translations, the rules for reading them and keeping each word once in lowercase, the list with its loading and empty states, deleting one word or clearing the whole list after confirmation, and who may see and change known words.

## Requirements

### Requirement: Known Words page

The Settings area (see `app-shell`) SHALL offer the page "Known Words", with the browser tab title
"Known Words | Learn language" and two parts: one with the heading "Import Known Words" and one with
the heading "Known Words (N)", N being the number of known words. The page SHALL be reachable
directly by its address and SHALL survive a reload.

#### Scenario: Navigates to known words settings from settings page

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" is shown and holds a link "Known Words", above "Learning Partners"
- **WHEN** the learner clicks "Known Words"
- **THEN** the heading "Import Known Words" is shown
- **AND** the link "Known Words" is marked as the current page

#### Scenario: Opening the Known Words page by its address

- **GIVEN** a signed-in learner without known words
- **WHEN** the learner opens the Known Words page directly by its address
- **THEN** the headings "Import Known Words" and "Known Words (0)" are shown
- **AND** the browser tab title is "Known Words | Learn language"
- **WHEN** the learner reloads the page
- **THEN** the heading "Import Known Words" is shown again

### Requirement: Known Words on wide and small screens

On a wide screen the import and the list SHALL be side by side, the list taking more of the width; on
a narrow screen the import SHALL come first and the list below it. A long list SHALL scroll inside
its own part instead of making the page as long as the list. On a phone-sized screen everything SHALL
fit the screen width without scrolling sideways.

#### Scenario: Known Words fits a phone screen

- **GIVEN** a signed-in learner with the known word "haus" translated as "ház", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Known Words page
- **THEN** the heading "Known Words (1)" is below the "Import words" button
- **AND** the navigation "Settings navigation", the field "Words to import" and the buttons "Import words", "Clear all known words" and "Delete word" are all within the screen width
- **AND** the page does not scroll sideways

#### Scenario: A long list scrolls inside its own part

- **GIVEN** a signed-in learner with the 200 known words "wort001" to "wort200", on a screen 1400 pixels wide and 900 pixels high
- **WHEN** the learner opens the Known Words page
- **THEN** the headings "Import Known Words" and "Known Words (200)" are next to each other
- **AND** "wort001" is visible and "wort200" is not
- **WHEN** the learner scrolls the list to its end
- **THEN** "wort200" is visible and the page itself has not scrolled

### Requirement: Loading known words

While the known words are loading, the list part SHALL show ten placeholder rows under the column
headings "German" and "Hungarian" instead of the words or the empty state.

#### Scenario: Placeholder rows while loading

- **GIVEN** a signed-in learner with the known word "haus", whose known words take a while to load
- **WHEN** the learner opens the Known Words page
- **THEN** ten placeholder rows are shown while the words load
- **AND** neither "haus" nor "No known words yet" nor the button "Clear all known words" is shown until they have loaded
- **WHEN** the words have loaded
- **THEN** "haus" is shown and the placeholder rows are gone

### Requirement: No known words yet

When there are no known words, the list part SHALL show "No known words yet" with the hint "Import
words from other applications to skip them during card creation" instead of the table, and SHALL NOT
offer "Clear all known words".

#### Scenario: Displays empty state when no known words exist

- **GIVEN** a signed-in learner without known words
- **WHEN** the learner opens the Known Words page
- **THEN** the heading "Known Words (0)" is shown
- **AND** the text "No known words yet" is shown
- **AND** the hint "Import words from other applications to skip them during card creation" is shown
- **AND** neither a table nor the button "Clear all known words" is shown

### Requirement: Import form

The import part SHALL show the text "Paste CSV data with German words and Hungarian translations.
Each line should have format: german word, hungarian translation", a text field of several lines
labelled "Words to import (CSV)" and named "Words to import", and a button that reads "Import" and is
named "Import words". While it is empty, the field SHALL show the example lines "Haus, ház", "Baum,
fa" and "Wasser, víz".

#### Scenario: The form explains what to paste

- **GIVEN** a signed-in learner without known words
- **WHEN** the learner opens the Known Words page
- **THEN** the text "Paste CSV data with German words and Hungarian translations. Each line should have format: german word, hungarian translation" is shown
- **AND** the empty field "Words to import" shows the example lines "Haus, ház", "Baum, fa" and "Wasser, víz"
- **AND** the button "Import words" is shown

### Requirement: Importing known words

"Import words" SHALL add the words in the field to the known words, empty the field and show the new
words and the new count in the list without reloading the page. Next to the button it SHALL show "N
new words imported", N being the number of words added, with the same wording for 0 and 1. The
message SHALL stay until the next import starts or the list is cleared.

#### Scenario: Can import CSV with German words and Hungarian translations

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters the lines "Haus, ház", "Baum, fa" and "Wasser, víz" as "Words to import" and clicks "Import"
- **THEN** "3 new words imported" is shown
- **AND** the heading "Known Words (3)" is shown and the table lists "baum", "haus" and "wasser"
- **AND** the product remembers exactly these known words: "baum" translated as "fa", "haus" as "ház" and "wasser" as "víz"

#### Scenario: Can import words without Hungarian translations

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters the lines "apple", "banana" and "cherry" as "Words to import" and clicks "Import"
- **THEN** "3 new words imported" is shown
- **AND** the product remembers exactly the known words "apple", "banana" and "cherry", all without a translation

#### Scenario: Clears the field after a successful import

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters "test, teszt" as "Words to import" and clicks "Import"
- **THEN** "1 new words imported" is shown
- **AND** "Words to import" is empty

### Requirement: Reading the pasted lines

Every line SHALL give at most one known word: the text before its first comma is the German word and
everything after it the Hungarian translation, both without surrounding whitespace. A line with
nothing after the word gives a word without a translation. Lines with no word SHALL be skipped. No
other character has a special meaning: quotation marks, semicolons and articles stay part of the
word or translation.

#### Scenario: Commas, spaces and incomplete lines

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters the lines "  gehen ,  menni, járni  ", an empty line, ", semmi", "Tisch," and "der Hund, kutya" as "Words to import" and clicks "Import"
- **THEN** "3 new words imported" is shown
- **AND** the product remembers exactly these known words: "der hund" translated as "kutya", "gehen" as "menni, járni", and "tisch" without a translation

### Requirement: Known words are kept in lowercase

A known word SHALL be kept in lowercase, umlauts included, whatever case it was entered in. Its
translation SHALL be kept as entered.

#### Scenario: Normalizes German words to lowercase

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters the lines "HAUS, ház", "Baum, fa" and "wasser, víz" as "Words to import" and clicks "Import"
- **THEN** "3 new words imported" is shown
- **AND** the product remembers exactly these known words: "baum" translated as "fa", "haus" as "ház" and "wasser" as "víz"

#### Scenario: Umlauts become lowercase and translations keep their case

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters "ÄRZTIN, Orvosnő" as "Words to import" and clicks "Import"
- **THEN** the product remembers exactly one known word, "ärztin" translated as "Orvosnő"

### Requirement: Each known word is kept once

A word SHALL be in the list at most once, compared after making it lowercase. Importing a word that
is already in the list SHALL skip it, leave its translation unchanged and not count it as new. When
the same word appears more than once in one import, the first line SHALL count and the others be
skipped.

#### Scenario: Skips duplicate words during import

- **GIVEN** a signed-in learner with the known word "existing" translated as "meglévő", on the Known Words page
- **WHEN** the learner enters the lines "existing, új", "new1, új1" and "new2, új2" as "Words to import" and clicks "Import"
- **THEN** "2 new words imported" is shown
- **AND** the product remembers exactly these known words: "existing" translated as "meglévő", "new1" as "új1" and "new2" as "új2"

#### Scenario: The first of repeated lines counts

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters the lines "Bank, bank", "bank, pad" and "BANK" as "Words to import" and clicks "Import"
- **THEN** "1 new words imported" is shown
- **AND** the product remembers exactly one known word, "bank" translated as "bank"

#### Scenario: Importing only words that are already known

- **GIVEN** a signed-in learner with the known word "haus" without a translation, on the Known Words page
- **WHEN** the learner enters "Haus, ház" as "Words to import" and clicks "Import"
- **THEN** "0 new words imported" is shown and "Words to import" is empty
- **AND** the product still remembers exactly one known word, "haus", without a translation

### Requirement: An import needs text

"Import words" SHALL be disabled while the field is empty or holds only whitespace, and while an
import is running. The product SHALL refuse as invalid an import of empty or whitespace-only text,
even when asked to without the page.

#### Scenario: Import button is disabled when the field is empty

- **GIVEN** a signed-in learner on the Known Words page
- **THEN** the "Import" button is disabled
- **WHEN** the learner enters "   " as "Words to import"
- **THEN** the "Import" button is disabled
- **WHEN** the learner enters "word, szó" as "Words to import"
- **THEN** the "Import" button is enabled

#### Scenario: No second import while one is running

- **GIVEN** a signed-in learner without known words, on the Known Words page, whose imports take a while
- **WHEN** the learner enters "Haus, ház" as "Words to import" and clicks "Import"
- **THEN** the "Import" button is disabled until "1 new words imported" is shown

#### Scenario: A blank import is refused

- **GIVEN** a signed-in learner allowed to create decks, without known words
- **WHEN** a request from the app's own site asks to import the text "   "
- **THEN** the request is refused as invalid
- **AND** the product remembers no known word

### Requirement: An import succeeds or fails as a whole

A word and a translation SHALL each have at most 255 characters. An import with a longer one SHALL be
refused as invalid, and none of its words added. When an import fails for any reason, the app SHALL
show its error notification (see `app-shell`), the field SHALL keep what the learner entered, no
number of imported words SHALL be shown, and "Import words" SHALL be enabled again.

#### Scenario: A word that is too long stops the whole import

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters the line "Haus, ház" and a second line with the letter "a" 256 times as "Words to import" and clicks "Import"
- **THEN** a notification beginning with "An error occurred." is shown
- **AND** "Words to import" still holds both lines
- **AND** the product remembers no known word

#### Scenario: Trying again after a failure

- **GIVEN** a signed-in learner without known words, on the Known Words page, who has just imported "Baum, fa" and sees "1 new words imported"
- **WHEN** the learner enters "Haus, ház" as "Words to import" and clicks "Import", and importing fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** "1 new words imported" is no longer shown
- **AND** "Words to import" still holds "Haus, ház" and "Import" is enabled
- **WHEN** the learner clicks "Import" again and importing succeeds
- **THEN** "1 new words imported" is shown and the heading is "Known Words (2)"

### Requirement: List of known words

When there is at least one known word, the list part SHALL show all of them in a table with the
columns "German" and "Hungarian", in alphabetical order of the words, letters with umlauts and ß
coming after z. A word without a translation SHALL show "-" as "Hungarian". Every row SHALL end with
a button "Delete word".

#### Scenario: Displays existing known words in table

- **GIVEN** a signed-in learner with the known words "hello" translated as "helló", "world" as "világ" and "test" as "teszt"
- **WHEN** the learner opens the Known Words page
- **THEN** the heading "Known Words (3)" is shown
- **AND** the table shows exactly these rows, German then Hungarian, in this order: "hello" and "helló", "test" and "teszt", "world" and "világ"

#### Scenario: Displays dash for missing Hungarian translation

- **GIVEN** a signed-in learner with only the known word "apple", without a translation
- **WHEN** the learner opens the Known Words page
- **THEN** the table shows exactly one row, with "apple" as "German" and "-" as "Hungarian"

#### Scenario: Words starting with an umlaut come after z

- **GIVEN** a signed-in learner with the known words "zug", "apfel", "übung" and "ärztin"
- **WHEN** the learner opens the Known Words page
- **THEN** the table lists "apfel", "zug", "ärztin" and "übung", in this order

### Requirement: Deleting a known word

"Delete word" SHALL delete the word of its row for good at once, without asking. The table then no
longer shows it and the count is updated, without reloading the page; the empty state is shown when
no word is left. Every known word can be deleted, whatever characters it contains. Deleting a word
that is no longer in the list SHALL succeed without an error and change nothing else. A deleted word
can be imported again.

#### Scenario: Can delete individual words from table

- **GIVEN** a signed-in learner with the known words "remove" translated as "eltávolít" and "keep" as "tart"
- **WHEN** the learner opens the Known Words page
- **THEN** the heading "Known Words (2)" is shown
- **WHEN** the learner clicks "Delete word" in the row of "remove"
- **THEN** the heading "Known Words (1)" is shown and the table lists only "keep"
- **AND** the product remembers exactly one known word, "keep" translated as "tart"

#### Scenario: Deleting the last word, which contains special characters

- **GIVEN** a signed-in learner with only the known word "und/oder 100 %?", on the Known Words page
- **WHEN** the learner clicks "Delete word" in its row
- **THEN** the heading "Known Words (0)" and the text "No known words yet" are shown
- **AND** the product remembers no known word

#### Scenario: A word deleted in another tab

- **GIVEN** a signed-in learner with the known words "haus" and "baum", with the Known Words page open in two browser tabs that both show them
- **AND** the learner has deleted "haus" in the first tab
- **WHEN** the learner clicks "Delete word" in the row of "haus" in the second tab
- **THEN** the second tab's table lists only "baum"
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Clearing all known words

While there is at least one known word, the list part SHALL offer a button "Clear all known words".
It SHALL ask in a dialog titled "Confirmation": "Delete all N known words?", N being the number of
known words. The dialog offers "No" and "Yes". "Yes" closes it, deletes every known word for good,
shows the empty state without reloading the page and removes the message of the last import. "No", or
closing the dialog in any other way, such as with Escape, SHALL keep all words.

#### Scenario: Can clear all words

- **GIVEN** a signed-in learner with the known words "one" translated as "egy", "two" as "kettő" and "three" as "három"
- **WHEN** the learner opens the Known Words page
- **THEN** the heading "Known Words (3)" is shown
- **WHEN** the learner clicks "Clear all known words"
- **THEN** a dialog titled "Confirmation" is shown with the text "Delete all 3 known words?"
- **WHEN** the learner clicks "Yes"
- **THEN** the heading "Known Words (0)" and the text "No known words yet" are shown
- **AND** the product remembers no known word

#### Scenario: Clearing removes the message of the last import

- **GIVEN** a signed-in learner without known words, on the Known Words page
- **WHEN** the learner enters "Haus, ház" as "Words to import" and clicks "Import"
- **THEN** "1 new words imported" is shown
- **WHEN** the learner clicks "Clear all known words" and then "Yes"
- **THEN** "No known words yet" is shown
- **AND** "1 new words imported" is no longer shown

#### Scenario: Answering No or pressing Escape keeps the words

- **GIVEN** a signed-in learner with the known words "haus" and "baum", on the Known Words page
- **WHEN** the learner clicks "Clear all known words" and then "No"
- **THEN** the "Confirmation" dialog closes and the heading "Known Words (2)" is still shown
- **WHEN** the learner clicks "Clear all known words" and presses Escape
- **THEN** the "Confirmation" dialog closes and the heading "Known Words (2)" is still shown
- **AND** the product still remembers the known words "baum" and "haus"

### Requirement: Who may see and change known words

Listing, importing, deleting and clearing known words SHALL each require a signed-in learner allowed
to create decks. A learner without that permission is refused as forbidden and nothing changes.

#### Scenario: Known words require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the known word "haus"
- **WHEN** the learner's request asks for the list of known words
- **THEN** the request is refused as forbidden
- **WHEN** requests from the app's own site ask to import "Baum, fa", to delete "haus" and to clear all known words
- **THEN** each request is refused as forbidden
- **AND** the product still remembers exactly one known word, "haus"
