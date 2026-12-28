# card-health Specification

## Purpose

Finding incomplete cards: which information a card of each type must have, which cards are checked for it, and the unhealthy view of a source's Cards page that lists the cards that miss some of it so the learner can repair them.

## Requirements

### Requirement: Unhealthy view

The Cards page of a source SHALL offer an unhealthy view that lists only the source's unhealthy
cards: the ready, reviewed or known cards that miss information (see the requirements per card type).
The view SHALL have its own address, so it can be opened directly, linked, bookmarked and reloaded
and stays the unhealthy view. With no unhealthy card the table SHALL show its headers and no rows.

#### Scenario: The unhealthy view lists only the source's incomplete cards

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1), holding the ready vocabulary cards aber-de, for the conjunction "aber" translated as "de" (Hungarian), "but" (English) and "aber" (Swiss German), and haus-luecke, for the noun "Haus" translated as "ház", "house" and "Huus", without a gender, and "Goethe A2" (identifier goethe-a2), holding the ready vocabulary card baum-luecke, for the noun "Baum" without translations
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1 by its address
- **THEN** the browser tab title is "Cards | Learn language"
- **AND** the "Cards" table has exactly one row, with ID "haus-luecke"
- **WHEN** the learner reloads the page
- **THEN** the table still has exactly one row, with ID "haus-luecke"

#### Scenario: A complete vocabulary card is not listed

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card healthy-card from page 9, for the conjunction "aber" translated as "de" (Hungarian), "but" (English) and "aber" (Swiss German), without a gender, forms or examples
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the "Cards" table shows its headers and no rows
- **AND** the header checkbox reads "Select all 0 cards" and is unchecked

### Requirement: Only cards in use are checked

Only cards that are ready to study, reviewed or known SHALL count as unhealthy. A draft or a card
waiting in review SHALL NOT, whatever it misses. The card's learning state, flag and review history
make no difference.

#### Scenario: Drafts and cards in review are left out

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding five vocabulary cards for nouns translated only into English: entwurf a draft, hund ready to study, katze waiting in review, maus reviewed and vogel marked as known
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has exactly the rows hund, maus and vogel, with the Readiness "READY", "REVIEWED" and "KNOWN"

### Requirement: What counts as missing

Information SHALL count as missing when the card does not have it, and also when it is empty or only
white space. Only the information named for the card's type counts: examples of a vocabulary card,
forms, pictures, recorded audio, hints, topics and categories SHALL never make a card unhealthy.

#### Scenario: Empty and blank translations are missing

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding three ready vocabulary cards for the conjunction "aber" translated into English as "but" and into Swiss German as "aber": hu-keine without a Hungarian translation, hu-leer with an empty one and hu-blank with one of three spaces
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has exactly the rows hu-keine, hu-leer and hu-blank

#### Scenario: Missing extras do not make a card unhealthy

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card beispiel-karte, for the verb "spielen" translated as "játszani" (Hungarian), "to play" (English) and "spile" (Swiss German), without forms, with the example "Wir spielen Karten." that has no translations and no picture
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has no rows

### Requirement: Incomplete vocabulary cards

A vocabulary card SHALL be unhealthy when its Hungarian, English or Swiss German translation or its
word type is missing, or when it is a noun and its gender is missing. A vocabulary card of any other
word type SHALL NOT need a gender.

#### Scenario: Missing Hungarian translation

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card missing-hu from page 9, for the conjunction "aber" translated as "but" (English) and "aber" (Swiss German), without a Hungarian translation
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "missing-hu"

#### Scenario: Missing English or Swiss German translation

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding two ready vocabulary cards for the conjunction "aber": missing-en, translated as "de" (Hungarian) and "aber" (Swiss German) only, and missing-ch, translated as "de" (Hungarian) and "but" (English) only
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has exactly the rows missing-en and missing-ch

#### Scenario: Noun without a gender

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card missing-gender from page 9, for the noun "Haus" translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), without a gender
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "missing-gender"

#### Scenario: Missing word type

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card missing-type from page 9, for the word "Haus" with the gender neuter, translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), without a word type
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "missing-type"

#### Scenario: A verb needs no gender

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card verb-no-gender from page 9, for the verb "spielen" translated as "játszani" (Hungarian), "to play" (English) and "spile" (Swiss German), without a gender
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has no rows

### Requirement: Incomplete sentence cards

A sentence card SHALL be unhealthy when its German sentence or the sentence's Hungarian or English
translation is missing. It SHALL NOT need a Swiss German translation, a word type or a gender, and
translations it has besides those of its sentence do not make up for missing ones.

#### Scenario: A complete sentence card is not listed

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card speech-card from page 1, with the German sentence "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" (Hungarian) and "Good morning, how are you?" (English), without a Swiss German translation, word type or gender
- **WHEN** the learner opens the unhealthy view of the Cards page of speech-a1
- **THEN** the table has no rows

#### Scenario: Missing, empty or blank German, Hungarian or English

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding nine ready sentence cards from page 1 with the German sentence "Guten Morgen!" translated as "Jó reggelt!" (Hungarian) and "Good morning!" (English), each with one text changed: de-keine, de-leer and de-blank with the German sentence missing, empty and three spaces; hu-keine, hu-leer and hu-blank with the Hungarian translation missing, empty and three spaces; and en-keine, en-leer and en-blank with the English translation missing, empty and three spaces
- **AND** every one of these cards also has, apart from its sentence, the translations "Jó reggelt" (Hungarian), "Good morning" (English) and "Guete Morge" (Swiss German)
- **WHEN** the learner opens the unhealthy view of the Cards page of speech-a1
- **THEN** the table has exactly these nine rows

### Requirement: Incomplete grammar cards

A grammar card SHALL be unhealthy when the Hungarian translation of its sentence is missing. It SHALL
NOT need an English or Swiss German translation, a word type or a gender.

#### Scenario: Grammar card without a Hungarian translation

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-missing-hu from page 1, whose chosen sentence is "Das [ist] ein Test." without translations
- **WHEN** the learner opens the unhealthy view of the Cards page of grammar-a1
- **THEN** the table has exactly one row, with ID "grammar-missing-hu"

#### Scenario: Grammar card with a Hungarian translation

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-healthy from page 1, whose chosen sentence is "Das [ist] ein Test." translated as "Ez egy teszt." (Hungarian), without an English or Swiss German translation
- **WHEN** the learner opens the unhealthy view of the Cards page of grammar-a1
- **THEN** the table has no rows

### Requirement: Cards that hold several sentences

When a sentence card or a grammar card holds more than one sentence, its first sentence SHALL decide
whether the card is unhealthy, whichever sentence is chosen.

#### Scenario: The first sentence decides

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding two ready sentence cards, each with the sentences "Guten Morgen!" and "Guten Abend!", the second one chosen: erste-luecke, where only "Guten Abend!" is translated, as "Jó estét!" (Hungarian) and "Good evening!" (English), and zweite-luecke, where only "Guten Morgen!" is translated, as "Jó reggelt!" (Hungarian) and "Good morning!" (English)
- **WHEN** the learner opens the unhealthy view of the Cards page of speech-a1
- **THEN** the table has exactly one row, with ID "erste-luecke"

### Requirement: Incomplete simple cards

A simple card SHALL be unhealthy when its front or its back is missing. Its topic and category are
optional.

#### Scenario: Simple cards without a front or a back

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding three ready simple cards without topic and category: ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", ckad-front with an empty front and the back "A stable endpoint for a set of pods.", and ckad-back with the front "What is a Node?" and no back
- **WHEN** the learner opens the unhealthy view of the Cards page of ckad-prep
- **THEN** the table has exactly the rows ckad-front and ckad-back

### Requirement: The unhealthy view follows the cards' content

Each time it is opened, the unhealthy view SHALL reflect the cards' content at that moment: a card
whose missing information was filled in is no longer listed, and a card that lost information is.

#### Scenario: Repairing a card removes it from the view

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card missing-gender, for the noun "Haus" translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), without a gender
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1 and clicks the row missing-gender
- **THEN** the browser tab title is "Edit Card | Learn language"
- **WHEN** the learner chooses "Neuter" as the gender, clicks "Update", sees "Card updated successfully" and goes back in the browser
- **THEN** the unhealthy view of goethe-a1 is shown and its table has no rows

#### Scenario: Removing a translation brings a card into the view

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the ready vocabulary card spielen-jatszani, for the verb "spielen" translated as "játszani" (Hungarian), "to play" (English) and "spile" (Swiss German)
- **WHEN** the learner opens its Edit Card page, empties the field "English translation", clicks "Update" and then opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the table has exactly one row, with ID "spielen-jatszani"

### Requirement: Filters in the unhealthy view

The unhealthy view SHALL start with nothing chosen in the "Readiness" filter, so unhealthy cards of
every readiness are listed, known ones included. The filters and the sorting of the Cards page SHALL
work as in the other views, but only ever within the unhealthy cards.

#### Scenario: Filters narrow down the unhealthy cards

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding five vocabulary cards: haus-1 (ready, 2 repetitions), haus-2 (known, 5 repetitions) and baum-1 (ready, 9 repetitions), all nouns without a gender; haus-3, ready and complete; and haus-4, a draft noun without a gender
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** nothing is chosen in the "Readiness" filter and the table has exactly the rows haus-1, haus-2 and baum-1
- **WHEN** the learner types "haus" in the "ID" filter and clicks the header "Reps" twice
- **THEN** the rows are, from top to bottom, "haus-2", "haus-1"
- **WHEN** the learner chooses "KNOWN" in the "Readiness" filter
- **THEN** the table has exactly one row, with ID "haus-2"
- **WHEN** the learner chooses only "DRAFT" in the "Readiness" filter
- **THEN** the table has no rows

### Requirement: Actions in the unhealthy view

Selecting cards and the actions for the selected cards SHALL work in the unhealthy view as in the
other views, and the page SHALL stay in the unhealthy view afterwards. Deleted cards and cards moved
to draft leave the view; cards marked as known stay in it, because known cards are checked too.

#### Scenario: Known cards stay listed, drafts leave the view

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding three ready vocabulary cards: hund and katze, nouns without a gender, and the complete card maus
- **WHEN** the learner opens the unhealthy view of the Cards page of goethe-a1
- **THEN** the header checkbox reads "Select all 2 cards"
- **WHEN** the learner clicks the header checkbox and clicks "Mark 2 as known"
- **THEN** the message "2 card(s) marked as known" is shown
- **AND** the table still has exactly the rows hund and katze, both with the Readiness "KNOWN", and no card is selected
- **WHEN** the learner clicks the checkbox of the row hund, clicks "Move 1 to draft" and then "Yes"
- **THEN** the message "1 card(s) moved to draft" is shown
- **AND** the table has exactly one row, with ID "katze"
- **WHEN** the learner clicks the checkbox of the row katze, clicks "Delete 1" and then "Yes"
- **THEN** the message "1 card(s) deleted" is shown and the table has no rows
