# Spec Delta

## ADDED Requirements

### Requirement: Words that already have a card

A piece of text that stands for a found word with a card (see "When a found word has a card") SHALL be highlighted as
a link with the description "Card exists" instead of "Card does not exist". Its highlighting SHALL look different from
that of a word without a card.

#### Scenario: Drag to select words highlights existing cards

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 9
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is a link with the description "Card exists"
- **AND** "aber" and "die Abfahrt" are no links and have the description "Card does not exist"

#### Scenario: Marks stay when more words are found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 9
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **AND** the learner selects the area from "der Absender" to "Können Sie mir seine Adresse sagen?", clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender", "Achtung" and "die Adresse" and translates them as "feladó", "figyelem" and "cím"
- **THEN** "abfahren" is a link with the description "Card exists"
- **AND** "aber", "die Abfahrt", "der Absender", "Achtung" and "die Adresse" have the description "Card does not exist"

### Requirement: When a found word has a card

A found word SHALL have a card when a card has the identifier that the word and its Hungarian translation give by the
rule of "Identifier of a looked-up word's card" in `ebook-dictionary`. Articles, accents and further translations
after a comma therefore make no difference, and another meaning does. A card with any other identifier SHALL NOT
count, also when its German word is the same.

#### Scenario: Articles, accents and further translations make no difference

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", and the vocabulary card abfahrt-indulas for "Abfahrt", translated as "indulás"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and "die Abfahrt" and translates them as "elindulni, elhagyni" and "az indulás"
- **THEN** "abfahren" and "die Abfahrt" are links with the description "Card exists"

#### Scenario: Another meaning

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "die Bank", goethe-a1 holding only the vocabulary card bank-bank for "die Bank", translated as "bank"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "die Bank" with the example "Er sitzt auf der Bank." and translates it as "pad"
- **THEN** "die Bank" is no link and has the description "Card does not exist"

#### Scenario: A card with an identifier of its own

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card vocabulary-1 for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **THEN** "abfahren" is no link and has the description "Card does not exist"

### Requirement: Whose cards count

The cards of the source whose page is shown SHALL count and, when it belongs to a source group, those of every source
in that group. Cards of other sources SHALL NOT count. A card SHALL count whatever page it is from and whatever its
readiness, also as a draft and when marked as known.

#### Scenario: Cards from other sources are not marked existing without a shared group

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, the source "Goethe A2" (identifier goethe-a2) holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 8, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, neither of them in a source group
- **WHEN** the learner opens page 9 of goethe-a1, selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is no link and has the description "Card does not exist"

#### Scenario: Cards from sources in the same group are marked existing

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, the source "Goethe A2" (identifier goethe-a2) holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 8, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, both in the source group "Goethe"
- **WHEN** the learner opens page 9 of goethe-a1, selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is a link with the description "Card exists"

#### Scenario: Another group does not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, the source "Menschen A1" (identifier menschen-a1) in the source group "Menschen", holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards in the source group "Goethe"
- **WHEN** the learner opens page 9 of goethe-a1, selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "abfahren" is no link and has the description "Card does not exist"

#### Scenario: Drafts and known cards count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the draft vocabulary card aber-de for "aber", translated as "de", from page 3, and the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 12 and marked as known
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber" and "abfahren" are links with the description "Card exists"

### Requirement: From a found word to its card

Following the link of a word that has a card SHALL open that card's Edit Card page (see `card-editing`), also when the
card belongs to another source of the group. Going back in the browser SHALL return to the page with its areas and
highlighted words.

#### Scenario: Opening the card and coming back

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", who has confirmed an area in which "aber" and "abfahren" were found and translated as "de" and "elindulni"
- **WHEN** the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"
- **WHEN** the learner goes back in the browser
- **THEN** page 9 is shown with one region "Extracted region", the link "abfahren" has the description "Card exists" and "aber" the description "Card does not exist"

#### Scenario: A card of another source in the group

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards and is in the source group "Goethe" together with "Goethe A2" (identifier goethe-a2), which holds the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni", and the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"

### Requirement: Marked words keep the look of the page

The text of a piece that becomes a link SHALL keep its place, font, letter spacing, width and height, so the page
reads as it is printed.

#### Scenario: Existing-card words keep the page text typography and dimensions

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card aber-de for "aber", translated as "de"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber" is a link with the description "Card exists"
- **AND** its text has the same place, font, letter spacing, width and height as before selecting

### Requirement: Nothing to create when every word has a card

Creating cards SHALL NOT be offered on the pages of a source when every word found in it has a card.

#### Scenario: Creating is not offered when all words have cards

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds the vocabulary cards aber-de for "aber", translated as "de", abfahren-elindulni for "abfahren", translated as "elindulni", and abfahrt-indulas for "Abfahrt", translated as "indulás"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni" and "indulás"
- **THEN** "aber", "abfahren" and "die Abfahrt" are links with the description "Card exists"
- **AND** no button whose name begins with "Create" is shown

### Requirement: Found words are translated into Hungarian

Every found word that is not left out as known SHALL be translated into Hungarian, each word with its examples as one
request of its own. The rules of "Every enabled model answers", "When the primary model fails" and "Translations fit
for studying" in `draft-completion` SHALL apply. Every answer SHALL be logged for the task Translation (see
`ai-usage-tracking`).

#### Scenario: What is asked for

- **GIVEN** a signed-in learner with the known word "aber", without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" with the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the example "Vor der Abfahrt rufe ich an.", and both models translate what they are asked for
- **THEN** the product remembers exactly five AI calls: one for Extraction by "gpt-5.6-sol", and for Translation two by "gpt-5.6-sol" and two by "gemini-3.1-pro-preview"
- **AND** the requests for "abfahren" held both its examples and asked for Hungarian, and none was sent for "aber"

#### Scenario: The primary model's translation decides

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" and translates it as "távozni", and "gemini-3.1-pro-preview" translates it as "elindulni"
- **THEN** "abfahren" is a link with the description "Card exists"

#### Scenario: Another model takes over the translation

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, and "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni", and "gemini-3.1-pro-preview" refuses
- **THEN** "abfahren" is a link with the description "Card exists"

### Requirement: Words that cannot be translated

A found word SHALL be shown as a word without a card when its translation fails because every model failed or
Translation has no enabled primary model. This SHALL NOT count as a failure to find words: the other words are
compared with the cards as usual, the areas stay outlined and no error notification is shown. A refusal for billing
reasons SHALL still raise the provider's alert (see `provider-billing-alerts`).

#### Scenario: One word is not translated

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt", translates "abfahren" as "elindulni" and "die Abfahrt" as "indulás", and refuses to translate "aber"
- **THEN** "abfahren" is a link with the description "Card exists", and "aber" and "die Abfahrt" have the description "Card does not exist"
- **AND** one region "Extracted region" is shown and no notification beginning with "An error occurred."

#### Scenario: No model for Translation

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and no model enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt"
- **THEN** all three words have the description "Card does not exist" and no notification beginning with "An error occurred." is shown
- **AND** the product remembers exactly one AI call, for Extraction

#### Scenario: Translating is refused for billing reasons

- **GIVEN** a signed-in learner without cards and without billing alerts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and "gpt-5.6-sol" as that of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber" and OpenAI refuses to translate it with "You have no credits remaining."
- **THEN** "aber" has the description "Card does not exist"
- **AND** the alert "OpenAI billing needs attention" is shown

### Requirement: Marks follow the cards

When the learner comes back to a page with found words from another part of the app, each word SHALL be marked by the
cards that exist then. No AI model SHALL be asked for this.

#### Scenario: The card was deleted

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around "abfahren", clicks "Confirm selection" and "gpt-5.6-sol" finds "abfahren" and translates it as "elindulni"
- **AND** the learner clicks the link "abfahren", clicks "Delete card" and confirms with "Yes"
- **THEN** page 9 is shown again, and "abfahren" is no link and has the description "Card does not exist"
- **AND** the product remembers exactly two AI calls, one for Extraction and one for Translation

## MODIFIED Requirements

### Requirement: While words are being found

While the models are being asked for the words or their translations, the page viewer SHALL show an indicator named
"Loading regions" on every page of the source. The page SHALL stay readable, and the learner can already turn pages,
and select and confirm further areas. The words of one request SHALL be highlighted all at once, when each has been
translated or has failed to be; those found meanwhile when the learner comes back to their page.

#### Scenario: The models take a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an." and clicks "Confirm selection"
- **THEN** the indicator "Loading regions" is shown and "aber" is still shown, without the description "Card does not exist"
- **WHEN** the learner drags around "der Absender"
- **THEN** the region "Selected area 1" is shown around it
- **WHEN** "gpt-5.6-sol" answers with the word "aber"
- **THEN** the indicator is gone, "aber" has the description "Card does not exist" and "Selected area 1" is still shown

#### Scenario: Turning the page while the models are being asked

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, which takes a while to answer, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and then "Next page"
- **THEN** page 10 is shown with the indicator "Loading regions" and without a region "Extracted region"
- **WHEN** "gpt-5.6-sol" answers with the word "aber"
- **THEN** the indicator is gone
- **WHEN** the learner clicks "Previous page"
- **THEN** "aber" has the description "Card does not exist", one region "Extracted region" is shown, and "gpt-5.6-sol" was asked only once

#### Scenario: A translation takes a while

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" and "abfahren", translates "abfahren" as "elindulni" and takes a while to translate "aber"
- **THEN** the indicator "Loading regions" is shown, and neither "aber" nor "abfahren" is highlighted
- **WHEN** "gpt-5.6-sol" translates "aber" as "de"
- **THEN** the indicator is gone, "abfahren" is a link with the description "Card exists" and "aber" has the description "Card does not exist"

### Requirement: Found words are highlighted

Each piece of text of the page that stands for a found word SHALL be highlighted and have, for assistive technology,
the description "Card does not exist", or "Card exists" when the word has a card (see "Words that already have a
card"). A piece belongs to a confirmed area when its upper left corner is inside it. Pieces outside the confirmed
areas and pieces that stand for no found word SHALL look as before.

#### Scenario: Drag to select words highlights matching words

- **GIVEN** a signed-in learner without cards, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has the pieces "aber", "Ab morgen muss ich arbeiten.", "abfahren", "Wir fahren um zwölf Uhr ab.", "die Abfahrt" and "Vor der Abfahrt rufe ich an.", and further down "der Absender"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt"
- **THEN** "aber", "abfahren" and "die Abfahrt" are highlighted and each has the description "Card does not exist"
- **AND** "Ab morgen muss ich arbeiten.", "Vor der Abfahrt rufe ich an." and "der Absender" are not highlighted and have no such description

#### Scenario: A found word that is also printed elsewhere

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "aber" at the top and again at the bottom
- **WHEN** the learner selects an area around the upper "aber" only, clicks "Confirm selection" and "gpt-5.6-sol" finds "aber"
- **THEN** the upper "aber" is highlighted and the lower one is not

### Requirement: A piece that stands for several words

A piece that stands for several found words SHALL be highlighted as a button. Clicking it SHALL list those words: one
with a card as a link to it with the description "Card exists", any other with "Card does not exist". Words that give
the same card identifier, or are the same without a translation, are listed once. The button SHALL have the
description "Card exists" when all its words have a card, otherwise "Card does not exist".

#### Scenario: One piece, two words

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren", "abfahren" and "der Zug"
- **THEN** "fahren" is shown as a button
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" and "abfahren" are listed, each with the description "Card does not exist"

#### Scenario: One of two words has a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding only the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren" and "abfahren" and translates them as "menni" and "elindulni"
- **THEN** "fahren" is shown as a button with the description "Card does not exist"
- **WHEN** the learner clicks it
- **THEN** exactly "fahren" with the description "Card does not exist" and the link "abfahren" with the description "Card exists" are listed
- **WHEN** the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"

#### Scenario: Both words have a card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Translation, on a page of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) that has the piece "fahren", goethe-a1 holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", and the vocabulary card fahren-menni for "fahren", translated as "menni"
- **WHEN** the learner selects an area around it, clicks "Confirm selection" and "gpt-5.6-sol" finds "fahren" and "abfahren" and translates them as "menni" and "elindulni"
- **THEN** "fahren" is shown as a button with the description "Card exists"
- **WHEN** the learner clicks it
- **THEN** exactly the links "fahren" and "abfahren" are listed, each with the description "Card exists"

### Requirement: Every enabled Extraction model answers

Each request SHALL go to every model enabled for Extraction (see `ai-model-settings`) at the same time and to no other
model, and no AI task but Extraction and, for the words found, Translation (see "Found words are translated into
Hungarian") SHALL be asked. The product SHALL wait until every model has answered or failed, and use the primary
model's answer. Every answer SHALL be logged for the task Extraction (see `ai-usage-tracking`).

#### Scenario: Word extraction only uses enabled models

- **GIVEN** a signed-in learner without cards and without remembered AI calls, with "gpt-5.6-sol", "grok-4.6" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, and only "gemini-3.1-pro-preview" for Classification and for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", all three models find "aber", "abfahren" and "die Abfahrt", and "gemini-3.1-pro-preview" translates them as "de", "elindulni" and "indulás"
- **THEN** these three words have the description "Card does not exist"
- **AND** the product remembers exactly three AI calls for Extraction, one each by "gpt-5.6-sol", "grok-4.6" and "gemini-3.1-pro-preview", three for Translation, all by "gemini-3.1-pro-preview", and no others
- **AND** none by "claude-sonnet-4-5" or "gpt-5.5"

#### Scenario: The primary model's words count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds only "aber" and later "gemini-3.1-pro-preview" finds only "abfahren"
- **THEN** "abfahren" has the description "Card does not exist" and "aber" has not
