# card-approval Specification

## Purpose

Checking cards that wait in review before they are studied: the "Cards In Review" page with an edit form per card, when a card can be approved and what approving does, saving and deleting cards there, and who may approve cards.

## Requirements

### Requirement: Review cards entry in the profile menu

The profile menu SHALL offer the entry "Review cards" between "Sources" and "Settings". It SHALL be a
link, so it can also be opened in a new tab, and SHALL open the page "Cards In Review".

#### Scenario: Opening the page from the profile menu

- **GIVEN** a signed-in learner on the home page
- **WHEN** the learner opens the profile menu
- **THEN** the menu offers the link "Review cards", below "Sources" and above "Settings"
- **WHEN** the learner chooses "Review cards"
- **THEN** the heading "Cards In Review" is shown

### Requirement: Cards In Review page

The page SHALL have the main heading "Cards In Review" and the browser tab title "Cards In Review |
Learn language". It SHALL be reachable directly by its address and SHALL survive a reload.

#### Scenario: Page title

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Cards In Review page by its address
- **THEN** the browser tab title is "Cards In Review | Learn language"
- **WHEN** the learner reloads the page
- **THEN** the heading "Cards In Review" is shown again

### Requirement: Cards listed for review

The page SHALL list the vocabulary, sentence, grammar and simple cards of all sources that wait in review,
all kinds together, the earliest due first, and no draft, reviewed, ready or known card.

#### Scenario: Cards in review are listed with their edit forms

- **GIVEN** a signed-in learner with three vocabulary cards: verstehen-erteni of the source "Goethe A1" from page 15, waiting in review and due 2 days ago, for the verb "verstehen" with the translations "érteni", "to understand" and "verstoh" and the chosen example "Ich verstehe Deutsch." with a yellow picture; sprechen-beszelni of the source "Goethe B1" from page 22, waiting in review and due yesterday, for the verb "sprechen" with the translations "beszélni" and "to speak" and no examples; and lernen-tanulni of the source "Goethe A2" from page 10, ready to study, for the verb "lernen"
- **WHEN** the learner opens the Cards In Review page
- **THEN** exactly two fields "German translation" are shown, the first with "verstehen" and the second with "sprechen"

#### Scenario: Only cards waiting in review

- **GIVEN** a signed-in learner with the source "Goethe A1" holding five vocabulary cards: "Entwurf" a draft, "Hund" ready to study, "Katze" waiting in review, "Maus" reviewed and "Vogel" marked as known
- **WHEN** the learner opens the Cards In Review page
- **THEN** exactly one field "German translation" is shown, with "Katze"

#### Scenario: A sentence card in review is listed with its edit form

- **GIVEN** a signed-in learner whose only card in review is the sentence card a1b2c3d4 of the source "Speech A1" (identifier speech-a1) from page 20, for "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian and "Good morning, how are you?" in English, with a yellow picture
- **WHEN** the learner opens the Cards In Review page
- **THEN** the field "German sentence" shows "Guten Morgen, wie geht es Ihnen?"
- **AND** the field "Hungarian translation" shows "Jó reggelt, hogy van?"

#### Scenario: All kinds of cards in the order they are due

- **GIVEN** a signed-in learner with four cards waiting in review, each of another source: the simple card ckad-pod with the front "What is a Pod?", due 4 days ago; the vocabulary card verstehen-erteni for "verstehen", due 3 days ago; the grammar card grammar-edit-card for "Der Hund [läuft] schnell.", due 2 days ago; and the sentence card guten-abend for "Guten Abend!", due yesterday
- **WHEN** the learner opens the Cards In Review page
- **THEN** exactly four cards are listed, headed in this order "What is a Pod?", "verstehen", "Der Hund [läuft] schnell." and "Guten Abend!"

### Requirement: No cards in review

While no card is listed, the page SHALL show the heading "No cards in review".

#### Scenario: Empty state

- **GIVEN** a signed-in learner whose only card is the vocabulary card fertig-kesz of the source "Goethe A1", ready to study, for the adjective "fertig" translated as "kész" and "ready"
- **WHEN** the learner opens the Cards In Review page
- **THEN** the heading "No cards in review" is shown and no field "German translation"

### Requirement: Loading the cards in review

While the cards are loading, the page SHALL show its heading and a placeholder. When loading fails, the
app SHALL show its error notification (see `app-shell`). In neither case SHALL the page show "No cards
in review".

#### Scenario: Placeholder while the cards load

- **GIVEN** a signed-in learner with the vocabulary card "verstehen" waiting in review, whose cards take a while to load
- **WHEN** the learner opens the Cards In Review page
- **THEN** the heading "Cards In Review" and a placeholder are shown, and not "No cards in review"
- **WHEN** the cards have loaded
- **THEN** the placeholder is gone and the field "German translation" shows "verstehen"

#### Scenario: Loading fails

- **GIVEN** a signed-in learner with the vocabulary card "verstehen" waiting in review
- **WHEN** the learner opens the Cards In Review page and loading the cards fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable", and "No cards in review" is not shown

### Requirement: Counter of remaining cards

While at least one listed card is not approved, the Cards In Review page SHALL show the number of such
cards, named "Remaining cards: N" for assistive technology. The counter SHALL stay in view while the
learner scrolls. It SHALL follow every approval and deletion at once, and SHALL NOT be shown when no
card remains, while the cards are loading or when loading them fails.

#### Scenario: The counter goes down with every approval

- **GIVEN** a signed-in learner with the source "Goethe A1" holding two vocabulary cards waiting in review: card-one for the noun "eins", whose chosen example "Eins plus eins." has one yellow picture, not a favourite, and card-two for the noun "zwei", whose chosen example "Zwei Tage." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page
- **THEN** the counter shows 2 and is named "Remaining cards: 2"
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed" of the first card
- **THEN** the counter shows 1 and is named "Remaining cards: 1"

#### Scenario: No counter when all cards are reviewed

- **GIVEN** a signed-in learner whose only card in review is the vocabulary card single-card, for the adjective "fertig", whose chosen example "Ich bin fertig." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page and clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **AND** the card is still shown, and no counter

#### Scenario: No counter without cards

- **GIVEN** a signed-in learner without cards in review
- **WHEN** the learner opens the Cards In Review page
- **THEN** the heading "No cards in review" is shown, and no counter

#### Scenario: No counter before the cards are known

- **GIVEN** a signed-in learner with the simple card ckad-pod waiting in review, whose cards take a while to load
- **WHEN** the learner opens the Cards In Review page
- **THEN** no counter is shown
- **WHEN** the cards have loaded
- **THEN** the counter shows 1

#### Scenario: Deleting and saving

- **GIVEN** a signed-in learner on the Cards In Review page with three vocabulary cards: "eins", just approved, and "zwei", translated as "kettő", and "drei", both without a favourite picture
- **THEN** the counter shows 2
- **WHEN** the learner changes "Hungarian translation" of "zwei" to "két" and clicks its "Save card"
- **THEN** the counter still shows 2
- **WHEN** the learner deletes "eins"
- **THEN** the counter still shows 2
- **WHEN** the learner deletes "drei"
- **THEN** the counter shows 1

#### Scenario: A failed approval does not count

- **GIVEN** a signed-in learner on the Cards In Review page with only the simple card ckad-pod, with the front "What is a Pod?" and the back "The smallest deployable unit."
- **WHEN** the learner clicks "Mark as reviewed" and saving fails with the reason "Service unavailable"
- **THEN** the counter still shows 1

#### Scenario: The counter on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with four vocabulary cards waiting in review, none with a favourite picture
- **WHEN** the learner opens the Cards In Review page and scrolls down to its end
- **THEN** the counter shows 4 and is within the screen before and after scrolling
- **AND** the page does not scroll sideways, and every field and button of the last card can be scrolled to where the counter does not cover it

### Requirement: Heading of a card on the page

Each card SHALL be headed, as last saved, by its text and its kind: a vocabulary card by its German word
and the Hungarian name of its word type ("Ige" for a verb, "-" without one), a sentence card by its German
sentence and "Sentence", a grammar card by its German sentence with the gaps in brackets and "Grammar", and
a simple card by its front exactly as typed and "Simple".

#### Scenario: The heading of each kind of card

- **GIVEN** a signed-in learner with five cards waiting in review: the verb "verstehen", the vocabulary card "doch" without a word type, the sentence card guten-abend for "Guten Abend!", the grammar card grammar-edit-card for "Der Hund [läuft] schnell." and the simple card ckad-pods-edit with the front "What is a **Pod**?"
- **WHEN** the learner opens the Cards In Review page
- **THEN** the cards are headed "verstehen" and "Ige", "doch" and "-", "Guten Abend!" and "Sentence", "Der Hund [läuft] schnell." and "Grammar", and "What is a **Pod**?" and "Simple"

#### Scenario: The heading follows saved changes only

- **GIVEN** a signed-in learner on the Cards In Review page with the sentence card guten-abend, for "Guten Abend!", without pictures
- **WHEN** the learner changes the field "German sentence" to "Guten Abend, Anna!"
- **THEN** the card is still headed "Guten Abend!"
- **WHEN** the learner clicks "Save card"
- **THEN** the card is headed "Guten Abend, Anna!"

### Requirement: A card on the page

Each card SHALL show its heading (see "Heading of a card on the page"), followed by the buttons "Mark as
reviewed", "Save card" and "Delete card". Below, it SHALL offer the same fields, choices, previews and
pictures as its Edit Card page (see `card-editing` and `card-images`), working the same way unless this
capability says otherwise.

#### Scenario: Heading, buttons and form of a card

- **GIVEN** a signed-in learner with the vocabulary card verstehen-erteni waiting in review, for the verb "verstehen" with the forms "versteht", "verstand" and "verstanden", the translations "érteni", "to understand" and "verstoh", and the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.") with a yellow picture made by "GPT Image 2.6 Flare"
- **WHEN** the learner opens the Cards In Review page
- **THEN** the card is headed "verstehen" and "Ige", with the buttons "Mark as reviewed", "Save card" and "Delete card"
- **AND** the "Word type" choice shows "Ige", "Hungarian translation" shows "érteni", and the three "Form" fields show "versteht", "verstand" and "verstanden"
- **AND** the radio button of the example is selected, "Example in German" shows "Ich verstehe Deutsch." and "Example in Hungarian" shows "Értem a németet."
- **AND** the yellow picture is shown with "GPT Image 2.6 Flare" and the button "Toggle favorite", which is off, and the example has the button "Add example image"

#### Scenario: Sentence, grammar and simple cards on the page

- **GIVEN** a signed-in learner with three cards waiting in review: the sentence card guten-abend for "Guten Abend!" translated as "Jó estét!" in Hungarian and "Good evening!" in English, with a yellow picture; the grammar card grammar-hint-edit-card for "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian, with the hint "sein"; and the simple card ckad-pods-edit with the front "What is a **Pod**?", the back "The smallest deployable unit.", the topic "Pods" and the category "Workloads"
- **WHEN** the learner opens the Cards In Review page
- **THEN** each card has the buttons "Mark as reviewed", "Save card" and "Delete card"
- **AND** guten-abend is headed "Guten Abend!" and "Sentence", its fields "German sentence", "Hungarian translation" and "English translation" show "Guten Abend!", "Jó estét!" and "Good evening!", and its yellow picture and the button "Add image" are shown
- **AND** grammar-hint-edit-card is headed "Heute [bin] ich müde." and "Grammar", its fields "German sentence", "Hungarian translation" and "Hint in German" show "Heute [bin] ich müde.", "Ma fáradt vagyok." and "sein", its gaps list shows "bin", and its preview shows "Heute ___ ich müde."
- **AND** ckad-pods-edit is headed "What is a **Pod**?" and "Simple", its fields "Category", "Topic", "Front text" and "Back text" show "Workloads", "Pods", "What is a **Pod**?" and "The smallest deployable unit.", and its front preview shows "What is a Pod?"

### Requirement: When a card can be approved

"Mark as reviewed" SHALL follow the learner's changes at once, before they are saved. For a vocabulary card
it SHALL be available only while the chosen example, as shown on the page, has at least one picture marked
as favourite; nothing else is required of it. Sentence, grammar and simple cards have rules of their own
(see "When a sentence card can be approved", "When a grammar card can be approved" and "When a simple card
can be approved").

#### Scenario: No favourite picture

- **GIVEN** a signed-in learner with the vocabulary card prufen-ellenorizni waiting in review, for "prüfen", whose chosen example "Ich prüfe die Ergebnisse." has a yellow and a red picture, neither a favourite
- **WHEN** the learner opens the Cards In Review page
- **THEN** the button "Mark as reviewed" is shown and unavailable

#### Scenario: A favourite picture makes approval available

- **GIVEN** a signed-in learner with the vocabulary card kontrollieren-iranyitani waiting in review, for "kontrollieren", whose chosen example "Sie kontrolliert alles genau." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page and clicks "Toggle favorite"
- **THEN** "Mark as reviewed" is available

#### Scenario: Taking the mark away

- **GIVEN** a signed-in learner on the Cards In Review page with the vocabulary card bewerten-ertekelni, for "bewerten", whose chosen example "Wir bewerten die Leistung." has one yellow picture, not a favourite
- **THEN** "Mark as reviewed" is unavailable
- **WHEN** the learner clicks "Toggle favorite"
- **THEN** "Mark as reviewed" is available
- **WHEN** the learner clicks "Toggle favorite" again
- **THEN** "Mark as reviewed" is unavailable

#### Scenario: Only the chosen example counts

- **GIVEN** a signed-in learner on the Cards In Review page with the vocabulary card abfahren-elindulni, for "abfahren", whose example "Wir fahren um zwölf Uhr ab." is chosen and has a yellow picture that is not a favourite, and whose example "Wann fährt der Zug ab?" has a red picture marked as favourite
- **THEN** "Mark as reviewed" is unavailable
- **WHEN** the learner selects the radio button of "Wann fährt der Zug ab?"
- **THEN** "Mark as reviewed" is available

#### Scenario: Cards without a chosen example or without examples

- **GIVEN** a signed-in learner with two vocabulary cards waiting in review: lernen-tanulni for "lernen", whose only example "Ich lerne Deutsch." is not chosen and has a yellow picture marked as favourite, and sprechen-beszelni for "sprechen" without examples
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Mark as reviewed" is unavailable for both cards

### Requirement: When a sentence card can be approved

For a sentence card "Mark as reviewed" SHALL be available only while its sentence, as shown on the page,
has at least one picture marked as favourite. Nothing else is required of the card.

#### Scenario: A sentence card needs a favourite picture

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card a1b2c3d4 waiting in review, for "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian, with one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Mark as reviewed" is unavailable
- **WHEN** the learner clicks "Toggle favorite"
- **THEN** "Mark as reviewed" is available
- **WHEN** the learner clicks "Toggle favorite" again
- **THEN** "Mark as reviewed" is unavailable

#### Scenario: A sentence card without pictures

- **GIVEN** a signed-in learner with the sentence card guten-abend waiting in review, for "Guten Abend!" translated as "Jó estét!" in Hungarian, without pictures
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Mark as reviewed" is shown and unavailable

#### Scenario: Approving a sentence card

- **GIVEN** a signed-in learner on the Cards In Review page with the sentence card a1b2c3d4, for "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian, with one yellow picture, not a favourite
- **WHEN** the learner changes "Hungarian translation" to "Jó reggelt, hogy van Ön?", clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" and the mark "Reviewed" are shown
- **AND** a1b2c3d4 is reviewed and has the Hungarian translation "Jó reggelt, hogy van Ön?" and its yellow picture as a favourite

### Requirement: When a grammar card can be approved

For a grammar card "Mark as reviewed" SHALL be available only while its German sentence, as shown on the
page, has at least one gap (see "Gaps of a grammar card" in `card-editing`). Nothing else is required of
the card.

#### Scenario: A grammar card needs a gap

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card gehen-perfekt waiting in review, for "Ich bin nach Hause gegangen." translated as "Hazamentem." in Hungarian, without a gap
- **WHEN** the learner opens the Cards In Review page
- **THEN** "Mark as reviewed" is unavailable
- **WHEN** the learner selects "bin" in the field "German sentence" and clicks "Add Gap from Selection"
- **THEN** "Mark as reviewed" is available
- **WHEN** the learner clicks "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **AND** gehen-perfekt is reviewed and has the German sentence "Ich [bin] nach Hause gegangen."

#### Scenario: Removing the last gap

- **GIVEN** a signed-in learner on the Cards In Review page with the grammar card perfekt-zwei, for "Ich [habe] gestern Pizza [gegessen]."
- **THEN** "Mark as reviewed" is available
- **WHEN** the learner clicks "Remove gap" of the gap "gegessen"
- **THEN** "Mark as reviewed" is still available
- **WHEN** the learner clicks "Remove gap" of the gap "habe"
- **THEN** "Mark as reviewed" is unavailable

#### Scenario: Empty brackets are no gap

- **GIVEN** a signed-in learner on the Cards In Review page with the grammar card grammar-edit-card, for "Der Hund [läuft] schnell."
- **WHEN** the learner changes the field "German sentence" to "Der Hund [] schnell."
- **THEN** "Mark as reviewed" is unavailable

### Requirement: When a simple card can be approved

For a simple card "Mark as reviewed" SHALL be available only while its front and its back, as shown on
the page, each hold more than spaces and line breaks. Nothing else is required of the card.

#### Scenario: Approving a simple card

- **GIVEN** a signed-in learner with the JSON source "CKAD Review" (identifier ckad-review, level A1, card type Simple) holding the simple card ckad-pods-review from page 1, waiting in review, with the front "What does `kubectl get pods` do?", the back "Lists pods in the current namespace." and the topic "Pods"
- **WHEN** the learner opens the Cards In Review page
- **THEN** the field "Front text" shows "What does `kubectl get pods` do?" and the field "Back text" shows "Lists pods in the current namespace."
- **AND** "Mark as reviewed" is available
- **WHEN** the learner clicks "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **AND** ckad-pods-review is reviewed, with the same front, back and topic

#### Scenario: A simple card without a back

- **GIVEN** a signed-in learner on the Cards In Review page with the simple card ckad-pod, with the front "What is a Pod?" and the back "The smallest deployable unit."
- **WHEN** the learner empties the field "Back text"
- **THEN** "Mark as reviewed" is unavailable
- **WHEN** the learner types three spaces into the field "Back text"
- **THEN** "Mark as reviewed" is still unavailable
- **WHEN** the learner changes the field "Back text" to "The smallest unit you can deploy."
- **THEN** "Mark as reviewed" is available
- **WHEN** the learner changes the field "Front text" to three spaces
- **THEN** "Mark as reviewed" is unavailable

### Requirement: Approving a card

"Mark as reviewed" SHALL save the card as shown, by the rules of "Update" (see `card-editing`), make it
a reviewed card and show the message "Card marked as reviewed". A reviewed card no longer waits in
review and is not offered for study until it is ready. Its learning state, repetitions, due date,
flag and learning history SHALL stay as they were.

#### Scenario: An approved card is reviewed

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding only the vocabulary card verwalten-kezelni from page 12, waiting in review, flagged, in the new state and due yesterday, for "verwalten", whose chosen example "Er verwaltet das System." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page and clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **WHEN** the learner opens the Cards page of goethe-a1 by its plain address
- **THEN** the row verwalten-kezelni shows the Readiness "REVIEWED", the State "NEW" and the Reps "0"
- **AND** verwalten-kezelni is still flagged and due yesterday, and its yellow picture is a favourite
- **AND** the Sources page shows "Reviewed 1" and no "In Review" for "Goethe A1", and the home page counts no due card of it

#### Scenario: Approving saves the changes

- **GIVEN** a signed-in learner with the vocabulary card organisieren-szervezni waiting in review, for "organisieren" with the translations "szervezni", "to organize" and "organisiere", whose chosen example "Wir organisieren eine Veranstaltung." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page, changes "Hungarian translation" to "megszervezni", clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **AND** organisieren-szervezni is reviewed and has the Hungarian translation "megszervezni"

#### Scenario: Changes to several fields are kept until approval

- **GIVEN** a signed-in learner with the vocabulary card lernen-tanulni waiting in review, for "lernen" with the forms "lernt", "lernte" and "gelernt" and the Hungarian translation "tanulni", whose chosen example "Ich lerne Deutsch." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page, changes "Hungarian translation" to "megtanulni" and clicks "Toggle favorite"
- **THEN** lernen-tanulni still has the Hungarian translation "tanulni"
- **WHEN** the learner clicks "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **AND** lernen-tanulni is reviewed, with the Hungarian translation "megtanulni" and its three forms

### Requirement: Approved cards stay on the page

An approved card SHALL stay in its place, visibly highlighted, with a mark named "Reviewed" instead of
"Mark as reviewed", until the learner leaves or reloads the page. It can still be changed, saved and
deleted there; saving it SHALL keep it reviewed.

#### Scenario: A reviewed card is highlighted and stays

- **GIVEN** a signed-in learner whose only card in review is the vocabulary card koordinieren-koordinalni, for "koordinieren", whose chosen example "Sie koordiniert die Termine." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page and clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" and the mark "Reviewed" are shown, and no button "Mark as reviewed"
- **AND** the field "German translation" still shows "koordinieren"
- **WHEN** the learner reloads the page
- **THEN** "No cards in review" is shown

#### Scenario: Correcting a card after approving it

- **GIVEN** a signed-in learner on the Cards In Review page who has just approved the vocabulary card koordinieren-koordinalni with the Hungarian translation "koordinálni"
- **WHEN** the learner changes "Hungarian translation" to "összehangolni" and clicks "Save card"
- **THEN** koordinieren-koordinalni has the Hungarian translation "összehangolni" and is still reviewed

### Requirement: Saving a card without approving it

"Save card" SHALL save the card as shown, by the rules of "Update" (see `card-editing`), without
approving it and without a message. It SHALL be available only while the card has changes that are not
saved. Changes to one card SHALL NOT touch another. Leaving or reloading the page SHALL discard changes
that are not saved.

#### Scenario: Saving keeps the card in review

- **GIVEN** a signed-in learner on the Cards In Review page with the vocabulary cards verstehen-erteni, translated as "érteni", and sprechen-beszelni, translated as "beszélni"
- **THEN** "Save card" is unavailable for both
- **WHEN** the learner changes "Hungarian translation" of verstehen-erteni to "megérteni"
- **THEN** "Save card" is available for verstehen-erteni only
- **WHEN** the learner clicks it
- **THEN** it becomes unavailable again, and no message is shown
- **WHEN** the learner reloads the page
- **THEN** both cards are listed, with the Hungarian translations "megérteni" and "beszélni"

#### Scenario: Leaving discards the changes

- **GIVEN** a signed-in learner on the Cards In Review page with only the vocabulary card verstehen-erteni, translated as "érteni" and without a favourite picture
- **WHEN** the learner changes "Hungarian translation" to "megérteni", follows the link "Learn language" and opens the Cards In Review page again
- **THEN** "Hungarian translation" shows "érteni"

### Requirement: Scrolling past a card

When a card that was in view is scrolled out of view, up or down, the product SHALL act for the learner:
a card that can be approved SHALL be approved as with "Mark as reviewed", with its message; any other
card with changes that are not saved SHALL be saved as with "Save card". An approved card is left as it
is. A card that was never in view SHALL stay as it was.

#### Scenario: A card with a favourite is approved by scrolling on

- **GIVEN** a signed-in learner on the Cards In Review page with ten vocabulary cards, so that only the first, verstehen-erteni, and the second are in view, no card having a favourite picture but the last, sprechen-beszelni
- **WHEN** the learner changes "Hungarian translation" of verstehen-erteni to "megérteni", clicks "Toggle favorite" of its picture, which belongs to its chosen example, and scrolls until the card is out of view
- **THEN** the message "Card marked as reviewed" is shown
- **AND** verstehen-erteni is reviewed and has the Hungarian translation "megérteni"
- **AND** sprechen-beszelni, not yet scrolled into view, still waits in review

#### Scenario: A card that cannot be approved is saved by scrolling on

- **GIVEN** a signed-in learner on the Cards In Review page with ten vocabulary cards without favourite pictures, the first being verstehen-erteni, translated as "érteni"
- **WHEN** the learner changes "Hungarian translation" of verstehen-erteni to "megérteni" and scrolls until the card is out of view
- **THEN** verstehen-erteni has the Hungarian translation "megérteni" and still waits in review
- **AND** no message "Card marked as reviewed" is shown

#### Scenario: Grammar and simple cards are approved by scrolling on

- **GIVEN** a signed-in learner on the Cards In Review page with ten cards, in this order: the grammar card grammar-edit-card for "Der Hund [läuft] schnell.", the simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", and eight vocabulary cards without favourite pictures
- **WHEN** the learner changes nothing and scrolls until the first two cards, having been in view, are out of view
- **THEN** the message "Card marked as reviewed" is shown, and the counter of remaining cards shows 8
- **AND** grammar-edit-card and ckad-pod are reviewed, with their content as it was

#### Scenario: A grammar card without a gap is only saved by scrolling on

- **GIVEN** a signed-in learner on the Cards In Review page with ten cards, the first being the grammar card ohne-luecke for "Ich wohne in Berlin." translated as "Berlinben élek." in Hungarian, without a gap, followed by nine vocabulary cards without favourite pictures
- **WHEN** the learner changes "Hungarian translation" of ohne-luecke to "Berlinben lakom." and scrolls until the card is out of view
- **THEN** ohne-luecke has the Hungarian translation "Berlinben lakom." and still waits in review
- **AND** no message "Card marked as reviewed" is shown

### Requirement: New pictures while reviewing

Pictures made with "Add example image" of a vocabulary card, "Add image" of a sentence card or "Add
image with context" of either (see `card-images`) on this page SHALL be changes like any other: they
SHALL NOT be saved by themselves, but with "Save card", "Mark as reviewed" or by scrolling past the
card. Pictures still being made at that moment are not included and can be saved once they are ready.

#### Scenario: A new picture is approved with the card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the vocabulary card verstehen-erteni waiting in review, whose chosen example "Ich verstehe Deutsch." has no pictures
- **WHEN** the learner opens the Cards In Review page and clicks "Add example image"
- **THEN** one picture is shown once it is ready, "Card updated successfully" is not shown, and verstehen-erteni has no saved picture
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** verstehen-erteni is reviewed and has this picture, marked as favourite

#### Scenario: A new picture is approved with a sentence card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the sentence card guten-abend waiting in review, for "Guten Abend!", without pictures
- **WHEN** the learner opens the Cards In Review page and clicks "Add image"
- **THEN** one picture is shown once it is ready, "Card updated successfully" is not shown, and guten-abend has no saved picture
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** guten-abend is reviewed and has this picture, marked as favourite

#### Scenario: A new picture with context is approved with the card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the vocabulary card verstehen-erteni waiting in review, whose chosen example "Ich verstehe Deutsch." has no pictures
- **WHEN** the learner opens the Cards In Review page, clicks "Add image with context", enters "A student nods while a teacher speaks" and clicks "Generate"
- **THEN** "gpt-5.6-sol" is asked for 1 scene for "A student nods while a teacher speaks"
- **AND** one picture is shown once it is ready, "Card updated successfully" is not shown, and verstehen-erteni has no saved picture
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** verstehen-erteni is reviewed and has this picture, marked as favourite

### Requirement: Deleting a card while reviewing

"Delete card" SHALL ask for confirmation as on the Edit Card page (see `card-editing`). "No" keeps the
card. "Yes" SHALL delete the card for good, remove it from the page and show "Card deleted". The learner
stays on the page, and the other cards SHALL keep their place, their changes and their "Reviewed" marks.

#### Scenario: Deleting the only card

- **GIVEN** a signed-in learner whose only card in review is the vocabulary card to-delete, for the verb "löschen" translated as "törölni", with the chosen example "Bitte löschen Sie die Datei." and a yellow picture
- **WHEN** the learner opens the Cards In Review page
- **THEN** the field "German translation" shows "löschen"
- **WHEN** the learner clicks "Delete card"
- **THEN** the text "Are you sure you want to delete this card?" is shown
- **WHEN** the learner clicks "Yes"
- **THEN** the message "Card deleted" and the heading "No cards in review" are shown, and the card to-delete no longer exists

#### Scenario: Declining keeps the card

- **GIVEN** a signed-in learner on the Cards In Review page with the vocabulary card to-delete, for "löschen"
- **WHEN** the learner clicks "Delete card" and then "No"
- **THEN** the field "German translation" still shows "löschen", and the card still exists

#### Scenario: Other cards are not touched

- **GIVEN** a signed-in learner on the Cards In Review page with three vocabulary cards, in this order: "eins", just approved, "zwei", translated as "kettő", and "drei"
- **WHEN** the learner changes "Hungarian translation" of "zwei" to "két", and deletes "drei"
- **THEN** "eins" is still shown with the mark "Reviewed", and "Hungarian translation" of "zwei" still shows "két"

### Requirement: Failures while reviewing

When approving, saving or deleting a card fails, the app SHALL show its error notification (see
`app-shell`) and no success message. The card SHALL stay on the page as it was, not marked as reviewed
by a failed approval, with the learner's changes, so that they can try again. While a card is being
saved or approved, its "Mark as reviewed" and "Save card" SHALL be unavailable.

#### Scenario: Approving fails

- **GIVEN** a signed-in learner on the Cards In Review page with the vocabulary card organisieren-szervezni, whose chosen example has a favourite picture, who has changed "Hungarian translation" from "szervezni" to "megszervezni"
- **WHEN** the learner clicks "Mark as reviewed" and saving takes a while
- **THEN** "Mark as reviewed" and "Save card" are unavailable
- **WHEN** saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable", and "Card marked as reviewed" is not shown
- **AND** "Hungarian translation" shows "megszervezni", "Mark as reviewed" is available, and organisieren-szervezni still waits in review with "szervezni"

#### Scenario: Deleting fails

- **GIVEN** a signed-in learner on the Cards In Review page with the vocabulary card to-delete, for "löschen"
- **WHEN** the learner clicks "Delete card" and "Yes", and deleting fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable", and "Card deleted" is not shown
- **AND** the field "German translation" still shows "löschen"

### Requirement: Approving on the Edit Card page

For a card of any kind waiting in review, the Edit Card page (see `card-editing`) SHALL also offer "Mark
as reviewed", between "Delete card" and "Update", available by the same rule for its kind. It SHALL save
and approve the card in the same way, show "Card marked as reviewed successfully" and stay on the page,
where the button is then gone. Cards that do not wait in review SHALL NOT offer it there.

#### Scenario: Approving a card from its own page

- **GIVEN** a signed-in learner with the vocabulary card verwalten-kezelni of the source "Goethe A1" waiting in review, for "verwalten" translated as "kezelni", whose chosen example "Er verwaltet das System." has one yellow picture, not a favourite
- **WHEN** the learner opens its Edit Card page
- **THEN** "Mark as reviewed" is shown between "Delete card" and "Update" and is unavailable
- **WHEN** the learner changes "Hungarian translation" to "igazgatni", clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed successfully" is shown
- **AND** the Edit Card page is still shown, with "igazgatni" and "Update" but without "Mark as reviewed"
- **AND** verwalten-kezelni is reviewed and has the Hungarian translation "igazgatni"

#### Scenario: Cards that do not wait in review

- **GIVEN** a signed-in learner with three vocabulary cards whose chosen example has a favourite picture: "Entwurf" a draft, "Hund" ready to study and "Maus" reviewed
- **WHEN** the learner opens the Edit Card page of each
- **THEN** none of them shows a button "Mark as reviewed"

#### Scenario: Approving a sentence card from its own page

- **GIVEN** a signed-in learner with the sentence card guten-abend waiting in review, for "Guten Abend!" translated as "Jó estét!" in Hungarian, with one yellow picture, not a favourite
- **WHEN** the learner opens its Edit Card page
- **THEN** "Mark as reviewed" is shown between "Delete card" and "Update" and is unavailable
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed successfully" is shown, and the button is gone
- **AND** guten-abend is reviewed and its yellow picture is a favourite

#### Scenario: Approving a grammar card from its own page

- **GIVEN** a signed-in learner with the grammar card gehen-perfekt waiting in review, for "Ich bin nach Hause gegangen." translated as "Hazamentem." in Hungarian, without a gap
- **WHEN** the learner opens its Edit Card page
- **THEN** "Mark as reviewed" is unavailable
- **WHEN** the learner selects "gegangen" in the field "German sentence", clicks "Add Gap from Selection" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed successfully" is shown, and the button is gone
- **AND** gehen-perfekt is reviewed and has the German sentence "Ich bin nach Hause [gegangen]."

#### Scenario: Approving a simple card from its own page

- **GIVEN** a signed-in learner with the simple card ckad-pod waiting in review, with the front "What is a Pod?" and the back "The smallest deployable unit."
- **WHEN** the learner opens its Edit Card page
- **THEN** "Mark as reviewed" is available
- **WHEN** the learner changes the field "Topic" to "Pods" and clicks "Mark as reviewed"
- **THEN** the message "Card marked as reviewed successfully" is shown, and the button is gone
- **AND** ckad-pod is reviewed and has the topic "Pods"

#### Scenario: Other kinds of cards that do not wait in review

- **GIVEN** a signed-in learner with three cards ready to study: the sentence card guten-abend with a favourite picture, the grammar card grammar-edit-card for "Der Hund [läuft] schnell." and the simple card ckad-pod with a front and a back
- **WHEN** the learner opens the Edit Card page of each
- **THEN** none of them shows a button "Mark as reviewed"

### Requirement: Reviewing on a phone

On a phone-sized screen the Cards In Review page SHALL fit the screen width without scrolling sideways,
with every card's heading, buttons, fields and pictures reachable by scrolling down.

#### Scenario: Approving on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, with the vocabulary card verstehen-erteni waiting in review, for "verstehen", whose chosen example "Ich verstehe Deutsch." has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page
- **THEN** the page does not scroll sideways, and "Mark as reviewed", "Save card" and "Delete card" are within the screen width
- **WHEN** the learner taps "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown

### Requirement: Who may review cards

Seeing the cards in review and approving a card SHALL each require a signed-in learner allowed to create
decks. Anyone else is refused as forbidden, and the card stays unchanged.

#### Scenario: Reviewing requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the vocabulary card verwalten-kezelni waiting in review, whose chosen example has a favourite picture
- **WHEN** the learner's request asks for the cards in review
- **THEN** the request is refused as forbidden
- **WHEN** a request from the app's own site asks to approve verwalten-kezelni
- **THEN** the request is refused as forbidden, and verwalten-kezelni still waits in review
