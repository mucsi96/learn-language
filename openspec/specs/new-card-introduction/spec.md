# new-card-introduction Specification

## Purpose

The preview of a day's new cards: a source can show the new cards of its study session in a table, front and back side by side, so the learner reads them before studying. Covers when the preview is shown, which cards it lists, what it shows of each card type, and how studying goes on from it.

## Requirements

### Requirement: Preview before studying

When a source is set to "Preview new cards in a table" (see `source-management`) and its session of
the day has new cards to preview, pressing "Start study session" or "Continue study session" SHALL
show the preview in place of the flashcard: the heading "Meet your new cards", the text "Read both
sides before you begin. These are the new cards in today's study queue.", the table of the new cards
and the button "Continue to study".

#### Scenario: Only the session's new cards are previewed before studying

- **GIVEN** a signed-in learner without a Pomodoro, with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary, card limit 50, new-card limit 1) set to "Preview new cards in a table", holding three ready vocabulary cards: intro-new for "lernen" translated as "tanulni" (Hungarian) and "learn" (English), in the new state, due on 1 January 2020; intro-limited for "Excluded new word", in the new state, due on 2 January 2020; and intro-review for "Review word" translated as "ismétlés", in the review state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the heading "Meet your new cards" and the text "Read both sides before you begin. These are the new cards in today's study queue." are shown
- **AND** a table named "Today's new cards (1)" shows, below its column headings, exactly one row, with "lernen" in the first cell and "tanulni" and "learn" in the second
- **AND** "Excluded new word" and "Review word" are not shown
- **AND** no flashcard and no progress bar "Study Pomodoro" is shown
- **WHEN** the learner presses "Continue to study"
- **THEN** the flashcard shows "ismétlés", because cards that are not new come first
- **AND** the table is no longer shown
- **AND** the progress bar "Study Pomodoro" is shown
- **WHEN** the learner reloads the page and presses "Continue study session"
- **THEN** the table "Today's new cards (1)" is shown again, with "lernen"

### Requirement: Studying immediately

When a source is set to "Start studying immediately", starting or continuing its session SHALL go
straight to studying, without the preview, also when the session has new cards.

#### Scenario: Default introduction starts studying directly

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary), whose "New card introduction" was never changed, holding the ready vocabulary card direct-new for "lernen" translated as "tanulni", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanulni"
- **AND** no heading "Meet your new cards" is shown

### Requirement: No preview without new cards

A session that has no new card to preview, or no card at all, SHALL go straight to studying or to
"All caught up!", also when the source is set to "Preview new cards in a table".

#### Scenario: A session with only review cards skips the preview

- **GIVEN** a signed-in learner with the JSON source "Goethe A2" (identifier goethe-a2, card type Vocabulary) set to "Preview new cards in a table", holding only the ready vocabulary card only-review for "lernen" translated as "tanulni", in the review state, due now
- **WHEN** the learner opens the study page of goethe-a2 and presses "Start study session"
- **THEN** the flashcard shows "tanulni"
- **AND** no heading "Meet your new cards" is shown

#### Scenario: A session without cards skips the preview

- **GIVEN** a signed-in learner with the JSON source "Goethe A2" (identifier goethe-a2) set to "Preview new cards in a table", without cards
- **WHEN** the learner opens the study page of goethe-a2 and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** no heading "Meet your new cards" is shown

### Requirement: Cards in the preview

The preview SHALL list exactly the cards of the day's session that are in the new state, still ready
to study and still due before the end of the learner's day, in the order the session has reached.
The session's limits therefore apply to it. In a session studied together it lists the new cards of
both people, without saying whose they are.

#### Scenario: New cards are listed in the session's order

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) set to "Preview new cards in a table", holding three ready simple cards in the new state: eins-egy with the front "egy" due yesterday at 10:00, zwei-ketto with the front "kettő" due yesterday at 08:00, and drei-harom with the front "három" due yesterday at 09:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the table "Today's new cards (3)" lists "kettő", "három" and "egy", in this order

#### Scenario: Drafts and cards due tomorrow are not previewed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) set to "Preview new cards in a table", holding three simple cards in the new state: heute-ma with the front "ma", ready, due now; entwurf-vazlat with the front "vázlat", a draft, due yesterday; and morgen-holnap with the front "holnap", ready, due tomorrow at 10:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the table "Today's new cards (1)" lists only "ma"

#### Scenario: Studying together previews both people's new cards

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, set to "Preview new cards in a table", holding two ready vocabulary cards in the new state: card1 for "erste" translated as "első", due two hours ago, and card2 for "zweite" translated as "második", due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the table "Today's new cards (2)" lists "erste" and "zweite", "erste" first when "Test" starts the session and "zweite" first when "Alice" starts it
- **AND** no turn indicator "Current turn" is shown
- **WHEN** the learner presses "Continue to study"
- **THEN** the flashcard shows the translation of the card listed first, and the turn indicator shows the starter

### Requirement: Preview when continuing

Every time the session is continued the preview SHALL be shown again, with the new cards then left
in it: a card graded meanwhile is no longer new and is not listed, a skipped one still is. When none
is left, continuing goes straight to studying.

#### Scenario: Continuing previews the remaining new cards

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) set to "Preview new cards in a table", holding two ready simple cards in the new state: eins-egy with the front "egy", due two hours ago, and zwei-ketto with the front "kettő", due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, presses "Continue to study", reveals "egy" and presses "Correct", then reloads the page and presses "Continue study session"
- **THEN** the table "Today's new cards (1)" lists only "kettő"
- **WHEN** the learner presses "Continue to study", reveals "kettő" and presses "Correct", then reloads the page and presses "Continue study session"
- **THEN** the flashcard shows "egy"
- **AND** no heading "Meet your new cards" is shown

#### Scenario: A skipped new card is still previewed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) set to "Preview new cards in a table", holding two ready simple cards in the new state: eins-egy with the front "egy", due two hours ago, and zwei-ketto with the front "kettő", due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, presses "Continue to study", reveals "egy" and chooses "Skip Card" in "Card actions", then reloads the page and presses "Continue study session"
- **THEN** the table "Today's new cards (2)" lists "kettő" and "egy", in this order

### Requirement: Leaving the preview

The session of the day SHALL count as started once the preview is shown. Leaving the preview by
reloading, switching sources or visiting another page changes nothing in it; back on the study page
the learner is offered "Continue study session".

#### Scenario: Reloading during the preview

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) set to "Preview new cards in a table", holding the ready simple card eins-egy with the front "egy", in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, sees the table "Today's new cards (1)" and reloads the page
- **THEN** the heading "Welcome back!" and the button "Continue study session" are shown, and no table
- **WHEN** the learner presses "Continue study session"
- **THEN** the table "Today's new cards (1)" is shown again

#### Scenario: Switching sources during the preview

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1, card type Simple), set to "Preview new cards in a table" and holding the ready simple card eins-egy with the front "egy", in the new state, due now, and "Goethe A2" (identifier goethe-a2) without a session of today
- **WHEN** the learner starts a study session of goethe-a1, sees the table "Today's new cards (1)", presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** the button "Start study session" is shown and no table is shown
- **WHEN** the learner switches back to "Goethe A1"
- **THEN** the button "Continue study session" is shown

### Requirement: The setting applies at the next start or continuation

Whether the preview is shown SHALL follow the source's "New card introduction" at the moment the
session is started or continued, so changing it also takes effect for a session already started that
day.

#### Scenario: Changing the setting during the day

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) set to "Start studying immediately", holding the ready simple card eins-egy with the front "egy", in the new state, due now, who has started a study session of goethe-a1 today without grading the card
- **WHEN** the learner sets "New card introduction" of "Goethe A1" to "Preview new cards in a table", opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the table "Today's new cards (1)" is shown
- **WHEN** the learner sets it back to "Start studying immediately", opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "egy" and no table is shown

### Requirement: The preview table

The table SHALL be named "Today's new cards (N)", N being the number of cards listed, with that name
visible above it. It has the columns "German / Front" and "Translation / Back" and one row per card.

#### Scenario: Columns and count

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding two ready vocabulary cards in the new state, due now: "lernen" translated as "tanulni" and "warten" translated as "várni"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** "Today's new cards (2)" is shown above the table
- **AND** the table has the column headings "German / Front" and "Translation / Back" and two rows below them

### Requirement: Vocabulary cards in the preview

For a vocabulary card the first column SHALL show the German word, standing out, and below it the
German sentence of every example, in the card's order, chosen or not. The second column SHALL show
the Hungarian and then the English translation of the word, and below them, example by example, the
Hungarian and then the English sentence. Texts are shown exactly as written. Swiss German, word
type, gender, forms and pictures are not shown.

#### Scenario: A vocabulary card with two examples

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding the ready vocabulary card abfahren-elindulni, in the new state, due now, for the verb "abfahren" with the gender neuter and the forms "fährt ab" and "fuhr ab", translated as "elindulni" (Hungarian), "to leave" (English) and "abfahra" (Swiss German)
- **AND** the card has two examples: "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.", English "We leave at twelve.") and the chosen one with a favourite picture, "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?", English "When does the train leave?")
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the first cell of the card's row shows, in this order, "abfahren", "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?"
- **AND** the second cell shows, in this order, "elindulni", "to leave", "Tizenkét órakor indulunk.", "We leave at twelve.", "Mikor indul a vonat?" and "When does the train leave?"
- **AND** "abfahra", "Ige", "Neuter", "fährt ab", "fuhr ab" and any picture are not shown

### Requirement: Sentence and grammar cards in the preview

For a sentence or grammar card the first column SHALL show the German sentence and the second the
Hungarian and then the English one, exactly as written, for every sentence of the card in its order,
chosen or not. The words to practise in a grammar sentence can be read, in their square brackets.
Pictures, hint and grammar topic are not shown.

#### Scenario: Preview supports every card type

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card types Speech, Grammar and Simple) set to "Preview new cards in a table", holding three ready cards in the new state, due now: the sentence card intro-speech with the German "Guten Tag." translated as "Jó napot." in Hungarian; the grammar card intro-grammar with the German "Ich bin gegangen." translated as "Elmentem." in Hungarian; and the simple card intro-simple with the front "Question" and the back "Answer"; none of the sentences being chosen
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the table "Today's new cards (3)" has a row reading "Guten Tag." and "Jó napot."
- **AND** a row reading "Ich bin gegangen." and "Elmentem."
- **AND** a row reading "Question" and "Answer"

#### Scenario: The words to practise in a grammar sentence can be read

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) set to "Preview new cards in a table", holding the ready grammar card grammar-hint-card, in the new state, due now, with the hint "sein" and the grammar topic "Präsens", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian and "I am tired today." in English
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the first cell of the card's row shows "Heute [bin] ich müde."
- **AND** the second cell shows "Ma fáradt vagyok." and then "I am tired today."
- **AND** "sein" and "Präsens" are not shown

### Requirement: Simple cards in the preview

For a simple card the first column SHALL show its front text and the second its back text, both
formatted as on the flashcard (see "Formatted card text" and "Highlighted code blocks" in
`card-study`). Its category and topic are not shown.

#### Scenario: A formatted simple card

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) set to "Preview new cards in a table", holding the ready simple card ckad-pods-1, in the new state, due now, with the topic "Pods", the category "Workloads", the front "What is a **Pod**?" and a back made of the list items "holds containers" and "shares network" and a fenced code block in the language typescript holding `const podName: string = pod.metadata.name;`
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the first cell of the card's row shows "What is a Pod?" with "Pod" in bold
- **AND** the second cell shows a list with the items "holds containers" and "shares network", and a code block in which "const" is highlighted as a keyword
- **AND** "Pods" and "Workloads" are not shown

### Requirement: Missing parts in the preview

Translations and sentences a card does not have SHALL be left out of its row. A card with nothing to
show on one side is still listed and counted, with that side empty.

#### Scenario: A word without translation or examples

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding only the ready vocabulary card nur-wort for "obwohl", without translations and examples, in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the table "Today's new cards (1)" shows one row with "obwohl" in the first cell and an empty second cell

### Requirement: Nothing is graded from the preview

The preview SHALL offer no way to reveal, grade, skip, flag or edit a card, and the study keys and
the remote control SHALL do nothing while it is shown, except that Enter on a focused button presses
it. Previewing SHALL leave every card's state and schedule unchanged and remember no grading. No
study queue dots and no turn indicator are shown.

#### Scenario: Study keys do nothing during the preview

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding the ready vocabulary card intro-new for "lernen" translated as "tanulni", in the new state, due on 1 January 2020
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", sees the table "Today's new cards (1)" and presses l, then k, then h, then j, then the Green key and the Red key of the remote control
- **THEN** the table is still shown
- **AND** no grading of intro-new is remembered
- **AND** intro-new is still in the new state and due on 1 January 2020
- **AND** no button "Correct", "Incorrect" or "Card actions" and no dot is shown

### Requirement: Going on to study

"Continue to study" SHALL replace the preview with the session's first card, its answer hidden, the
loading placeholder being shown until then. Studying goes on as without a preview. The time spent on
the preview SHALL NOT count as time to reveal.

#### Scenario: Reading time does not count for the first card

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) set to "Preview new cards in a table", holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep, reads the preview for 30 seconds and presses "Continue to study"
- **THEN** the flashcard shows "What is a Pod?" with its answer hidden, and one dot labelled "State: New" is shown
- **WHEN** the learner reveals the card 4 seconds after it was shown and presses "Correct"
- **THEN** the product remembers one grading of ckad-pod taking 4000 milliseconds to reveal the answer

### Requirement: The preview on every screen size

The preview SHALL fit the width of every screen from a phone to a desktop, long texts wrapping
inside their column. A table too high for the screen SHALL scroll inside its own area, named "New
cards preview", which can also be focused and scrolled with the keyboard. The header stays in place
and "Continue to study" SHALL always be reachable.

#### Scenario: Many new cards on a phone and on a desktop

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) set to "Preview new cards in a table", holding 30 ready vocabulary cards in the new state, due yesterday, the last of them for "Donaudampfschifffahrtsgesellschaft" translated as "dunai gőzhajózási társaság"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session", on screens of 390 by 844 and 1280 by 1000 pixels
- **THEN** the table "Today's new cards (30)" is shown and the page is exactly as wide as the screen
- **WHEN** the learner scrolls to the end inside the area "New cards preview", with the pointer or, after focusing it, with the keyboard
- **THEN** "Donaudampfschifffahrtsgesellschaft" and "dunai gőzhajózási társaság" can be read in full
- **AND** the button "Profile menu" is exactly where it was before scrolling
- **AND** the button "Continue to study" can be brought fully into view and pressed
