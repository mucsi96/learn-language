## MODIFIED Requirements

### Requirement: Session cards of the day

A new session SHALL hold the source's cards with readiness `READY` that are due before the start of
the next day in the caller's time zone, ordered by due time ascending, at positions 0, 1, 2, ....
Cards of other readiness (for example `IN_REVIEW`, `DRAFT`) and cards due later SHALL be left out.
A source's card limit SHALL cap how many of them the session holds (see "Session card limit").

#### Scenario: Due today and ready only
- **GIVEN** in goethe-a1 a ready card due yesterday, a ready card due later today, a ready card due
  tomorrow, an `IN_REVIEW` card due yesterday and a `DRAFT` card due yesterday
- **WHEN** a client creates the goethe-a1 session with the header `X-Timezone: Europe/Zurich`
- **THEN** the session holds exactly the two ready cards due yesterday and later today, the one due
  yesterday at position 0 and the other at position 1

#### Scenario: cards due later today are included but cards due tomorrow are not
- **GIVEN** the browser and the test data share one time zone, and NEW ready ADVERB cards in
  goethe-a1: `jetzt-most` (page 60, word "jetzt", translation en "now", hu "most", ch "jetzt") due
  yesterday, `spater-kesobb` (page 61, word "später", en "later", hu "később", ch "spöter") due
  today at 23:59 local time, and `morgen-holnap` (page 62, word "morgen", en "tomorrow", hu
  "holnap", ch "morn") due tomorrow at this time
- **AND** the browser clock is held at least 30 minutes before the end of the day, so the 10-minute
  learning step of a Correct grade stays within today
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the flashcard shows the heading "most"
- **WHEN** the user clicks the heading "most" and activates "Correct"
- **THEN** the flashcard shows the heading "később"
- **WHEN** the user clicks the heading "később" and activates "Correct"
- **THEN** the flashcard shows the heading "most"
- **WHEN** the user clicks the heading "most" and activates "Correct"
- **THEN** the flashcard shows the heading "később"
- **WHEN** the user clicks the heading "később" and activates "Correct"
- **THEN** the text "All caught up!" is visible
- **AND** no heading "holnap" is visible in the flashcard

#### Scenario: cards with in review readiness not shown on study page
- **GIVEN** in goethe-a1 a NEW card "verstehen" (hu "érteni") with readiness `IN_REVIEW` and a
  REVIEW card "lernen" (hu "tanulni") with readiness `READY`, both due yesterday, with random ids
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the group "Due cards" contains exactly one image named "State: Review" and no image named
  "State: New"
- **AND** the first list item of the page contains an element labelled "State: Review"

### Requirement: Due cards list

Below the card the page SHALL show a group "Due cards", without text, containing a list "Study
queue" with one list item per `queue` entry, in order, each holding a dot image labelled "State:
New", "State: Learning", "State: Review" or "State: Relearning" in that state's colour. The current
card's item is the current step, titled "<state name> — Current card" (others: the state name),
with an enlarged, outlined dot. No other list item precedes it on the page.

#### Scenario: Queue of two new cards
- **GIVEN** the goethe-a1 session holds two NEW cards
- **WHEN** the user starts the session
- **THEN** the list "Study queue" has two items, each labelled "State: New", and the first is the
  current step

#### Scenario: study grading area shows one labeled dot per due card in each state
- **GIVEN** in goethe-a1, via the legacy card arrangement (ids `goethe-a1_<state>_<i>`, due one
  second apart from yesterday), 3 NEW, 2 LEARNING, 1 REVIEW and 4 RELEARNING ready cards due
  yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" (exact name) contains exactly 3 images named "State: New", 2 named
  "State: Learning", 1 named "State: Review" and 4 named "State: Relearning" (exact names)
- **AND** the group "Due cards" has the text ""

## ADDED Requirements

### Requirement: Session card limit

When the source has a card limit, a new session SHALL hold only that many of its due ready cards,
the earliest due first; without a card limit it holds all of them. A card limit below one SHALL
make the creation of a new session fail with `500` and store nothing.

#### Scenario: Session holds at most the card limit
- **GIVEN** goethe-a1 has card limit 2 and three ready cards `erste` (due three days ago), `zweite`
  (due two days ago) and `dritte` (due yesterday)
- **WHEN** a client creates the goethe-a1 session with `X-Timezone: UTC`
- **THEN** the session holds exactly `erste` at position 0 and `zweite` at position 1

#### Scenario: Card limit below one
- **GIVEN** goethe-a1 has card limit 0 and a ready card due yesterday
- **WHEN** a client calls `POST /api/source/goethe-a1/study-session` with `X-Timezone: UTC`
- **THEN** the status is `500`
- **AND** goethe-a1 has no study session

### Requirement: Due cards grid layout

The dots SHALL be laid out in 20 px square cells, left to right then top to bottom, in as many
columns as fit the group's width (at least one), re-flowing when the width changes. The group SHALL
be at most 60 px high and scroll vertically beyond that, and SHALL never scroll sideways. From
768 px wide it sits in the grading row before the buttons; narrower, on its own row below them.

#### Scenario: large study queues keep all dots within a bounded grading area
- **GIVEN** the viewport is 768x1024
- **AND** goethe-a1 (card limit 50) has 100 NEW ready cards due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" contains exactly 50 images named "State: New"
- **AND** the group's client width is greater than 200, its client height is at most 60 and
  greater than 8, its scroll height is at least its client height and its scroll width equals its
  client width
- **AND** the button "Goethe A1" is in the viewport

#### Scenario: Re-flow on a phone
- **GIVEN** the viewport is 390x844 and goethe-a1 has 30 NEW ready cards due yesterday
- **WHEN** the user starts the goethe-a1 study session
- **THEN** the group "Due cards" contains 30 images named "State: New", is below the grading
  buttons, is at most 60 px high and its scroll width equals its client width

### Requirement: Due cards animation

A dot moving to another cell SHALL slide there in 450 ms; a dot entering the queue SHALL fade and
grow in over 350 ms; a dot leaving SHALL fade and shrink out over 350 ms before it is removed;
colour changes take 450 ms and the current card's highlight 350 ms. With reduced motion, moves,
colour and highlight changes SHALL be instant and entering and leaving SHALL last 1 ms.

#### Scenario: Last dot leaves
- **GIVEN** the goethe-a1 session holds one ready REVIEW card due yesterday
- **WHEN** the user reveals it and activates "Correct", so it is next due on a later day
- **THEN** its dot fades and shrinks out and is then removed, leaving the group without dots

#### Scenario: Reduced motion
- **GIVEN** the user prefers reduced motion and the goethe-a1 session holds 3 NEW and 2 LEARNING ready cards due yesterday
- **WHEN** the study page shows the session and the user reveals the first card and activates "Correct", so its dot leaves the queue
- **THEN** no list item of "Study queue" and no dot has a transition, and every enter and leave animation the dots run lasts 1 ms

### Requirement: Due cards follow the session

The dots SHALL always show the current queue of the source the study page shows: with no current
card ("All caught up!") the group SHALL contain no dots, and after switching to another source it
SHALL show that source's queue once its session starts.

#### Scenario: study dots update after changing source
- **GIVEN** goethe-a1 has 3 NEW and 2 LEARNING ready cards and goethe-a2 has 1 NEW and 4 LEARNING
  ready cards, all due yesterday
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" contains 3 images named "State: New" and 2 named "State: Learning"
- **WHEN** the user activates the button "Goethe A1", chooses the menu item "Goethe A2" and
  activates "Start study session"
- **THEN** the group "Due cards" contains 1 image named "State: New" and 4 named "State: Learning"

#### Scenario: study progress dots disappear when the last review card is completed
- **GIVEN** in goethe-a1 a single ready REVIEW card `dot-progress-review` (stability 10, difficulty
  5, reps 3, last review three days ago, word "lernen", VERB, translation en "learn", hu "tanulni",
  ch "lerne")
- **WHEN** the user opens `/sources/goethe-a1/study` and activates "Start study session"
- **THEN** the group "Due cards" contains 1 image named "State: Review"
- **WHEN** the user clicks the heading "tanulni" in the article "Flashcard" and activates "Correct"
  (exact name)
- **THEN** the heading "All caught up!" is visible
- **AND** the group "Due cards" contains no image
