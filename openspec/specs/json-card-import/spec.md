# json-card-import Specification

## Purpose

Importing prepared cards into a JSON source: the source's JSON page with its card count, the import dialog that shows the expected structure of simple question/answer cards and checks the pasted JSON as the learner types, saving every valid entry as a new draft card, reporting the result, and who may add cards.

## Requirements

### Requirement: JSON source page

Every JSON source SHALL have its own page, reachable directly by an address naming the source's
identifier and surviving a reload. It SHALL show a "Back to sources" link to the Sources page, the
source's name as the main heading, an "Import JSON" button, and a section headed "Cards" with the
text "Cards are added to this source by importing a JSON array matching one of its card types.
Imported cards are created as drafts.". On a phone-sized screen the page SHALL fit the screen width.

#### Scenario: JSON page of a source

- **GIVEN** a signed-in learner with the JSON source "CKAD Import" (identifier ckad-import, card type Simple, level A1) without cards
- **WHEN** the learner opens the JSON page of ckad-import directly by its address
- **THEN** the main heading "CKAD Import", the "Back to sources" link and an enabled "Import JSON" button are shown
- **AND** the "Cards" section shows "Cards are added to this source by importing a JSON array matching one of its card types. Imported cards are created as drafts."
- **WHEN** the learner follows "Back to sources"
- **THEN** the Sources page is shown

### Requirement: JSON page title

The browser tab title of a JSON page SHALL be "JSON / <source identifier> | Learn language".

#### Scenario: Title names the source identifier

- **GIVEN** a signed-in learner with the JSON source "CKAD Import" (identifier ckad-import)
- **WHEN** the learner opens the JSON page of ckad-import
- **THEN** the browser tab title is "JSON / ckad-import | Learn language"

### Requirement: Card count on the JSON page

The "Cards" section SHALL show "<N> cards in this source", where N counts the source's cards that
are not drafts, and 0 when there are none. The count SHALL be refreshed after every import.

#### Scenario: Draft cards are not counted

- **GIVEN** a signed-in learner with the JSON source "CKAD Count" (identifier ckad-count) holding 3 cards that are ready to study and 2 draft cards
- **WHEN** the learner opens the JSON page of ckad-count
- **THEN** the page shows "3 cards in this source"

#### Scenario: A source without cards

- **GIVEN** a signed-in learner with the JSON source "CKAD Import" (identifier ckad-import) without cards
- **WHEN** the learner opens the JSON page of ckad-import
- **THEN** the page shows "0 cards in this source"

### Requirement: JSON page of an unknown source

When no source has the identifier in the address, the JSON page SHALL show that identifier as its
heading, "0 cards in this source", and a disabled "Import JSON" button.

#### Scenario: JSON page of an unknown source

- **GIVEN** a signed-in learner without a source with the identifier no-such-source
- **WHEN** the learner opens the JSON page of no-such-source by its address
- **THEN** the main heading is "no-such-source"
- **AND** the page shows "0 cards in this source"
- **AND** the "Import JSON" button is disabled

### Requirement: Import dialog

"Import JSON" SHALL open a dialog titled "Import cards from JSON" with, in this order: an
introduction, a "Card type" choice, an "Expected JSON structure" (a JSON array of one example entry
of the chosen type, indented by two spaces per level), an empty multi-line "Cards JSON" field, any
validation message, then "Cancel" and the import button. On a phone-sized screen it SHALL fit the
screen width and scroll inside itself.

#### Scenario: The dialog shows the expected structure and starts disabled

- **GIVEN** a signed-in learner on the JSON page of the source "CKAD Import" (card type Simple)
- **WHEN** the learner clicks "Import JSON"
- **THEN** the "Import cards from JSON" dialog is shown
- **AND** it shows the text "Paste a JSON array matching the selected card type. Each card needs a unique id. Simple cards require frontText and backText; speech and grammar cards require sentence; vocabulary cards require word. Other shown fields are optional. Imported cards are created as drafts."
- **AND** the "Card type" choice shows "Simple"
- **AND** the "Expected JSON structure" shows exactly this JSON, indented by two spaces per level: `[ { "id": "Card id", "frontText": "Question (Markdown)", "backText": "Answer (Markdown)", "topic": "Optional topic", "category": "Optional category" } ]`
- **AND** the "Cards JSON" field is empty
- **AND** the import button is labelled "Import" and is disabled

### Requirement: Import button

The import button SHALL be disabled and labelled "Import" while the "Cards JSON" text is empty or
invalid. When the text is valid it SHALL be enabled and labelled "Import 1 card" for one card and
"Import <N> cards" for any other number N.

#### Scenario: One card is counted in the singular

- **GIVEN** a signed-in learner with the import dialog open for the source "CKAD Import"
- **WHEN** the learner enters `[{"id":"ckad-import-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]` into "Cards JSON"
- **THEN** the import button is enabled and labelled "Import 1 card"

#### Scenario: Empty text is not an error

- **GIVEN** a signed-in learner with the import dialog open for the source "CKAD Import"
- **WHEN** the learner enters only spaces into "Cards JSON"
- **THEN** no message is shown
- **AND** the import button is labelled "Import" and is disabled

### Requirement: Cancelling an import

"Cancel" SHALL close the import dialog without saving anything and without a notification.

#### Scenario: Cancelling imports nothing

- **GIVEN** a signed-in learner with the import dialog open for the source "CKAD Import" (identifier ckad-import) without cards
- **WHEN** the learner enters `[{"id":"ckad-import-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]` into "Cards JSON" and clicks "Cancel"
- **THEN** the dialog is closed
- **AND** no notification is shown
- **AND** the source ckad-import still has no cards

### Requirement: Validating the pasted text

The dialog SHALL check the "Cards JSON" text whenever the text or the card type changes, before
anything is saved, and show at most one message, announced as an alert, checking in this order: not valid JSON ("Invalid JSON" followed by a description of the
problem); not an array ("Expected a JSON array of cards."); an empty array ("The array contains no
cards."); entries breaking the chosen type's rules; duplicate ids. While a message is shown the
import button SHALL be disabled.

#### Scenario: Valid simple cards are imported as drafts

- **GIVEN** a signed-in learner with the JSON source "CKAD Import" (identifier ckad-import, card type Simple, level A1) without cards
- **WHEN** the learner opens its JSON page and clicks "Import JSON"
- **THEN** the "Expected JSON structure" contains id, frontText, backText, topic and category
- **AND** the import button is disabled
- **WHEN** the learner enters `not valid json` into "Cards JSON"
- **THEN** a message starting with "Invalid JSON" is shown
- **AND** the import button is disabled
- **WHEN** the learner replaces the text with an array of two cards: id "ckad-import-pod", frontText "What is a **Pod**?", backText "The smallest deployable unit.", topic "Pods", category "Workloads"; and id "ckad-import-service", frontText "What is a Service?", backText "A stable endpoint for a set of pods."
- **AND** clicks "Import 2 cards"
- **THEN** the dialog closes
- **AND** the notification "Imported 2 cards as drafts" is shown
- **AND** the source ckad-import has exactly 2 cards
- **AND** the card ckad-import-pod is a draft simple card with the front "What is a **Pod**?", the back "The smallest deployable unit.", the topic "Pods" and the category "Workloads"
- **AND** the card ckad-import-service is a draft simple card with the front "What is a Service?", the back "A stable endpoint for a set of pods.", and no topic and no category

#### Scenario: Wrong shapes and missing required fields are reported

- **GIVEN** a signed-in learner with the import dialog open for the JSON source "CKAD Import Invalid" (card type Simple)
- **WHEN** the learner enters `{"frontText": "not an array"}` into "Cards JSON"
- **THEN** the message "Expected a JSON array of cards." is shown
- **WHEN** the learner replaces the text with `[]`
- **THEN** the message "The array contains no cards." is shown
- **WHEN** the learner replaces the text with `[{"id":"card-1","frontText":"Question","backText":"Answer","category":123}]`
- **THEN** the message "Card 1: "category" must be a string." is shown
- **WHEN** the learner replaces the text with `[{"frontText":"Question","backText":"Answer"}]`
- **THEN** the message "Card 1: "id" must be a non-empty string." is shown
- **WHEN** the learner replaces the text with `[{"id":"card-1","frontText":"Question without an answer"},{"id":"card-2","backText":"Answer without a question"}]`
- **THEN** the alert contains "Card 1: "backText" must be a non-empty string."
- **AND** the alert contains "Card 2: "frontText" must be a non-empty string."
- **AND** the import button is disabled

#### Scenario: Changing the card type checks the text again

- **GIVEN** a signed-in learner with the JSON source "Mixed JSON" (identifier mixed-json, level A1) whose card types are, in this order, Speech, Grammar and Vocabulary, without cards
- **WHEN** the learner opens its JSON page, clicks "Import JSON" and enters `[{"id":"mixed-1","sentence":"Guten Tag!"}]` into "Cards JSON"
- **THEN** the import button is enabled and labelled "Import 1 card"
- **WHEN** the learner opens the "Card type" choice
- **THEN** it does not offer "Simple"
- **WHEN** the learner chooses "Grammar"
- **THEN** the "Expected JSON structure" contains grammarTopic
- **WHEN** the learner chooses "Vocabulary"
- **THEN** the "Expected JSON structure" contains word and does not contain grammarTopic
- **AND** the alert contains "Card 1: "word" must be a non-empty string."
- **AND** the import button is labelled "Import" and is disabled
- **WHEN** the learner replaces the text with `[{"id":"mixed-1","word":"Haus"},{"id":"mixed-1","word":"Baum"}]`
- **THEN** the alert shows exactly "Card ids must be unique within an import."
- **WHEN** the learner replaces the text with `[{"id":"mixed-1","word":"Haus"}]` and clicks "Import 1 card"
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the card mixed-1 is a vocabulary card for the German word "Haus"

### Requirement: Simple card fields

A simple entry SHALL be a JSON object with only text fields: `id`, `frontText` (the question, in
Markdown) and `backText` (the answer, in Markdown) are required and must not be empty or only white
space; `topic` and `category` are optional, in that order. Any other field is rejected.

#### Scenario: Unknown fields are rejected

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Simple
- **WHEN** the learner enters `[{"id":"card-1","frontText":"Q","backText":"A","hint":"H"}]` into "Cards JSON"
- **THEN** the message "Card 1: unexpected field "hint"." is shown
- **AND** the import button is disabled

#### Scenario: A required field of only white space is missing

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Simple
- **WHEN** the learner enters `[{"id":"card-1","frontText":"   ","backText":"A"}]` into "Cards JSON"
- **THEN** the message "Card 1: "frontText" must be a non-empty string." is shown
- **AND** the import button is disabled

#### Scenario: An entry that is not an object is reported

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Simple
- **WHEN** the learner enters `[{"id":"card-1","frontText":"Q","backText":"A"},"card-2"]` into "Cards JSON"
- **THEN** the message "Card 2: expected an object." is shown
- **AND** the import button is disabled

### Requirement: Order of reported card problems

The message SHALL list every problem of every entry, one per line, entries in array order. Within an
entry, fields in the order the chosen type lists them: first `"<field>" must be a non-empty
string.` for id and each required field; then `"<field>" must be a string.` for each optional
field present but not text (null included); then `unexpected field "<field>".` in the entry's own
field order. An entry that is not an object gets only `expected an object.`

#### Scenario: Several problems of one card are listed in order

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Simple
- **WHEN** the learner enters `[{"id":"","frontText":"Q","topic":null,"level":"easy"}]` into "Cards JSON"
- **THEN** the alert shows, one per line and in this order, "Card 1: "id" must be a non-empty string.", "Card 1: "backText" must be a non-empty string.", "Card 1: "topic" must be a string." and "Card 1: unexpected field "level"."
- **AND** the import button is disabled

#### Scenario: Problems of a vocabulary card are listed in order

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Vocabulary
- **WHEN** the learner enters `[{"sentence":"Das Haus ist groß.","example":7,"hu":false}]` into "Cards JSON"
- **THEN** the alert shows, one per line and in this order, "Card 1: "id" must be a non-empty string.", "Card 1: "word" must be a non-empty string.", "Card 1: "hu" must be a string.", "Card 1: "example" must be a string." and "Card 1: unexpected field "sentence"."
- **AND** the import button is disabled

### Requirement: Unique ids within an import

When every entry follows the card rules but two or more have the same id, compared after removing
surrounding white space, the dialog SHALL show only "Card ids must be unique within an import."

#### Scenario: Duplicate ids are rejected

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Simple
- **WHEN** the learner enters `[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":" card-1 ","frontText":"Q2","backText":"A2"}]` into "Cards JSON"
- **THEN** the alert shows exactly "Card ids must be unique within an import."
- **AND** the import button is disabled
- **WHEN** the learner changes the second id to "card-2"
- **THEN** no message is shown
- **AND** the import button is enabled and labelled "Import 2 cards"

### Requirement: Importing cards as drafts

Clicking the enabled import button SHALL close the dialog and add every entry to the source as a
card of the chosen card type whose identifier is the entry's id. Every imported card SHALL be a
draft (not offered for study until made ready) and a new card that has never been studied: no
gradings, no lapses, due from the moment of the import. Texts are kept as given apart from
trimming; simple cards keep their Markdown.

#### Scenario: An imported card is new and never studied

- **GIVEN** a signed-in learner with the JSON source "CKAD New" (identifier ckad-new, card type Simple) without cards
- **WHEN** the learner imports one card with id "ckad-new-pod", frontText "What is a Pod?" and backText "The smallest deployable unit."
- **THEN** the card ckad-new-pod is a draft in the new learning state with 0 repetitions and 0 lapses, no last review, and due no later than the moment of the import
- **AND** the JSON page of ckad-new still shows "0 cards in this source"

#### Scenario: Creating and importing a speech source

- **GIVEN** a signed-in learner on the Sources page without a source named "JSON Speech"
- **WHEN** the learner adds a source named "JSON Speech" with the source type "JSON", the card type "Speech" and the level "A1 - Beginner"
- **THEN** the product remembers the source json-speech with the card types Speech only
- **WHEN** the learner opens the source's JSON page from its actions menu and clicks "Import JSON"
- **THEN** the "Card type" choice shows "Speech"
- **AND** the "Expected JSON structure" contains sentence and does not contain frontText
- **WHEN** the learner enters `[{"id":"json-speech-1"}]` into "Cards JSON"
- **THEN** the alert contains ""sentence" must be a non-empty string."
- **AND** the import button is labelled "Import" and is disabled
- **WHEN** the learner replaces the text with `[{"id":"json-speech-1","sentence":"Wie geht es dir?","hu":123,"en":"How are you?","ch":"Wie gahts dir?"}]`
- **THEN** the alert contains ""hu" must be a string."
- **WHEN** the learner replaces the text with `[{"id":"json-speech-1","sentence":"Wie geht es dir?","hu":"Hogy vagy?","en":"How are you?","ch":"Wie gahts dir?"}]` and clicks "Import 1 card"
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the card json-speech-1 is a speech card, a draft in the new learning state, with one example: the German sentence "Wie geht es dir?" translated as "Hogy vagy?" in Hungarian, "How are you?" in English and "Wie gahts dir?" in Swiss German

#### Scenario: Creating and importing a grammar source

- **GIVEN** a signed-in learner on the Sources page without a source named "JSON Grammar"
- **WHEN** the learner adds a source named "JSON Grammar" with the source type "JSON", the card type "Grammar" and the level "A1 - Beginner"
- **THEN** the product remembers the source json-grammar with the card types Grammar only
- **WHEN** the learner opens the source's JSON page from its actions menu and clicks "Import JSON"
- **THEN** the "Card type" choice shows "Grammar"
- **AND** the "Expected JSON structure" contains sentence and does not contain frontText
- **WHEN** the learner enters `[{"id":"json-grammar-1"}]` into "Cards JSON"
- **THEN** the alert contains ""sentence" must be a non-empty string."
- **AND** the import button is labelled "Import" and is disabled
- **WHEN** the learner replaces the text with `[{"id":"json-grammar-1","sentence":"Ich bin gestern nach Hause gegangen.","hu":123,"grammarTopic":"Perfekt","hint":"Use sein with movement verbs."}]`
- **THEN** the alert contains ""hu" must be a string."
- **WHEN** the learner replaces the text with `[{"id":"json-grammar-1","sentence":"Ich bin gestern nach Hause gegangen.","hu":"Tegnap hazamentem.","grammarTopic":"Perfekt","hint":"Use sein with movement verbs."}]` and clicks "Import 1 card"
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the card json-grammar-1 is a grammar card, a draft in the new learning state, with one example: the German sentence "Ich bin gestern nach Hause gegangen." translated as "Tegnap hazamentem." in Hungarian, the grammar topic "Perfekt" and the hint "Use sein with movement verbs."

#### Scenario: Creating and importing a vocabulary source

- **GIVEN** a signed-in learner on the Sources page without a source named "JSON Vocabulary"
- **WHEN** the learner adds a source named "JSON Vocabulary" with the source type "JSON", the card type "Vocabulary" and the level "A1 - Beginner"
- **THEN** the product remembers the source json-vocabulary with the card types Vocabulary only
- **WHEN** the learner opens the source's JSON page from its actions menu and clicks "Import JSON"
- **THEN** the "Card type" choice shows "Vocabulary"
- **AND** the "Expected JSON structure" contains word and does not contain frontText
- **WHEN** the learner enters `[{"id":"json-vocabulary-1"}]` into "Cards JSON"
- **THEN** the alert contains ""word" must be a non-empty string."
- **AND** the import button is labelled "Import" and is disabled
- **WHEN** the learner replaces the text with `[{"id":"json-vocabulary-1","word":"das Haus","hu":123,"en":"house","ch":"s Huus","example":"Das Haus ist groß."}]`
- **THEN** the alert contains ""hu" must be a string."
- **WHEN** the learner replaces the text with `[{"id":"json-vocabulary-1","word":"das Haus","hu":"ház","en":"house","ch":"s Huus","example":"Das Haus ist groß."}]` and clicks "Import 1 card"
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the card json-vocabulary-1 is a vocabulary card, a draft in the new learning state, for the German word "das Haus" translated as "ház" in Hungarian, "house" in English and "s Huus" in Swiss German, with one example: the German sentence "Das Haus ist groß." without translations

### Requirement: Trimming imported texts

Before saving, white space around every text, the id included, SHALL be removed, and an optional
field that is then empty SHALL be left out as if it had not been given.

#### Scenario: Texts are trimmed and empty optional fields left out

- **GIVEN** a signed-in learner with the JSON source "CKAD Trim" (identifier ckad-trim, card type Simple) without cards
- **WHEN** the learner imports `[{"id":"  ckad-trim-pod  ","frontText":"  What is a Pod?  ","backText":"\nThe smallest deployable unit.\n","topic":"   ","category":" Workloads "}]`
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the source ckad-trim has one card, ckad-trim-pod
- **AND** it is a draft with the front "What is a Pod?", the back "The smallest deployable unit.", the category "Workloads" and no topic

### Requirement: Import result

Each card SHALL be saved on its own, so a card that cannot be saved does not stop the others. When
all have been tried, the page SHALL show a notification with a "Dismiss" action that disappears by
itself after 5 seconds: "Imported <N> cards as drafts" when all N were saved (also for N = 1), or
"Failed to import <F> of <N> cards" when F of the N could not be saved.

#### Scenario: Cards that fail to save are reported

- **GIVEN** a signed-in learner with the JSON source "CKAD Import Fail" (identifier ckad-import-fail, card type Simple) without cards
- **AND** saving the first card of the next import fails because the connection is lost, while saving the others works
- **WHEN** the learner imports two cards: id "ckad-fail-pod", frontText "What is a Pod?", backText "The smallest deployable unit."; and id "ckad-fail-service", frontText "What is a Service?", backText "A stable endpoint for pods."
- **THEN** the notification "Failed to import 1 of 2 cards" is shown
- **AND** the source ckad-import-fail has exactly 1 card, and it is a draft

### Requirement: Import progress

While the cards are being saved, the JSON page SHALL show a progress indicator named
"Importing cards" and disable "Import JSON". Afterwards the indicator disappears and "Import JSON"
is enabled again.

#### Scenario: Progress is shown while importing

- **GIVEN** a signed-in learner on the JSON page of the source "CKAD Import" whose card saving is slow
- **WHEN** the learner imports one valid simple card
- **THEN** the progress indicator "Importing cards" is shown and the "Import JSON" button is disabled
- **WHEN** the card has been saved
- **THEN** the notification "Imported 1 cards as drafts" is shown with a "Dismiss" action
- **AND** the progress indicator is gone and the "Import JSON" button is enabled

### Requirement: Who may import cards

Adding cards to a source SHALL require a signed-in learner allowed to create decks; anyone else is
refused as forbidden and no card is added. Adding a card to a source that does not exist SHALL be
refused as not found and no card is added.

#### Scenario: Importing requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "CKAD Import" (identifier ckad-import, card type Simple) without cards
- **WHEN** a request from the app's own site asks to add a draft simple card with id "forbidden-card", front "Q" and back "A" to ckad-import
- **THEN** the request is refused as forbidden
- **AND** the source ckad-import has no cards

#### Scenario: Adding a card to an unknown source is refused

- **GIVEN** a signed-in learner allowed to create decks, without a source with the identifier no-such-source
- **WHEN** a request from the app's own site asks to add a draft simple card with id "orphan-card", front "Q" and back "A" to no-such-source
- **THEN** the request is refused as not found
- **AND** no card with the identifier orphan-card exists

### Requirement: Position of a reported card problem

Whatever the chosen card type, each line reporting a problem of an entry SHALL start with
"Card <position>:", the first entry of the array being position 1.

#### Scenario: A problem of a later speech entry names its position

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Speech
- **WHEN** the learner enters `[{"id":"s-1","sentence":"Guten Tag!"},{"id":"s-2"}]` into "Cards JSON"
- **THEN** the message "Card 2: "sentence" must be a non-empty string." is shown
- **AND** the import button is disabled

### Requirement: Import dialog introduction

The import dialog's introduction SHALL read "Paste a JSON array matching the selected card type.
Each card needs a unique id. Simple cards require frontText and backText; speech and grammar cards
require sentence; vocabulary cards require word. Other shown fields are optional. Imported cards
are created as drafts."

#### Scenario: The introduction names every card type's required fields

- **GIVEN** a signed-in learner with the JSON source "JSON Vocabulary" (card type Vocabulary)
- **WHEN** the learner opens its JSON page and clicks "Import JSON"
- **THEN** the dialog shows the text "Paste a JSON array matching the selected card type. Each card needs a unique id. Simple cards require frontText and backText; speech and grammar cards require sentence; vocabulary cards require word. Other shown fields are optional. Imported cards are created as drafts."

### Requirement: Card type of an import

The "Card type" choice SHALL offer only the source's own card types, by their names "Vocabulary",
"Speech", "Grammar" and "Simple", in that order. When the dialog opens, the source's first
remembered card type SHALL be chosen. Choosing another type SHALL show that type's expected
structure and check the text already entered against that type, keeping the text.

#### Scenario: A single card type is chosen from the start

- **GIVEN** a signed-in learner with the JSON source "JSON Vocabulary" (card type Vocabulary)
- **WHEN** the learner opens its JSON page and clicks "Import JSON"
- **THEN** the "Card type" choice shows "Vocabulary"
- **AND** when opened it offers only "Vocabulary"

#### Scenario: The source's card types are offered in a fixed order

- **GIVEN** a signed-in learner with the JSON source "Mixed JSON" whose card types are, in this order, Speech, Grammar and Vocabulary
- **WHEN** the learner opens the import dialog of Mixed JSON
- **THEN** the "Card type" choice shows "Speech"
- **AND** when opened it offers "Vocabulary", "Speech" and "Grammar", in that order, and not "Simple"

### Requirement: Vocabulary card fields

A vocabulary entry SHALL be a JSON object with only text fields: `id` and `word` (the German word)
are required and must not be empty or only white space; `hu`, `en` and `ch` (Hungarian, English and Swiss German translations) and `example` (a German sentence) are optional, in that order; other fields are rejected. The card SHALL hold the German word, the given translations and, when an example was
given, one example holding only that German sentence; otherwise no examples.

#### Scenario: The vocabulary structure is shown

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Vocabulary
- **THEN** the "Expected JSON structure" shows exactly this JSON, indented by two spaces per level: `[ { "id": "vocabulary-1", "word": "das Haus", "hu": "ház", "en": "house", "ch": "s Huus", "example": "Das Haus ist groß." } ]`

#### Scenario: A vocabulary card with only its word

- **GIVEN** a signed-in learner with the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) without cards
- **WHEN** the learner imports `[{"id":"wortschatz-baum","word":" der Baum ","hu":"fa","example":"   "}]` as vocabulary cards
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the card wortschatz-baum is a draft vocabulary card for the German word "der Baum" translated as "fa" in Hungarian, with no English and no Swiss German translation and no examples

#### Scenario: A field of another card type is rejected

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Vocabulary
- **WHEN** the learner enters `[{"id":"v-1","word":"Haus","frontText":"Q"}]` into "Cards JSON"
- **THEN** the message "Card 1: unexpected field "frontText"." is shown
- **AND** the import button is disabled

### Requirement: Speech card fields

A speech entry SHALL be a JSON object with only text fields: `id` and `sentence` (the German
sentence) are required and must not be empty or only white space; `hu` (Hungarian translation),
`en` (English translation) and `ch` (Swiss German translation) are optional, in that order. Any
other field is rejected. The card SHALL hold one example: the German sentence with the given
translations.

#### Scenario: The speech structure is shown

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Speech
- **THEN** the "Expected JSON structure" shows exactly this JSON, indented by two spaces per level: `[ { "id": "speech-1", "sentence": "Wie geht es dir?", "hu": "Hogy vagy?", "en": "How are you?", "ch": "Wie gahts dir?" } ]`

#### Scenario: A speech card with some translations

- **GIVEN** a signed-in learner with the JSON source "Sätze" (identifier saetze, card type Speech) without cards
- **WHEN** the learner imports `[{"id":"saetze-abend","sentence":"Guten Abend!","hu":"Jó estét!","ch":"Guete Abig!"}]` as speech cards
- **THEN** the card saetze-abend is a draft speech card with one example: the German sentence "Guten Abend!" translated as "Jó estét!" in Hungarian and "Guete Abig!" in Swiss German, with no English translation

#### Scenario: Grammar fields are not speech fields

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Speech
- **WHEN** the learner enters `[{"id":"s-1","sentence":"Guten Tag!","hint":"Greeting"}]` into "Cards JSON"
- **THEN** the message "Card 1: unexpected field "hint"." is shown
- **AND** the import button is disabled

### Requirement: Grammar card fields

A grammar entry SHALL be a JSON object with only text fields: `id` and `sentence` (the German
sentence) are required and must not be empty or only white space; `hu` (Hungarian translation),
`grammarTopic` (the name of the grammar topic practised) and `hint` (a hint for the learner) are
optional, in that order; any other field is rejected. The card SHALL hold one example (the German
sentence, with its Hungarian translation when given) and the given grammar topic and hint.

#### Scenario: The grammar structure is shown

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Grammar
- **THEN** the "Expected JSON structure" shows exactly this JSON, indented by two spaces per level: `[ { "id": "grammar-1", "sentence": "Ich bin gestern nach Hause gegangen.", "hu": "Tegnap hazamentem.", "grammarTopic": "Perfekt", "hint": "Use sein with movement verbs." } ]`

#### Scenario: A grammar card with only its sentence

- **GIVEN** a signed-in learner with the JSON source "Grammatik" (identifier grammatik, card type Grammar) without cards
- **WHEN** the learner imports `[{"id":"grammatik-perfekt","sentence":"Ich bin nach Hause gegangen."}]` as grammar cards
- **THEN** the card grammatik-perfekt is a draft grammar card with one example, the German sentence "Ich bin nach Hause gegangen." without a Hungarian translation, and no grammar topic and no hint

#### Scenario: English and Swiss German are not grammar fields

- **GIVEN** a signed-in learner with the import dialog open for a JSON source with the card type Grammar
- **WHEN** the learner enters `[{"id":"g-1","sentence":"Ich gehe.","en":"I go."}]` into "Cards JSON"
- **THEN** the message "Card 1: unexpected field "en"." is shown
- **AND** the import button is disabled
