## MODIFIED Requirements

### Requirement: Importing cards as drafts

Clicking the enabled import button SHALL close the dialog and save every entry to the source as a
card of the chosen card type whose identifier is the entry's id. An entry whose id no card uses yet
SHALL become a new draft (not offered for study until made ready) that has never been studied: no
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

## ADDED Requirements

### Requirement: Re-importing a card of the same source and type

When an imported entry's id is already a card of the same source and of the chosen card type, the
import SHALL update that card instead of adding a new one. Its content SHALL become exactly the
content built from the entry, as for a new card of that type, so content the entry leaves out (for
example an optional topic) is no longer on the card. The updated card counts as imported in the
import result.

#### Scenario: Re-importing updates existing cards with matching ids

- **GIVEN** a signed-in learner with the JSON source "CKAD Upsert" (identifier ckad-upsert, card type Simple, level A1)
- **AND** it holds the simple card ckad-upsert-pod from page 5 with the front "What is a Pod?", the back "An outdated answer." and the topic "Pods", ready to study, in the review learning state with 3 repetitions, stability 10, difficulty 5, last reviewed now and next scheduled 10 days after its previous review
- **WHEN** the learner opens the JSON page of ckad-upsert, clicks "Import JSON" and enters two cards: id "ckad-upsert-pod", frontText "What is a **Pod**?", backText "The smallest deployable unit.", topic "Core Concepts", category "Workloads"; and id "ckad-upsert-service", frontText "What is a Service?", backText "A stable endpoint for a set of pods."
- **AND** clicks "Import 2 cards"
- **THEN** the notification "Imported 2 cards as drafts" is shown
- **AND** the source ckad-upsert has exactly 2 cards
- **AND** the card ckad-upsert-pod has the front "What is a **Pod**?", the back "The smallest deployable unit.", the topic "Core Concepts" and the category "Workloads"
- **AND** the card ckad-upsert-pod is still ready to study, still in the review learning state with 3 repetitions, and still from page 5
- **AND** the card ckad-upsert-service has the back "A stable endpoint for a set of pods." and is a draft in the new learning state

#### Scenario: Re-importing keeps the schedule and the gradings

- **GIVEN** a signed-in learner with the JSON source "CKAD Keep" (identifier ckad-keep, card type Simple)
- **AND** it holds the simple card ckad-keep-pod with the front "What is a Pod?", the back "Old answer.", the topic "Pods" and the category "Workloads", ready to study, in the review learning state with 4 repetitions and 1 lapse, stability 12, difficulty 6, last reviewed 2 days ago, due in 10 days, with 4 recorded gradings
- **WHEN** the learner imports `[{"id":"ckad-keep-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]`
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the card ckad-keep-pod has the front "What is a Pod?", the back "The smallest deployable unit.", no topic and no category
- **AND** it is still ready to study, in the review learning state with 4 repetitions, 1 lapse, stability 12, difficulty 6, last reviewed 2 days ago and due in 10 days
- **AND** its 4 recorded gradings are still remembered unchanged
- **AND** the JSON page of ckad-keep shows "1 cards in this source"

#### Scenario: A re-imported draft stays a draft

- **GIVEN** a signed-in learner with the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card wortschatz-haus for the German word "das Haus" translated as "ház" in Hungarian
- **WHEN** the learner imports `[{"id":"wortschatz-haus","word":"das Haus","hu":"ház","en":"house"}]` as vocabulary cards
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the source wortschatz has exactly 1 card
- **AND** the card wortschatz-haus is a draft vocabulary card in the new learning state for the German word "das Haus" translated as "ház" in Hungarian and "house" in English

### Requirement: Learning history survives a re-import

Updating a card by a re-import SHALL keep everything about the card except its content: whether it
is a draft or ready to study, its learning state, due time, stability, difficulty, repetitions,
lapses, last review, the page it came from and every grading recorded for it.

#### Scenario: A ready card stays ready with its progress

- **GIVEN** a signed-in learner with the JSON source "CKAD Ready" (identifier ckad-ready, card type Simple) holding the simple card ckad-ready-pod with the front "What is a Pod?" and the back "Old answer.", ready to study, in the learning state with 1 repetition, due in 10 minutes
- **WHEN** the learner imports `[{"id":"ckad-ready-pod","frontText":"What is a Pod?","backText":"New answer."}]`
- **THEN** the notification "Imported 1 cards as drafts" is shown
- **AND** the card ckad-ready-pod has the back "New answer."
- **AND** it is still ready to study, in the learning state with 1 repetition and due in 10 minutes

### Requirement: An id used by another source

When an imported entry's id is already a card of another source, that entry SHALL not be saved and
the existing card SHALL stay exactly as it was, in its own source. The entry counts as failed in the
import result; the other entries are saved as usual.

#### Scenario: Re-importing does not touch cards belonging to another source

- **GIVEN** a signed-in learner with the JSON sources "CKAD Owner" (identifier ckad-owner, card type Simple) and "CKAD Intruder" (identifier ckad-intruder, card type Simple)
- **AND** ckad-owner holds the simple card ckad-shared-id with the front "What is a Pod?" and the back "The smallest deployable unit."
- **AND** ckad-intruder has no cards
- **WHEN** the learner opens the JSON page of ckad-intruder, clicks "Import JSON" and enters two cards: id "ckad-shared-id", frontText "A different question", backText "A different answer"; and id "ckad-intruder-service", frontText "What is a Service?", backText "A stable endpoint for a set of pods."
- **AND** clicks "Import 2 cards"
- **THEN** the notification "Failed to import 1 of 2 cards" is shown
- **AND** the card ckad-shared-id still belongs to ckad-owner with the front "What is a Pod?" and the back "The smallest deployable unit."
- **AND** the source ckad-intruder has exactly 1 card, ckad-intruder-service

### Requirement: An id used by another card type

When an imported entry's id is already a card of the same source but of another card type than the
one chosen for the import, that entry SHALL not be saved and the existing card SHALL stay exactly
as it was, of its own card type. The entry counts as failed in the import result; the other entries
are saved as usual.

#### Scenario: Re-importing rejects an id already used by a different card type

- **GIVEN** a signed-in learner with the JSON source "CKAD Type Clash" (identifier ckad-type-clash, card type Simple)
- **AND** it holds the vocabulary card ckad-type-clash-word for the German verb "gehen" translated as "to go" in English, with no forms and no examples
- **WHEN** the learner opens the JSON page of ckad-type-clash, clicks "Import JSON" and enters two simple cards: id "ckad-type-clash-word", frontText "What does gehen mean?", backText "To go."; and id "ckad-type-clash-service", frontText "What is a Service?", backText "A stable endpoint for a set of pods."
- **AND** clicks "Import 2 cards"
- **THEN** the notification "Failed to import 1 of 2 cards" is shown
- **AND** the card ckad-type-clash-word is still a vocabulary card for the German word "gehen" and has no front text
- **AND** apart from ckad-type-clash-word, the source ckad-type-clash has exactly 1 card, ckad-type-clash-service

### Requirement: Card types a source holds

Adding a card SHALL be refused as an invalid request, and nothing saved, when the card has no card
type or when its card type is not one of the source's card types. This SHALL be checked before
whether the id is already in use, and applies to new and existing ids alike.

#### Scenario: Card creation rejects a card type not allowed by the source

- **GIVEN** a signed-in learner allowed to create decks, and the JSON source "Goethe A1" (identifier goethe-a1) whose only card type is Vocabulary
- **WHEN** a request from the app's own site asks to add a draft grammar card with id "rejected-grammar-card" from page 9 to goethe-a1
- **THEN** the request is refused as an invalid request
- **AND** no card with the identifier rejected-grammar-card exists
