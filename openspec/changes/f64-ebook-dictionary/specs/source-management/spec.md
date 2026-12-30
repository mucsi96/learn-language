# Spec Delta

## ADDED Requirements

### Requirement: Actions of an e-book's source

The actions menu of a source added by an e-book lookup (see `ebook-dictionary`) SHALL offer "Cards", "Edit" and
"Delete", in this order. It SHALL NOT offer "Pages", because such a source has none.

#### Scenario: The actions of a book

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup
- **WHEN** the learner clicks "Actions for Level Book" in the Sources table
- **THEN** the menu offers exactly "Cards", "Edit" and "Delete", in this order
- **WHEN** the learner chooses "Cards"
- **THEN** the Cards page of level-book is shown

### Requirement: Editing an e-book's source

For a source added by an e-book lookup the "Edit Source" dialog SHALL show "Ebook Dictionary" as the "Source Type",
not changeable, and under "Content" the text "Cards are added when you look up words in this book on your
e-reader." It SHALL NOT offer "Practice typing the answer". The "Add Source" dialog SHALL NOT offer "Ebook
Dictionary".

#### Scenario: The Edit Source dialog of a book

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book, level A2, card type Vocabulary) added by an e-book lookup
- **WHEN** the learner clicks "Actions for Level Book" and chooses "Edit"
- **THEN** "Name" holds "Level Book", "Card Types" shows "Vocabulary", "Language Level" shows "A2 - Elementary" and "Source Type" shows "Ebook Dictionary"
- **AND** "Source Type" cannot be changed
- **AND** the text "Cards are added when you look up words in this book on your e-reader." is shown, and no "Practice typing the answer"

#### Scenario: Previewing the new cards of a book

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup
- **WHEN** the learner opens "Edit" for "Level Book"
- **THEN** "New card introduction" is the first field under "Study Settings" and shows "Start studying immediately"
- **WHEN** the learner chooses "Preview new cards in a table", clicks "Update", reloads the page and opens "Edit" for "Level Book" again
- **THEN** "New card introduction" shows "Preview new cards in a table"
- **AND** "Source Type" still shows "Ebook Dictionary"

#### Scenario: Books are not added by hand

- **GIVEN** a signed-in learner who opened the "Add Source" dialog
- **WHEN** the learner opens the "Source Type" choice
- **THEN** it does not offer "Ebook Dictionary"

## MODIFIED Requirements

### Requirement: Readable source identifier

Every source the learner adds SHALL get a fixed identifier made from its name, used in the addresses of
its pages: accented letters lose their accents, "ß" becomes "ss", letters become lower case, every
run of characters other than a-z and 0-9 becomes one "-", and leading and trailing "-" are removed.
The result is cut to at most 50 characters, removing a "-" left at the end. The identifier may be
empty; the source is still created.

#### Scenario: Identifier from a simple name

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "CKAD Prep"
- **THEN** its identifier is ckad-prep

#### Scenario: Identifier from a name with umlauts, ß and punctuation

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "Größe & Übung: A1!"
- **THEN** its identifier is grosse-ubung-a1

#### Scenario: Identifier of a long name is shortened

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1"
- **THEN** its identifier is deutsch-lernen-mit-spass-und-freude-im-alltag-und (49 characters, the trailing "-" after cutting at 50 removed)

#### Scenario: A name without letters a-z or digits gets an empty identifier

- **GIVEN** a signed-in learner without sources
- **WHEN** the learner adds a JSON source named "!?" with the card type "Simple" and the level "A1"
- **THEN** the Sources page lists "!?" with the level "A1"
- **AND** its identifier is empty

### Requirement: Defaults of a new source

A source added on the Sources page SHALL start with these study settings, which later items let the learner see and
change: at most 50 cards per day's study session, at most 50 new cards per session, new cards are
studied immediately (no preview), and the language the AI uses when talking to the learner about
the source's cards is Hungarian. For a source added by an
e-book lookup see "Settings of a new book's source" in `ebook-dictionary`.

#### Scenario: A new source gets the default study settings

- **GIVEN** a signed-in learner
- **WHEN** the learner adds a JSON source named "CKAD Prep" with the card type "Simple" and the level "A1"
- **THEN** the product remembers for ckad-prep a card limit of 50, a new-card limit of 50, new cards studied immediately and Hungarian as the AI interaction language
