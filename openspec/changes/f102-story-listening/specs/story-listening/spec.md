## ADDED Requirements

### Requirement: A story is prepared once

However often and from wherever a story is opened, or "Retry preparation" is clicked, at the same time, the product SHALL
prepare it only once. Every page that shows the story SHALL show it being prepared and then the same result, without a
reload. "Retry preparation" on a page that does not know yet that the story is prepared SHALL show what was prepared, and
no model is asked.

#### Scenario: Concurrent tabs prepare once and the prepared vocabulary survives a restart

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" as the only enabled and primary model of Extraction, which answers slowly, and the audio collection "Deutsch lernen durch Hören A1–A2" (identifier deutsch-lernen-durch-horen-a1-a2), whose stories were never listed
- **WHEN** the learner opens its Stories page in two tabs at the same time
- **THEN** both tabs list "Brezel" once, with a link to the same address, and the folder has been read once for each tab
- **WHEN** the learner opens the story "Brezel" in both tabs at the same time
- **THEN** both tabs show "Preparing your story"
- **WHEN** "gpt-5.5" has answered with "sehen" and "Haus"
- **THEN** both tabs show the words "Haus" and "sehen" without a reload, and "gpt-5.5" has been asked exactly once
- **WHEN** the learner closes one tab, the product is restarted and the learner reloads the other
- **THEN** the word "Haus" is shown, and "gpt-5.5" has still been asked exactly once

#### Scenario: Retrying in two tabs

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, who has the page of the story "Brezel" open in two tabs, both with the button "Retry preparation" after "gpt-5.5" refused once
- **WHEN** the learner clicks "Retry preparation" in the first tab and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the first tab shows the words "Haus" and "sehen"
- **WHEN** the learner clicks "Retry preparation" in the second tab
- **THEN** the second tab shows the words "Haus" and "sehen", and "gpt-5.5" has been asked exactly twice in all

### Requirement: An interrupted preparation is finished

When the product stops while a story is being prepared, it SHALL take the preparation up again by itself once it runs
again, at the latest 15 minutes after it started again, whether or not anyone opens the story. Until then the story SHALL
be shown as being prepared, not as failed. Text that had been read before the interruption SHALL NOT be read again.

#### Scenario: A restart while the model is answering

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, on the page of the story "Brezel" with the text "Wir sehen ein Haus. Wir sehen ein Haus.", which shows "Preparing your story" while "gpt-5.5", already asked about the story, has not answered
- **WHEN** the storage begins to refuse access, the product is restarted before "gpt-5.5" answers, and "gpt-5.5" finds "sehen" and "Haus" whenever it is asked again
- **THEN** at the latest 15 minutes after the restart the product remembers the story as prepared, without anyone having opened it since
- **WHEN** the learner opens the story's page by its address
- **THEN** the words "Haus" and "sehen" are shown, and no alert

### Requirement: The text of a story is read once

Once a story's text has been read and has its title and a story (see "Stories that cannot be prepared"), it SHALL be kept,
also when preparing then fails. Preparing that story again SHALL use the kept text and read nothing from the storage, also
when the story was changed or removed there since or the storage cannot be read. When reading the text failed or it could
not be used, nothing is kept and "Retry preparation" SHALL read it again.

#### Scenario: Retries failed vocabulary extraction without reading the stored text again

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, which refuses, and the story "Brezel" with the text "Wir sehen ein Haus. Wir sehen ein Haus.", which was never prepared
- **WHEN** the learner clicks "Brezel" on the Stories page
- **THEN** the button "Retry preparation" is shown
- **WHEN** the storage begins to refuse access, "gpt-5.5" answers again with "sehen" and "Haus", and the learner clicks "Retry preparation"
- **THEN** the words "Haus" and "sehen" are shown and the alert is gone
- **AND** nothing was read from the storage after the first attempt
- **AND** "gpt-5.5" has been asked exactly twice, both times with exactly the text "Wir sehen ein Haus. Wir sehen ein Haus."

#### Scenario: The story was changed after the model failed

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, and the story "Brezel" with the text "Wir sehen ein Haus. Wir sehen ein Haus.", which could not be prepared because "gpt-5.5" refused
- **WHEN** the title is changed to "Frische Brezel" and the text to "Der Zug ist spät." in the storage, and the learner opens the Stories page, clicks "Frische Brezel" and then "Retry preparation", and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the heading "Frische Brezel" and the words "Haus" and "sehen" are shown
- **WHEN** the learner clicks "Transcript used"
- **THEN** the text "Wir sehen ein Haus. Wir sehen ein Haus." is visible, and no "Der Zug ist spät."

#### Scenario: The text could not be read

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, on the Stories page of the audio collection "Other stories", which lists the story "Ein gutes Haus" that was never prepared
- **WHEN** the storage begins to refuse access and the learner clicks "Ein gutes Haus"
- **THEN** an alert beginning with "Preparation failed: " and the button "Retry preparation" are shown, and no model has been asked
- **WHEN** the storage gives access again, the learner clicks "Retry preparation" and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the words "Haus" and "sehen" are shown and the alert is gone

### Requirement: A story with nothing to learn

When the model answers that the story has no words worth learning, the story SHALL be prepared, not failed. Its page SHALL
show the text "No words worth learning were found in this story." in place of the list "Story vocabulary", besides
"Transcript used". Opening it again SHALL NOT ask a model again.

#### Scenario: Accepts an empty result when nothing is worth learning

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" as the only enabled and primary model of Extraction, and the audio collection "Other stories", whose story "Begrüßung" has the text "Hallo! Wie geht es euch?" and was never prepared
- **WHEN** the learner clicks "Begrüßung" on the Stories page and "gpt-5.5" answers with no words
- **THEN** the text "No words worth learning were found in this story." and "Transcript used" are shown
- **AND** no list "Story vocabulary", no alert and no "Retry preparation" is shown
- **WHEN** the learner clicks "Back to Stories"
- **THEN** the row "Begrüßung" shows "Prepared"
- **WHEN** the learner clicks "Begrüßung" again
- **THEN** the text "No words worth learning were found in this story." is shown, and the product remembers exactly one AI call

### Requirement: Sources with the same collection folder

Audio collections with the same collection folder SHALL share its stories, with their status, their text, their words and
the reason of a failure. What was prepared, or is being prepared, through one of them SHALL be so in all. Each source
SHALL show the stories with its own name and language level.

#### Scenario: Sources sharing a collection reuse prepared content

- **GIVEN** a signed-in learner without remembered AI calls, with the audio collection "Deutsch lernen durch Hören A1–A2" (level A2, collection folder "stories/deutsch-lernen-durch-hoeren-a1-a2/"), whose story "Brezel" "gpt-5.5" has just prepared in one call, finding "sehen" and "Haus"
- **WHEN** the learner adds a source named "Shared collection" with the source type "Audio Collection", the same collection folder and the level "B1 - Intermediate", and opens its Stories page
- **THEN** the row "Brezel" shows the level "B1" and the status "Prepared"
- **WHEN** the learner clicks "Brezel"
- **THEN** the main heading "Shared collection", the heading "Brezel", the level "B1" and the words "Haus" and "sehen" are shown
- **AND** the product still remembers exactly one AI call

#### Scenario: A story being prepared through another source

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, which answers slowly, and the audio collections "Other stories" and "Shared stories", both with the collection folder "other-stories/", whose story "Ein gutes Haus" was never prepared
- **WHEN** the learner opens "Ein gutes Haus" through "Other stories" and then, before "gpt-5.5" has answered, through "Shared stories"
- **THEN** "Preparing your story" is shown
- **WHEN** "gpt-5.5" refuses
- **THEN** an alert beginning with "Preparation failed: " is shown without a reload, and "gpt-5.5" has been asked exactly once
- **WHEN** the learner clicks "Retry preparation", "gpt-5.5" finds "sehen" and "Haus", and the learner opens "Ein gutes Haus" through "Other stories" again
- **THEN** the words "Haus" and "sehen" are shown, and "gpt-5.5" has been asked exactly twice

### Requirement: When the rules for picking words change

When an update of the product changes what "Words worth learning", "Details of a found word" or "Words for women" ask for,
every story prepared by earlier rules SHALL be prepared again by itself, one after another, once the updated product runs.
It SHALL use the kept text and read nothing from the storage; the new words replace those before. Meanwhile, and when it
fails, the story is shown as in any other preparation. Stories prepared by the present rules SHALL stay as they are.

#### Scenario: Finds the vocabulary again in the kept text using updated exclusions

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, and the story "Brezel", prepared by earlier rules from the text "Wir sehen ein Haus. Wir sehen ein Haus." with the words "ihr", "wir", "der", "ein", "mein", "alles" and "Haus"
- **WHEN** the updated product starts while the storage refuses access, and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the product remembers exactly the words "sehen" and "Haus" for "Brezel", without anyone having opened the story
- **AND** "gpt-5.5" has been asked exactly once, with exactly the text "Wir sehen ein Haus. Wir sehen ein Haus.", and was asked to leave out everything that "What the model is asked for" lists
- **WHEN** the learner opens the story's page by its address
- **THEN** the list "Story vocabulary" has exactly the entries "Haus" and "sehen"
- **WHEN** the product is restarted and the learner reloads the page
- **THEN** the same entries are shown, and "gpt-5.5" has still been asked exactly once

#### Scenario: Words for women become the masculine words

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, and a story prepared by earlier rules from the text "Meine Freundin ist Ärztin. Mein Freund ist Lehrer." with the words "Freundin", "Ärztin", "Freund" and "Lehrer"
- **WHEN** the updated product starts, and "gpt-5.5" finds "Freund" with the sentences "Meine Freundin ist Ärztin." and "Mein Freund ist Lehrer." and the spellings "Freundin" and "Freund", "Arzt" with the first sentence and the spelling "Ärztin", and "Lehrer" with the second sentence and the spelling "Lehrer", all with the article "der"
- **THEN** the product remembers exactly the words "Freund", "Arzt" and "Lehrer" for the story, with these sentences and spellings
- **WHEN** the learner opens the story's page
- **THEN** the list "Story vocabulary" has exactly the entries "Arzt", "Freund" and "Lehrer", and "Freund" has both sentences
- **AND** "gpt-5.5" has been asked exactly once, with exactly the text "Meine Freundin ist Ärztin. Mein Freund ist Lehrer."

#### Scenario: Preparing again fails for one of two stories

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction, which answers slowly, and the stories "Brezel" and "Zwillinge" of one audio collection, both prepared by earlier rules
- **WHEN** the updated product starts
- **THEN** "gpt-5.5" is asked about one of the two stories, and not about the other before it has answered
- **WHEN** "gpt-5.5" refuses for the first story and finds "sehen" and "Haus" for the second, and the learner opens the Stories page
- **THEN** the first story shows "Preparation failed" and the second "Prepared"
- **WHEN** the learner opens the first story
- **THEN** an alert beginning with "Preparation failed: " and the button "Retry preparation" are shown, and no word

## MODIFIED Requirements

### Requirement: What a prepared story shows

The page of a prepared story SHALL show "Transcript used", which opens and closes the story's text without its title, at
first closed, and a list named "Story vocabulary" of the words found, in German alphabetical order. Each entry SHALL show
the word's basic form, a noun without its article, and below it the sentences of the story it was found in. Without any
word, a text takes the place of the list (see "A story with nothing to learn").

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
storage or asking a model, also when the story was changed or removed in the storage or the storage cannot be read. Only
"When the rules for picking words change" has it prepared again. Deleting the source SHALL NOT delete it.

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

### Requirement: When preparing a story fails

When preparing fails, the story's page SHALL show the alert "Preparation failed: <reason>" and the button "Retry
preparation", which prepares the story again (see "The text of a story is read once"), asking the model that is the
primary one of Extraction by then. Opening the story again SHALL NOT prepare it again. When the storage or the model's
provider refuses, the reason is the one it gave.

#### Scenario: The model fails once

- **GIVEN** a signed-in learner with "gpt-5.5" as the only enabled and primary model of Extraction
- **WHEN** the learner opens the story "Brezel", which was never prepared, and "gpt-5.5" refuses
- **THEN** an alert beginning with "Preparation failed: " and the button "Retry preparation" are shown
- **WHEN** the learner reloads the page
- **THEN** the alert is still shown, and "gpt-5.5" has been asked only once
- **WHEN** the learner clicks "Retry preparation" and "gpt-5.5" finds "sehen" and "Haus"
- **THEN** the words "Haus" and "sehen" are shown and the alert is gone

#### Scenario: Trying again with another model

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.5" (primary) and "gemini-3.1-pro-preview" enabled for Extraction, and the story "Brezel", which could not be prepared because "gpt-5.5" refused
- **WHEN** the learner makes "gemini-3.1-pro-preview" the primary model of Extraction, opens the story and clicks "Retry preparation", and "gemini-3.1-pro-preview" finds "sehen" and "Haus"
- **THEN** the words "Haus" and "sehen" are shown and the alert is gone
- **AND** "gpt-5.5" has been asked only once, and "gemini-3.1-pro-preview" only once
