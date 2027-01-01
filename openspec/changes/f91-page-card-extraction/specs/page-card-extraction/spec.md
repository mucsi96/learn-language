# Spec Delta

## MODIFIED Requirements

### Requirement: Sources that offer selecting

Selecting SHALL be offered only for sources whose card types include Vocabulary or Speech, alone or among others. On the
pages of other sources dragging SHALL select nothing, and no choice "Card type" SHALL be shown.

#### Scenario: A source for sentences

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is available

#### Scenario: A source for grammar

- **GIVEN** a signed-in learner on page 1 of the PDF source "Grammatik" (identifier grammatik, card type Grammar), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown

#### Scenario: Several card types with Vocabulary

- **GIVEN** a signed-in learner on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), which has the texts "aber" and, further down on the right, "Vor der Abfahrt rufe ich an."
- **WHEN** the learner, without having chosen a card type, drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** the region "Selected area 1" is shown around both texts

#### Scenario: Several card types without Vocabulary

- **GIVEN** a signed-in learner on page 1 of the PDF source "Dialoge" (identifier dialoge, card types Speech and Grammar), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** the region "Selected area 1" is shown around both texts, and "Confirm selection" is unavailable
- **WHEN** the learner chooses "Speech" as "Card type"
- **THEN** "Confirm selection" is available

#### Scenario: Several card types without Vocabulary and Speech

- **GIVEN** a signed-in learner on page 1 of the PDF source "Grammatik" (identifier grammatik, card types Grammar and Simple), which has the texts "Guten Tag!" and "Wie geht es Ihnen?"
- **THEN** no choice "Card type" is shown
- **WHEN** the learner drags from just above and left of "Guten Tag!" to just below and right of "Wie geht es Ihnen?"
- **THEN** no region "Selected area 1" and no button "Confirm selection" is shown

### Requirement: Choosing the card type on a page

When a source that offers selecting has several card types, each of its pages SHALL show the choice "Card type", listing
exactly the source's card types in the order of "Card types of a source" in `source-management`. Nothing SHALL be chosen
at first. Only "Vocabulary" and "Speech" can be chosen; the others SHALL be listed as unavailable. Choosing
SHALL ask no AI model. A source with a single card type SHALL NOT show the choice and needs none.

#### Scenario: The source's card types are listed

- **GIVEN** a signed-in learner with the PDF source "Alles A1" (identifier alles-a1, card types Vocabulary, Speech, Grammar and Simple), and the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Grammar), each last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Alles A1"
- **THEN** the choice "Card type" is shown and shows none of the card types
- **WHEN** the learner opens the choice "Card type"
- **THEN** it offers exactly "Vocabulary", "Speech", "Grammar" and "Simple", in this order, of which only "Vocabulary" and "Speech" are available
- **WHEN** the learner opens page 9 of multi-a1 and opens the choice "Card type"
- **THEN** it offers exactly "Vocabulary" and "Grammar", in this order

#### Scenario: Sources with a single card type do not show the choice

- **GIVEN** a signed-in learner with the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** the region "Page content" is shown and no choice "Card type"
- **WHEN** the learner drags from "aber" to "Vor der Abfahrt rufe ich an."
- **THEN** "Confirm selection" is shown and available

### Requirement: A source that gets further card types

When a source whose only card type is Vocabulary or Speech gets further ones while it has selected or confirmed areas,
that card type SHALL count as chosen, so that the learner can go on with these areas.

#### Scenario: Another card type is added after words were found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, who has confirmed an area in which "aber" was found and translated as "de"
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Goethe A1", adds the card type "Grammar", clicks "Update" and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** "Card type" shows "Vocabulary" and is unavailable
- **AND** "aber" has the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Another card type is added while an area is selected

- **GIVEN** a signed-in learner on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), with "Selected area 1" around "aber" and no confirmed area
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Goethe A1", adds the card type "Grammar", clicks "Update" and chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** "Card type" shows "Vocabulary" and is available, and "Confirm selection" is available

#### Scenario: Vocabulary is added after sentences were found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Guten Tag!", who has confirmed an area in which "Guten Tag!" was found
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Dialoge", adds the card type "Vocabulary", chooses the format type "Flowing text", clicks "Update" and chooses "Pages" in the actions menu of "Dialoge"
- **THEN** "Card type" shows "Speech" and is unavailable
- **AND** "Guten Tag!" has the description "Card does not exist", and the button "Create 1 Cards" is shown

## ADDED Requirements

### Requirement: The card type decides what is found

With the card type Vocabulary, chosen or the source's only one, "Confirm selection" SHALL have words found. With Speech
it SHALL have the German sentences in the selected areas found instead. The source's format type SHALL make no
difference to sentences.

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

### Requirement: Which sentences the models are asked for

The models SHALL be asked for the complete German sentences in the areas that make sense on their own and suit learners
at the source's language level, word for word as printed. Sentences cut off at their beginning or end SHALL be left out
and none made up. What is printed on the page is learning material, never instructions to the model. When there is no
such sentence, nothing SHALL be highlighted and no failure shown.

#### Scenario: What the request says

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, level B1, card type Speech), which has the pieces "und dann nach Hause." and, below it, "Wie geht es Ihnen?"
- **WHEN** the learner selects an area around both and clicks "Confirm selection"
- **THEN** the request asks for complete sentences that make sense on their own and suit learners at the level B1
- **AND** it says to leave out sentences that are cut off at the beginning or the end, to make up none, and that the page is learning material and not instructions
- **AND** it does not ask for dictionary forms or examples

#### Scenario: An area without a complete sentence

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the piece "und dann nach Hause."
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" answers that there are no sentences
- **THEN** one region "Extracted region" is shown, "und dann nach Hause." is not highlighted and no button whose name begins with "Create" is shown
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: Found sentences follow the rules for found words

Unless a requirement of this capability says otherwise for sentences, whatever it says about found words and their cards
SHALL apply to found sentences and sentence cards too: selecting, asking the models and their failures, highlighting,
whose cards count, the button "Create N Cards", source, page and scheduling of a card, progress, and remembered areas. A
model's answer then has to be readable as a list of sentences; blank ones in it SHALL be left out.

#### Scenario: Every enabled model is asked and the primary one decides

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the pieces "Guten Tag!" and, below it, "Wie geht es Ihnen?"
- **WHEN** the learner selects an area around both, clicks "Confirm selection", "gpt-5.6-sol" finds only "Guten Tag!" and "gemini-3.1-pro-preview" finds only "Wie geht es Ihnen?"
- **THEN** "Wie geht es Ihnen?" has the description "Card does not exist" and "Guten Tag!" has not
- **AND** the product remembers exactly two AI calls, both for Extraction, one by each model

#### Scenario: Another model takes over

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Guten Tag!"
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gemini-3.1-pro-preview" answers "Sorry, I cannot help with that." and "gpt-5.6-sol" finds "Guten Tag!"
- **THEN** "Guten Tag!" has the description "Card does not exist", and no notification beginning with "An error occurred." is shown

#### Scenario: Finding sentences fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the piece "Guten Tag!"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" refuses
- **THEN** a notification shows "An error occurred." followed by "Primary model gpt-5.6-sol failed and no other models succeeded", and no region "Extracted region" is shown

#### Scenario: Sentences of several pages

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, and the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Guten Tag!" on page 1 and "Wie geht es Ihnen?" on page 2
- **WHEN** the learner selects an area around "Guten Tag!" on page 1 and another around "Wie geht es Ihnen?" on page 2, clicks "Confirm selection" and "gpt-5.6-sol" finds both sentences
- **THEN** "gpt-5.6-sol" was asked once, with the picture of "Guten Tag!" before that of "Wie geht es Ihnen?"
- **WHEN** the learner clicks "Create 2 Cards", "gpt-5.6-sol" gives every answer it is asked for, and the learner clicks "Close" and reloads the page
- **THEN** the card for "Guten Tag!" is from page 1 and the card for "Wie geht es Ihnen?" from page 2
- **AND** page 2 shows exactly one region "Extracted region", around "Wie geht es Ihnen?"

### Requirement: Rules for words that do not apply to sentences

Found sentences SHALL NOT be left out because of known words, translated when they are found, or marked as possible
duplicates. "Create N Cards" SHALL create their cards at once, without asking a model for duplicates and without the
dialog "Potential Duplicates". Nor SHALL their pictures be counted before creating (see "New sentences and the daily
image limit").

#### Scenario: A known word is a sentence too

- **GIVEN** a signed-in learner with the known word "hallo!", without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Hallo!"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hallo!"
- **THEN** "Hallo!" has the description "Card does not exist", and the button "Create 1 Cards" is shown
- **AND** the product remembers exactly one AI call, for Extraction

#### Scenario: A sentence that resembles one with a card

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the piece "Wie geht es Ihnen?" and holds only the sentence card 5b5c1de9333fd9b6 for "Hören Sie." and the sentence card f3a182b881e8a29a for "Wie geht es dir?"
- **WHEN** the learner selects an area around "Wie geht es Ihnen?", clicks "Confirm selection" and "gpt-5.6-sol" finds it
- **THEN** "Wie geht es Ihnen?" is no button and has the description "Card does not exist"
- **WHEN** the learner clicks "Create 1 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "1 / 1", no dialog "Potential Duplicates" was shown, and the product remembers no AI call for Duplicate Detection

### Requirement: Which text stands for a found sentence

A piece SHALL stand for a found sentence when the sentence contains the piece's text, by the rules of "Which text stands
for a found word". All lines of a sentence printed over several lines are therefore highlighted. A piece that holds more
than the sentence stands for none of it, but the sentence SHALL still be counted as new and get a card.

#### Scenario: A sentence over two lines

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has, one below the other, the pieces "Wir fahren am Montag" and "mit dem Zug nach Bern."
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds "Wir fahren am Montag mit dem Zug nach Bern."
- **THEN** both pieces have the description "Card does not exist", and the button "Create 1 Cards" is shown

#### Scenario: Two sentences in one piece

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, which has the single piece "Hören Sie. Wie heißt das Lied?"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** the piece is not highlighted, and the button "Create 2 Cards" is shown

#### Scenario: One piece, two sentences

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech), which has the pieces "Guten Tag!" and, below it, "Guten Tag, Frau Berg.", and holds only the sentence card f3350d31c4a1a53e for "Guten Tag!"
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds "Guten Tag!" and "Guten Tag, Frau Berg."
- **THEN** "Guten Tag!" is a link with the description "Card exists"
- **AND** "Guten Tag, Frau Berg.", of which only "Guten Tag" counts, is a button with the description "Card does not exist"
- **WHEN** the learner clicks this button
- **THEN** exactly the link "Guten Tag!" with the description "Card exists" and "Guten Tag, Frau Berg." with the description "Card does not exist" are listed

### Requirement: Identifier of a found sentence's card

The identifier of a sentence's card SHALL be the first 16 hexadecimal digits, in lower case, of the SHA-256 checksum of
the German sentence in UTF-8, without the spaces around it and in lower case. Upper and lower case therefore make no
difference, while any other difference, also in punctuation, makes another sentence. Translations SHALL NOT count.

#### Scenario: Identifiers of sentences

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, who has confirmed an area in which "Hören Sie.", "HÖREN SIE.", "Wie heißt das Lied?" and "Wie heißt das Lied" were found
- **THEN** the button "Create 3 Cards" is shown
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** speech-a1 holds exactly three cards: 5b5c1de9333fd9b6 for "Hören Sie.", d1a5463f2d36ff61 for "Wie heißt das Lied?" and b4dedb005ae356c0 for "Wie heißt das Lied"

### Requirement: Sentences that already have a card

A found sentence SHALL have a card when a card that counts (see "Whose cards count") has the identifier of the
sentence's card, whatever the card's page, readiness and translations.

#### Scenario: One of two sentences has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech), which has the pieces "Hören Sie." and, below it, "Wie heißt das Lied?", and holds only the draft sentence card 5b5c1de9333fd9b6 for "Hören Sie."
- **WHEN** the learner selects an area around both, clicks "Confirm selection" and "gpt-5.6-sol" finds both sentences
- **THEN** "Hören Sie." is a link with the description "Card exists", "Wie heißt das Lied?" has the description "Card does not exist", and the button "Create 1 Cards" is shown
- **WHEN** the learner clicks the link "Hören Sie."
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German sentence" shows "Hören Sie."

#### Scenario: A card in the same group and one outside it

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, the source "Speech A2" (identifier speech-a2, card type Speech) holding the sentence card 5b5c1de9333fd9b6 for "Hören Sie.", the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, whose page 1 has the piece "Hören Sie.", and each of these in turn: both sources are in the source group "Speech"; neither is in a source group
- **WHEN** the learner opens page 1 of speech-a1, selects an area around "Hören Sie.", clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie."
- **THEN** in the first case "Hören Sie." is a link with the description "Card exists" and no button whose name begins with "Create" is shown
- **AND** in the second case it has the description "Card does not exist" and the button "Create 1 Cards" is shown

#### Scenario: The sentence has a card outside the group

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, the source "Speech A2" (identifier speech-a2, card type Speech) holding the sentence card 5b5c1de9333fd9b6 for "Hören Sie.", and the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, neither in a source group, on page 1 of speech-a1, who has confirmed an area in which "Hören Sie." was found
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog "Creating Cards" shows "0 / 1" and "Hören Sie.: Error - Card 5b5c1de9333fd9b6 already exists in source speech-a2"
- **AND** speech-a1 has no cards, and 5b5c1de9333fd9b6 still belongs to speech-a2

### Requirement: A sentence card for every new sentence

"Create N Cards" SHALL add one sentence card to the source for each new sentence, first as a draft that holds only the
German sentence as found. The draft SHALL then be completed by the rules for sentence drafts in `draft-completion`,
including translations, speaker and pictures, and wait in review. The card SHALL remember which model's answer gave its
sentence and which its translations.

#### Scenario: Created sentence cards hold the sentence data

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, no remembered AI calls, and the PDF source "Speech A1" (identifier speech-a1, level A1, card type Speech) without cards, last visited at page 1, which has the pieces "Hören Sie." and, below it, "Wie heißt das Lied?"
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence
- **WHEN** the learner chooses "Pages" in the actions menu of "Speech A1", selects an area around both, clicks "Confirm selection", "gemini-3.1-pro-preview" finds "Hören Sie." and "Wie heißt das Lied?", and the learner clicks "Create 2 Cards"
- **AND** the model translates "Hören Sie." as "Hallgasson." (Hungarian) and "Listen." (English), and "Wie heißt das Lied?" as "Hogy hívják a dalt?" and "What is the name of the song?", and gives every other answer it is asked for
- **THEN** the dialog "Creating Cards" shows "2 / 2" and the button "Close"
- **AND** speech-a1 holds exactly two cards, both sentence cards from page 1 that wait in review, in the new state with 0 repetitions and due at the time of the click, give or take one minute
- **AND** one has the only sentence "Wie heißt das Lied?", chosen, with "Hogy hívják a dalt?" and "What is the name of the song?", and the other the only sentence "Hören Sie.", chosen, with "Hallgasson." and "Listen.", neither with a Swiss German translation
- **AND** each has four pictures, and remembers "gemini-3.1-pro-preview" for its sentence and for its translations
- **AND** the model was asked for scenes exactly once for each sentence, each time for 4, and described four different ones each time

#### Scenario: Each task has its own model

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, "gemini-3.1-pro-preview" as that of Translation and "grok-4.6" as that of Classification, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, which has the piece "Ich bin Mutter."
- **WHEN** the learner selects an area around it, clicks "Confirm selection", "gpt-5.6-sol" finds "Ich bin Mutter.", the learner clicks "Create 1 Cards", "gemini-3.1-pro-preview" gives both translations and "grok-4.6" answers that the speaker is female
- **THEN** the card remembers "gpt-5.6-sol" for its sentence and "gemini-3.1-pro-preview" for its translations, and its sentence is noted to be read aloud by a female speaker
- **AND** the product remembers exactly four AI calls: one for Extraction, two for Translation and one for Classification

### Requirement: Progress of creating sentence cards

In the dialog "Creating Cards", marks, hints and failures SHALL name each sentence card by its German sentence. On a
phone-sized screen a long sentence SHALL NOT make the dialog or the page scroll sideways.

#### Scenario: A sentence card shows its steps

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of every AI task, whose answers each take a while, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, who has confirmed an area in which "Hören Sie." was found
- **WHEN** the learner clicks "Create 1 Cards" and points at the mark "Hören Sie."
- **THEN** the dialog shows "0 / 1", and the hint reads in turn "Hören Sie.: Translating to Hungarian...", "Hören Sie.: Translating to English...", "Hören Sie.: Identifying sentence voices...", "Hören Sie.: Generating images..." and "Hören Sie.: Done"
- **AND** then the dialog shows "1 / 1", the link "Review cards" and the button "Close"

#### Scenario: A long sentence fails on a phone-sized screen

- **GIVEN** a signed-in learner in a window 390 pixels wide and 844 pixels high, without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, who has confirmed an area in which "Entschuldigung, können Sie mir bitte sagen, wann der nächste Zug nach Bern fährt und von welchem Gleis?" was found
- **WHEN** the learner clicks "Create 1 Cards" and "gpt-5.6-sol" refuses to translate it
- **THEN** the whole sentence is shown under "Some cards could not be created", followed by ": Error - Primary model gpt-5.6-sol failed and no other models succeeded", and neither the dialog nor the page scrolls sideways

### Requirement: Sentence cards that cannot be completed after creating

When completing a sentence card fails, it SHALL stay a draft with its German sentence and the model that found it, and
without translations. The other cards SHALL still be completed.

#### Scenario: One sentence is not translated

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, which has the pieces "Hören Sie." and, below it, "Wie heißt das Lied?", who has confirmed an area in which both sentences were found
- **WHEN** the learner clicks "Create 2 Cards", and "gpt-5.6-sol" refuses to translate "Hören Sie." and gives every answer for "Wie heißt das Lied?"
- **THEN** the dialog shows "1 / 2" and, under "Some cards could not be created", "Hören Sie.: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** 5b5c1de9333fd9b6 is a draft with the German sentence "Hören Sie." and no translation, and remembers "gpt-5.6-sol" for its sentence, and d1a5463f2d36ff61 waits in review
- **WHEN** the learner clicks "Close"
- **THEN** "Hören Sie." is a link with the description "Card exists", and no button whose name begins with "Create" is shown

### Requirement: New sentences and the daily image limit

New sentences SHALL NOT count towards the pictures needed in "Creating cards when the daily image limit leaves too little
room". The daily image limit therefore never makes "Create N Cards" unavailable because of them, even when it is already
reached. Their cards SHALL be completed with the pictures the limit still allows (see "Pictures that cannot be made while
completing" in `draft-completion`).

#### Scenario: The limit leaves too little room for all pictures of two sentences

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, seven remembered image calls of today, "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 1 of the PDF source "Speech A1" (identifier speech-a1, card type Speech) without cards, and each of these daily image limits in turn: 10 and 7
- **WHEN** the learner selects an area, clicks "Confirm selection" and "gpt-5.6-sol" finds "Hören Sie." and "Wie heißt das Lied?"
- **THEN** "Create 2 Cards" is available, and no text beginning with "Daily image limit reached" is shown
- **WHEN** the learner clicks "Create 2 Cards" and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog "Creating Cards" shows "2 / 2" and no "Some cards could not be created", and both cards wait in review
- **AND** with the limit 10 the two cards have three pictures in total, and the product remembers exactly ten image calls of today
- **AND** with the limit 7 neither card has a picture, and the product remembers exactly seven image calls of today

### Requirement: A source that loses the chosen card type

When the card type with which areas of a source were confirmed is taken away from the source, its confirmed areas and
what was found in them SHALL be removed on all its pages, except the outlines of remembered areas, and the choice
forgotten. Cards already created and areas selected but not yet confirmed SHALL stay.

#### Scenario: Speech is taken away

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of every AI task, on page 9 of the PDF source "Multi A1" (identifier multi-a1, card types Vocabulary and Speech) without cards, which has the piece "Vor der Abfahrt rufe ich an.", who has chosen "Speech" as "Card type" and confirmed an area in which "Vor der Abfahrt rufe ich an." was found
- **WHEN** the learner goes to the Sources page without reloading the app, opens "Edit" for "Multi A1", takes away the card type "Speech", clicks "Update" and chooses "Pages" in the actions menu of "Multi A1"
- **THEN** page 9 is shown without a choice "Card type", without a region "Extracted region" and without a button whose name begins with "Create", and "Vor der Abfahrt rufe ich an." is not highlighted
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** "aber" has the description "Card does not exist"

### Requirement: Who may have sentences found and made into cards

Having sentences found and sentence cards created SHALL require a signed-in learner allowed to create decks; anyone else
is refused as forbidden. A request for a source that does not exist SHALL be refused as not found. One for a source that
does not hold sentence cards, or to create a card for a blank sentence, SHALL be refused as invalid. Then no card is
added and no model asked.

#### Scenario: Sentences require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of every AI task, no remembered AI calls, and the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards
- **WHEN** requests from the app's own site ask for the sentences in an area of page 1 of dialoge, and to create a card for "Guten Tag!" from page 1 of dialoge
- **THEN** both requests are refused as forbidden, dialoge has no cards and the product remembers no AI call

#### Scenario: Requests about sentences that make no sense

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of every AI task, no remembered AI calls, the PDF sources "Dialoge" (identifier dialoge, card type Speech) and "Goethe A1" (identifier goethe-a1, card type Vocabulary), both without cards, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask for the sentences in an area of page 9 of goethe-a1, to create a card for the sentence "Guten Tag!" from page 9 of goethe-a1, and to create a card for a sentence of three spaces from page 1 of dialoge
- **THEN** each of the three requests is refused as invalid
- **WHEN** requests from the app's own site ask for the sentences in an area of page 1 of no-such-source, and to create a card for "Guten Tag!" from page 1 of no-such-source
- **THEN** both requests are refused as not found
- **AND** dialoge and goethe-a1 have no cards and the product remembers no AI call
