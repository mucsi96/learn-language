# study-dashboard Specification

## Purpose

The home page as a study overview: the welcome, one tile per source in identifier order, the number of cards due by the end of the learner's day in each learning state (only ready cards, at most what the day's session holds, or the session's own cards once it has started), opening a source's study page from its tile, and who may see the overview.

## Requirements

### Requirement: Home page welcome

The home page SHALL show the main heading "Welcome to Learn Language" and, below it, the text
"Select a source to start learning:", followed by one tile per source (see "Source tiles"). When
the learner has no source, the heading and the text are shown and no tile.

#### Scenario: Displays welcome message

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the home page
- **THEN** the heading "Welcome to Learn Language" is shown
- **AND** the text "Select a source to start learning:" is shown

#### Scenario: No sources shows only the welcome

- **GIVEN** a signed-in learner without any source
- **WHEN** the learner opens the home page
- **THEN** the heading "Welcome to Learn Language" and the text "Select a source to start learning:" are shown
- **AND** no source tile is shown

### Requirement: Loading the overview

While the home page is finding out the sources and their due counts, it SHALL show a loading
indicator named "Loading study overview" in place of the welcome and the tiles. If finding them out
fails, the failure SHALL be reported as every failed request is. The counts SHALL be found out
afresh every time the learner opens the home page, so they reflect the gradings made since.

#### Scenario: A loading indicator is shown while the overview loads

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1) and the product answering slowly
- **WHEN** the learner opens the home page
- **THEN** a loading indicator named "Loading study overview" is shown until the heading "Welcome to Learn Language" appears
- **AND** no source tile is shown meanwhile

#### Scenario: Counts are current when returning home after studying

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state, due yesterday, with the fronts "maradni" and "várni", at a time of day at least 10 minutes before the learner's midnight
- **AND** the learner has opened the home page, which shows a count of 2 labelled "New" on the "Goethe A1" tile
- **WHEN** the learner opens the study page of goethe-a1, starts a study session, grades "maradni" Correct twice, once each time it is shown, and then follows the "Learn language" link in the header
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"

### Requirement: Source tiles

The home page SHALL show every source of the learner as its own tile, in ascending order of the
sources' identifiers (the order of the Sources page), within each section when sources are grouped
(see "Source tiles by group"). Each tile is named after the source and is headed by the source's
name, with the source's due counts (see "Due counts per learning state") next to the name. A source
with nothing due SHALL still be shown.

#### Scenario: Displays source list

- **GIVEN** a signed-in learner with the sources "Goethe A1" (identifier goethe-a1), "Goethe A2" (identifier goethe-a2) and "Goethe B1" (identifier goethe-b1), none holding any card
- **WHEN** the learner opens the home page
- **THEN** the headings "Goethe A1", "Goethe A2" and "Goethe B1" are shown, each on its own tile
- **AND** from top to bottom in the order "Goethe A1", "Goethe A2", "Goethe B1"

#### Scenario: Tiles follow the order of the source identifiers

- **GIVEN** a signed-in learner with the sources "Zahlen und Farben" (identifier zahlen-und-farben), "Alltag Deutsch" (identifier alltag-deutsch) and "Beruf" (identifier beruf), added in that order
- **WHEN** the learner opens the home page
- **THEN** the tiles are, in reading order, "Alltag Deutsch", "Beruf", "Zahlen und Farben"

### Requirement: Due counts per learning state

Each tile SHALL show, for each learning state that has at least one counted card (see "Which cards
are counted"), the number of counted cards in that state, as a coloured count labelled with the
state's name: "New" in blue, "Learning" in green, "Review" in amber and "Relearning" in red, in that
order. A state with no counted card SHALL NOT be shown, and a source with no counted card shows no
count at all.

#### Scenario: Due cards count by state

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding six ready simple cards: two in the new state due yesterday, two in the review state due yesterday, one in the learning state due tomorrow and one in the relearning state due tomorrow
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New"
- **AND** a count of 2 labelled "Review"
- **AND** no count labelled "Learning"
- **AND** no count labelled "Relearning"

#### Scenario: Counts appear in the order of the learning states

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding four ready simple cards due yesterday, one in each of the relearning, review, learning and new states, due in that order
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows, from left to right, a count of 1 labelled "New" in blue, 1 labelled "Learning" in green, 1 labelled "Review" in amber and 1 labelled "Relearning" in red

### Requirement: Which cards are counted

A source's counts SHALL include only its cards that are ready to study (not drafts and not cards
still waiting in review) and that are due before the end of the learner's current day in their time
zone, including cards due later today; cards due tomorrow or later are not counted. Each card is
counted under its current learning state.

#### Scenario: Cards due later today are counted regardless of time of day

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards: one in the new state due today at 23:59 in the learner's time zone, and one in the review state due tomorrow at 00:01 in the learner's time zone
- **WHEN** the learner opens the home page at any time of the day
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"
- **AND** no count labelled "Review"

#### Scenario: In review cards not on home page

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two simple cards in the new state, due yesterday: one still waiting in review (not ready to study) and one ready to study
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"

#### Scenario: Drafts are not counted

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding three simple cards in the new state, due yesterday: two drafts and one ready to study
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"

### Requirement: Counts before the day's session starts

While a source has no study session of the learner's current day, its counts SHALL cover at most
the cards a day's session of that source holds: the source's counted cards taken earliest due first
up to the source's card limit, and of those at most the source's new-card limit of cards in the new
state, again earliest due first. A limit the source does not have SHALL leave no card out (see "Sessions of
a source without limits" in `ebook-dictionary`).

#### Scenario: Due cards limited to max 50

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding 60 ready simple cards in the new state, due yesterday, no study session of today
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 50 labelled "New"

#### Scenario: Due cards limited to max 50 mixed states

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50), no study session of today, holding 70 ready simple cards due yesterday, each due one second after the one before, in this order: 20 in the new state, 15 in the learning state, 10 in the review state and 25 in the relearning state
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 20 labelled "New"
- **AND** a count of 15 labelled "Learning"
- **AND** a count of 10 labelled "Review"
- **AND** a count of 5 labelled "Relearning"

#### Scenario: The new-card limit caps the new cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 10), no study session of today, holding 30 ready simple cards in the new state due two days ago and 5 ready simple cards in the review state due yesterday
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 10 labelled "New"
- **AND** a count of 5 labelled "Review"

#### Scenario: The card limit takes the earliest due cards first

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50), no study session of today, holding 45 ready simple cards in the review state due two days ago and 10 ready simple cards in the new state due yesterday
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 45 labelled "Review"
- **AND** a count of 5 labelled "New"

#### Scenario: Every due card of a source without limits is counted

- **GIVEN** a signed-in learner with the source "Level Book" (identifier level-book) added by an e-book lookup, without limits, no study session of today, holding 60 ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the home page
- **THEN** the "Level Book" tile shows a count of 60 labelled "New"

### Requirement: Counts once the day's session has started

Once a source has a study session of the learner's current day, its counts SHALL cover that
session's own cards that are still ready to study and still due before the end of the learner's
current day, each under its current learning state. Cards that joined the session after it started
(see "Newly ready cards join today's session" in `card-audio`) are counted; other cards made ready
since are not. A session of one source SHALL NOT change the counts of another.

#### Scenario: Due card counts are independent per source when study session exists

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Simple
- **AND** goethe-a1 holds three ready simple cards in the new state, due yesterday, all three in a study session of goethe-a1 started today
- **AND** goethe-a2 holds two ready simple cards in the new state and one in the review state, all due yesterday, and has no study session of today
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 3 labelled "New"
- **AND** the "Goethe A2" tile shows a count of 2 labelled "New" and a count of 1 labelled "Review"

#### Scenario: A graded session card is counted under its new state

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state, due yesterday, with the fronts "maradni" and "várni", at a time of day at least 10 minutes before the learner's midnight
- **AND** the learner has started a study session of goethe-a1 today and graded "maradni" Correct once
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New" and a count of 1 labelled "Learning"

#### Scenario: A card made ready after the session started is not counted

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni in the new state, due yesterday, and the draft simple card warten-varni, due yesterday
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** warten-varni is made ready to study and the learner opens the home page
- **THEN** the "Goethe A1" tile shows a count of 1 labelled "New"

#### Scenario: A session of an earlier day does not count

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state, due two days ago
- **AND** the learner started a study session of goethe-a1 yesterday in their time zone holding only one of them
- **WHEN** the learner opens the home page today
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New"

#### Scenario: A card that joined the session is counted

- **GIVEN** a signed-in learner with enabled male voices for German and Hungarian, and the source "Goethe A1" (identifier goethe-a1, card limit 50, new-card limit 50) with the ready vocabulary card lesen for "lesen" (Hungarian "olvasni") with all its audio and the reviewed vocabulary card verstehen for "verstehen" (Hungarian "érteni") without examples and audio, both in the new state and due yesterday
- **AND** a study session of goethe-a1 started today, holding only lesen
- **WHEN** the learner opens the Cards In Review page, clicks "Generate audio for 1 cards", clicks "Close" once the card is finished and follows the link "Learn language"
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New"

### Requirement: Opening study from a tile

A tile of a source with at least one counted card SHALL be a link that opens that source's study
page. A tile of a source with nothing counted SHALL be shown dimmed, SHALL NOT open anything when
clicked and SHALL NOT be reachable with the keyboard as a link.

#### Scenario: A source with due cards opens its study page

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding one ready simple card in the new state, due yesterday, and no study session of today
- **WHEN** the learner opens the home page and clicks the "Goethe A1" tile
- **THEN** the study page of goethe-a1 is shown with the heading "Ready to study?" and the button "Start study session"

#### Scenario: A source with nothing due cannot be opened

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) holding one ready simple card in the new state, due yesterday, and "Goethe B1" (identifier goethe-b1) holding only a ready simple card in the review state, due in 5 days
- **WHEN** the learner opens the home page
- **THEN** the "Goethe B1" tile is shown dimmed, with no count, and is not an enabled link
- **AND** the "Goethe A1" tile is an enabled link
- **WHEN** the learner clicks the "Goethe B1" tile
- **THEN** the home page is still shown

### Requirement: Who may see the overview

Seeing the sources and their due counts SHALL require a signed-in learner allowed to read their
decks; anyone else is refused as forbidden.

#### Scenario: Due counts require permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "Goethe A1" (identifier goethe-a1) holding one ready simple card due yesterday
- **WHEN** the learner's request asks for the due counts of the sources
- **THEN** the request is refused as forbidden

### Requirement: Source tiles by group

When at least one source belongs to a group (see `source-groups`), the home page SHALL show the tiles
in one section per group that has a source, headed by the group's name and named "<group name>
sources", in the order of the Source Groups page. Sources without a group SHALL follow in a last
section headed "Ungrouped" and named "Ungrouped sources", left out when there are none. Every source
SHALL appear exactly once, also when nothing is due. Groups without sources SHALL NOT be shown.

#### Scenario: Groups sources into a section per source group

- **GIVEN** a signed-in learner with the source group "Goethe" and the sources "Goethe A1" and "Goethe A2", both in "Goethe", and "Goethe B1" without a group, none holding any card
- **WHEN** the learner opens the home page
- **THEN** the heading "Goethe" is shown
- **AND** the section "Goethe sources" shows the tiles "Goethe A1" and "Goethe A2", in that order, and not "Goethe B1"

#### Scenario: Shows ungrouped sources in a section below the groups

- **GIVEN** a signed-in learner with the source group "Goethe" and the sources "Goethe A1" in "Goethe" and "Goethe A2" and "Goethe B1" without a group
- **WHEN** the learner opens the home page
- **THEN** the heading "Ungrouped" is shown below the section "Goethe sources"
- **AND** the section "Ungrouped sources" shows the tiles "Goethe A2" and "Goethe B1" and not "Goethe A1"

#### Scenario: Group sections are in alphabetical order and Ungrouped is last

- **GIVEN** a signed-in learner who added the source groups "Zertifikat", "Menschen", "deutsch aktuell" and "Leer", in that order, with the sources "Alltag" in "Zertifikat", "Beruf" in "Menschen", "Chor" in "deutsch aktuell" and "Dialoge" without a group
- **WHEN** the learner opens the home page
- **THEN** the section headings are, from top to bottom, "deutsch aktuell", "Menschen", "Zertifikat" and "Ungrouped"
- **AND** no heading "Leer" is shown

#### Scenario: No Ungrouped section when every source is grouped

- **GIVEN** a signed-in learner with the source group "Goethe" and the only source "Goethe A1" in it
- **WHEN** the learner opens the home page
- **THEN** the section "Goethe sources" shows the tile "Goethe A1"
- **AND** no heading "Ungrouped" is shown

#### Scenario: A grouped source is studied from its tile

- **GIVEN** a signed-in learner with the source group "Goethe" and the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) in it, holding one ready simple card in the new state, due yesterday, and no study session of today
- **WHEN** the learner opens the home page
- **THEN** the "Goethe A1" tile in the section "Goethe sources" shows a count of 1 labelled "New"
- **WHEN** the learner clicks the tile
- **THEN** the study page of goethe-a1 is shown with the heading "Ready to study?"

#### Scenario: Grouped tiles on a phone-sized screen

- **GIVEN** a signed-in learner with the source group "Goethe-Zertifikat Prüfungsvorbereitung und Wortschatz" and the sources "Goethe A1" in it and "Goethe B1" without a group
- **WHEN** the learner opens the home page on a screen of 390 by 844 pixels
- **THEN** the page does not scroll sideways
- **AND** both section headings and both tiles are entirely within the screen width

### Requirement: Source tiles without grouped sources

When no source belongs to a group, whether or not groups exist, the home page SHALL show the tiles
without any group heading.

#### Scenario: Shows no group headings when no sources are grouped

- **GIVEN** a signed-in learner with the source group "Menschen" and the sources "Goethe A1", "Goethe A2" and "Goethe B1", none in a group
- **WHEN** the learner opens the home page
- **THEN** neither the heading "Ungrouped" nor the heading "Menschen" is shown
- **AND** the headings "Goethe A1", "Goethe A2" and "Goethe B1" are shown, each on its own tile
