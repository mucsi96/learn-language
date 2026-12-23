## ADDED Requirements

### Requirement: Keyboard reveal

While the study page shows a card that is not loading and not being graded, pressing `Enter`, `h`
or `l` anywhere on the page SHALL toggle the card between front and back exactly as clicking it
does (including the review timer). Letters SHALL be matched case-insensitively. `Enter` SHALL NOT
toggle the card while focus is on a button, a link or a form field (the focused element handles it
instead); `h` and `l` toggle it also while a button has focus.

#### Scenario: Enter key reveals and unreveals card
- **GIVEN** a LEARNING ready card `keyboard-reveal-test` in goethe-a1 (page 70, word "Tastatur",
  NOUN, FEMININE, translation en "keyboard", hu "billentyűzet", ch "Tastatur", selected example
  "Ich benutze eine Tastatur." / "Billentyűzetet használok." / "I use a keyboard."), due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the flashcard shows the heading "billentyűzet" and the button "Correct" is not visible
- **WHEN** the user presses `Enter`
- **THEN** the flashcard shows the exact text "Tastatur" and the button "Correct" is visible
- **WHEN** the user presses `Enter`
- **THEN** the flashcard shows the heading "billentyűzet" and the button "Correct" is not visible

### Requirement: Keyboard grading

While the card is revealed and not loading or being graded, pressing `j` SHALL grade it Incorrect
(Again, rating 1) and `k` Correct (Good, rating 3), exactly as activating the button does, also
while a button has focus. While the card is not revealed `j` and `k` SHALL do nothing.

#### Scenario: h and l toggle the card and j and k grade answers
- **GIVEN** LEARNING ready ADJECTIVE cards in goethe-a1: `letter-keys-wrong` (page 71, word "rot",
  translation en "red", hu "piros", ch "rot") due four hours ago and `letter-keys-correct` (page 72,
  word "grün", en "green", hu "zöld", ch "grüen") due two hours ago
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "piros"
- **WHEN** the user presses `j`, `k` and `Control+h`
- **THEN** the button "Correct" is not visible and there are no review logs
- **WHEN** the user presses `h`
- **THEN** the button "Correct" is visible
- **WHEN** the user presses `h`
- **THEN** the button "Correct" is not visible
- **WHEN** the user presses `l`
- **THEN** the button "Correct" is visible
- **WHEN** the user presses `l`
- **THEN** the button "Correct" is not visible
- **WHEN** the user presses `h`
- **THEN** the button "Correct" is visible
- **WHEN** the user focuses the button "Correct" and presses `j`
- **THEN** the flashcard shows the heading "zöld"
- **WHEN** the user presses `l`
- **THEN** the button "Correct" is visible
- **WHEN** the user presses `k`
- **THEN** eventually the review logs include `letter-keys-wrong` with rating 1 and
  `letter-keys-correct` with rating 3

### Requirement: Remote color keys

While the card is revealed and not loading or being graded, the remote key `Red` (a key event whose
key is "Red") SHALL grade it Incorrect (Again, rating 1) and the key `Green` Correct (Good, rating
3). Other color keys SHALL do nothing. While the card is not revealed the color keys SHALL do
nothing.

#### Scenario: Green color key grades card as Correct when revealed
- **GIVEN** NEW ready NOUN cards in goethe-a1, due yesterday: `green-key-test-1` (page 71, word
  "Fernbedienung", FEMININE, translation en "remote control", hu "távirányító", ch "Fernbediänig",
  selected example "Wo ist die Fernbedienung?" / "Hol van a távirányító?" / "Where is the remote
  control?") and `green-key-test-2` (page 72, word "Fernseher", MASCULINE, en "television", hu
  "televízió", ch "Fernseh", selected example "Der Fernseher ist an." / "A televízió be van
  kapcsolva." / "The television is on.")
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "távirányító"
- **WHEN** the user presses `Enter`
- **THEN** the button "Correct" is visible
- **WHEN** a `keydown` event with the key "Green" is dispatched on the document
- **THEN** the flashcard shows the heading "televízió" and the button "Correct" is not visible

#### Scenario: all color keys map to correct grades
- **GIVEN** LEARNING ready ADJECTIVE cards in goethe-a1 with stability 0.4, difficulty 5.0, reps 1,
  learning steps 1 and last review two days ago: `color-keys-card-1` (page 73, word "rot",
  translation en "red", hu "piros", ch "rot") due four hours ago and `color-keys-card-3` (page 75,
  word "grün", en "green", hu "zöld", ch "grüen") due two hours ago
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "piros"
- **WHEN** the user clicks the heading "piros"
- **THEN** the button "Incorrect" is visible
- **WHEN** a `keydown` event with the key "Red" is dispatched on the document
- **THEN** the button "Incorrect" is not visible
- **AND** the flashcard shows the heading "zöld"
- **WHEN** the user clicks the heading "zöld"
- **THEN** the button "Incorrect" is visible
- **WHEN** a `keydown` event with the key "Green" is dispatched on the document
- **THEN** eventually the ratings of all review logs, sorted, are `[1, 3]`

#### Scenario: color keys do not grade when card is not revealed
- **GIVEN** a NEW ready card `no-grade-unrevealed` in goethe-a1 (page 77, word "Schutz", NOUN,
  MASCULINE, translation en "protection", hu "védelem", ch "Schutz", selected example "Der Schutz
  ist wichtig." / "A védelem fontos." / "Protection is important."), due yesterday
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "védelem"
- **WHEN** `keydown` events with the keys "Green" and then "Red" are dispatched on the document
- **THEN** the flashcard still shows the heading "védelem" and the button "Correct" is not visible

### Requirement: Ignored key presses

The study shortcuts SHALL ignore a key press when no card is shown (start state, welcome back,
loading, "All caught up!"), while a grade is being saved or a skip is pending, when Ctrl, Alt or
Meta is held, when the key is held down (repeat), during text composition, when another handler
already handled it, or when it is typed into an input, select, text area, text box or editable
content. A handled
shortcut SHALL suppress the key's default action.

#### Scenario: Shortcuts before the session starts
- **GIVEN** a NEW ready card with hu "billentyűzet" in goethe-a1
- **WHEN** the user opens `/sources/goethe-a1/study` and presses `h`, `j` and `k`
- **THEN** the heading "Ready to study?" is still visible and there are no review logs

#### Scenario: Shortcut with a modifier
- **GIVEN** the current card is revealed
- **WHEN** the user presses `Control+k` or `Alt+j`
- **THEN** the card stays revealed and no review log is written

### Requirement: Source selector on the study page

The header of the study page SHALL show, before the profile menu, a button named by the current
source's name, or "Select source" when the source is not in the source list. Activating the button
SHALL open a menu with one menu item per source, in the order of the source list, each a link to
`/sources/{sourceId}/study` whose text is the source's name.

#### Scenario: source selector routing works
- **GIVEN** NEW ready VERB cards due yesterday: `lernen-tanulni` in goethe-a1 (page 15, word
  "lernen", forms "lernt", "lernte", "gelernt", translation en "to learn", hu "tanulni", selected
  example "Ich lerne Deutsch." / "Németül tanulok." / "I learn German.") and `schreiben-irni` in
  goethe-a2 (page 10, word "schreiben", forms "schreibt", "schrieb", "geschrieben", translation en
  "to write", hu "írni", selected example "Ich schreibe einen Brief." / "Levelet írok." / "I am
  writing a letter.")
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the flashcard shows the heading "tanulni"
- **WHEN** the user activates the button "Goethe A1" and the menu item "Goethe A2"
- **THEN** the URL is `/sources/goethe-a2/study`
- **WHEN** the user activates "Start study session"
- **THEN** the flashcard shows the heading "írni" and no heading "tanulni"

#### Scenario: Source missing from the list
- **WHEN** the user opens `/sources/nope/study`
- **THEN** a button named "Select source" is visible
- **WHEN** the user activates it
- **THEN** the menu items "Goethe A1", "Goethe A2", "Goethe B1", "Grammar A1" and "Speech A1" are
  shown in this order

### Requirement: Source selector placeholder

Until both the source list and the due counts have been loaded, the header SHALL show a
placeholder instead of the source selector button. The placeholder SHALL also replace the button
while they are reloaded after starting a session, grading or skipping a card.

#### Scenario: Placeholder while the due counts load
- **GIVEN** the due card count request of the study page has not answered yet
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** no button named "Goethe A1" is visible
- **AND WHEN** the due counts arrive
- **THEN** the button "Goethe A1" is visible

#### Scenario: Placeholder while the source list loads
- **GIVEN** the source list request of the study page has not answered yet
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** no button named "Select source" and no button named "Goethe A1" is visible
- **AND WHEN** the source list arrives
- **THEN** the button "Goethe A1" is visible

### Requirement: Source selector on narrow screens

Below 600px of width, the source selector button and the profile menu SHALL share the header row
with the home link, wrapping when they do not fit, and no part of the study page SHALL scroll
sideways.

#### Scenario: Selector on a phone
- **GIVEN** the cards of "source selector routing works" and a 390x844 viewport
- **WHEN** the user opens `/sources/goethe-a1/study`
- **THEN** the button "Goethe A1" and the button "Profile menu" are in the viewport and the page
  does not scroll sideways
- **WHEN** the user activates the button "Goethe A1" and the menu item "Goethe A2"
- **THEN** the URL is `/sources/goethe-a2/study` and the button "Goethe A2" is visible

### Requirement: Source selector due counts

Each menu item of the study page's source selector SHALL show, after the source's name, one chip
per due count entry of that source in the order the due card count API returns them: its `title`
is the state name ("New", "Learning", "Review" or "Relearning"), its text the count, coloured as
the state. A source without due cards shows no chip.

#### Scenario: source selector dropdown shows stats
- **GIVEN** goethe-a1 has 2 NEW and 3 LEARNING cards and goethe-a2 has 5 NEW and 1 LEARNING card,
  all due yesterday
- **WHEN** the user starts the goethe-a1 study session and the flashcard is visible
- **AND** the user activates the button "Goethe A1"
- **THEN** in the menu item "Goethe A1" the element titled exactly "New" has the text "2" and the
  one titled "Learning" the text "3"
- **AND** in the menu item "Goethe A2" the element titled "New" has the text "5" and the one titled
  "Learning" the text "1"

#### Scenario: Counts follow grading
- **GIVEN** goethe-a1 has 2 NEW cards due yesterday
- **WHEN** the user starts the goethe-a1 study session, reveals the card, activates "Correct" and
  then activates the button "Goethe A1"
- **THEN** in the menu item "Goethe A1" the element titled "New" has the text "1" and the one titled
  "Learning" the text "1"

### Requirement: Switching the study source

Following a source selector link SHALL change the URL without reloading the application and show
the chosen source's study page from its session check: the card placeholder, then its start or
welcome back state. The previous source's card, reveal and queue SHALL NOT be shown for the new
source.

#### Scenario: Switching to a source with a session of today
- **GIVEN** goethe-a2 has a study session created today and goethe-a1 a due card
- **WHEN** the user starts the goethe-a1 study session and chooses "Goethe A2" in the source selector
- **THEN** the heading "Welcome back!" and the button "Continue study session" are visible
