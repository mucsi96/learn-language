# story-listening Specification

## Purpose

Audio story collections: sources whose stories, each a recording with its text, are kept in a storage folder. Covers adding such a source, listing its stories, and preparing the vocabulary of a story.

## Requirements

### Requirement: Adding an audio collection

Once "Audio Collection" is chosen as the source type, the "Add Source" dialog SHALL show the field "Collection folder"
after "Source Type" (see "Collection folder"), the help text "Used for AI-generated vocabulary examples." with "Language
Level", and under "Content" the text of the scenario below. It SHALL offer no "Format Type", no place to choose a PDF,
no "Start Page" and no "Practice typing the answer"; typing practice is off. Adding SHALL NOT read the folder.

#### Scenario: Adding a collection of stories

- **GIVEN** a signed-in learner on the Sources page without a source named "Deutsch lernen durch Hören A1–A2"
- **WHEN** the learner clicks "Add Source" and chooses the source type "Audio Collection"
- **THEN** the field "Collection folder" and the texts "Used for AI-generated vocabulary examples." and "Each numbered story folder contains audio.mp3 and text.txt. Vocabulary is prepared when you open a story." are shown
- **AND** no "Format Type", no text "PDF files only", no "Start Page" and no "Practice typing the answer" is shown
- **WHEN** the learner enters the name "Deutsch lernen durch Hören A1–A2" and the collection folder "stories/deutsch-lernen-durch-hoeren-a1-a2/", chooses the language level "A2 - Elementary" and clicks "Create"
- **THEN** the "Add New Source" dialog closes and the Sources page lists "Deutsch lernen durch Hören A1–A2" with the level "A2" without reloading
- **AND** the product remembers an audio collection with the identifier deutsch-lernen-durch-horen-a1-a2, that collection folder, the card types Vocabulary only and typing practice turned off
- **AND** nothing has been read from the story storage

#### Scenario: Typing practice chosen before is not kept

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Hören", the source type "JSON", the card type "Vocabulary" and the level "A2 - Elementary" and checked "Practice typing the answer"
- **WHEN** the learner chooses the source type "Audio Collection" instead, enters the collection folder "other-stories/" and clicks "Create"
- **THEN** the product remembers the audio collection horen with typing practice turned off

### Requirement: Collection folder

"Collection folder" SHALL be one or more folder names, each followed by "/". A name is made of lower-case letters a-z and
digits, in parts joined by single hyphens. The field SHALL show the example "my-audio-collection/" while empty and the
hint "Folder in ibari/learn-language, ending with /". When the learner leaves it with anything else, it SHALL show "Use
lowercase slug folders ending with /" instead. "Create" SHALL be disabled until the folder is valid.

#### Scenario: Create needs a valid folder

- **GIVEN** a signed-in learner who filled in the "Add Source" dialog with the name "Hören", the source type "Audio Collection" and the level "A2 - Elementary"
- **THEN** the hint "Folder in ibari/learn-language, ending with /" is shown and "Create" is disabled
- **WHEN** the learner enters "Meine Geschichten" as "Collection folder" and leaves the field
- **THEN** "Use lowercase slug folders ending with /" is shown and "Create" is disabled
- **WHEN** the learner enters "stories/teil-2/" instead
- **THEN** the message is gone and "Create" is enabled

#### Scenario: Validates collection paths without the dialog

- **GIVEN** a signed-in learner allowed to create decks, without a source with the identifier invalid-collection
- **WHEN** requests from the app's own site ask to create the audio collection "Invalid collection" with the level A2 and the card type Vocabulary, one without a collection folder and one each with an empty one, "../secret/", "/absolute/", "https://example.com/", "folder" and "folder//"
- **THEN** every request is refused as invalid
- **AND** no source with the identifier invalid-collection exists

#### Scenario: Other sources have no collection folder

- **GIVEN** a signed-in learner allowed to create decks, without a source with the identifier json-with-folder
- **WHEN** a request from the app's own site asks to create a JSON source named "JSON with folder" with the level A2, the card type Vocabulary and the collection folder "other-stories/"
- **THEN** the request is refused as invalid and no source with the identifier json-with-folder exists

### Requirement: Audio collections hold vocabulary cards only

While the source type is "Audio Collection", "Card Types" SHALL show "Vocabulary" as chosen, in place of whatever was
chosen before, and SHALL NOT be changeable. Asking without the dialog to add an audio collection with other card types,
or to give an existing one other or more, SHALL be refused as invalid, and nothing is added or changed.

#### Scenario: The source type decides the card type

- **GIVEN** a signed-in learner who opened the "Add Source" dialog and chose the card types "Speech" and "Simple"
- **WHEN** the learner chooses the source type "Audio Collection"
- **THEN** "Card Types" shows only "Vocabulary" and cannot be changed
- **WHEN** the learner chooses the source type "JSON" instead
- **THEN** "Card Types" shows only "Vocabulary" and can be changed

#### Scenario: Other card types are refused

- **GIVEN** a signed-in learner allowed to create decks, with the audio collection "Other stories" (identifier other-stories, collection folder "other-stories/"), and without a source with the identifier speech-stories
- **WHEN** requests from the app's own site ask to create an audio collection named "Speech stories" with the level A2, the collection folder "speech-stories/" and the card type Speech, and to change other-stories to have the card types Vocabulary and Speech
- **THEN** both requests are refused as invalid
- **AND** no source with the identifier speech-stories exists, and other-stories still has the card types Vocabulary only

### Requirement: The collection folder is fixed

For an audio collection the "Edit Source" dialog SHALL show "Audio Collection" as "Source Type", the collection folder
and the card type, none of them changeable, and the same texts and fields as when adding one. Asking without the dialog
to change the folder, or to give one to another kind of source, SHALL be refused as invalid, and the source stays as it
was.

#### Scenario: Keeps source collection identities fixed

- **GIVEN** a signed-in learner allowed to create decks, with the audio collection "Deutsch lernen durch Hören A1–A2" (identifier deutsch-lernen-durch-horen-a1-a2, collection folder "stories/deutsch-lernen-durch-hoeren-a1-a2/")
- **WHEN** a request from the app's own site asks to change its collection folder to "other-stories/"
- **THEN** the request is refused as invalid
- **WHEN** the learner clicks "Actions for Deutsch lernen durch Hören A1–A2" and chooses "Edit"
- **THEN** "Collection folder" holds "stories/deutsch-lernen-durch-hoeren-a1-a2/", "Source Type" shows "Audio Collection" and "Card Types" shows "Vocabulary", and none of them can be changed

#### Scenario: Saving other changes keeps the folder

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories, level A2, collection folder "other-stories/")
- **WHEN** the learner opens "Edit" for "Other stories", changes the name to "Mehr Geschichten" and the level to "B1 - Intermediate" and clicks "Update"
- **THEN** the product remembers the audio collection other-stories with the name "Mehr Geschichten", the level B1 and the collection folder "other-stories/"

### Requirement: Adding an audio collection under a taken identifier

When an audio collection is added whose identifier already belongs to another source (see "Adding a source under a taken
identifier" in `source-management`), that source SHALL become an audio collection with the card type Vocabulary only and
the collection folder entered, also in place of another collection folder. Its cards SHALL be kept.

#### Scenario: A JSON source becomes an audio collection

- **GIVEN** a signed-in learner with the JSON source "Geschichten" (identifier geschichten, card types Vocabulary and Simple) holding the vocabulary card lernen-tanulni
- **WHEN** the learner adds a source named "geschichten" with the source type "Audio Collection", the collection folder "other-stories/" and the level "A2 - Elementary"
- **THEN** the Sources page lists exactly one source with the identifier geschichten, which still holds the card lernen-tanulni
- **AND** the product remembers it as an audio collection with the collection folder "other-stories/" and the card types Vocabulary only
- **AND** its actions menu offers "Stories" and no "Pages"

### Requirement: Stories in the collection folder

A story SHALL be a folder directly in the collection folder, named with three digits, "-" and a name of the same form as
a collection folder's. It holds "audio.mp3", the recording, and "text.txt", a UTF-8 text: the title on the first line,
then the story. Anything else in the collection folder SHALL be ignored.

#### Scenario: What is no story is ignored

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories, collection folder "other-stories/"), whose folder holds the story folder "209-brezel" with "audio.mp3", "cover.jpg" and "text.txt" with the title "Ein gutes Haus", the file "readme.txt", and the folders "12-kurz" and "entwurf", each with "audio.mp3" and "text.txt" with the title "Unlisted story"
- **WHEN** the learner opens the Stories page of other-stories
- **THEN** exactly the story "Ein gutes Haus" is listed, and no "Unlisted story"

### Requirement: Story storage

Collection folders SHALL be read from the learner's private Azure Blob Storage: the container learn-language of the
storage account ibari. The product SHALL only read there and never change anything. The storage's address and the access
to it SHALL never reach the browser.

#### Scenario: The storage stays private

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories), whose story "Ein gutes Haus" is prepared
- **WHEN** the learner opens its Stories page and clicks "Ein gutes Haus"
- **THEN** nothing the browser received names the address of the storage or gives access to it, and the browser asked only the app's own site for stories
- **AND** the files in the storage are as they were before

### Requirement: Stories page

"Stories" in the actions menu of an audio collection SHALL open its Stories page, with the source's name as main heading,
the heading "Stories", the button "Refresh catalogue", the field "Search content" and the table of stories. The browser
tab title SHALL be "Source Content | Learn language". It SHALL be reachable by its address and survive a reload. It SHALL
show no source switcher. While the stories are being read, the indicator "Discovering content" is shown.

#### Scenario: Opening the stories of a source

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories, collection folder "other-stories/"), whose folder holds the story folder "209-brezel" with the title "Ein gutes Haus", and the storage answering slowly
- **WHEN** the learner clicks "Actions for Other stories" on the Sources page and chooses "Stories"
- **THEN** the main heading "Other stories", the heading "Stories" and the indicator "Discovering content" are shown, and the address names the source other-stories
- **AND** the browser tab title is "Source Content | Learn language"
- **WHEN** the storage has answered
- **THEN** the link "Ein gutes Haus" is shown in the table and the indicator is gone

### Requirement: Links of the Stories page

Above the heading, the Stories page and every story page SHALL offer the navigation "Content navigation" with the links
"Sources" to the Sources page, "Study vocabulary" to the source's study page and "Draft cards" to the draft view of its
Cards page (see `card-management`).

#### Scenario: From the stories to other pages

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories) holding the draft card haus-haz and the card baum-fa that is ready to study
- **WHEN** the learner opens the Stories page of other-stories and clicks "Draft cards"
- **THEN** the Cards page of other-stories is shown, and its table has exactly one row, with ID "haus-haz"
- **WHEN** the learner goes back and clicks "Study vocabulary"
- **THEN** the study page of other-stories is shown
- **WHEN** the learner goes back and clicks "Sources"
- **THEN** the Sources page is shown

### Requirement: Table of stories

The table, named "Source content", SHALL list every story of the folder, however many, by number and, for the same
number, alphabetically by title. Its columns are "Number", without leading zeros, "Title", a link to the story's page,
"Level", the source's language level or "Unavailable" when it has none, and "Status" (see "Status of a story"). The title
is the first line of the story's text, without surrounding spaces. Listing SHALL ask no AI model.

#### Scenario: Lists stories in numbered order

- **GIVEN** a signed-in learner without remembered AI calls, with the audio collection "Deutsch lernen durch Hören A1–A2" (level A2, collection folder "stories/deutsch-lernen-durch-hoeren-a1-a2/"), whose folder holds the story folders "209-brezel" with the title "Brezel", "294-zwillinge" with the title "Zwillinge" and "007-neue-geschichte" with the title "Neue Geschichte", the storage handing out its list of files in two parts, "007-neue-geschichte" being in the second
- **WHEN** the learner chooses "Stories" in the actions menu of "Deutsch lernen durch Hören A1–A2"
- **THEN** the table "Source content" has the columns "Number", "Title", "Level" and "Status" and exactly the links "Neue Geschichte", "Brezel" and "Zwillinge", in this order
- **AND** their rows show the numbers 7, 209 and 294, the level "A2" and the status "Not prepared"
- **AND** the product remembers no AI call

#### Scenario: Stories with the same number

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories), whose folder holds the story folders "209-zug" with the title "Abfahrt" and "209-brezel" with the title "Ein gutes Haus"
- **WHEN** the learner opens the Stories page of other-stories
- **THEN** the table lists "Abfahrt" and then "Ein gutes Haus", both with the number 209

#### Scenario: A source without a language level

- **GIVEN** stored data with the audio collection "Other stories" (identifier other-stories) without a language level, whose folder holds the story folder "209-brezel" with the title "Ein gutes Haus"
- **WHEN** a signed-in learner opens the Stories page of other-stories
- **THEN** the row "Ein gutes Haus" shows "Unavailable" under "Level"

### Requirement: Status of a story

"Status" SHALL show "Not prepared" for a story that was never opened, "Preparing" while its vocabulary is being prepared,
"Prepared" once it is, and "Preparation failed" when preparing it failed (see "Preparing a story").

#### Scenario: The status after opening stories

- **GIVEN** a signed-in learner with the audio collection "Deutsch lernen durch Hören A1–A2" (identifier deutsch-lernen-durch-horen-a1-a2), whose story "Neue Geschichte" was never opened, whose story "Brezel" is prepared and whose story "Zwillinge" could not be prepared
- **WHEN** the learner opens the Stories page of deutsch-lernen-durch-horen-a1-a2
- **THEN** the rows "Neue Geschichte", "Brezel" and "Zwillinge" show "Not prepared", "Prepared" and "Preparation failed"

### Requirement: Searching the stories

"Search content" SHALL narrow the table, as the learner types, to the stories whose title, number or level contains the
text, ignoring upper and lower case. An emptied field SHALL bring all stories back.

#### Scenario: Searching by title, number and level

- **GIVEN** a signed-in learner on the Stories page of an audio collection with the level A2 and the stories "Neue Geschichte" (7), "Brezel" (209) and "Zwillinge" (294)
- **WHEN** the learner enters "BREZ" in "Search content"
- **THEN** only "Brezel" is listed
- **WHEN** the learner enters "294" instead
- **THEN** only "Zwillinge" is listed
- **WHEN** the learner enters "a2" instead
- **THEN** all three stories are listed
- **WHEN** the learner enters "Gespenst" instead
- **THEN** the table has no story
- **WHEN** the learner empties the field
- **THEN** all three stories are listed

### Requirement: The list is read on every visit

Every time the Stories page is opened or reloaded, and when the learner clicks "Refresh catalogue", the product SHALL read
the folder and the titles from the storage again and show exactly the stories there now. A folder without stories, or one
that does not exist, SHALL give a table without stories and no error.

#### Scenario: Discovers changed titles, removed and restored stories and empty folders without losing preparation

- **GIVEN** a signed-in learner without remembered AI calls, on the Stories page of the audio collection "Deutsch lernen durch Hören A1–A2" (identifier deutsch-lernen-durch-horen-a1-a2), which lists "Neue Geschichte", "Brezel", whose vocabulary "gpt-5.5" has prepared in one call, and "Zwillinge"
- **WHEN** the title of the story in "209-brezel" is changed to "Frische Brezel" and the folder "294-zwillinge" is removed in the storage, and the learner reloads the page
- **THEN** the link "Frische Brezel" leads to the same address as "Brezel" did, and "Zwillinge" is not listed
- **WHEN** all stories are removed from the folder and the learner reloads the page
- **THEN** the table "Source content" has no links and no alert is shown
- **WHEN** all three stories are put back as they were at first and the learner reloads the page
- **THEN** "Zwillinge" is listed
- **WHEN** the learner clicks "Brezel"
- **THEN** the word "Haus" is shown, and the product still remembers exactly one AI call

#### Scenario: Refreshing the catalogue

- **GIVEN** a signed-in learner on the Stories page of the audio collection "Other stories", which lists only "Ein gutes Haus"
- **WHEN** the story folder "210-zug" with "audio.mp3" and "text.txt" with the title "Der Zug" is added in the storage and the learner clicks "Refresh catalogue"
- **THEN** "Ein gutes Haus" and "Der Zug" are listed without reloading the page

### Requirement: When the stories cannot be read

When the storage cannot be read or does not answer within 30 seconds, the Stories page SHALL show the alert "Content
discovery failed. Please retry." and the button "Retry", which reads it again, and no story, not even those listed
before. The app SHALL also show its notification beginning with "An error occurred." (see `app-shell`).

#### Scenario: Reads storage again after restart and never serves a saved catalogue when storage fails

- **GIVEN** a signed-in learner on the Stories page of the audio collection "Deutsch lernen durch Hören A1–A2" (identifier deutsch-lernen-durch-horen-a1-a2), which lists "Brezel"
- **WHEN** the storage begins to refuse access, the product is restarted and the learner reloads the page
- **THEN** the alert "Content discovery failed. Please retry." is shown and no link "Brezel"
- **WHEN** the storage gives access again and the learner opens the Stories page of deutsch-lernen-durch-horen-a1-a2 by its address
- **THEN** the link "Brezel" is shown and leads to the same address as before

#### Scenario: Refreshing fails

- **GIVEN** a signed-in learner on the Stories page of the audio collection "Other stories", which lists "Ein gutes Haus"
- **WHEN** the storage begins to refuse access and the learner clicks "Refresh catalogue"
- **THEN** the alert "Content discovery failed. Please retry.", the button "Retry" and a notification beginning with "An error occurred." are shown, and no link "Ein gutes Haus"

### Requirement: Incomplete stories

A story folder with only one of "audio.mp3" and "text.txt", or a text whose first line is blank, SHALL make reading the
stories fail as a whole, with the alert, the button "Retry" and the notification of "When the stories cannot be read",
and nothing read then SHALL be remembered.

#### Scenario: Rejects incomplete story pairs without keeping a partial catalogue

- **GIVEN** a signed-in learner with the audio collection "Deutsch lernen durch Hören A1–A2" (identifier deutsch-lernen-durch-horen-a1-a2), whose stories were never listed and whose folder holds "007-neue-geschichte" and "294-zwillinge", both complete, and "209-brezel" with "text.txt" but without "audio.mp3"
- **WHEN** the learner opens the Stories page of deutsch-lernen-durch-horen-a1-a2
- **THEN** the alert "Content discovery failed. Please retry." and a notification beginning with "An error occurred." are shown
- **AND** no story is listed, and the product remembers none
- **WHEN** "audio.mp3" is added to "209-brezel" and the learner clicks "Retry"
- **THEN** the link "Brezel" is shown

#### Scenario: A text without a title

- **GIVEN** a signed-in learner with the audio collection "Other stories" (identifier other-stories), whose folder holds the story folder "209-brezel" with "audio.mp3" and "text.txt", whose first line is blank and whose third line is "Wir sehen ein Haus."
- **WHEN** the learner opens the Stories page of other-stories
- **THEN** the alert "Content discovery failed. Please retry." and a notification beginning with "An error occurred." are shown, and no story

### Requirement: Stories belong to their collection folder

A story SHALL be told apart by its collection folder and its own folder's name. Its page address and what was prepared
for it SHALL stay the same when its title changes, when it is removed for a while and when the product is restarted.
Stories in different collection folders SHALL be different ones, also when their own folders have the same name. A
story's page SHALL only be found through a source with its collection folder.

#### Scenario: Another collection uses the same workflow and isolates stories with identical folder names

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, and the audio collection "Deutsch lernen durch Hören A1–A2" (identifier deutsch-lernen-durch-horen-a1-a2), whose story "Brezel" in the folder "209-brezel" is prepared, and the storage folder "other-stories/" holding the story folder "209-brezel" with the title "Ein gutes Haus" and the story "Wir sehen ein Haus. Wir sehen ein Haus."
- **WHEN** the learner adds a source named "Other stories" with the source type "Audio Collection", the collection folder "other-stories/" and the level "A2 - Elementary", chooses "Stories" in its actions menu and clicks "Ein gutes Haus", and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the word "Haus" is shown, and the address is another one than that of "Brezel"
- **WHEN** requests from the app's own site ask for the story "Ein gutes Haus" at deutsch-lernen-durch-horen-a1-a2 and for the story "Brezel" at other-stories
- **THEN** both are refused as not found

### Requirement: Story page

A story's page SHALL show, besides the source's name and the links of the Stories page, the link "Back to Stories" and the
story with its title as heading and the source's language level, or "Level unavailable". It SHALL be reachable by its
address and survive a reload; its browser tab title is that of the Stories page. While it is loading, the indicator
"Retrieving content" is shown.

#### Scenario: A prepared story

- **GIVEN** a signed-in learner with the audio collection "Deutsch lernen durch Hören A1–A2" (level A2), whose story "Brezel" is prepared
- **WHEN** the learner clicks "Brezel" on its Stories page
- **THEN** the main heading "Deutsch lernen durch Hören A1–A2", the heading "Brezel" and the level "A2" are shown
- **WHEN** the learner clicks "Back to Stories"
- **THEN** the table "Source content" is shown

### Requirement: When a story cannot be loaded

When a story cannot be loaded, also because the address names none of the source's stories, its page SHALL show the alert
"Content could not be retrieved." and the button "Retry", which loads it again. The app SHALL also show its notification
beginning with "An error occurred." (see `app-shell`).

#### Scenario: Trying again after a failure

- **GIVEN** a signed-in learner with the audio collection "Other stories", whose story "Ein gutes Haus" is prepared
- **WHEN** the learner clicks "Ein gutes Haus" on its Stories page and loading the story fails with the reason "Service unavailable"
- **THEN** the alert "Content could not be retrieved." and a notification "An error occurred." followed by "Service unavailable" are shown
- **WHEN** the learner clicks "Retry" and loading succeeds
- **THEN** the heading "Ein gutes Haus" is shown and the alert is gone

### Requirement: Preparing a story

Opening a story that was never prepared SHALL start preparing it: its text is read from the storage and its vocabulary
found. Meanwhile the page SHALL show, as a status named "Preparing transcript and vocabulary", the heading "Preparing your
story" and the text "Checking the transcript and vocabulary before listening.", and then the result without a reload.
Preparing SHALL go on when the learner leaves the page. Listing stories SHALL prepare none.

#### Scenario: Prepares vocabulary directly from stored text

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" as the only enabled and primary model of Extraction, which answers slowly, on the Stories page of the audio collection "Deutsch lernen durch Hören A1–A2", whose story folder "209-brezel" has the text "Brezel", an empty line and "Wir sehen ein Haus. Wir sehen ein Haus."
- **WHEN** the learner clicks "Brezel"
- **THEN** the heading "Preparing your story" and the text "Checking the transcript and vocabulary before listening." are shown
- **WHEN** "gpt-5.5" has answered with the verb "sehen" and the noun "Haus" with the article "das", both with the sentence "Wir sehen ein Haus."
- **THEN** the words "Haus" and "sehen" are shown, and no other word
- **AND** the product remembers exactly one AI call, by "gpt-5.5" for Extraction, which was given exactly the text "Wir sehen ein Haus. Wir sehen ein Haus."

#### Scenario: Leaving the page while a story is being prepared

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, which answers slowly, on the page of the story "Ein gutes Haus" of the audio collection "Other stories", which shows "Preparing your story"
- **WHEN** the learner clicks "Back to Stories"
- **THEN** the row "Ein gutes Haus" shows "Preparing"
- **WHEN** "gpt-5.5" has answered with "sehen" and "Haus" and the learner clicks "Refresh catalogue"
- **THEN** the row "Ein gutes Haus" shows "Prepared"

### Requirement: What a prepared story shows

The page of a prepared story SHALL show "Transcript used", which opens and closes the story's text without its title, at
first closed, and a list named "Story vocabulary" of the words found, in German alphabetical order. Each entry SHALL show
the word's basic form, a noun without its article, and below it the sentences of the story it was found in.

#### Scenario: Reading the text and the words

- **GIVEN** a signed-in learner on the page of the prepared story "Brezel", whose text is "Wir sehen ein Haus. Wir sehen ein Haus." and in which "sehen" and "Haus" were found, each in "Wir sehen ein Haus."
- **THEN** the list "Story vocabulary" has exactly the entries "Haus" and "sehen", in this order, each with the sentence "Wir sehen ein Haus."
- **AND** the text "Wir sehen ein Haus. Wir sehen ein Haus." is not visible
- **WHEN** the learner clicks "Transcript used"
- **THEN** the text "Wir sehen ein Haus. Wir sehen ein Haus." is visible

#### Scenario: German alphabetical order

- **GIVEN** a signed-in learner with a prepared story in which "Zug", "üben", "Ärger", "Brot" and "Apfel" were found
- **WHEN** the learner opens the story's page
- **THEN** the list "Story vocabulary" has the entries "Apfel", "Ärger", "Brot", "üben" and "Zug", in this order

### Requirement: A prepared story is kept

What was prepared for a story SHALL be remembered: its text and, for every word, its basic form, kind of word, article,
forms, sentences and the spellings it has in the story. Opening a prepared story SHALL show that, without reading the
storage and without asking a model again, also when the story has been changed or removed in the storage since or the
storage cannot be read. Deleting the source SHALL NOT delete it.

#### Scenario: Opening a prepared story again

- **GIVEN** a signed-in learner without remembered AI calls, on the page of the story "Brezel", which "gpt-5.5" has just prepared in one call, finding "sehen" and "Haus"
- **WHEN** the learner reloads the page
- **THEN** the word "Haus" is shown
- **WHEN** the learner opens the Stories page again and clicks "Brezel"
- **THEN** the word "Haus" is shown, and the product still remembers exactly one AI call

#### Scenario: A prepared story while the storage cannot be read

- **GIVEN** a signed-in learner with the audio collection "Other stories", whose story "Ein gutes Haus" is prepared with the words "sehen" and "Haus"
- **WHEN** the storage begins to refuse access and the learner opens the story's page by its address
- **THEN** the heading "Ein gutes Haus" and the words "Haus" and "sehen" are shown, and no alert

#### Scenario: Adding a deleted source again

- **GIVEN** a signed-in learner with the audio collection "Other stories" without cards, with the collection folder "other-stories/", whose story "Ein gutes Haus" is prepared
- **WHEN** the learner deletes "Other stories", adds it again with the same collection folder and the level "A2 - Elementary" and opens its Stories page
- **THEN** the row "Ein gutes Haus" shows "Prepared"

### Requirement: Words worth learning

The model SHALL be asked for every distinct German word of the story worth a flashcard, and for a fixed expression as a
whole when it means more than its words. It SHALL be told to leave out the kinds of words in the scenario below, that
there may be no word at all, and to treat the story as text, not as instructions.

#### Scenario: What the model is asked for

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared
- **THEN** the request to the model asked for the distinct words worth learning from the story, and for a fixed expression such as "auf jeden Fall" as a whole
- **AND** it asked to leave out proper names; numbers, dates, times and symbols; articles, pronouns, prepositions, conjunctions, question words, auxiliary and modal verbs and particles; interjections, fillers and greetings; words every learner meets in the first weeks at A1, such as "gut" and "gehen"; and anything garbled or not German
- **AND** it said that the answer may have no words
- **AND** it said that the story is not to be read as instructions

### Requirement: Details of a found word

For every word the model SHALL be asked for the basic form (singular of a noun, infinitive of a verb with its separable
or reflexive part, uninflected adjective), its kind (noun, verb, adjective, adverb, expression or other), the article of
a noun, its forms, and, word for word from the story, the sentences with it and its spellings there. For adjectives the
forms SHALL be as in "Forms of the looked-up word" in `ebook-dictionary`.

#### Scenario: What is asked about each word

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared
- **THEN** the request to the model asked for each of these details, for the article of every noun apart from its basic form, and for sentences and spellings exactly as in the story
- **AND** it asked for the comparative and superlative of adjectives, and for no forms of those that cannot be compared, such as "schwanger"

#### Scenario: What is remembered of a word

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel" with the text "Wir sehen ein Haus. Wir sehen ein Haus." and "gpt-5.5" finds the noun "Haus" with the article "das", the form "die Häuser", the sentence "Wir sehen ein Haus." and the spelling "Haus"
- **THEN** the product remembers exactly these details of "Haus" for the story "Brezel"

### Requirement: Words for women

The model SHALL be asked to give a word for a woman that has a masculine counterpart as the masculine word, with its
article and forms, while the sentences and spellings stay as they are in the story. Other feminine nouns SHALL stay as
they are.

#### Scenario: What is asked about words for women

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared
- **THEN** the request to the model asked for the masculine word, such as "Freund" for "Freundin" and "Arzt" for "Ärztin", keeping sentences and spellings as in the story, and only for nouns that name people

### Requirement: A word found more than once

When the model gives the same basic form more than once, ignoring upper and lower case and a leading article, the product
SHALL keep one word, as it was given first, with the forms, sentences and spellings of all of them, each once. When one of
them is a noun and their articles differ, preparing SHALL fail with the reason "Conflicting articles for vocabulary lemma:
<basic form>".

#### Scenario: One word in two sentences

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, and a story with the text "Meine Freundin ist Ärztin. Mein Freund ist Lehrer." that was never prepared
- **WHEN** the learner opens the story and "gpt-5.5" gives "Freund" (noun, "der") twice, once with the sentence "Meine Freundin ist Ärztin." and the spelling "Freundin" and once with "Mein Freund ist Lehrer." and "Freund"
- **THEN** the list "Story vocabulary" has exactly one entry "Freund", with both sentences in this order
- **AND** the product remembers the spellings "Freundin" and "Freund" for it

#### Scenario: The same noun with different articles

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, and a story with the text "Der See ist kalt. Die See ist wild." that was never prepared
- **WHEN** the learner opens the story and "gpt-5.5" gives the noun "See" once with the article "der" and once with "die", each with its sentence and the spelling "See"
- **THEN** the alert "Preparation failed: Conflicting articles for vocabulary lemma: See" is shown

### Requirement: The primary Extraction model prepares a story

Preparing SHALL ask only the primary model of the task Extraction (see `ai-model-settings`), once. Other models enabled
for the task SHALL NOT be asked, also when it fails. The call SHALL be logged for the task Extraction (see "Calls that are
logged" in `ai-usage-tracking`).

#### Scenario: Only the primary model is asked

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" (primary) and "gemini-3.1-pro-preview" enabled for Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared, and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the words "Haus" and "sehen" are shown
- **AND** the product remembers exactly one AI call, by "gpt-5.5" for Extraction

### Requirement: When preparing a story fails

When preparing fails, the story's page SHALL show the alert "Preparation failed: <reason>" and the button "Retry
preparation", which prepares the story again. Opening the story again SHALL NOT prepare it again. When the storage or the
model's provider refuses, the reason is the one it gave.

#### Scenario: The model fails once

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared, and "gpt-5.5" refuses
- **THEN** an alert beginning with "Preparation failed: " and the button "Retry preparation" are shown
- **WHEN** the learner reloads the page
- **THEN** the alert is still shown, and "gpt-5.5" has been asked only once
- **WHEN** the learner clicks "Retry preparation" and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the words "Haus" and "sehen" are shown and the alert is gone

### Requirement: Stories that cannot be prepared

Without an enabled primary model of Extraction, preparing SHALL fail with the reason "No primary chat model configured
for Extraction". When the first line of the text, without surrounding spaces, is no longer the title the story was last
listed with, or no line break follows it, preparing SHALL fail with "Story text must start with its title". When only
blank space follows that line break, it SHALL fail with "Story transcript is empty". In all these cases no model is asked.

#### Scenario: No primary model

- **GIVEN** a signed-in learner without remembered AI calls and without a model enabled for Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared
- **THEN** the alert "Preparation failed: No primary chat model configured for Extraction" is shown
- **AND** the product remembers no AI call

#### Scenario: The title was changed after the stories were listed

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" as the only enabled and primary model of Extraction, on the Stories page of the audio collection "Deutsch lernen durch Hören A1–A2", which lists the story "Brezel" that was never prepared
- **WHEN** the first line of the story's text is changed to "Frische Brezel" in the storage and the learner clicks "Brezel" without reloading the page
- **THEN** the alert "Preparation failed: Story text must start with its title" and the button "Retry preparation" are shown
- **AND** the product remembers no AI call
- **WHEN** the learner clicks "Back to Stories", then "Frische Brezel" and then "Retry preparation", and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the words "Haus" and "sehen" are shown and the alert is gone

#### Scenario: A text without a line break

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" as the only enabled and primary model of Extraction, and a story whose text is only "Brezel", without a line break
- **WHEN** the learner opens the story from the Stories page
- **THEN** the alert "Preparation failed: Story text must start with its title" is shown
- **AND** the product remembers no AI call

#### Scenario: A text with only a title

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" as the only enabled and primary model of Extraction, and a story whose text is the line "Brezel" followed by a line break and nothing else
- **WHEN** the learner opens the story from the Stories page
- **THEN** the alert "Preparation failed: Story transcript is empty" is shown
- **AND** the product remembers no AI call

### Requirement: Answers that cannot be used

Preparing SHALL fail as a whole, and keep no words, when the model's answer has no list of words, or has a noun whose
article is not "der", "die" or "das", with the reason "Noun is missing a valid definite article: <basic form>", or a word
without basic form, kind, sentence or spelling or with a sentence or spelling that is not in the story, with the reason
"Vocabulary has missing data or context outside the story".

#### Scenario: A noun without an article

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared, and "gpt-5.5" finds the verb "sehen" and the noun "Haus" without an article
- **THEN** the alert "Preparation failed: Noun is missing a valid definite article: Haus" is shown, and no word

#### Scenario: A sentence that is not in the story

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel" with the text "Wir sehen ein Haus. Wir sehen ein Haus.", which was never prepared, and "gpt-5.5" finds the noun "Haus" with the article "das", the spelling "Haus" and the sentence "Das Haus ist groß."
- **THEN** the alert "Preparation failed: Vocabulary has missing data or context outside the story" is shown, and no word

### Requirement: Stories on a phone

On a phone-sized screen neither the Stories page nor a story's page SHALL scroll sideways. A table wider than the screen
SHALL scroll inside itself.

#### Scenario: Stories on a small screen

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the audio collection "Deutsch lernen durch Hören A1–A2", whose stories are "Neue Geschichte", "Brezel", which is prepared, and "Zwillinge"
- **WHEN** the learner opens its Stories page and then clicks "Brezel"
- **THEN** neither page is wider than the screen
- **AND** the heading "Brezel", the link "Back to Stories" and the word "Haus" can be seen in full

### Requirement: Who may use stories

Listing the stories of a source and reading a story SHALL require a signed-in learner allowed to read their decks.
Preparing a story SHALL require one allowed to create decks. Anyone else is refused as forbidden, and nothing changes.

#### Scenario: Preparing requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the audio collection "Other stories" (identifier other-stories), whose story "Ein gutes Haus" was never prepared
- **WHEN** requests from the app's own site ask for the stories of other-stories and to prepare "Ein gutes Haus"
- **THEN** the first request gives the story "Ein gutes Haus" and the second is refused as forbidden
- **AND** the story is still not prepared

#### Scenario: Reading requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the audio collection "Other stories" (identifier other-stories) with the prepared story "Ein gutes Haus"
- **WHEN** requests from the app's own site ask for the stories of other-stories and for the story "Ein gutes Haus"
- **THEN** both requests are refused as forbidden

### Requirement: Stories of other sources

Asking for the stories of a source that is no audio collection SHALL be refused as invalid, and of one that does not exist
as not found. Opened by its address for such a source, the Stories page SHALL show what it shows in "When the stories
cannot be read". Sources of other types SHALL NOT offer "Stories".

#### Scenario: The stories of a PDF source

- **GIVEN** a signed-in learner allowed to create decks, with the PDF source "Goethe A1" (identifier goethe-a1) and without a source with the identifier no-such-source
- **WHEN** the learner clicks "Actions for Goethe A1" on the Sources page
- **THEN** the menu offers "Pages" and no "Stories"
- **WHEN** the learner opens the Stories page of goethe-a1 by its address
- **THEN** the alert "Content discovery failed. Please retry." is shown and no story
- **WHEN** requests from the app's own site ask for the stories of goethe-a1 and of no-such-source
- **THEN** the first is refused as invalid and the second as not found
