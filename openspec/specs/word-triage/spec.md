# word-triage Specification

## Purpose

Word triage sources: uploading a word frequency list as a JSON file, leaving out the words that are already known or already have a card, telling the learner what is left, and keeping those words until the learner decides on them.

## Requirements

### Requirement: Adding a word triage source

Once "Word Triage" is chosen as the source type, the "Add Source" dialog SHALL show under "Content" the text "Cards are
added by importing a word list JSON after creating the source." It SHALL offer no "Format Type", no place to choose a
PDF, no "Start Page" and no "Practice typing the answer". The new source SHALL have no format type, start at page 1 and
have typing practice turned off. Besides what every source needs, nothing is required.

#### Scenario: Creates a word triage source restricted to vocabulary cards

- **GIVEN** a signed-in learner on the Sources page without a source named "Roman B1"
- **WHEN** the learner clicks "Add Source", enters the name "Roman B1" and chooses the source type "Word Triage" and the language level "B1 - Intermediate"
- **THEN** the text "Cards are added by importing a word list JSON after creating the source." is shown
- **AND** no "Format Type", no text "PDF files only", no "Start Page" and no "Practice typing the answer" is shown
- **WHEN** the learner clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Roman B1" with the level "B1" without reloading
- **AND** the product remembers a word triage source with the identifier roman-b1, the card types Vocabulary only, no format type and typing practice turned off
- **WHEN** the learner clicks "Actions for Roman B1" and chooses "Import Words"
- **THEN** the Import Words page of roman-b1 is shown, with its address naming the source roman-b1
- **AND** the heading "Drop a word list" is shown

#### Scenario: Typing practice chosen before is not kept

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Roman B1", the source type "JSON", the card type "Vocabulary" and the level "B1 - Intermediate" and checked "Practice typing the answer"
- **WHEN** the learner chooses the source type "Word Triage" instead and clicks "Create"
- **THEN** the product remembers the word triage source roman-b1 with typing practice turned off

### Requirement: Card type in the dialogs of a word triage source

While the source type is "Word Triage", "Card Types" SHALL show "Vocabulary" as chosen, in place of whatever was chosen
before, and SHALL NOT be changeable. When another source type is chosen instead, it SHALL be changeable again, with
"Vocabulary" still chosen.

#### Scenario: The source type decides the card type

- **GIVEN** a signed-in learner who opened the "Add Source" dialog and chose the card types "Speech" and "Simple"
- **WHEN** the learner chooses the source type "Word Triage"
- **THEN** "Card Types" shows only "Vocabulary" and cannot be changed
- **WHEN** the learner chooses the source type "JSON" instead
- **THEN** "Card Types" shows only "Vocabulary" and can be changed

#### Scenario: No card type has to be chosen

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **WHEN** the learner enters the name "Roman B1" and chooses the source type "Word Triage"
- **THEN** the "Create" button is disabled
- **WHEN** the learner chooses the language level "B1 - Intermediate"
- **THEN** the "Create" button is enabled

### Requirement: Word triage sources hold vocabulary cards only

A word triage source SHALL have exactly the card type Vocabulary. Asking without the dialog to add one with other card
types, or to give an existing one other or more card types, SHALL be refused as invalid, and nothing is added or changed.

#### Scenario: Word triage sources accept vocabulary cards only

- **GIVEN** a signed-in learner allowed to create decks, with the word triage source "Word Triage A1" (identifier word-triage-a1, level A1), and without a source with the identifier speech-word-triage
- **WHEN** a request from the app's own site asks to create a word triage source named "Speech Word Triage" with the level A1 and the card type Speech
- **THEN** the request is refused as invalid
- **AND** no source with the identifier speech-word-triage exists
- **WHEN** a request from the app's own site asks to change word-triage-a1 to have the card types Vocabulary and Speech
- **THEN** the request is refused as invalid
- **AND** the product remembers the source word-triage-a1 with the card types Vocabulary only

### Requirement: Editing a word triage source

For a word triage source the "Edit Source" dialog SHALL show "Word Triage" as the "Source Type", not changeable, and the
same card type, text and fields as when adding one. Saving SHALL keep the words waiting at the source.

#### Scenario: The Edit Source dialog of a word triage source

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1, level A1), at which only the word "sehen" waits
- **WHEN** the learner clicks "Actions for Word Triage A1" and chooses "Edit"
- **THEN** "Source Type" shows "Word Triage" and "Card Types" shows "Vocabulary", and neither can be changed
- **AND** the text "Cards are added by importing a word list JSON after creating the source." is shown, and no "Format Type", "Start Page" or "Practice typing the answer"
- **WHEN** the learner changes the name to "Roman A1", clicks "Update" and chooses "Import Words" in the actions menu of "Roman A1"
- **THEN** the heading "sehen" and the count "Remaining: 1" are shown

### Requirement: Adding a word triage source under a taken identifier

When a word triage source is added whose identifier already belongs to another source (see "Adding a source under a
taken identifier" in `source-management`), that source SHALL become a word triage source with the card type Vocabulary
only and without a format type. Its cards, and words already waiting at it, SHALL be kept.

#### Scenario: A JSON source becomes a word triage source

- **GIVEN** a signed-in learner with the JSON source "Roman" (identifier roman, card types Vocabulary and Simple) holding the vocabulary card lernen-tanulni
- **WHEN** the learner adds a source named "roman" with the source type "Word Triage" and the level "B1 - Intermediate"
- **THEN** the Sources page lists exactly one source with the identifier roman, which still holds the card lernen-tanulni
- **AND** the product remembers it as a word triage source with the card types Vocabulary only
- **AND** its actions menu offers "Import Words" and no "Pages"

#### Scenario: A word triage source is added again

- **GIVEN** a signed-in learner with the word triage source "Roman" (identifier roman, level A2), at which only the word "sehen" waits
- **WHEN** the learner adds a source named "Roman" with the source type "Word Triage" and the level "B1 - Intermediate" and chooses "Import Words" in its actions menu
- **THEN** the heading "sehen" and the count "Remaining: 1" are shown

### Requirement: Import Words only for word triage sources

The actions menu of a word triage source SHALL offer "Import Words", which opens the source's Import Words page, in the
place where other sources offer "Pages". It SHALL NOT offer "Pages", because such a source has none. Sources of other
types SHALL NOT offer "Import Words".

#### Scenario: Word import is only offered for word triage sources

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1) and the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner clicks "Actions for Goethe A1" on the Sources page
- **THEN** the menu offers "Pages" and no "Import Words"
- **WHEN** the learner presses Escape and clicks "Actions for Word Triage A1"
- **THEN** the menu offers exactly "Cards", "Import Words", "Edit" and "Delete", in this order
- **WHEN** the learner opens the Import Words page of goethe-a1 by its address
- **THEN** the heading "Word triage is not available here" is shown and no heading "Drop a word list"

### Requirement: Import Words page

The Import Words page SHALL have the main heading "Word triage", the source's name below it, a link "Back to sources" to
the Sources page, and the browser tab title "Word Triage | Learn language". It SHALL show no source switcher. It SHALL be
reachable directly by its address and survive a reload. While the source and its waiting words are loading, it SHALL show
an indicator named "Loading word queue" instead of its content.

#### Scenario: The page of a source without waiting words

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner opens the Import Words page of word-triage-a1 by its address
- **THEN** the main heading "Word triage", the name "Word Triage A1" and the heading "Drop a word list" are shown
- **AND** the browser tab title is "Word Triage | Learn language"
- **WHEN** the learner clicks "Back to sources"
- **THEN** the Sources page is shown

#### Scenario: Loading takes a while

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only the word "sehen" waits, and the product answering slowly
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the indicator "Loading word queue" is shown, and neither "Drop a word list" nor "sehen"
- **WHEN** the words have been loaded
- **THEN** the heading "sehen" is shown and the indicator is gone

### Requirement: Import Words page of another kind of source

Opened for a source that is no word triage source, the Import Words page SHALL show, instead of a place to upload, the
heading "Word triage is not available here", the text "Only word triage sources can import a word list." and a second
link "Back to sources".

#### Scenario: The page of a PDF source

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens the Import Words page of goethe-a1 by its address
- **THEN** the heading "Word triage is not available here" and the text "Only word triage sources can import a word list." are shown
- **AND** no heading "Drop a word list" is shown
- **WHEN** the learner clicks "Back to sources" below the text
- **THEN** the Sources page is shown

### Requirement: When the waiting words cannot be loaded

When the waiting words cannot be loaded, also because the address names no source of the learner, the Import Words page
SHALL show the heading "Could not load the word queue" and a button "Try again", which loads them again, and no place to
upload. The app SHALL also show its notification beginning with "An error occurred." (see `app-shell`).

#### Scenario: Trying again after a failure

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only the word "sehen" waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and loading the words fails with the reason "Service unavailable"
- **THEN** the heading "Could not load the word queue" is shown and a notification shows "An error occurred." followed by "Service unavailable"
- **WHEN** the learner clicks "Try again" and loading succeeds
- **THEN** the heading "sehen" is shown and the heading "Could not load the word queue" is not

#### Scenario: An unknown source

- **GIVEN** a signed-in learner without a source with the identifier no-such-source
- **WHEN** the learner opens the Import Words page of no-such-source by its address
- **THEN** the heading "Could not load the word queue" is shown and no heading "Drop a word list"

### Requirement: Choosing a word list

While no words wait and "Triage complete" is not shown (see "Triage complete"), the Import Words page SHALL show an area
with the heading "Drop a word list", the text of the scenario below and the button "Choose JSON file". The learner
chooses a file by dropping it on the area or by picking it with the button, which offers JSON files; of several dropped
files the first counts. The file's name SHALL be shown in the area, and a valid list SHALL be uploaded at once.

#### Scenario: What the area shows

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the heading "Drop a word list", the text "Drag the analyzer JSON here, or pick it from your device. Words you already know and words that already have a card are filtered out automatically." and the button "Choose JSON file" are shown

#### Scenario: Dropping files

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner drops the files "eins.json" with the only word "sehen" (count 39, no sentences) and "zwei.json" with the only word "denken" (count 29, no sentences) together, in this order, on the area
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" and the heading "sehen" are shown
- **AND** exactly the word "sehen" waits at word-triage-a1

#### Scenario: The same file again after correcting it

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1), who picked the file "words.json" with the content {"words": []} and sees "The word list is empty."
- **WHEN** the learner adds the word "sehen" (count 39, no sentences) to "words.json" and picks the file again
- **THEN** the heading "sehen" is shown and the message is gone

### Requirement: What a word list is

A word list SHALL be a JSON object with an array "words", or such an array itself. Each word is an object with "lemma",
the German word in its basic form, "count", how often it occurs in the text, and "sentences", an array of example
sentences, which may be empty. It can also have "word_type", such as "verb", and "article". Anything else in the file,
and a word type or article that is no text or is blank, SHALL be ignored.

#### Scenario: A list as the analyzer writes it

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1), without known words and cards
- **WHEN** the learner picks the file "words.json" with the content {"schema_version": 1, "generated_at": "2026-08-21T14:49:52Z", "total_words": 1, "words": [{"lemma": "Geschichte", "pos": "NOUN", "word_type": "noun", "article": "die", "count": 25, "sentences": ["Die Geschichte ist lang."]}]}
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" is shown
- **AND** the product remembers that "Geschichte" waits at word-triage-a1, with the word type "noun", the article "die", the count 25 and the sentence "Die Geschichte ist lang."

#### Scenario: Only an array, without the optional details

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1), without known words and cards
- **WHEN** the learner picks the file "words.json" with the content [{"lemma": "sehen", "count": 39, "sentences": [], "word_type": 7, "article": " "}]
- **THEN** the heading "sehen" is shown
- **AND** the product remembers that "sehen" waits at word-triage-a1 with the count 39, without a word type, an article or sentences

### Requirement: Files that are no word list

A file that is no word list SHALL NOT be uploaded. The area SHALL show a message instead, until another file is chosen:
"Invalid JSON: " followed by the reason when it is no JSON, "Expected an object with a "words" array." when it has no
such array, and "The word list is empty." when the array has no words. The content counts, not the file's name.

#### Scenario: Other files

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner drops the file "notes.txt", which holds the text "sehen, denken", on the area
- **THEN** a message beginning with "Invalid JSON: " and the file name "notes.txt" are shown
- **WHEN** the learner picks the file "other.json" with the content {"lemmas": ["sehen"]}
- **THEN** only the message "Expected an object with a "words" array." is shown
- **WHEN** the learner picks the file "empty.json" with the content []
- **THEN** only the message "The word list is empty." is shown
- **AND** no words wait at word-triage-a1, and the heading "Drop a word list" is still shown

### Requirement: Problems of single words

When words of the list are not as they have to be, the whole file SHALL be rejected with one line per problem, in the
order of the words, numbered from 1. For a word these are, in this order: "Word N: "lemma" must be a non-empty string."
(also when blank), "Word N: "count" must be a number." and "Word N: "sentences" must be an array of strings.", or only
"Word N: expected an object.". After five problems a last line SHALL say "… and N more problems."

#### Scenario: Rejects a file that does not match the word list schema

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner picks the file "words.json" with the content {"words": [{"lemma": "sehen"}]}
- **THEN** the message shows the lines "Word 1: "count" must be a number." and "Word 1: "sentences" must be an array of strings."
- **AND** no words wait at word-triage-a1

#### Scenario: Many problems

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner picks the file "words.json" with the content [{"lemma": "sehen", "count": 39, "sentences": []}, "denken", {"lemma": " ", "count": "29", "sentences": [1]}, {}]
- **THEN** the message shows exactly these lines: "Word 2: expected an object.", "Word 3: "lemma" must be a non-empty string.", "Word 3: "count" must be a number.", "Word 3: "sentences" must be an array of strings.", "Word 4: "lemma" must be a non-empty string." and "… and 2 more problems."
- **AND** no words wait at word-triage-a1

### Requirement: Summary of an upload

After an upload the page SHALL show "<A> words in file · <B> to triage · <C> already known · <D> already have cards · <E>
duplicates", with the same words for every number. Every word of the file SHALL count once, so B, C, D and E add up to A.
The summary SHALL be gone when the page is opened again or reloaded.

#### Scenario: Everything is new

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, sentence "Wir denken an dich.") and "Geschichte" (count 25, article "die", sentence "Die Geschichte ist lang.")
- **THEN** "3 words in file · 3 to triage · 0 already known · 0 already have cards · 0 duplicates" is shown
- **AND** the heading "sehen", the sentence "Ich kann dich sehen." and the count "Remaining: 3" are shown, and no heading "Drop a word list"
- **WHEN** the learner reloads the page
- **THEN** the heading "sehen" and the count "Remaining: 3" are shown, and no summary

#### Scenario: Skips words that are already known or already have a card

- **GIVEN** a signed-in learner with the known word "sehen" and the word triage source "Word Triage A1" (identifier word-triage-a1) holding the vocabulary card denken-gondolkodni for the verb "denken", translated as "gondolkodni"
- **WHEN** the learner chooses "Import Words" in the actions menu of "Word Triage A1" and picks a word list with "sehen" (count 39, sentence "Ich kann dich sehen."), "denken" (count 29, sentence "Wir denken an dich.") and "Geschichte" (count 25, sentence "Die Geschichte ist lang.")
- **THEN** "3 words in file · 1 to triage · 1 already known · 1 already have cards · 0 duplicates" is shown
- **AND** the heading "Geschichte" and the count "Remaining: 1" are shown
- **AND** exactly the word "Geschichte" waits at word-triage-a1

### Requirement: Words already known

An uploaded word SHALL count as already known when it is one of the learner's known words (see `known-words`), ignoring
upper and lower case and surrounding spaces. The whole word is compared, and the article given for it plays no part. A
word that is known and also waits or has a card SHALL count as already known.

#### Scenario: How known words are compared

- **GIVEN** a signed-in learner with the known words "geschichte", "der film" and "denken", and the word triage source "Word Triage A1" (identifier word-triage-a1) holding the vocabulary card denken-gondolkodni for "denken", translated as "gondolkodni"
- **WHEN** the learner uploads a word list with "Geschichte" (count 25, article "die"), "Film" (count 20, article "der") and " Denken " (count 10), without sentences, at word-triage-a1
- **THEN** "3 words in file · 1 to triage · 2 already known · 0 already have cards · 0 duplicates" is shown
- **AND** exactly the word "Film" waits at word-triage-a1

### Requirement: Words that already have a card

An uploaded word SHALL have a card when the identifier of a card begins with what the rule of "Identifier of a looked-up
word's card" in `ebook-dictionary` gives for the German word, followed by "-". The card's meaning therefore makes no
difference. Whose cards count is as in "Whose cards count" in `page-card-extraction`, for the source of the upload.

#### Scenario: Any meaning counts, and articles and accents make no difference

- **GIVEN** a signed-in learner without known words, and the word triage source "Word Triage A1" (identifier word-triage-a1) holding the vocabulary cards bank-pad for "die Bank", translated as "pad", tur-ajto for "die Tür", translated as "ajtó", and banken-bankok for "Banken", translated as "bankok"
- **WHEN** the learner uploads a word list with "Bank" (count 9), "die Tür" (count 8) and "Ban" (count 7), without sentences, at word-triage-a1
- **THEN** "3 words in file · 1 to triage · 0 already known · 2 already have cards · 0 duplicates" is shown
- **AND** exactly the word "Ban" waits at word-triage-a1

#### Scenario: Cards of the source's group count, cards of other sources do not

- **GIVEN** a signed-in learner without known words, the source group "Goethe" with the word triage source "Word Triage A1" (identifier word-triage-a1) and the JSON source "Goethe A1" holding the draft card sehen-latni for "sehen", translated as "látni", and the card film-film for "Film", translated as "film", marked as known, and the JSON source "Menschen A1" without a group holding the card denken-gondolkodni for "denken", translated as "gondolkodni"
- **WHEN** the learner uploads a word list with "sehen" (count 39), "denken" (count 29) and "Film" (count 20), without sentences, at word-triage-a1
- **THEN** "3 words in file · 1 to triage · 0 already known · 2 already have cards · 0 duplicates" is shown
- **AND** exactly the word "denken" waits at word-triage-a1

### Requirement: Duplicates

A word SHALL wait at a source at most once, ignoring upper and lower case and surrounding spaces. Of a word repeated in
the file, the first SHALL be treated as the word and every further one count as a duplicate, whatever becomes of the
first. A word waiting at the source, or decided there in a triage not finished yet, SHALL be a duplicate unless it is
known, even if it has a card, and keep what was remembered for it. Words of other sources play no part.

#### Scenario: Repeated words in one file

- **GIVEN** a signed-in learner with the known word "sehen" and no cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with, in this order, "sehen" (count 39), "Essen" (count 12, article "das", sentence "Das Essen ist gut."), "essen" (count 30, sentence "Wir essen Brot.") and "Sehen" (count 2)
- **THEN** "4 words in file · 1 to triage · 1 already known · 0 already have cards · 2 duplicates" is shown
- **AND** exactly the word "Essen" waits at word-triage-a1, with the count 12 and the sentence "Das Essen ist gut."

#### Scenario: The same list in a second tab

- **GIVEN** a signed-in learner without known words and cards, with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show "Drop a word list"
- **AND** the learner has uploaded a word list with "sehen" (count 39) in the first tab
- **WHEN** the learner picks a word list with "sehen" (count 5) and "denken" (count 29) in the second tab
- **THEN** the second tab shows "2 words in file · 1 to triage · 0 already known · 0 already have cards · 1 duplicates" and the count "Remaining: 2"
- **AND** "sehen" waits at word-triage-a1 with the count 39

#### Scenario: The same word at another source

- **GIVEN** a signed-in learner without known words and cards, with the word triage sources "Roman" (identifier roman), at which "sehen" waits, and "Serie" (identifier serie), both in the source group "Goethe"
- **WHEN** the learner uploads a word list with "sehen" (count 4) at serie
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" is shown

#### Scenario: Words decided in another tab

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show "Drop a word list"
- **AND** the learner has uploaded a word list with "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25), without sentences, in the first tab, and decided there that "sehen" is known and "denken" is one to learn
- **WHEN** the learner picks a word list with "sehen" (count 5), "denken" (count 4) and "Film" (count 3), without sentences, in the second tab
- **THEN** the second tab shows "3 words in file · 1 to triage · 1 already known · 0 already have cards · 1 duplicates", the heading "Geschichte" and the counts "Known: 1", "New cards: 1" and "Remaining: 2"

### Requirement: What is remembered of a waiting word

For every word to triage the product SHALL remember the word as written in the file, its word type and article if given,
its count and its first five sentences that are not blank, in their order, all without surrounding spaces. The article
SHALL be kept in lower case. Of a count with a fraction the whole part SHALL be kept.

#### Scenario: Details of a word

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with the word " Geschichte ", the word type "noun", the article "Die", the count 25.9 and the sentences "Satz eins.", " ", " Satz zwei. ", "Satz drei.", "Satz vier.", "Satz fünf." and "Satz sechs."
- **THEN** the product remembers that "Geschichte" waits at word-triage-a1, with the word type "noun", the article "die", the count 25 and exactly the sentences "Satz eins.", "Satz zwei.", "Satz drei.", "Satz vier." and "Satz fünf.", in this order

### Requirement: The words that wait

While words wait at the source, the Import Words page SHALL show, instead of the area for a word list, the word that is
next as a heading, without its article, and its first sentence if it has one, both on the front of a flashcard (see
"Turning the flashcard"), and the count "Remaining: N" of all waiting words that are not decided yet. Next is the word
with the highest count, and among equal counts the first in alphabetical order.

#### Scenario: The most frequent word is next

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, uploaded in this order, "denken" (count 29, sentence "Wir denken an dich."), "Geschichte" (count 39, article "die", sentences "Die Geschichte ist lang." and "Ich kenne die Geschichte.") and "sehen" (count 12, no sentences)
- **WHEN** the learner chooses "Import Words" in the actions menu of "Word Triage A1"
- **THEN** the heading "Geschichte", the sentence "Die Geschichte ist lang." and the count "Remaining: 3" are shown
- **AND** neither "Ich kenne die Geschichte." nor the heading "Drop a word list" is shown

#### Scenario: Words that are equally frequent

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "denken" (count 29), "bauen" (count 29) and "sehen" (count 12), without sentences
- **THEN** the heading "bauen" and the count "Remaining: 3" are shown, and no sentence

#### Scenario: A word that becomes known keeps waiting

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only the word "sehen" waits
- **WHEN** the learner imports "sehen" on the Known Words page and opens the Import Words page of word-triage-a1
- **THEN** the heading "sehen" and the count "Remaining: 1" are shown

### Requirement: Nothing new in a list

When an upload leaves no word to triage, the app SHALL show the notification "No new words to triage in this file" in
addition to the summary. When no words wait and no decisions are remembered (see "Decisions are kept until the triage is
finished"), the area for a word list SHALL stay, so that another file can be chosen.

#### Scenario: A list of known words

- **GIVEN** a signed-in learner with the known words "sehen" and "denken", on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner picks a word list with "sehen" (count 39) and "denken" (count 29), without sentences
- **THEN** the notification "No new words to triage in this file" is shown
- **AND** "2 words in file · 0 to triage · 2 already known · 0 already have cards · 0 duplicates" and the heading "Drop a word list" are shown

### Requirement: While a word list is being uploaded

While a word list is being uploaded, the area SHALL show an indicator named "Staging words" and the file's name, and
"Choose JSON file" SHALL be disabled.

#### Scenario: The upload takes a while

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1), and the product answering slowly
- **WHEN** the learner picks the file "words.json" with the word "sehen" (count 39, no sentences)
- **THEN** the indicator "Staging words" and the name "words.json" are shown, and "Choose JSON file" is disabled
- **WHEN** the upload has finished
- **THEN** the heading "sehen" is shown and the indicator is gone

### Requirement: Uploads that fail

When an upload fails, none of its words SHALL wait. The app SHALL show the notification "Could not stage the word list"
and its notification beginning with "An error occurred." (see `app-shell`), no summary SHALL be shown for it, and the
learner can choose a file again. An upload with a word, word type or article of more than 255 characters SHALL fail as a
whole.

#### Scenario: Trying again after a failed upload

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner picks a word list with "sehen" (count 39, no sentences) and the upload fails with the reason "Service unavailable"
- **THEN** the notifications "Could not stage the word list" and "An error occurred." followed by "Service unavailable" are shown
- **AND** the heading "Drop a word list" and an enabled button "Choose JSON file" are shown, and no summary
- **WHEN** the learner picks the same file again and the upload succeeds
- **THEN** the heading "sehen" and the count "Remaining: 1" are shown

#### Scenario: A word that is too long

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner picks a word list with "sehen" (count 39) and a word made of the letter "a" 256 times (count 1), without sentences
- **THEN** the notification "Could not stage the word list" is shown
- **AND** no words wait at word-triage-a1

### Requirement: Long word lists

A word list of up to 10 MB SHALL be accepted, however many words it has.

#### Scenario: The words of a whole novel

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list of 9 MB with 15,000 different words, each with five sentences
- **THEN** "15000 words in file · 15000 to triage · 0 already known · 0 already have cards · 0 duplicates" and the count "Remaining: 15000" are shown

### Requirement: How long words wait

A word SHALL wait for 14 days from its upload, also when the service starts again. After that it SHALL no longer be shown
or count as a duplicate, and be deleted for good within about an hour. Deleting its source SHALL delete it too. Words
waiting at a source SHALL NOT keep the source from being deleted.

#### Scenario: Words after 13 and after 15 days

- **GIVEN** a signed-in learner without known words and cards, with the word triage sources "Roman" (identifier roman), at which "sehen" waits, uploaded 13 days ago, and "Serie" (identifier serie), at which "denken" waited, uploaded 15 days ago
- **WHEN** the learner opens the Import Words page of roman
- **THEN** the heading "sehen" and the count "Remaining: 1" are shown
- **WHEN** the learner opens the Import Words page of serie
- **THEN** the heading "Drop a word list" is shown
- **WHEN** the learner picks a word list with "denken" (count 29, no sentences)
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" is shown

#### Scenario: The source is deleted

- **GIVEN** a signed-in learner with the word triage source "Roman" (identifier roman) without cards, at which "sehen" waits
- **WHEN** the learner deletes "Roman", confirming with "Yes", adds a source named "Roman" with the source type "Word Triage" and the level "B1 - Intermediate" and chooses "Import Words" in its actions menu
- **THEN** the heading "Drop a word list" is shown and no heading "sehen"

### Requirement: Import Words on a phone

On a phone-sized screen everything on the Import Words page SHALL fit the screen width, and the page SHALL NOT scroll
sideways, also with a long word, a long sentence or a message with several lines.

#### Scenario: A long word on a phone

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the heading "Drop a word list" and the button "Choose JSON file" are entirely within the screen width
- **WHEN** the learner picks a word list with "Donaudampfschifffahrtsgesellschaft" (count 3, sentence "Die Donaudampfschifffahrtsgesellschaft wurde vor fast zweihundert Jahren in Wien gegründet.")
- **THEN** the summary, the word, its sentence and the count "Remaining: 1" are entirely within the screen width, and the page does not scroll sideways

### Requirement: Who may use word triage

Seeing the waiting words of a source and uploading a word list SHALL require a signed-in learner allowed to create decks;
anyone else is refused as forbidden, and nothing is added.

#### Scenario: Word triage requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only the word "sehen" waits
- **WHEN** requests from the app's own site ask for the waiting words of word-triage-a1 and to upload the word "denken" with the count 29 and no sentences there
- **THEN** both requests are refused as forbidden
- **AND** exactly the word "sehen" waits at word-triage-a1

### Requirement: Requests about words that make no sense

Asking without the page for the waiting words of a source that is no word triage source, or to upload words to one, SHALL
be refused as invalid, and for a source that does not exist as not found. Uploading no words, or a word that is blank,
SHALL be refused as invalid. When refused, nothing is added.

#### Scenario: Requests for sources that are not word triage sources are rejected

- **GIVEN** a signed-in learner allowed to create decks, with the PDF source "Goethe A1" (identifier goethe-a1) and without a source with the identifier no-such-source
- **WHEN** requests from the app's own site ask for the waiting words of goethe-a1 and to upload the word "sehen" with the count 3 and no sentences there
- **THEN** both requests are refused as invalid
- **AND** no words wait at goethe-a1
- **WHEN** the same is asked for no-such-source
- **THEN** both requests are refused as not found

#### Scenario: Uploading nothing

- **GIVEN** a signed-in learner allowed to create decks, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** requests from the app's own site ask to upload there first no words at all and then the words "sehen" and " ", each with the count 3 and no sentences
- **THEN** both requests are refused as invalid
- **AND** no words wait at word-triage-a1

### Requirement: Turning the flashcard

The word that is next SHALL be on a flashcard, a control named "Flashcard" that tells assistive technology whether it is
turned. Clicking or tapping it SHALL turn it to its back, and again to its front. On the back the heading SHALL be the
word after its article, if it has one, and the first sentence SHALL still be shown. Every word that becomes next SHALL
start on the front. Turning decides nothing.

#### Scenario: The card flips to reveal the article on the back

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **THEN** the heading "sehen" and "Ich kann dich sehen." are shown, and neither "Wir sehen den Film." nor a "Word type" label
- **WHEN** the learner clicks "Flashcard"
- **THEN** the heading "sehen" is still shown, and the "Word type" label reads "Ige"
- **WHEN** the learner presses the left arrow key twice
- **THEN** the heading "Geschichte" and "Die Geschichte ist lang." are shown, and no "Word type" label
- **WHEN** the learner clicks "Flashcard"
- **THEN** the heading "die Geschichte" and "Die Geschichte ist lang." are shown, and the "Word type" label reads "Főnév"
- **WHEN** the learner presses Enter
- **THEN** the heading "Geschichte" is shown and the heading "die Geschichte" is not
- **AND** "Geschichte" still waits at word-triage-a1 with the article "die"

### Requirement: Details on the back of the flashcard

The back SHALL show the word type as a label named "Word type" with its Hungarian name (see "Hungarian word type names"
in `card-study`), upper and lower case making no difference, and the count as "N×", named "N occurrences in the source".
A word without a word type, or with another one than those, SHALL have no such label. The front SHALL show neither.

#### Scenario: Count and word type

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait "schnell" (count 12, word type "ADJECTIVE", no sentences) and "gemäß" (count 7, word type "adposition", no sentences)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the heading "schnell" is shown, and neither "12×" nor a "Word type" label
- **WHEN** the learner clicks "Flashcard"
- **THEN** the "Word type" label reads "Melléknév", and "12×", named "12 occurrences in the source", is shown
- **WHEN** the learner clicks "I know this word" and then "Flashcard"
- **THEN** the heading "gemäß" and "7×" are shown, and no "Word type" label

### Requirement: Gender colour of a noun

On the back, a word with the article "der" SHALL be shown in blue, with "die" in red and with "das" in green, the colours
of the genders in `card-study`. On the front, and with another or no article, it SHALL have the regular text colour.

#### Scenario: Each article has its colour

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "Film" (count 40, article "der"), "Geschichte" (count 30, article "die"), "Haus" (count 20, article "das") and "sehen" (count 10, no article)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** "Film" is shown in the regular text colour
- **WHEN** the learner clicks "Flashcard"
- **THEN** "der Film" is shown in blue
- **WHEN** the learner clicks "I know this word" and then "Flashcard", three times in a row
- **THEN** "die Geschichte" is shown in red, then "das Haus" in green and then "sehen" in the regular text colour

### Requirement: Words behind the flashcard

Up to two words that follow SHALL be visible behind the flashcard as a stack of cards, so the learner sees that more are
coming. They SHALL NOT be announced to assistive technology and cannot be clicked.

#### Scenario: The stack gets smaller

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** two cards are visible behind the flashcard, and "sehen" is the only word that is a heading
- **WHEN** the learner clicks "I know this word"
- **THEN** one card is visible behind the flashcard of "denken"
- **WHEN** the learner clicks "I know this word"
- **THEN** no card is visible behind the flashcard of "Geschichte"

### Requirement: Deciding on a word

Below the flashcard the page SHALL offer the button "I know this", named "I know this word", for a word the learner knows,
and "Learn it", named "Add as new card", for a word to learn. Either SHALL decide on the word shown, whichever side is
shown, and show the next word at once, without waiting for the decision to be saved. Once a decision is saved, the word
SHALL no longer wait at the source, also after a reload.

#### Scenario: Triages an imported word list into known words and draft cards

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **THEN** "3 words in file · 3 to triage · 0 already known · 0 already have cards · 0 duplicates", the heading "sehen", "Ich kann dich sehen." and the count "Remaining: 3" are shown
- **WHEN** the learner clicks "I know this word"
- **THEN** the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner clicks "Add as new card"
- **THEN** the heading "Geschichte" and the count "New cards: 1" are shown
- **WHEN** the learner clicks "I know this word"
- **THEN** the heading "Triage complete", "Marked as known: 2 · Draft cards created: 1" and "All decisions saved" are shown
- **AND** the product remembers exactly the known words "geschichte" and "sehen", both without a translation
- **AND** word-triage-a1 holds exactly one card, the draft denken-gondolkodni, and no words wait there

#### Scenario: Going on after a reload

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and reloads the page
- **THEN** the heading "denken" and the count "Remaining: 1" are shown

#### Scenario: The next word does not wait for the model

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which answers slowly, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card"
- **THEN** the heading "sehen" is shown before the model has answered

### Requirement: Words the learner knows

A word decided as known SHALL be added to the learner's known words by the rules of `known-words`: in lower case, once,
without its article and without a Hungarian translation. A comma in it SHALL stay part of the word. When it is a known
word by then, that one SHALL stay as it is, and the decision is saved all the same. No AI model SHALL be asked and no card
added.

#### Scenario: A noun is added without its article

- **GIVEN** a signed-in learner without known words and cards, without remembered AI calls, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Geschichte" (count 25, article "die", no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "Flashcard" and then "I know this word"
- **THEN** "All decisions saved" is shown
- **AND** the product remembers exactly one known word, "geschichte", without a translation, and no AI call
- **AND** word-triage-a1 has no cards

#### Scenario: The word is known by then

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Haus" (count 9, no sentences) waits, who has since imported "haus, ház" on the Known Words page
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "I know this word"
- **THEN** "All decisions saved" is shown and no notification beginning with "An error occurred."
- **AND** the product remembers exactly one known word, "haus" translated as "ház", and no words wait at word-triage-a1

### Requirement: Draft cards for words to learn

A word decided as one to learn SHALL become a draft vocabulary card of the source, from page 1, new and due at once like
"Scheduling of a created card" in `page-card-extraction`. It SHALL have the word without its article, its Hungarian
translation, and its first three sentences in their order as examples, each with its Hungarian translation. It SHALL have
no other translations, and no word type, gender, forms, chosen example or picture.

#### Scenario: What the draft card holds

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Geschichte" (count 25, word type "noun", article "die", sentences "Die Geschichte ist lang.", "Ich kenne die Geschichte.", "Er erzählt eine Geschichte." and "Das ist Geschichte.") waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" answers "történet" with "A történet hosszú.", "Ismerem a történetet." and "Elmesél egy történetet."
- **THEN** "All decisions saved" is shown
- **AND** word-triage-a1 holds exactly one card, geschichte-tortenet, a draft vocabulary card from page 1 in the new state with 0 repetitions, due at the time of the click, give or take one minute
- **AND** it has the German word "Geschichte", the Hungarian translation "történet" and exactly the examples "Die Geschichte ist lang." with "A történet hosszú.", "Ich kenne die Geschichte." with "Ismerem a történetet." and "Er erzählt eine Geschichte." with "Elmesél egy történetet."
- **AND** it has no English or Swiss German translation, no word type and no gender
- **AND** the product remembers no known word

#### Scenario: A word without sentences

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" answers "gondolkodni"
- **THEN** word-triage-a1 holds exactly one card, the draft denken-gondolkodni, translated as "gondolkodni" and without examples

### Requirement: Translating a word to learn

The word and the sentences that become examples SHALL be translated into Hungarian in one request by the rules of
"Translations fit for studying" in `draft-completion`. Only the primary model of the task Translation SHALL be asked,
once, as in "The primary translation model answers" in `ebook-dictionary`, and its answer SHALL be logged for that task.

#### Scenario: Only the primary model is asked

- **GIVEN** a signed-in learner without known words and cards, without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film.") waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gemini-3.1-pro-preview" answers "látni" with "Látlak téged." and "Megnézzük a filmet."
- **THEN** word-triage-a1 holds exactly one card, the draft sehen-latni
- **AND** the product remembers exactly one AI call, by "gemini-3.1-pro-preview" for Translation
- **AND** its request held "sehen", "Ich kann dich sehen." and "Wir sehen den Film."

### Requirement: Words to learn that have a card by then

The identifier of the card SHALL follow the rule of "Identifier of a looked-up word's card" in `ebook-dictionary`. When a
card with it exists, in any source and of any readiness, no card SHALL be added and that card SHALL stay as it is. The
decision is saved all the same and counts as one for a new card.

#### Scenario: A card of another source

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation, the JSON source "Menschen A1" (identifier menschen-a1) without a group, holding the vocabulary card denken-gondolkodni for "denken", translated as "gondolkodni", ready to study, and the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "denken" (count 29, word type "verb", sentence "Wir denken an dich.") waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **THEN** "Marked as known: 0 · Draft cards created: 1" and "All decisions saved" are shown
- **AND** word-triage-a1 has no cards, and denken-gondolkodni still belongs to menschen-a1, is ready to study and has no examples
- **AND** no words wait at word-triage-a1

### Requirement: Words that cannot be translated for a card

Deciding to learn a word SHALL fail when Translation has no enabled primary model, or when the model refuses, does not
answer or gives no or a blank translation of the word. No card SHALL be added and the word SHALL keep waiting (see
"Decisions that cannot be saved"). A refusal for billing reasons SHALL raise the provider's alert (see
`provider-billing-alerts`). A sentence the model leaves untranslated SHALL become an example without a translation.

#### Scenario: No model for Translation

- **GIVEN** a signed-in learner without known words and cards, without an enabled model for Translation, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card"
- **THEN** the heading "sehen", "Unsaved decisions: 1" and a notification beginning with "An error occurred." are shown
- **WHEN** the learner reloads the page
- **THEN** the heading "denken" and the count "Remaining: 2" are shown, and word-triage-a1 has no cards

#### Scenario: A billing refusal raises the alert

- **GIVEN** a signed-in learner without known words and cards and without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and OpenAI refuses with "You have no credits remaining."
- **THEN** "Unsaved decisions: 1" and the alert "OpenAI billing needs attention" are shown
- **AND** word-triage-a1 has no cards, and "denken" still waits there

#### Scenario: Incomplete answers

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card" twice, and "gpt-5.6-sol" answers for "denken" with a blank translation and "Rád gondolunk.", and for "Geschichte" with "történet" and no translated sentence
- **THEN** "Unsaved decisions: 1" is shown
- **AND** word-triage-a1 holds exactly one card, the draft geschichte-tortenet, with the only example "Die Geschichte ist lang." without a translation
- **AND** exactly the word "denken" waits at word-triage-a1

### Requirement: Draft cards are completed like others

The draft cards of a word triage source SHALL be shown in the draft view of its Cards page and completed there like every
vocabulary draft (see `draft-completion`): what they have stays, and what is missing is filled in.

#### Scenario: From the triage to a card in review

- **GIVEN** a signed-in learner without known words and cards and without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Translation and of Classification, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, word type "verb", sentence "Wir denken an dich.") waits
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **AND** the learner sees "All decisions saved", clicks "Review draft cards", then the header checkbox "Select all 1 cards" and "Complete 1 cards", and "gpt-5.6-sol" answers that "denken" is a verb and gives every translation it is asked for
- **THEN** the message "1 card(s) completed" is shown
- **AND** denken-gondolkodni is a verb that waits in review, still with the Hungarian translation "gondolkodni" and the example "Wir denken an dich." with "Rád gondolunk.", and now with English and Swiss German translations

### Requirement: Swiping the flashcard

Dragging the flashcard sideways, by finger or with the main mouse button, SHALL move it along. Letting go at least 110
pixels to the left of the start SHALL decide that the word is known, and as far to the right that it is one to learn.
From 24 pixels on the card SHALL show "Known" (left) or "Learn" (right). Let go earlier, it SHALL return to its place,
undecided and not turned. A drag of less than 8 pixels is a tap.

#### Scenario: Swiping left and right

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1 and drags the flashcard 150 pixels to the left
- **THEN** "Known" is visible on the card until the learner lets go
- **AND** then the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner drags the flashcard 150 pixels to the right
- **THEN** "Learn" is visible on the card until the learner lets go
- **AND** then the heading "Geschichte", the count "New cards: 1" and "All decisions saved" are shown
- **AND** the product remembers exactly the known word "sehen", and word-triage-a1 holds exactly the draft denken-gondolkodni

#### Scenario: Letting go too early

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Geschichte" (count 25, article "die", no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, drags the flashcard 60 pixels to the left and lets go
- **THEN** the heading "Geschichte" and the counts "Known: 0" and "Remaining: 1" are shown, and "Known" is not visible on the card
- **WHEN** the learner drags the flashcard 150 pixels to the right, back to 5 pixels from the start and lets go
- **THEN** the heading is still "Geschichte", not "die Geschichte", and the count "New cards: 0" is shown

### Requirement: Keyboard shortcuts

While a word is shown, the left arrow key and K SHALL decide that it is known, the right arrow key and N that it is one
to learn, and Enter SHALL turn the flashcard, as Space does when the flashcard has the focus. On a button or link with
the focus, Enter SHALL do what the button or link does. Below the buttons the page SHALL show "Tap the card or press
Enter to flip it. Swipe, or use ← / K for known, → / N for a new card, ⌫ to undo."

#### Scenario: Keyboard shortcuts decide candidates

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **THEN** the heading "sehen" and the text "Tap the card or press Enter to flip it. Swipe, or use ← / K for known, → / N for a new card, ⌫ to undo." are shown
- **WHEN** the learner presses the left arrow key
- **THEN** the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner presses the right arrow key
- **THEN** the heading "Geschichte", the count "New cards: 1" and "All decisions saved" are shown
- **AND** "sehen" is a known word, denken-gondolkodni is a draft card of word-triage-a1, and exactly the word "Geschichte" waits there

#### Scenario: Letters, Space and Enter on a button

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29), "Geschichte" (count 25, article "die") and "Film" (count 20, article "der")
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1 and presses K and then N
- **THEN** the heading "Geschichte" and the counts "Known: 1" and "New cards: 1" are shown
- **WHEN** the learner moves the focus to "Flashcard" and presses Space
- **THEN** the heading "die Geschichte" is shown
- **WHEN** the learner moves the focus to "I know this word" and presses Enter
- **THEN** the heading "Film", not "der Film", and the count "Known: 2" are shown

### Requirement: Progress of the triage

While a word is shown, the page SHALL show the counts "Known: N" and "New cards: N" of the decisions of the triage, next
to "Remaining: N", and a progress bar named "Triage progress" with the share of those decisions in all decided and
remaining words. They are the decisions remembered when the page was opened (see "Decisions are kept until the triage is
finished") and those made since. A decision SHALL count at once, before it is saved, and no longer once undone.

#### Scenario: Counting decisions

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29), "Geschichte" (count 25) and "Film" (count 20)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the counts "Known: 0", "New cards: 0" and "Remaining: 4" are shown, and "Triage progress" is at 0 %
- **WHEN** the learner clicks "I know this word"
- **THEN** the counts "Known: 1", "New cards: 0" and "Remaining: 3" are shown, and "Triage progress" is at 25 %
- **WHEN** the learner clicks "Add as new card"
- **THEN** the counts "Known: 1", "New cards: 1" and "Remaining: 2" are shown, and "Triage progress" is at 50 %

### Requirement: Saving decisions

Decisions SHALL be saved one after another, in the order they were made, also when the learner goes on to another page
of the app meanwhile. While one is being saved or undone, the page SHALL show "Saving decisions…", and once all are
saved "All decisions saved", also for decisions remembered from before. While no decision counts and nothing is being
saved, it SHALL show neither.

#### Scenario: Deciding faster than saving

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25), and the product answering slowly
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** neither "Saving decisions…" nor "All decisions saved" is shown
- **WHEN** the learner clicks "I know this word" twice in quick succession
- **THEN** the heading "Geschichte" and "Saving decisions…" are shown
- **WHEN** both decisions have been saved
- **THEN** "All decisions saved" is shown, and the product remembers exactly the known words "denken" and "sehen"

#### Scenario: Leaving the page while decisions are being saved

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25), and the product answering slowly
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" twice and then, while "Saving decisions…" is shown, "Back to sources"
- **THEN** soon after, the product remembers exactly the known words "denken" and "sehen", and exactly the word "Geschichte" waits at word-triage-a1

#### Scenario: Nothing left to save after undoing

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and reloads the page
- **THEN** the heading "denken" and "All decisions saved" are shown
- **WHEN** the learner clicks "I know this word" and then "Import another list", picks a word list with "Film" (count 20) and "Haus" (count 9), without sentences, clicks "I know this word" and then "Undo last decision"
- **THEN** the heading "Film" is shown, and soon after neither "Saving decisions…" nor "All decisions saved"

### Requirement: Decisions that cannot be saved

When a decision cannot be saved, its word SHALL keep waiting at the source, and nothing else is added. The page SHALL show
"Unsaved decisions: N", announced to assistive technology, instead of "All decisions saved", and the app its notification
beginning with "An error occurred." (see `app-shell`). The learner can go on deciding, and later decisions SHALL still be
saved. The word is shown again when the page is opened again, or as in "Importing another list".

#### Scenario: A decision that fails to save keeps the word in the queue

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), and clicks "I know this word", and saving the decision fails with the reason "Service unavailable"
- **THEN** the heading "denken", "Unsaved decisions: 1" and the notification "An error occurred." followed by "Service unavailable" are shown
- **WHEN** the learner clicks "I know this word" twice, and saving succeeds
- **THEN** the heading "Triage complete" and "Unsaved decisions: 1" are shown, and not "All decisions saved"
- **WHEN** the learner clicks "Import another list"
- **THEN** the heading "sehen" is shown
- **AND** exactly the word "sehen" waits at word-triage-a1, and the product remembers exactly the known words "denken" and "geschichte"

#### Scenario: Opening the page again

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", saving the decision fails with the reason "Service unavailable", and the learner reloads the page
- **THEN** the heading "sehen" and the count "Remaining: 2" are shown, and no "Unsaved decisions: 1"

### Requirement: Triage complete

When no word is left to show but decisions count (see "Progress of the triage"), the page SHALL show the heading "Triage
complete", the text "Marked as known: N · Draft cards created: M" with the counts of the decisions, the link "Review
draft cards" to the draft view of the source's Cards page (see `card-management`) and the button "Import another list",
in place of the flashcard, the counts and the buttons. It SHALL be shown again whenever the page is opened, until the
triage is finished.

#### Scenario: After the last word

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" and then "Add as new card"
- **THEN** the heading "Triage complete", "Marked as known: 1 · Draft cards created: 1" and "All decisions saved" are shown
- **AND** neither a "Flashcard", a button "I know this word" or "Add as new card" nor the heading "Drop a word list" is shown
- **WHEN** the learner clicks "Review draft cards"
- **THEN** the draft view of the Cards page of word-triage-a1 is shown, and its table has exactly one row, with ID "denken-gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1 again
- **THEN** the heading "Triage complete" and "Marked as known: 1 · Draft cards created: 1" are shown, and no heading "Drop a word list"

### Requirement: Importing another list

"Import another list" SHALL first wait until nothing is being saved. When all was saved, it SHALL finish the triage:
decisions and the summary are gone, and the area for a word list, or words uploaded meanwhile, are shown. Otherwise the
words still waiting SHALL be shown again, only saved decisions count, and the app SHALL show the notification "Some
decisions were not saved. The words still waiting are back in the deck."; if none waits, the triage is finished too.

#### Scenario: A second list

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1), who has picked a word list with the only word "sehen" (count 39, no sentences), clicked "I know this word" and sees "All decisions saved"
- **WHEN** the learner clicks "Import another list"
- **THEN** the heading "Drop a word list" is shown, and neither the heading "Triage complete", "All decisions saved" nor a summary
- **WHEN** the learner picks a word list with "sehen" (count 5) and "denken" (count 29), without sentences
- **THEN** "2 words in file · 1 to triage · 1 already known · 0 already have cards · 0 duplicates", the heading "denken" and the counts "Known: 0" and "Remaining: 1" are shown

#### Scenario: Words come back

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **AND** the learner has clicked "I know this word" three times on the Import Words page of word-triage-a1, and only saving the decision on "sehen" failed
- **WHEN** the learner clicks "Import another list"
- **THEN** the notification "Some decisions were not saved. The words still waiting are back in the deck." is shown
- **AND** the heading "sehen" and the counts "Known: 2" and "Remaining: 1" are shown, "Undo last decision" is disabled, and "Unsaved decisions: 1" is gone
- **WHEN** the learner clicks "I know this word" and saving succeeds
- **THEN** the heading "Triage complete", "Marked as known: 3 · Draft cards created: 0" and "All decisions saved" are shown

#### Scenario: A word that was decided before

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1), who decided there that "sehen" is known, sees the heading "Triage complete", and deleted "sehen" on the Known Words page in another tab since
- **WHEN** the learner clicks "Import another list" and picks a word list with "sehen" (count 39, no sentences)
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" and the heading "sehen" are shown

#### Scenario: Finishing the triage clears the queue

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), and clicks "I know this word" three times
- **THEN** the heading "Triage complete" is shown
- **WHEN** the learner clicks "Import another list"
- **THEN** the heading "Drop a word list" is shown
- **AND** no words wait at word-triage-a1, no decisions are remembered for it, and the product still remembers exactly the known words "denken", "geschichte" and "sehen"
- **WHEN** the learner reloads the page
- **THEN** the heading "Drop a word list" is shown and no heading "Triage complete"

#### Scenario: Words uploaded in another tab meanwhile

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1), whose Import Words page shows "Triage complete" and "All decisions saved" in one browser tab after the decision that "sehen" is known
- **AND** "denken" (count 29, no sentences) has been uploaded at word-triage-a1 from another tab since
- **WHEN** the learner clicks "Import another list" in the first tab
- **THEN** the heading "denken" and the counts "Known: 0" and "Remaining: 1" are shown, and no heading "Drop a word list"

### Requirement: Each word is decided once

A decision on a word that no longer waits at the source SHALL be refused and change nothing. On the page this is a
decision that cannot be saved.

#### Scenario: The same word in two tabs

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show the only waiting word, "sehen" (count 39, no sentences)
- **AND** the learner has clicked "I know this word" in the first tab, which shows "All decisions saved"
- **WHEN** the learner clicks "Add as new card" in the second tab
- **THEN** the second tab shows "Unsaved decisions: 1"
- **AND** word-triage-a1 has no cards, and the product remembers exactly the known word "sehen"
- **WHEN** the learner clicks "Import another list" in the second tab
- **THEN** the second tab shows the heading "Drop a word list"

### Requirement: Deciding on a phone

On a phone-sized screen the flashcard, its back included, the counts and the buttons for deciding and undoing SHALL fit
the screen width, and the page SHALL NOT scroll sideways, also while the card is dragged. A sentence too long for the
card SHALL scroll inside it. Moving a finger up or down on the card SHALL scroll and decide nothing.

#### Scenario: A long word and a long sentence

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Donaudampfschifffahrtsgesellschaft" (count 3, word type "noun", article "die", and one sentence, "Die Donaudampfschifffahrtsgesellschaft wurde in Wien gegründet" followed by 60 times " und fuhr weiter" and a full stop) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and taps "Flashcard"
- **THEN** the heading "die Donaudampfschifffahrtsgesellschaft", the "Word type" label "Főnév", "3×", the counts and the buttons "I know this word", "Undo last decision" and "Add as new card" are entirely within the screen width
- **AND** the end of the sentence can be reached by scrolling inside the flashcard, and the page does not scroll sideways
- **WHEN** the learner moves a finger 150 pixels up on the flashcard
- **THEN** the heading "die Donaudampfschifffahrtsgesellschaft" and the count "Remaining: 1" are still shown

### Requirement: Who may decide on words

Deciding on a word SHALL require a signed-in learner allowed to create decks; anyone else is refused as forbidden, and
nothing changes.

#### Scenario: Deciding requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, without known words, with "gpt-5.6-sol" as the only enabled and primary model of Translation, without remembered AI calls, and the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "sehen" (count 39, no sentences) waits
- **WHEN** requests from the app's own site ask to decide that "sehen" is known and that it is one to learn
- **THEN** both requests are refused as forbidden
- **AND** "sehen" still waits at word-triage-a1, which has no cards, and the product remembers no known word and no AI call

### Requirement: Requests to decide that make no sense

Asking without the page to decide on a word that never waited, or through another source than the one it waits at, SHALL
be refused as not found, and nothing changes.

#### Scenario: A word of another source

- **GIVEN** a signed-in learner allowed to create decks, without known words, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, no sentences) waits, and the word triage source "Serie" (identifier serie) at which no words wait
- **WHEN** requests from the app's own site ask to decide at serie that the word waiting as "sehen" at word-triage-a1 is known, and at word-triage-a1 that a word that never waited there is known
- **THEN** both requests are refused as not found
- **AND** "sehen" still waits at word-triage-a1, and the product remembers no known word

### Requirement: Undoing the last decision

While a word is shown, the page SHALL offer the button "Undo last decision", with the hint "Undo (Backspace)". It SHALL
take back the latest decision: its word is at once shown again on the front of the flashcard, no longer counts as
decided and waits again. Pressed again, it SHALL take back the one before. Only decisions made since the page was
opened, or since words came back (see "Importing another list"), can be undone; without one the button SHALL be
disabled.

#### Scenario: Undo reverts the last decision

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), and clicks "I know this word"
- **THEN** the heading "denken" and "All decisions saved" are shown, and the product remembers exactly the known word "sehen", without a translation
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" and the counts "Known: 0" and "Remaining: 3" are shown
- **AND** soon after, exactly the words "sehen", "denken" and "Geschichte" wait at word-triage-a1, and the product remembers no known word

#### Scenario: Several decisions, one after another

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** "Undo last decision" is disabled
- **WHEN** the learner clicks "I know this word", "Add as new card" and then "Flashcard", and then "Undo last decision"
- **THEN** the heading "denken" and the counts "Known: 1", "New cards: 0" and "Remaining: 2" are shown
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" and the counts "Known: 0" and "Remaining: 3" are shown, "Triage progress" is at 0 %, and "Undo last decision" is disabled
- **AND** soon after, the product remembers no known word, and word-triage-a1 has no cards

#### Scenario: Decisions from before a reload

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and reloads the page
- **THEN** the heading "denken" is shown and "Undo last decision" is disabled

#### Scenario: Deciding differently after undoing

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "sehen" as "látni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", "Undo last decision" and then "Add as new card"
- **THEN** the heading "denken", the counts "Known: 0" and "New cards: 1" and "All decisions saved" are shown
- **AND** the product remembers no known word, and word-triage-a1 holds exactly one card, the draft sehen-latni

### Requirement: Undoing by keyboard

While a word is shown, Backspace and U SHALL undo the last decision like the button, wherever the focus is on the page.
Without a decision to undo, and once "Triage complete" is shown, they SHALL do nothing.

#### Scenario: Backspace and U

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **WHEN** the learner opens the Import Words page of word-triage-a1 and presses Backspace
- **THEN** the heading "sehen" and the count "Remaining: 3" are still shown
- **WHEN** the learner presses K twice and then Backspace
- **THEN** the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner presses U
- **THEN** the heading "sehen" and the count "Known: 0" are shown

#### Scenario: Nothing to undo after the last word

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" and sees the heading "Triage complete"
- **THEN** no button "Undo last decision" is shown
- **WHEN** the learner presses Backspace and then U
- **THEN** the heading "Triage complete" is still shown, and the product remembers exactly the known word "sehen"

### Requirement: Undoing a known word

Undoing the decision that a word is known SHALL delete the word from the known words if that decision added it. A word
that was a known word before the decision SHALL stay one, as it is. When the word has been deleted from the known words
since, undoing SHALL succeed all the same.

#### Scenario: The word was known before the decision

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "Haus" (count 9) and "Film" (count 5), who has since imported "haus, ház" on the Known Words page
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and clicks "Undo last decision"
- **THEN** the heading "Haus" and the count "Remaining: 2" are shown
- **AND** the product remembers exactly one known word, "haus" translated as "ház", and "Haus" and "Film" wait at word-triage-a1

#### Scenario: The word was deleted since

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **AND** the learner has clicked "I know this word" for "sehen" on the Import Words page of word-triage-a1 and deleted "sehen" on the Known Words page in another tab
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" is shown, and no notification beginning with "An error occurred." and no "Unsaved decisions: 1"
- **AND** "sehen" and "denken" wait at word-triage-a1

### Requirement: Undoing a word to learn

Undoing the decision to learn a word SHALL delete for good the card that decision added, as long as it is a draft, also
when the learner has edited it. A card that existed before the decision SHALL stay as it is, in whichever source. When
the card has been deleted since, undoing SHALL succeed all the same. No AI model SHALL be asked.

#### Scenario: Undo removes the draft card created for a word

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), clicks "I know this word" and then, when the heading "denken" is shown, "Add as new card"
- **THEN** the heading "Geschichte" is shown, and soon after word-triage-a1 holds the draft denken-gondolkodni
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "denken" and the count "New cards: 0" are shown
- **AND** soon after, no card denken-gondolkodni exists, "denken" waits at word-triage-a1, and "sehen" is still a known word

#### Scenario: The card existed before the decision

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12), and which since holds the draft card denken-gondolkodni for "denken", translated as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "Add as new card", sees "All decisions saved" and clicks "Undo last decision"
- **THEN** the heading "denken" and the count "New cards: 0" are shown
- **AND** word-triage-a1 still holds the draft denken-gondolkodni, and "denken" and "sehen" wait there

#### Scenario: The card was deleted since

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **AND** the learner has clicked "Add as new card" for "denken" on the Import Words page of word-triage-a1 and deleted the card denken-gondolkodni on the Cards page in another tab
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "denken" is shown, and no notification beginning with "An error occurred."
- **AND** "denken" and "sehen" wait at word-triage-a1

### Requirement: Cards that are no longer drafts

When the card a decision added is no longer a draft, undoing that decision SHALL fail with the reason "The card created
for this word is no longer a draft". The card and the decision SHALL stay as they are (see "When undoing cannot be
saved").

#### Scenario: The card was completed in another tab

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **AND** the learner has clicked "Add as new card" for "denken" on the Import Words page of word-triage-a1 and completed the card denken-gondolkodni on the Cards page in another tab, so that it waits in review
- **WHEN** the learner clicks "Undo last decision"
- **THEN** a notification shows "An error occurred." followed by "The card created for this word is no longer a draft", and "Unsaved decisions: 1" is shown
- **AND** denken-gondolkodni still waits in review, and only "sehen" waits at word-triage-a1
- **WHEN** the learner reloads the page
- **THEN** the heading "sehen" and the counts "New cards: 1" and "Remaining: 1" are shown

### Requirement: Undoing while decisions are being saved

Undoing SHALL be saved in turn with the decisions, in the order the learner clicked, also when the learner goes on to
another page of the app meanwhile (see "Saving decisions"). The learner never has to wait for a decision to be saved
before undoing it.

#### Scenario: Undoing before the model has answered

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which answers slowly, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "Add as new card" and, while "Saving decisions…" is shown, "Undo last decision"
- **THEN** the heading "denken", the count "New cards: 0" and "Saving decisions…" are shown
- **WHEN** "gpt-5.6-sol" has answered "gondolkodni" and "Saving decisions…" is gone
- **THEN** word-triage-a1 has no cards, and "denken" and "sehen" wait there

#### Scenario: Leaving the page right after undoing

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29), and the product answering slowly
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", "Undo last decision" and then, while "Saving decisions…" is shown, "Back to sources"
- **THEN** soon after, the product remembers no known word, and "sehen" and "denken" wait at word-triage-a1

### Requirement: Undoing a decision that could not be saved

Undoing a decision that could not be saved SHALL show its word again like any other. As there is nothing to take back,
known words and cards SHALL stay as they are, and the decision SHALL no longer count as unsaved.

#### Scenario: Trying again by undoing

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", and saving the decision fails with the reason "Service unavailable"
- **THEN** the heading "denken" and "Unsaved decisions: 1" are shown
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" and the counts "Known: 0" and "Remaining: 2" are shown, and "Unsaved decisions: 1" is gone
- **WHEN** the learner clicks "I know this word" and saving succeeds
- **THEN** the heading "denken" and "All decisions saved" are shown, and the product remembers exactly the known word "sehen"

### Requirement: When undoing cannot be saved

When undoing cannot be saved, the decision SHALL stay saved with all it did. It SHALL count among the "Unsaved
decisions: N", and the app SHALL show its notification beginning with "An error occurred." (see `app-shell`). The word
stays on the flashcard, but deciding on it is refused (see "Each word is decided once"). Once the page is opened again,
or as in "Importing another list", the decision SHALL count and the word SHALL no longer be shown.

#### Scenario: Undoing fails

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and clicks "Undo last decision", and undoing fails with the reason "Service unavailable"
- **THEN** the heading "sehen", "Unsaved decisions: 1" and the notification "An error occurred." followed by "Service unavailable" are shown
- **AND** the product remembers exactly the known word "sehen", and only "denken" waits at word-triage-a1
- **WHEN** the learner reloads the page
- **THEN** the heading "denken" and the counts "Known: 1" and "Remaining: 1" are shown, and no "Unsaved decisions: 1"

### Requirement: Decisions are kept until the triage is finished

The product SHALL remember the saved decisions of a source, each with its word, until the triage is finished (see
"Importing another list"), also when the service starts again. Whenever the Import Words page is opened, they SHALL
count in "Known", "New cards" and the progress. A decision SHALL be forgotten 14 days after its word was uploaded, or
with its source. The known words and cards it led to stay, except as deleting the source deletes its cards.

#### Scenario: The counts go on after a reload

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29), "Geschichte" (count 25) and "Film" (count 20)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" and then "Add as new card", sees "All decisions saved" and reloads the page
- **THEN** the heading "Geschichte" and the counts "Known: 1", "New cards: 1" and "Remaining: 2" are shown, and "Triage progress" is at 50 %
- **WHEN** the learner clicks "I know this word"
- **THEN** the counts "Known: 2", "New cards: 1" and "Remaining: 1" are shown, and "Triage progress" is at 75 %

#### Scenario: Decisions on words uploaded 15 days ago

- **GIVEN** a signed-in learner with the known word "sehen" and the word triage source "Word Triage A1" (identifier word-triage-a1), at which the learner decided that "sehen", uploaded 15 days ago, is known, and at which "denken" (count 29, no sentences), uploaded 2 days ago, waits
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the heading "denken" and the counts "Known: 0" and "Remaining: 1" are shown
- **AND** "sehen" is still a known word

#### Scenario: Each source has its own counts

- **GIVEN** a signed-in learner with the word triage sources "Roman" (identifier roman), at which the learner decided that "sehen" is known and at which "denken" (count 29) waits, and "Serie" (identifier serie), at which "Film" (count 20) waits
- **WHEN** the learner opens the Import Words page of serie
- **THEN** the heading "Film" and the counts "Known: 0" and "Remaining: 1" are shown

### Requirement: Words to triage on the Sources page

While words wait at a word triage source, its row on the Sources page SHALL show "<N> to triage" under "Attention", N
being the number of waiting words. It SHALL be a link to the source's Import Words page, which can also be opened in a
new tab, named "<source name>: <N> words to triage" for assistive technology. Coming back to the Sources page after an
upload, decisions or undoing SHALL show the new number without a reload, and nothing once no word waits.

#### Scenario: Pending triage queue is announced on the Sources page and can be resumed

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), clicks "I know this word", sees "All decisions saved" and opens the Sources page
- **THEN** the row "Word Triage A1" shows the link "2 to triage", named "Word Triage A1: 2 words to triage", under "Attention", and not "All clear"
- **WHEN** the learner clicks it
- **THEN** the Import Words page of word-triage-a1 is shown with the heading "denken" and the counts "Known: 1" and "Remaining: 2"

#### Scenario: The number follows the decisions

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29), on the Sources page, which shows "2 to triage" in the row "Word Triage A1"
- **WHEN** the learner clicks "2 to triage", then "I know this word", sees "All decisions saved" and clicks "Back to sources"
- **THEN** the row "Word Triage A1" shows "1 to triage" without a reload
- **WHEN** the learner clicks "1 to triage", then "I know this word", sees "All decisions saved" and clicks "Back to sources"
- **THEN** the row "Word Triage A1" shows "All clear" under "Attention", and no count to triage

#### Scenario: Words that waited too long do not count

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "sehen" waited, uploaded 15 days ago
- **WHEN** the learner opens the Sources page
- **THEN** the row "Word Triage A1" shows "All clear" under "Attention"

### Requirement: When the triage cannot be finished

When finishing the triage fails, the app SHALL show the notification "Could not clear the import queue" and its
notification beginning with "An error occurred." (see `app-shell`). "Triage complete" SHALL stay with its counts, and
the learner can click "Import another list" again.

#### Scenario: Finishing fails once

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and clicks "Import another list", and finishing fails with the reason "Service unavailable"
- **THEN** the notifications "Could not clear the import queue" and "An error occurred." followed by "Service unavailable" are shown
- **AND** the heading "Triage complete" and "Marked as known: 1 · Draft cards created: 0" are still shown
- **WHEN** the learner clicks "Import another list" again and finishing succeeds
- **THEN** the heading "Drop a word list" is shown

### Requirement: Who may undo decisions and finish a triage

Undoing a decision and finishing a triage SHALL require a signed-in learner allowed to create decks; anyone else is
refused as forbidden, and nothing changes.

#### Scenario: Undoing and finishing require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, with the known word "sehen", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, no sentences) waits and where "sehen" was decided as known, which added it to the known words
- **WHEN** requests from the app's own site ask to undo the decision on "sehen" and to finish the triage of word-triage-a1
- **THEN** both requests are refused as forbidden
- **AND** the product remembers the known word "sehen" and the decision on it, and only "denken" waits at word-triage-a1

### Requirement: Requests to undo or finish that make no sense

Asking without the page to undo the decision on a word that the source does not remember, or through another source,
SHALL be refused as not found. For a word that still waits it SHALL succeed and change nothing. Asking to finish the
triage of a source that is no word triage source SHALL be refused as invalid, and of one that does not exist as not
found. When refused, nothing changes.

#### Scenario: Undoing through another source

- **GIVEN** a signed-in learner allowed to create decks, with the known word "sehen", the word triage source "Word Triage A1" (identifier word-triage-a1) at which "denken" (count 29, no sentences) waits and where "sehen" was decided as known, which added it to the known words, and the word triage source "Serie" (identifier serie) at which no words wait
- **WHEN** requests from the app's own site ask to undo the decision on "sehen" of word-triage-a1 at serie, and at word-triage-a1 a decision on a word that never waited there
- **THEN** both requests are refused as not found, and "sehen" is still a known word
- **WHEN** a request from the app's own site asks to undo the decision on "denken" at word-triage-a1
- **THEN** the request succeeds, and "denken" still waits at word-triage-a1

#### Scenario: The triage was finished in another tab

- **GIVEN** a signed-in learner without known words and cards, with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show the waiting words "sehen" (count 39) and "denken" (count 29), without sentences
- **AND** the learner has clicked "I know this word" in the first tab, then reloaded the second tab, clicked "I know this word" and "Import another list" there and sees "Drop a word list"
- **WHEN** the learner clicks "Undo last decision" in the first tab
- **THEN** the first tab shows "Unsaved decisions: 1", and the product still remembers the known words "denken" and "sehen"

#### Scenario: Finishing at other sources

- **GIVEN** a signed-in learner allowed to create decks, with the PDF source "Goethe A1" (identifier goethe-a1) and without a source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to finish the triage of goethe-a1 and of no-such-source
- **THEN** the first request is refused as invalid and the second as not found
