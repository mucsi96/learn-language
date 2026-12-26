## ADDED Requirements

### Requirement: Source switcher on the study page

The study page of a source SHALL show in the header, next to the elements every page's header has,
a button whose name and text is the name of the source being studied. It SHALL be shown whatever
the page shows below it: before a session is started or continued, while a card is shown and when
everything is caught up.

#### Scenario: The switcher names the studied source before the session starts

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary and holding no card
- **WHEN** the learner opens the study page of goethe-a2
- **THEN** the header shows a button named "Goethe A2"
- **AND** the heading "Ready to study?" is shown
- **AND** no button named "Goethe A1" is shown

#### Scenario: The switcher stays while a card is studied and after the last card

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card lernen-tanulni in the new state, due yesterday, for the verb "lernen" translated as "tanulni"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "tanulni"
- **AND** the header shows a button named "Goethe A1"
- **WHEN** the learner reveals the card and presses "Correct" until "All caught up!" is shown
- **THEN** the header still shows a button named "Goethe A1"

### Requirement: Source switcher while loading or for an unknown source

While the learner's sources or their due counts are still being found out, the study page SHALL
show a placeholder of similar size in the switcher's place and no switcher button. When the
address names no source of the learner, the button SHALL read "Select source".

#### Scenario: A placeholder stands in while the sources are found out

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) and the product answering slowly
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** a placeholder is shown in the header until the button named "Goethe A1" appears
- **AND** no button named "Goethe A1" is shown meanwhile

#### Scenario: An unknown source reads Select source

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) and no source with the identifier goethe-z9
- **WHEN** the learner opens the study page of goethe-z9 by its address
- **THEN** the header shows a button named "Select source"

### Requirement: Source switcher on a phone

On a phone-sized screen the source switcher SHALL stay in the header, fully visible, alongside the
"Learn language" link and the "Profile menu" button.

#### Scenario: The switcher fits a phone-sized screen

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary)
- **WHEN** the learner opens the study page of goethe-a1 on a screen 390 pixels wide and 844 pixels high
- **THEN** the button named "Goethe A1" is fully inside the visible screen
- **AND** the link "Learn language" and the button "Profile menu" are still shown

### Requirement: Sources in the switcher

Pressing the source switcher SHALL open a menu with one entry per source of the learner, including
the source being studied, named after the source and in ascending order of the sources' identifiers
(the order of the Sources page and the home page). The menu SHALL close when the learner presses
Escape or clicks outside it, without changing the page.

#### Scenario: Every source is listed in identifier order

- **GIVEN** a signed-in learner with the JSON sources "Zahlen und Farben" (identifier zahlen-und-farben), "Alltag Deutsch" (identifier alltag-deutsch) and "Beruf" (identifier beruf), all card type Vocabulary, added in that order, none holding any card
- **WHEN** the learner opens the study page of beruf and presses the button "Beruf"
- **THEN** the menu shows, from top to bottom, the entries "Alltag Deutsch", "Beruf", "Zahlen und Farben"
- **AND** none of the entries shows a count

#### Scenario: Escape closes the menu without leaving the page

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary
- **WHEN** the learner opens the study page of goethe-a1, presses the button "Goethe A1" and then presses Escape
- **THEN** no menu entry "Goethe A2" is shown
- **AND** the page is still the study page of goethe-a1 with the heading "Ready to study?"

### Requirement: Due counts in the switcher

Next to each source's name, the switcher's menu entry SHALL show that source's due counts exactly as
its home page tile shows them (same counted cards, colours, state labels and order). A state or
source with nothing counted shows no count. The counts SHALL follow the learner's grading.

#### Scenario: The menu shows each source's due counts

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary, and no study session of today
- **AND** goethe-a1 holds two ready vocabulary cards in the new state and three in the learning state, all due yesterday
- **AND** goethe-a2 holds five ready vocabulary cards in the new state and one in the learning state, all due yesterday
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session" and a flashcard is shown
- **AND** the learner presses the button "Goethe A1"
- **THEN** the menu entry "Goethe A1" shows a count of 2 labelled "New" and a count of 3 labelled "Learning"
- **AND** the menu entry "Goethe A2" shows a count of 5 labelled "New" and a count of 1 labelled "Learning"

#### Scenario: Only counted cards appear in the menu

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary, and no study session of today
- **AND** goethe-a2 holds one ready vocabulary card in the review state due yesterday, one ready vocabulary card in the new state due tomorrow, one draft vocabulary card in the new state due yesterday and one vocabulary card in the new state due yesterday that is still waiting in review
- **WHEN** the learner opens the study page of goethe-a1 and presses the button "Goethe A1"
- **THEN** the menu entry "Goethe A2" shows a count of 1 labelled "Review"
- **AND** the menu entry "Goethe A2" shows no count labelled "New"

#### Scenario: The menu counts follow grading

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready vocabulary cards in the new state, due yesterday: bleiben-maradni for the verb "bleiben" translated as "maradni", due two hours ago, and warten-varni for the verb "warten" translated as "várni", due one hour ago, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", reveals "maradni" and presses "Correct"
- **AND** the flashcard shows the heading "várni" and the learner presses the button "Goethe A1"
- **THEN** the menu entry "Goethe A1" shows a count of 1 labelled "New" and a count of 1 labelled "Learning"

### Requirement: Switching to another source

Choosing a source in the switcher's menu SHALL open that source's study page at its own address,
exactly as opening that address directly would: the button then names the chosen source, the page
offers "Start study session", or "Continue study session" when that source already has a study
session of the learner's current day (see "Welcome back"), and no card of the previous source is
shown. Choosing the source being studied keeps the learner on its study page.

#### Scenario: Choosing another source opens its study page

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary
- **AND** goethe-a1 holds the ready vocabulary card lernen-tanulni from page 15 in the new state, due now, for the verb "lernen" with the forms "lernt", "lernte" and "gelernt", translated as "tanulni" (Hungarian) and "to learn" (English), with the chosen example "Ich lerne Deutsch." (Hungarian "Németül tanulok.")
- **AND** goethe-a2 holds the ready vocabulary card schreiben-irni from page 10 in the new state, due now, for the verb "schreiben" with the forms "schreibt", "schrieb" and "geschrieben", translated as "írni" (Hungarian) and "to write" (English), with the chosen example "Ich schreibe einen Brief." (Hungarian "Levelet írok.")
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "tanulni"
- **WHEN** the learner presses the button "Goethe A1" and chooses the menu entry "Goethe A2"
- **THEN** the page's address is the study page address of goethe-a2
- **WHEN** the learner presses "Start study session"
- **THEN** the flashcard shows the heading "írni"
- **AND** no heading "tanulni" is shown

#### Scenario: Switching shows the chosen source's start screen and name

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary, goethe-a1 holding the ready vocabulary card lernen-tanulni translated as "tanulni" in the new state, due now, and goethe-a2 having no study session of today
- **WHEN** the learner starts a study session of goethe-a1, sees "tanulni", presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown
- **AND** no flashcard is shown
- **AND** the header shows a button named "Goethe A2" and no button named "Goethe A1"

### Requirement: Leaving a session by switching

Switching away from a source SHALL NOT end, change or grade anything in that source's session;
returning to it later the same day continues where the learner left off.

#### Scenario: Switching back continues the left session

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary, goethe-a1 holding the ready vocabulary card lernen-tanulni translated as "tanulni" in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, sees "tanulni" without grading it, switches to "Goethe A2" and then, from the switcher, back to "Goethe A1"
- **THEN** the heading "Welcome back!" and the button "Continue study session" are shown
- **WHEN** the learner presses "Continue study session"
- **THEN** the flashcard shows the heading "tanulni"
- **AND** the product remembers no grading of lernen-tanulni
