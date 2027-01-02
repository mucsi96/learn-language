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

While no words wait, the Import Words page SHALL show an area with the heading "Drop a word list", the text of the
scenario below and the button "Choose JSON file". The learner chooses a file by dropping it on the area or by picking it
with the button, which offers JSON files; of several dropped files the first counts. The file's name SHALL be shown in
the area, and a valid list SHALL be uploaded at once.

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

A word SHALL wait at a source at most once, ignoring upper and lower case and surrounding spaces. When a word is in the
file more than once, the first one SHALL be treated as the word and every further one count as a duplicate, whatever
becomes of the first. A word already waiting at the source SHALL also count as a duplicate, even if it has a card, and
keep what was remembered for it. Words waiting at other sources play no part.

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
next as a heading, without its article, its first sentence if it has one, and the count "Remaining: N" of all waiting
words. Next is the word with the highest count, and among equal counts the first in alphabetical order.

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
addition to the summary. When no words wait, the area for a word list SHALL stay, so that another file can be chosen.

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
