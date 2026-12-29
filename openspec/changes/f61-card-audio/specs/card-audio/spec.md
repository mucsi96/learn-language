## ADDED Requirements

### Requirement: Newly ready cards join today's session

When all cards of a click on the button to generate audio are finished, every card that got its audio
SHALL join the study session its source has on the learner's current day (see `card-study`), if the card is
due before the end of that day and not in the session yet. They have joined once the message about the
result is shown. A source without a session of today SHALL get none, and this is no error.

#### Scenario: A new card joins the session of its source

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) without a learning partner, holding the ready vocabulary card existing-card for "lesen" (Hungarian "olvasni") with all its audio, and the reviewed vocabulary card new-card for "verstehen" (Hungarian "érteni") without audio, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet."), both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only existing-card
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** today's session of goethe-a1 holds exactly two cards, existing-card and then new-card

#### Scenario: No session today

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, no study sessions, and the source "Goethe A1" (identifier goethe-a1) holding only the reviewed vocabulary card verstehen-erteni for "verstehen" (Hungarian "érteni") without audio, due yesterday, with the chosen example "Ich verstehe Deutsch." (Hungarian "Értem a németet.")
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards"
- **THEN** the message "Audio generated successfully for 1 card!" is shown, and no error
- **AND** the product remembers no study session of goethe-a1
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the heading "Ready to study?" is shown

#### Scenario: Studying goes on with the card that joined

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) without a learning partner, holding the ready vocabulary card existing-card for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and the reviewed vocabulary card new-card for "verstehen" (Hungarian "érteni") without examples and audio, in the new state and due yesterday
- **AND** the learner has started a study session of goethe-a1 today, graded "olvasni" Correct and seen "All caught up!"
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **AND** opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "érteni"

#### Scenario: Every card joins the session of its own source

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and three sources, each with one ready vocabulary card with all its audio and one reviewed vocabulary card without examples and audio, all in the new state and due 2 days ago: "Goethe A1" with "lesen" and "verstehen" (Hungarian "érteni"), "Goethe A2" with "laufen" and "sprechen" (Hungarian "beszélni"), and "Goethe B1" with "gehen" and "hören" (Hungarian "hallani")
- **AND** "Goethe A1" and "Goethe A2" each have a study session started today and "Goethe B1" one started yesterday in the learner's time zone, each holding only the ready card of its source
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 3 cards" and all cards are finished
- **THEN** today's session of "Goethe A1" holds "lesen" and then "verstehen", and that of "Goethe A2" holds "laufen" and then "sprechen"
- **AND** the study page of "Goethe B1" shows "Ready to study?"

#### Scenario: Cards already in the session and cards not due today

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) with three ready vocabulary cards without examples: haus-haz for "Haus" (Hungarian "ház") without audio and lesen for "lesen" (Hungarian "olvasni") with all its audio, both in the new state and due yesterday, and hund-kutya for "Hund" (Hungarian "kutya") without audio, in the review state and due in 3 days
- **AND** a study session of goethe-a1 started today, holding haus-haz and then lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the message "Audio generated successfully for 2 cards!" is shown
- **AND** today's session of goethe-a1 still holds exactly haus-haz and then lesen

#### Scenario: A failed card joins only when its audio is made

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, all of ElevenLabs, and the source "Goethe A1" (identifier goethe-a1) with the ready vocabulary card lesen with all its audio and two reviewed vocabulary cards without examples and audio, haus-haz for "Haus" (Hungarian "ház") and hund-kutya for "Hund" (Hungarian "kutya"), all in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards", and ElevenLabs refuses to read "kutya"
- **THEN** the message "Failed to generate audio for 1 card." is shown
- **AND** today's session of goethe-a1 holds exactly lesen and then haus-haz
- **WHEN** the learner clicks "Close" and then "Generate audio for 1 cards", and ElevenLabs reads both texts
- **THEN** today's session of goethe-a1 holds lesen, haus-haz and hund-kutya, in this order

### Requirement: Place of joining cards in the session

Cards joining today's session SHALL come behind all cards already in it, also behind those graded or
skipped before. Among themselves they SHALL have the order of a starting session: the cards that are not
new first, then the new ones, each group earliest due first (see "Order of the session" in `card-study`).

#### Scenario: Joining cards come last, earliest due first

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) without a learning partner, with four vocabulary cards in the new state without examples: the ready cards lesen for "lesen" (Hungarian "olvasni"), due 5 days ago, and laufen for "laufen" (Hungarian "futni"), due 4 days ago, both with all their audio, and the reviewed cards verstehen for "verstehen" (Hungarian "érteni"), due yesterday, and sprechen for "sprechen" (Hungarian "beszélni"), due 2 days ago, both without audio
- **AND** the learner has started a study session of goethe-a1 today and graded "olvasni" Incorrect, so that it moved behind "futni"
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** the order of today's session of goethe-a1 is laufen, lesen, sprechen, verstehen

#### Scenario: Joining cards that are not new come before new ones

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 50) without a learning partner, with three vocabulary cards without examples: the ready card lesen with all its audio, in the new state and due 4 days ago, the reviewed card sprechen for "sprechen" (Hungarian "beszélni") without audio, in the new state and due 3 days ago, and the ready card haus for "Haus" (Hungarian "ház") without audio, in the review state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** the order of today's session of goethe-a1 is lesen, haus, sprechen

### Requirement: Limits for cards joining today's session

Joining cards SHALL be taken earliest due first while the session holds fewer cards than the source's card
limit, counting all its cards, also those already done today. Of these, every card that is not new joins,
and new ones only while the session holds fewer cards still in the new state than the new-card limit. New
cards left out are not replaced by others. The limits are those the source has at that moment. A card left
out SHALL still be ready, and this is no error.

#### Scenario: One place is left in the session

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 50) with 49 ready vocabulary cards, "wort0" to "wort48", with all their audio, in the new state and due 3 days ago, and two reviewed vocabulary cards in the new state without audio: new-card-1 for "verstehen" (Hungarian "érteni"), due 2 days ago, and new-card-2 for "sprechen" (Hungarian "beszélni"), due yesterday
- **AND** a study session of goethe-a1 started today, holding the 49 ready cards
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 2 cards"
- **THEN** the message "Audio generated successfully for 2 cards!" is shown, and no error
- **AND** today's session of goethe-a1 holds exactly 50 cards, the last one being new-card-1
- **AND** new-card-2 is ready and not in the session

#### Scenario: Cards already done today keep their places

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 1, new-card limit 50) with the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio, in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and due yesterday, and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, in the new state and due yesterday
- **AND** the learner has started a study session of goethe-a1 today and graded "olvasni" Correct, so that no card is left to study
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** verstehen is ready, and today's session of goethe-a1 still holds only lesen

#### Scenario: Only cards still new count for the new-card limit

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 2) with four vocabulary cards in the new state without examples: the ready cards lesen for "lesen" (Hungarian "olvasni"), due 5 days ago, and laufen for "laufen" (Hungarian "futni"), due 4 days ago, both with all their audio, and the reviewed cards sprechen for "sprechen" (Hungarian "beszélni"), due 2 days ago, and verstehen for "verstehen" (Hungarian "érteni"), due yesterday, both without audio
- **AND** the learner has started a study session of goethe-a1 today and graded "olvasni" Correct once, so that lesen is in the learning state
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and both cards are finished
- **THEN** today's session of goethe-a1 holds exactly three cards, laufen, lesen and sprechen
- **AND** verstehen is ready and not in the session

#### Scenario: The card limit is applied before the new-card limit

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 3, new-card limit 1) with four vocabulary cards without examples: the ready card lesen with all its audio, in the review state and due 4 days ago; the reviewed cards sprechen for "sprechen" (Hungarian "beszélni"), due 3 days ago, and verstehen for "verstehen" (Hungarian "érteni"), due 2 days ago, both in the new state and without audio; and the ready card haus for "Haus" (Hungarian "ház") without audio, in the review state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 3 cards" and all cards are finished
- **THEN** today's session of goethe-a1 holds exactly lesen and then sprechen

#### Scenario: A limit raised since the session started

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 1, new-card limit 50) with the ready vocabulary card lesen with all its audio and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner sets the "Card Limit" of goethe-a1 to 2, opens the Cards In Review page, clicks "Generate audio for 1 cards" and the card is finished
- **THEN** today's session of goethe-a1 holds exactly lesen and then verstehen

### Requirement: Ready cards that miss today's session

When cards cannot be added to today's session because of a failure, they SHALL keep their audio and stay
ready, the messages about the result SHALL be the same as otherwise, and no error SHALL be shown. When the
learner leaves or reloads the page before all cards are finished, the cards already completed SHALL be
ready but SHALL NOT join. Both can still be part of the source's next session.

#### Scenario: Adding to the session fails

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1) with the ready vocabulary card lesen with all its audio and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page and clicks "Generate audio for 1 cards", and adding the card to the session fails with the reason "Service unavailable"
- **THEN** the message "Audio generated successfully for 1 card!" is shown
- **AND** neither a message beginning with "Failed to generate audio" nor a notification beginning with "An error occurred." is shown
- **AND** verstehen is ready with audio for "verstehen" and "érteni", and today's session of goethe-a1 still holds only lesen

#### Scenario: Reloading before all cards are finished

- **GIVEN** a signed-in learner with the enabled male German voice Test Voice DE of the model Eleven v3, and the source "Goethe A1" (identifier goethe-a1) with three vocabulary cards in the new state without translations and examples: the ready card lesen with its audio, due 3 days ago, and the reviewed cards haus for "Haus", due 2 days ago, and hund for "Hund", due yesterday, both without audio, the reading of "Hund" taking a while
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 2 cards" and reloads the page once "Haus" is completed and before "Hund" is read
- **THEN** haus is ready, and today's session of goethe-a1 still holds only lesen

## MODIFIED Requirements

### Requirement: When the cards missing audio are counted

The cards that miss audio SHALL be counted when the Cards In Review page is opened, again each time
approving or deleting a card leaves no listed card to approve, and when making audio has ended. Approving a
card while others remain SHALL NOT change the button. Until they are first counted, and when counting
fails, the button SHALL NOT be shown; a failure SHALL show the app's error notification (see `app-shell`)
and SHALL NOT affect the rest of the page.

#### Scenario: A card just approved is counted when the page is opened again

- **GIVEN** a signed-in learner with two vocabulary cards waiting in review, both without audio: hoeren-hallani for "hören" (Hungarian "hallani"), whose chosen example "Ich höre Musik." has a favourite picture, and sehen-latni for "sehen" (Hungarian "látni") without examples
- **WHEN** the learner opens the Cards In Review page, clicks "Mark as reviewed" of hoeren-hallani and, once "Card marked as reviewed" is shown, reloads the page
- **THEN** the button "Generate audio for 1 cards" is shown, and "sehen" is the only card listed

#### Scenario: Counting fails

- **GIVEN** a signed-in learner with the vocabulary card "sehen" waiting in review and the reviewed vocabulary card "hören" without audio
- **WHEN** the learner opens the Cards In Review page and finding the cards that miss audio fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the field "German translation" shows "sehen" and no button to generate audio is shown

#### Scenario: The button appears once the only card is reviewed

- **GIVEN** a signed-in learner whose only card is the vocabulary card review-then-audio for "hören" (Hungarian "hallani"), waiting in review and without audio, whose chosen example "Ich höre Musik." (Hungarian "Zenét hallgatok.") has one yellow picture, not a favourite
- **WHEN** the learner opens the Cards In Review page
- **THEN** no button to generate audio is shown
- **WHEN** the learner clicks "Toggle favorite" and then "Mark as reviewed"
- **THEN** the message "Card marked as reviewed" is shown
- **AND** the button "Generate audio for 1 cards" is shown without reloading the page

#### Scenario: The button appears after the last of several cards

- **GIVEN** a signed-in learner with two vocabulary cards waiting in review, both without audio and each with a favourite picture of its chosen example: hoeren-hallani for "hören" (Hungarian "hallani") and sehen-latni for "sehen" (Hungarian "látni")
- **WHEN** the learner opens the Cards In Review page and clicks "Mark as reviewed" of hoeren-hallani
- **THEN** the message "Card marked as reviewed" is shown, the counter shows 1 and no button to generate audio is shown
- **WHEN** the learner clicks "Mark as reviewed" of sehen-latni
- **THEN** the button "Generate audio for 2 cards" is shown, and no counter

#### Scenario: Deleting the last card left to approve

- **GIVEN** a signed-in learner on the Cards In Review page with two vocabulary cards without audio, "hören" (Hungarian "hallani"), just approved, and "sehen" (Hungarian "látni"), waiting in review
- **THEN** no button to generate audio is shown
- **WHEN** the learner deletes "sehen"
- **THEN** the button "Generate audio for 1 cards" is shown

### Requirement: Who may have audio made for cards

Seeing which cards miss audio, having it made and added to a card, and having cards join today's session
(see "Newly ready cards join today's session") SHALL each require a signed-in learner allowed to create
decks. Anyone else is refused as forbidden: no provider is asked, and the card and the session stay
unchanged.

#### Scenario: Generating audio requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, the enabled male German voice Test Voice DE of the model Eleven v3, no remembered AI calls, and the reviewed vocabulary card haus for "Haus" without audio
- **WHEN** the learner's requests ask for the cards that miss audio and, from the app's own site, to have audio made for haus
- **THEN** each request is refused as forbidden
- **AND** haus is still reviewed and has no audio, and the product remembers no AI call

#### Scenario: Joining a session requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the source "Goethe A1" (identifier goethe-a1) with the ready vocabulary cards lesen and verstehen, both with all their audio, in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner's request, from the app's own site, asks to have verstehen join today's session
- **THEN** the request is refused as forbidden
- **AND** today's session of goethe-a1 still holds only lesen
