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

The page SHALL list the vocabulary cards of all sources that wait in review, the earliest due first,
and no draft, reviewed, ready or known card. It does not list sentence, grammar and simple cards (a
later item adds them).

#### Scenario: Cards in review are listed with their edit forms

- **GIVEN** a signed-in learner with three vocabulary cards: verstehen-erteni of the source "Goethe A1" from page 15, waiting in review and due 2 days ago, for the verb "verstehen" with the translations "érteni", "to understand" and "verstoh" and the chosen example "Ich verstehe Deutsch." with a yellow picture; sprechen-beszelni of the source "Goethe B1" from page 22, waiting in review and due yesterday, for the verb "sprechen" with the translations "beszélni" and "to speak" and no examples; and lernen-tanulni of the source "Goethe A2" from page 10, ready to study, for the verb "lernen"
- **WHEN** the learner opens the Cards In Review page
- **THEN** exactly two fields "German translation" are shown, the first with "verstehen" and the second with "sprechen"

#### Scenario: Only cards waiting in review

- **GIVEN** a signed-in learner with the source "Goethe A1" holding five vocabulary cards: "Entwurf" a draft, "Hund" ready to study, "Katze" waiting in review, "Maus" reviewed and "Vogel" marked as known
- **WHEN** the learner opens the Cards In Review page
- **THEN** exactly one field "German translation" is shown, with "Katze"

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

### Requirement: A card on the page

Each card SHALL be headed by its German word and the Hungarian name of its word type ("Ige" for a verb,
"-" without one), as last saved, followed by the buttons "Mark as reviewed", "Save card" and "Delete
card". Below, it SHALL offer the same fields, choices and pictures as the vocabulary card's Edit Card
page (see `card-editing` and `card-images`), working the same way unless this capability says otherwise.

#### Scenario: Heading, buttons and form of a card

- **GIVEN** a signed-in learner with the vocabulary card verstehen-erteni waiting in review, for the verb "verstehen" with the forms "versteht", "verstand" and "verstanden", the translations "érteni", "to understand" and "verstoh", and the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.") with a yellow picture made by "GPT Image 2.6 Flare"
- **WHEN** the learner opens the Cards In Review page
- **THEN** the card is headed "verstehen" and "Ige", with the buttons "Mark as reviewed", "Save card" and "Delete card"
- **AND** the "Word type" choice shows "Ige", "Hungarian translation" shows "érteni", and the three "Form" fields show "versteht", "verstand" and "verstanden"
- **AND** the radio button of the example is selected, "Example in German" shows "Ich verstehe Deutsch." and "Example in Hungarian" shows "Értem a németet."
- **AND** the yellow picture is shown with "GPT Image 2.6 Flare" and the button "Toggle favorite", which is off, and the example has the button "Add example image"

### Requirement: When a card can be approved

"Mark as reviewed" SHALL be available only while the chosen example, as shown on the page, has at least
one picture marked as favourite. It SHALL follow the learner's changes at once, before they are saved.
Nothing else is required of the card.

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

### Requirement: New pictures while reviewing

Pictures made with "Add example image" on this page SHALL be changes like any other: they SHALL NOT be
saved by themselves, but with "Save card", "Mark as reviewed" or by scrolling past the card. Pictures
still being made at that moment are not included and can be saved once they are ready.

#### Scenario: A new picture is approved with the card

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Image Description, and the vocabulary card verstehen-erteni waiting in review, whose chosen example "Ich verstehe Deutsch." has no pictures
- **WHEN** the learner opens the Cards In Review page and clicks "Add example image"
- **THEN** one picture is shown once it is ready, "Card updated successfully" is not shown, and verstehen-erteni has no saved picture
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

For a vocabulary card waiting in review, the Edit Card page (see `card-editing`) SHALL also offer "Mark
as reviewed", between "Delete card" and "Update", available by the same rule. It SHALL save and approve
the card in the same way, show "Card marked as reviewed successfully" and stay on the page, where the
button is then gone. Other cards SHALL NOT offer it there.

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
