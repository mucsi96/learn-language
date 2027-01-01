## ADDED Requirements

### Requirement: Create N Cards button

While at least one new word is found in a source, all its pages SHALL show the button "Create N Cards", N being the
number of new words (see "Words that are counted as new"). It SHALL be at the bottom right of the screen, also while
scrolled. It SHALL NOT be shown while an area is selected and not yet confirmed, or while cards are being created.

#### Scenario: The button appears when words without cards are found

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), last visited at page 9 and holding only the vocabulary card aber-de for "aber", translated as "de", from page 9
- **WHEN** the learner chooses "Pages" in the actions menu of "Goethe A1"
- **THEN** no button whose name begins with "Create" is shown
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt" and translates them as "de", "elindulni, elhagyni" and "indulás"
- **THEN** the button "Create 2 Cards" is shown

#### Scenario: The button waits for the selected areas

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **THEN** the button "Create 3 Cards" is shown
- **WHEN** the learner selects an area around "der Absender"
- **THEN** "Confirm selection" is shown and no button whose name begins with "Create"
- **WHEN** the learner clicks "Confirm selection" and "gpt-5.6-sol" finds "der Absender" and translates it as "feladó"
- **THEN** the button "Create 4 Cards" is shown

#### Scenario: The button stays in view on a phone-sized screen

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the window becomes 390 pixels wide and 844 pixels high and the learner scrolls to the end of the page
- **THEN** the button "Create 3 Cards" is within the screen and the page does not scroll sideways

### Requirement: Words that are counted as new

A new word SHALL be a found word that has a Hungarian translation and no card (see "When a found word has a card" and
"Whose cards count"). The new words of all pages and PDFs of the source SHALL count, also of pages not shown. Found
words that give the same card identifier SHALL count once, as the one found first. Words of other sources SHALL NOT
count.

#### Scenario: Words of several pages count together

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards and whose page 10 has "ankommen" and, below it, "die Ankunft", who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Next page", selects an area around "ankommen", clicks "Confirm selection" and "gpt-5.6-sol" finds "ankommen" and "abfahren" and translates them as "megérkezni" and "elindulni"
- **THEN** the button "Create 4 Cards" is shown
- **WHEN** the learner clicks "Next page"
- **THEN** page 11 shows the button "Create 4 Cards"

#### Scenario: Words of another source do not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) and the PDF source "Goethe A2" (identifier goethe-a2, card type Vocabulary), both without cards, on page 9 of goethe-a1, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner goes to the Sources page without reloading the app and chooses "Pages" in the actions menu of "Goethe A2"
- **THEN** no button whose name begins with "Create" is shown

#### Scenario: A word that could not be translated does not count

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gpt-5.6-sol" finds "aber", "abfahren" and "die Abfahrt", translates "abfahren" as "elindulni" and "die Abfahrt" as "indulás", and refuses to translate "aber"
- **THEN** the button "Create 2 Cards" is shown

#### Scenario: Only one new word

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection" and "gpt-5.6-sol" finds "aber" and translates it as "de"
- **THEN** the button "Create 1 Cards" is shown

### Requirement: A card for every new word

"Create N Cards" SHALL add one vocabulary card to the source for each new word, with the identifier that the word and
its Hungarian translation give (see "When a found word has a card"). When completed, the cards SHALL wait in review.
Found words that already have a card SHALL NOT be touched.

#### Scenario: Cards are created

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** the dialog "Creating Cards" shows "3 / 3" and the button "Close"
- **AND** goethe-a1 holds exactly three cards, aber-de, abfahren-elindulni and abfahrt-indulas

#### Scenario: Created cards are on the Cards page

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for, and the learner clicks "Close" and opens the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly three rows, each with the Readiness "IN REVIEW"

#### Scenario: A word with a card stays as it is

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which holds only the vocabulary card aber-de for "aber", translated as "de", from page 3, ready to study and with 5 repetitions, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 2 Cards", and "gpt-5.6-sol" answers that "abfahren" is a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** goethe-a1 holds exactly three cards, and abfahren-elindulni and abfahrt-indulas wait in review
- **AND** aber-de is still from page 3, ready to study and has 5 repetitions

### Requirement: Content of a created card

Each card SHALL first be added as a draft with the German word, the forms and the examples as found, in their order,
and the Hungarian translations of the word and its examples made when it was found. The draft SHALL then be completed
by the rules for vocabulary drafts in `draft-completion`, including word type, gender, speakers, pictures and the
chosen first example.

#### Scenario: A created card holds the word data

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of every AI task, the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, no remembered AI calls, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **AND** "gemini-3.1-pro-preview" finds no clear speaker in any sentence, and every image model draws a yellow picture for "Wir fahren um zwölf Uhr ab." and a red one for "Wann fährt der Zug ab?"
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection" and "gemini-3.1-pro-preview" finds "abfahren" with the forms "fährt ab", "fuhr ab" and "ist abgefahren" and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", and "die Abfahrt" with the form "die Abfahrten" and the example "Vor der Abfahrt rufe ich an."
- **AND** it translates "abfahren" as "elindulni, elhagyni" with "Tizenkét órakor indulunk." and "Mikor indul a vonat?", and "die Abfahrt" as "indulás" with "Indulás előtt felhívlak."
- **AND** the learner clicks "Create 2 Cards", and the model answers that "abfahren" is a verb and "die Abfahrt" a feminine noun, translates "abfahren" as "to depart, to leave" and "abfahra, verlah", its examples as "We are departing at twelve o'clock." and "Mir fahred am zwöufi ab.", and "When does the train leave?" and "Wänn fahrt de Zug ab?" (English, Swiss German), and gives every other answer it is asked for
- **THEN** abfahren-elindulni is the verb "abfahren" without a gender, with the forms "fährt ab", "fuhr ab" and "ist abgefahren" and the translations "elindulni, elhagyni" (Hungarian), "to depart, to leave" (English) and "abfahra, verlah" (Swiss German)
- **AND** its first example is "Wir fahren um zwölf Uhr ab.", chosen, with "Tizenkét órakor indulunk.", "We are departing at twelve o'clock." and "Mir fahred am zwöufi ab.", and its second "Wann fährt der Zug ab?", not chosen, with "Mikor indul a vonat?", "When does the train leave?" and "Wänn fahrt de Zug ab?"
- **AND** the first example has four yellow pictures and the second four red ones, those of each example named, in this order, "GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare", "GPT Image 2.6 Flare" and "GPT Image 2.6 Flare"
- **AND** abfahrt-indulas is the feminine noun "die Abfahrt" with the form "die Abfahrten"
- **AND** the model was asked for scenes exactly once for each of the two examples of "abfahren", each time for 4, and described four different ones each time

### Requirement: The Hungarian translation is kept

Creating a card SHALL NOT ask again for the Hungarian translations made when the word was found; only the English and
the Swiss German ones are missing. When the found words give the same card identifier, the card SHALL get the content
of the word found first.

#### Scenario: Hungarian is not asked for again

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples and translates it as "de", and the learner clicks "Create 1 Cards" and "gpt-5.6-sol" answers that it is a conjunction, "but" and "aber"
- **THEN** aber-de has the translations "de" (Hungarian), "but" (English) and "aber" (Swiss German)
- **AND** the product remembers exactly five AI calls: one for Extraction, three for Translation, only one of them into Hungarian, and one for Classification

#### Scenario: The word found first gives the content

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "abfahren" was found with the example "Wir fahren um zwölf Uhr ab." and translated as "elindulni"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner clicks "Next page", selects an area, clicks "Confirm selection", "gpt-5.6-sol" finds "abfahren" with the example "Der Bus fährt ab." and translates it as "elindulni, elhagyni", and the learner clicks "Create 1 Cards" and "gpt-5.6-sol" answers that it is a verb and gives every translation it is asked for
- **THEN** goethe-a1 holds exactly one card, abfahren-elindulni, from page 9, with the Hungarian translation "elindulni" and the only example "Wir fahren um zwölf Uhr ab."

### Requirement: Models remembered with a created card

A created card SHALL remember which model's answer gave its word, forms and examples, which gave its Hungarian
translation, as the model of its translations, and which gave its word type.

#### Scenario: Each task has its own model

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, "gemini-3.1-pro-preview" as that of Translation and "grok-4.6" as that of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples and "gemini-3.1-pro-preview" translates it as "de", and the learner clicks "Create 1 Cards", "grok-4.6" answers that it is a conjunction and "gemini-3.1-pro-preview" gives the other translations
- **THEN** aber-de remembers "gpt-5.6-sol" for its word, forms and examples, "gemini-3.1-pro-preview" for its translations and "grok-4.6" for its word type

#### Scenario: Another model gave the Hungarian translation

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction and of Classification, and "gemini-3.1-pro-preview" (primary) and "claude-sonnet-5" enabled for Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples, "gemini-3.1-pro-preview" refuses to translate it into Hungarian and "claude-sonnet-5" translates it as "de", and the learner clicks "Create 1 Cards", "gpt-5.6-sol" answers that it is a conjunction and both Translation models give the English and the Swiss German translation
- **THEN** aber-de waits in review and remembers "claude-sonnet-5" for its translations

### Requirement: Source and page of a created card

A created card SHALL belong to the source whose pages are shown and remember the page its word was found on: that of
the first area of the request, in the order of their numbers, that has a piece of text standing for the word. When no
area has one, it is the page of the request's first area. The page shown when the learner clicks "Create N Cards"
SHALL make no difference.

#### Scenario: Source and page

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** abfahren-elindulni belongs to the source "Goethe A1" (goethe-a1) and is from page 9

#### Scenario: Words of several pages in one request

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, and the PDF source "Lesebuch" (identifier lesebuch, level A1, card type Vocabulary, format type flowing text), which has no cards and has the texts "hören" on page 1 and "das Lied" and, below it, "Er hieß Jan." on page 2
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner selects an area around "hören" on page 1 and another around "das Lied" and "Er hieß Jan." on page 2, clicks "Confirm selection", and "gpt-5.6-sol" finds "hören", "das Lied" and "heißen", each with one example, and translates them as "hallani", "dal" and "hívni"
- **AND** the learner enters 3 in "Page", presses Enter, clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "das Lied" is a neuter noun and the other two are verbs, and gives every translation it is asked for
- **THEN** horen-hallani is from page 1, lied-dal from page 2 and heien-hivni from page 1

### Requirement: Scheduling of a created card

A created card SHALL be new: in the new state, without repetitions, lapses, stability or difficulty, at the start of
its learning steps, not flagged, and due at the moment it is created. Completing it SHALL NOT change this. Like every
card in review it is not offered for study yet (see `card-approval`).

#### Scenario: New cards start from zero

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** aber-de, abfahren-elindulni and abfahrt-indulas wait in review, each in the new state with 0 repetitions, 0 lapses, the stability 0, the difficulty 0 and no learning step done
- **AND** each is due at the time of the click, give or take one minute
- **WHEN** the learner clicks "Close" and goes to the home page and then to the Sources page without reloading the app
- **THEN** the home page counts no due card of "Goethe A1", and the Sources page shows "In Review 3" for it

### Requirement: Progress of creating cards

"Create N Cards" SHALL open the dialog "Creating Cards" of `draft-completion`, with the same progress, steps, failures,
image calls and rules for closing. Its marks, hints and failures SHALL name each card by its German word instead of its
identifier. No message "card(s) completed" SHALL be shown.

#### Scenario: The progress dialog opens

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards" and "gpt-5.6-sol" takes a while to answer
- **THEN** the dialog "Creating Cards" shows "0 / 3" and marks named "aber", "abfahren" and "die Abfahrt"
- **AND** it has no button "Close", no link "Review cards", and pressing Escape does not close it

#### Scenario: Every word shows its own progress

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" gives every answer for "aber" and "die Abfahrt" and takes long to tell the word type of "abfahren"
- **THEN** the dialog shows "2 / 3", with "aber" and "die Abfahrt" completed and "abfahren" in progress
- **AND** pointing at the mark "abfahren" shows "abfahren: Detecting word type...", and at the mark "aber" shows "aber: Done"
- **WHEN** "gpt-5.6-sol" answers that "abfahren" is a verb and gives every translation it is asked for
- **THEN** the dialog shows "3 / 3" and the button "Close", and no message "3 card(s) completed"

#### Scenario: Going on to review the created cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for
- **THEN** the dialog offers the link "Review cards" next to "Close"
- **WHEN** the learner clicks "Review cards"
- **THEN** the dialog is gone, the heading "Cards In Review" is shown, and the fields "German translation" show "aber", "abfahren" and "die Abfahrt"

### Requirement: The page after creating cards

When creating has ended, every found word that now has a card SHALL be marked "Card exists" and link to it, also on the
other pages of the source and without reloading, and "Create N Cards" SHALL count only the words still without one. The
confirmed areas SHALL stay outlined. No AI model SHALL be asked for this.

#### Scenario: The words link to their cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", "gpt-5.6-sol" answers that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun, and gives every translation it is asked for, and the learner clicks "Close"
- **THEN** page 9 is shown without a button whose name begins with "Create" and with one region "Extracted region"
- **AND** "aber", "abfahren" and "die Abfahrt" are links with the description "Card exists"
- **WHEN** the learner clicks the link "abfahren"
- **THEN** the browser tab title is "Edit Card | Learn language" and the field "German translation" shows "abfahren"

### Requirement: Cards that cannot be completed after creating

When completing a card fails, it SHALL stay a draft with the content it was added with, also when the learner leaves
or reloads the page before it is finished. The other cards SHALL still be completed. The word then has a card, so it is
no longer counted as new, and the learner can complete the draft from the Cards page (see `card-management`).

#### Scenario: One card fails

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" refuses to tell the word type of "aber" and gives every answer for the other two
- **THEN** the dialog shows "2 / 3" and, under "Some cards could not be created", "aber: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** abfahren-elindulni and abfahrt-indulas wait in review
- **WHEN** the learner clicks "Close"
- **THEN** "aber" is a link with the description "Card exists", and no button whose name begins with "Create" is shown
- **WHEN** the learner opens the draft view of the Cards page of goethe-a1
- **THEN** the "Cards" table has exactly one row, with ID "aber-de" and Readiness "DRAFT"
- **AND** aber-de has the German word "aber", the Hungarian translation "de", no other translation and no word type

#### Scenario: Leaving before a card is finished

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "abfahren" was found with the forms "fährt ab", "fuhr ab" and "ist abgefahren" and the example "Wir fahren um zwölf Uhr ab.", translated as "elindulni" and "Tizenkét órakor indulunk."
- **WHEN** the learner clicks "Create 1 Cards", reloads the page while the mark "abfahren" shows "abfahren: Detecting word type...", and opens the draft view of the Cards page of goethe-a1 after "gpt-5.6-sol" would have answered
- **THEN** the "Cards" table has exactly one row, with ID "abfahren-elindulni" and Readiness "DRAFT"
- **AND** the card has its three forms and the example "Wir fahren um zwölf Uhr ab." with "Tizenkét órakor indulunk.", and no word type

### Requirement: Cards that exist by then

When a card with the identifier of a new word exists at the moment it is to be added, in any source and of any
readiness, that card SHALL stay exactly as it is, no model SHALL be asked about the word, and the word SHALL fail with
the reason "Card <identifier> already exists in source <source identifier>". The other cards SHALL still be created.

#### Scenario: The card belongs to a source outside the group

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, the source "Goethe A2" (identifier goethe-a2) holding the vocabulary card abfahren-elindulni for "abfahren", translated as "elindulni", from page 8 and ready to study, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, neither of them in a source group, on page 9 of goethe-a1, who has confirmed an area in which "aber", "abfahren" and "die Abfahrt" were found, without examples, and translated as "de", "elindulni, elhagyni" and "indulás"
- **WHEN** the learner clicks "Create 3 Cards", and "gpt-5.6-sol" gives every answer it is asked for
- **THEN** the dialog shows "2 / 3" and "abfahren: Error - Card abfahren-elindulni already exists in source goethe-a2"
- **AND** goethe-a1 holds exactly two cards, aber-de and abfahrt-indulas, and abfahren-elindulni still belongs to goethe-a2, is from page 8 and ready to study
- **WHEN** the learner clicks "Close"
- **THEN** "abfahren" has the description "Card does not exist" and the button "Create 1 Cards" is shown

#### Scenario: The card was created in another tab

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards, who has confirmed an area in which "aber" was found and translated as "de", and since then the draft vocabulary card aber-de for "aber" with the English translation "however" was added to goethe-a1 in another browser tab
- **WHEN** the learner clicks "Create 1 Cards"
- **THEN** the dialog shows "0 / 1" and "aber: Error - Card aber-de already exists in source goethe-a1"
- **AND** aber-de is still a draft with the English translation "however"
- **WHEN** the learner clicks "Close"
- **THEN** "aber" is a link with the description "Card exists", and no button whose name begins with "Create" is shown

### Requirement: Models asked when creating cards

Word type, gender and speakers SHALL be asked of every model enabled for Classification, and the missing translations
of every model enabled for Translation, and of no other model. The primary model's answer SHALL be used, by the rules
of "Every enabled model answers" and "When the primary model fails" in `draft-completion`.

#### Scenario: Only enabled models classify

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Classification, and "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Translation, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt" without examples and translates them as "de", "elindulni, elhagyni" and "indulás", the learner clicks "Create 3 Cards", and both models answer that "aber" is a conjunction, "abfahren" a verb and "die Abfahrt" a feminine noun
- **THEN** the product remembers exactly eight AI calls for Classification, four by "gpt-5.6-sol" and four by "gemini-3.1-pro-preview", and none by "claude-sonnet-4-5" or "gpt-5.5"

#### Scenario: Only enabled models translate

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, and "gemini-3.1-pro-preview" as the only enabled and primary model of Extraction and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt" without examples, both models translate them as "de", "elindulni, elhagyni" and "indulás", the learner clicks "Create 3 Cards", and both models give every answer they are asked for
- **THEN** the product remembers exactly 18 AI calls for Translation, nine by "gpt-5.6-sol" and nine by "gemini-3.1-pro-preview", and none by "claude-sonnet-4-5"

#### Scenario: Each task has its own enabled models

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Classification, only "gemini-3.1-pro-preview" (primary) for Translation and for Extraction, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects the area from "aber" to "Vor der Abfahrt rufe ich an.", clicks "Confirm selection", "gemini-3.1-pro-preview" finds "aber", "abfahren" and "die Abfahrt" without examples and translates them as "de", "elindulni, elhagyni" and "indulás", the learner clicks "Create 3 Cards", and the models give every answer they are asked for
- **THEN** the product remembers AI calls for Classification by both "gpt-5.6-sol" and "gemini-3.1-pro-preview"
- **AND** AI calls for Translation by "gemini-3.1-pro-preview" only

### Requirement: Created cards in the usage log

Every call a model answered while cards are created SHALL be logged (see "Completion calls in the usage log" in
`draft-completion`), also when the card fails in the end.

#### Scenario: Creating a card is logged

- **GIVEN** a signed-in learner without image counts and without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, on page 9 of the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary), which has no cards
- **WHEN** the learner selects an area around "aber", clicks "Confirm selection", "gpt-5.6-sol" finds "aber" without examples and translates it as "de", the learner clicks "Create 1 Cards", and "gpt-5.6-sol" answers that it is a conjunction, "but" and "aber", each of its answers with 100 input and 50 output tokens
- **AND** the learner clicks "Close" and opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly five rows, all with Type "CHAT", Model "gpt-5.6-sol" and Usage "100 / 50 tokens"
- **AND** one has the Operation "Extraction", three "Translation" and one "Classification"

### Requirement: Who may create cards from a page

Creating cards from found words SHALL require a signed-in learner allowed to create decks; anyone else is refused as
forbidden. A request for a source that does not exist SHALL be refused as not found, and one for a source that does not
hold vocabulary cards or for a word that is blank as invalid. In all these cases no card is added and no model asked.

#### Scenario: Creating cards requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, no remembered AI calls, and the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards
- **WHEN** a request from the app's own site asks to create a card for "aber", translated as "de", from page 9 of goethe-a1
- **THEN** the request is refused as forbidden, goethe-a1 has no cards and the product remembers no AI call

#### Scenario: Requests to create cards that make no sense

- **GIVEN** a signed-in learner allowed to create decks, "gpt-5.6-sol" as the only enabled and primary model of Extraction, of Translation and of Classification, no remembered AI calls, the PDF source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without cards, the PDF source "Dialoge" (identifier dialoge, card type Speech) without cards, and no source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to create a card for "aber", translated as "de", from page 1 of dialoge, and for a word of three spaces, translated as "de", from page 9 of goethe-a1
- **THEN** both requests are refused as invalid
- **WHEN** a request from the app's own site asks to create a card for "aber", translated as "de", from page 1 of no-such-source
- **THEN** the request is refused as not found
- **AND** goethe-a1 and dialoge have no cards and the product remembers no AI call
