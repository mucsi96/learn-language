# card-study Specification

## Purpose

Studying a source's simple cards: the study page and its start button, a study session that shows the ready cards due by the end of the learner's day earliest first, revealing and hiding a card's formatted answer, grading it Correct or Incorrect, scheduling it with FSRS-6, the record kept of every grading, the empty state when nothing is left, and who may study and grade.

## Requirements

### Requirement: Study page

Every source SHALL have a study page, reachable directly by an address naming the source's
identifier and surviving a reload. Its browser tab title SHALL be "Study | Learn language". Before a
session is started the page SHALL show the heading "Ready to study?", the text "Click start to begin
your study session." and a button named "Start study session".

#### Scenario: Study page shows the start button initially

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens the study page of goethe-a1 by its address
- **THEN** the heading "Ready to study?" is shown
- **AND** the text "Click start to begin your study session." is shown
- **AND** a button named "Start study session" is shown

#### Scenario: Page title shows Study

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1)
- **WHEN** the learner opens the study page of goethe-a1 and reloads the page
- **THEN** the browser tab title is "Study | Learn language"
- **AND** the button "Start study session" is shown

### Requirement: Loading placeholder

While the study page is finding out what to show, and while a session is being started or the next
card is being fetched, it SHALL show a loading placeholder in place of the card, and no grading
button.

#### Scenario: A placeholder is shown while the next card is fetched

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?", due now, and the product answering slowly
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** a loading placeholder is shown until the flashcard showing "What is a Pod?" appears
- **AND** no grading button is shown meanwhile

### Requirement: Starting a study session

Pressing "Start study session" SHALL start a study session of the source. The session holds the
source's cards that are ready to study (never drafts) and are due before the end of the learner's
current day in the learner's time zone. The session SHALL show one card at a time, the card that is
due earliest first, with its answer hidden. When the session holds no card that is due before the
end of the day, the page SHALL show the empty state (see "All caught up").

#### Scenario: The earliest due card is shown first

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two days ago, and ckad-service with the front "What is a Service?", due yesterday
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** a flashcard showing "What is a Pod?" is shown
- **AND** "What is a Service?" is not shown

#### Scenario: Draft cards are not studied

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the draft simple card ckad-draft with the front "What is a Deployment?", due yesterday
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** "What is a Deployment?" is not shown

#### Scenario: Starting with nothing due shows the empty state

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod in the review state, due in 5 days
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** no flashcard is shown

### Requirement: Simple card faces

A simple card SHALL be shown as a flashcard. Its front shows, above the question, the card's
category (labelled "Category") and topic (labelled "Topic") when the card has them, and then the
front text. Once revealed, the back text is shown below the front, separated from it by a line;
before that the back text is not shown. A simple card SHALL NOT offer an answer field.

#### Scenario: A card without category and topic shows only its front

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", without topic or category, due now
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the flashcard shows "What is a Pod?"
- **AND** nothing labelled "Topic" or "Category" is shown

### Requirement: Formatted card text

Front and back texts SHALL be shown as formatted text written in GitHub-flavoured Markdown
(emphasis, lists, tables, links and fenced code blocks); a single line break inside a paragraph is
kept as a line break.

#### Scenario: Study mode renders a simple card front and back as Markdown

- **GIVEN** a signed-in learner with the JSON source "CKAD Study" (identifier ckad-study, card type Simple, typing practice off) holding the ready simple card ckad-pods-1 with the front "What is a **Pod**?", the back "A Pod is the smallest deployable unit." followed by an empty line and the list items "holds containers" and "shares network", the topic "Pods" and the category "Workloads", in the new state and due now
- **WHEN** the learner opens the study page of ckad-study and presses "Start study session"
- **THEN** the flashcard shows "What is a Pod?" with "Pod" in bold
- **AND** the flashcard shows "Pods" labelled "Topic" and "Workloads" labelled "Category"
- **AND** "holds containers" is not shown
- **AND** the flashcard has no "Your answer" field
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "A Pod is the smallest deployable unit." and a list with the items "holds containers" and "shares network"

### Requirement: Highlighted code blocks

A fenced code block that names its language SHALL be shown as code of that language with syntax
highlighting, so that, for example, the keyword `const` of a TypeScript block is highlighted
differently from the names around it. A block without a known language is shown as plain code.

#### Scenario: Study mode syntax-highlights code blocks in simple cards

- **GIVEN** a signed-in learner with the JSON source "CKAD Code" (identifier ckad-code, card type Simple) holding the ready simple card ckad-code-1 with the front "How do you read a pod name in TypeScript?", the topic "Pods" and the back "Like this:" followed by a fenced code block in the language typescript holding `const podName: string = pod.metadata.name;`, in the new state and due now
- **WHEN** the learner opens the study page of ckad-code, presses "Start study session" and sees "How do you read a pod name in TypeScript?"
- **AND** the learner reveals the card
- **THEN** the flashcard shows a code block containing "pod.metadata.name"
- **AND** the code block is marked as TypeScript code
- **AND** the word "const" in it is highlighted as a keyword

### Requirement: Revealing the answer

Clicking the flashcard SHALL reveal its answer; clicking a revealed flashcard SHALL hide the answer
again. The grading buttons "Incorrect" and "Correct" SHALL be shown only while the answer is
revealed. Every card shown next starts with its answer hidden.

#### Scenario: Grading buttons appear only after reveal

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-grade with the front "What does kubectl apply do?" and the back "Creates or updates resources from a file.", in the learning state and due now
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the buttons "Incorrect" and "Correct" are not shown
- **WHEN** the learner clicks the flashcard showing "What does kubectl apply do?"
- **THEN** the buttons "Incorrect" and "Correct" are shown
- **AND** "Creates or updates resources from a file." is shown

#### Scenario: Clicking a revealed card hides the answer again

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep) with the revealed simple card whose front is "What is a Pod?" and back "The smallest deployable unit."
- **WHEN** the learner clicks the flashcard
- **THEN** "What is a Pod?" is still shown
- **AND** "The smallest deployable unit." is not shown
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Grading a card

With the answer revealed, the learner SHALL grade the card with "Incorrect" (they did not know it,
the FSRS grade Again) or "Correct" (they knew it, the FSRS grade Good). Grading SHALL schedule the
card (see "Scheduling with FSRS-6"), record the grading (see "Record of every grading") and then
show the session's next card with its answer hidden. While a grading is being saved both grading
buttons SHALL be disabled, so a card is graded only once per press.

#### Scenario: Incorrect button grades the card and shows the next one

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-repeat with the front "What does a ReplicaSet do?", due two hours ago, and ckad-next with the front "What is a Namespace?", due one hour ago
- **WHEN** the learner opens the study page of ckad-prep, presses "Start study session", sees "What does a ReplicaSet do?", reveals the card and presses "Incorrect"
- **THEN** the flashcard shows "What is a Namespace?" with its answer hidden
- **AND** "What does a ReplicaSet do?" is not shown
- **AND** the button "Incorrect" is not shown
- **AND** the product remembers exactly one grading of ckad-repeat, with the grade Incorrect

#### Scenario: Correct button grades the card and shows the next one

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-good with the front "What is a Pod?", due two hours ago, and ckad-third with the front "What is a ConfigMap?", due one hour ago
- **WHEN** the learner opens the study page of ckad-prep, presses "Start study session", sees "What is a Pod?", reveals the card and presses "Correct"
- **THEN** the flashcard shows "What is a ConfigMap?"
- **AND** "What is a Pod?" is not shown
- **AND** the product remembers exactly one grading of ckad-good, with the grade Correct

#### Scenario: Grading updates the card

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-db with the front "Where does etcd keep cluster state?", in the new state with 0 repetitions, due now
- **WHEN** the learner starts a study session of ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers ckad-db in the learning state with 1 repetition
- **AND** with a memory stability greater than 0 and a difficulty greater than 0

### Requirement: A failed grading

If saving a grading fails, the failure SHALL be reported as every failed request is, and the same
card stays shown and revealed, unchanged, so the learner can grade it again.

#### Scenario: A failed grading keeps the card

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep) with the revealed simple card ckad-pod, front "What is a Pod?", in the new state
- **WHEN** the learner presses "Correct" and saving the grading fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the flashcard still shows "What is a Pod?" with its answer revealed and the buttons "Incorrect" and "Correct"
- **AND** ckad-pod is still in the new state with 0 repetitions and no grading is remembered for it

### Requirement: Scheduling with FSRS-6

Each grading SHALL compute the card's next schedule with FSRS-6 using its default 21 weights, a
desired retention of 90%, learning steps of 1 minute and 10 minutes, one relearning step of 10
minutes, no fuzz, and a maximum interval of 36,500 days. Intervals of a day or more are whole
calendar days counted in UTC. The schedule starts from what the product remembers of the card and
the moment of grading, so a card's progress carries across gradings.

#### Scenario: A review card keeps its progress when graded

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?", in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers ckad-pod with 4 repetitions, a stability greater than 10 and a difficulty between 1 and 10

### Requirement: Learning state after grading

A new card graded Incorrect or Correct SHALL become learning. A learning card graded Incorrect stays
learning. A card in review or relearning graded Incorrect becomes relearning. A learning or
relearning card graded Correct after its last step, and a card in review graded Correct, is (or
stays) in review.

#### Scenario: A new card graded Correct is learning for 10 minutes

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-new-correct with the front "What is a Pod?", in the new state with a stability of 0, a difficulty of 0 and 0 repetitions, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers v6-new-correct in the learning state with 1 repetition and 0 elapsed days
- **AND** last graded at the moment of grading and due 10 minutes later
- **AND** exactly one grading of v6-new-correct, with the grade Correct

#### Scenario: A new card graded Incorrect is learning for 1 minute

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-new-incorrect with the front "What is a Pod?", in the new state with a stability of 0, a difficulty of 0 and 0 repetitions, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Incorrect"
- **THEN** the product remembers v6-new-incorrect in the learning state with 1 repetition and 0 elapsed days
- **AND** last graded at the moment of grading and due 1 minute later
- **AND** exactly one grading of v6-new-incorrect, with the grade Incorrect

#### Scenario: A learning card graded Correct after its last step goes to review

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-learning-correct with the front "What is a Pod?", in the learning state at its second learning step, with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers v6-learning-correct in the review state with 4 repetitions and 3 elapsed days
- **AND** last graded at the moment of grading and due at least 1 day later
- **AND** exactly one grading of v6-learning-correct, with the grade Correct

#### Scenario: A learning card graded Incorrect stays learning

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-learning-incorrect with the front "What is a Pod?", in the learning state at its second learning step, with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Incorrect"
- **THEN** the product remembers v6-learning-incorrect in the learning state at its first learning step, with 4 repetitions and 3 elapsed days
- **AND** last graded at the moment of grading and due 1 minute later
- **AND** exactly one grading of v6-learning-incorrect, with the grade Incorrect

#### Scenario: A review card graded Correct stays in review

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-review-correct with the front "What is a Pod?", in the review state with a stability of 10, a difficulty of 5, 3 repetitions and 0 lapses, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers v6-review-correct in the review state with 4 repetitions, 0 lapses and 3 elapsed days
- **AND** last graded at the moment of grading and due at least 1 day later
- **AND** exactly one grading of v6-review-correct, with the grade Correct

#### Scenario: A review card graded Incorrect is relearning for 10 minutes

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-review-incorrect with the front "What is a Pod?", in the review state with a stability of 10, a difficulty of 5, 3 repetitions and 0 lapses, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Incorrect"
- **THEN** the product remembers v6-review-incorrect in the relearning state with 4 repetitions, 1 lapse and 3 elapsed days
- **AND** last graded at the moment of grading and due 10 minutes later
- **AND** exactly one grading of v6-review-incorrect, with the grade Incorrect

#### Scenario: A relearning card graded Correct returns to review

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-relearning-correct with the front "What is a Pod?", in the relearning state at its first relearning step, with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers v6-relearning-correct in the review state with 4 repetitions and 3 elapsed days
- **AND** last graded at the moment of grading and due at least 1 day later
- **AND** exactly one grading of v6-relearning-correct, with the grade Correct

#### Scenario: A relearning card graded Incorrect stays relearning

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card v6-relearning-incorrect with the front "What is a Pod?", in the relearning state at its first relearning step, with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago and remembered with 99 elapsed days and 2 scheduled days, due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Incorrect"
- **THEN** the product remembers v6-relearning-incorrect in the relearning state with 4 repetitions and 3 elapsed days
- **AND** last graded at the moment of grading and due 10 minutes later
- **AND** exactly one grading of v6-relearning-incorrect, with the grade Incorrect

### Requirement: When a graded card is next due

A grading that takes a learning or relearning step SHALL make the card due that step later:
Incorrect takes the first step, Correct takes the next step while one is left. Any other grading
makes it due after the interval FSRS-6 computes, rounded to whole days and at least one day.

#### Scenario: Learning and relearning steps set the next due moment

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards: ckad-new in the new state with the front "What is a Pod?", due one hour ago, and ckad-lapse in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, with the front "What is a Service?", due half an hour ago
- **WHEN** the learner studies ckad-prep and grades "What is a Pod?" Incorrect at 09:00 and "What is a Service?" Incorrect at 09:01
- **THEN** the product remembers ckad-new due at 09:01
- **AND** ckad-lapse due at 09:11

#### Scenario: A graded review card is due at least a day later

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, with the front "What is a Pod?", due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers ckad-pod due a whole number of days later, at least 1 and at most 36,500
- **AND** remembers as its scheduled days that same number of days

### Requirement: Counters after grading

Each grading SHALL set the card's elapsed days to 0 for a new card and otherwise to the calendar days
(UTC) from its last grading to this one, whatever was remembered before. Repetitions grow by 1 with
every grading; lapses grow by 1 when a card in review is graded Incorrect. The moment of grading
becomes the card's last grading.

#### Scenario: Elapsed days come from the last grading and a forgotten review card counts a lapse

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod in the review state with a stability of 10, a difficulty of 5, 3 repetitions and 2 lapses, last graded 3 days ago and remembered with 99 elapsed days, with the front "What is a Pod?", due now
- **WHEN** the learner studies ckad-prep, reveals the card and presses "Incorrect"
- **THEN** the product remembers ckad-pod with 3 elapsed days, 4 repetitions and 3 lapses
- **AND** last graded at the moment of grading

### Requirement: Record of every grading

Every grading SHALL be remembered permanently as its own record: which card, the grade, the moment,
how long the learner took to reveal the answer, and the resulting learning state, next due moment,
memory stability, difficulty, elapsed days, scheduled days and learning step. A grading by the
learner on their own is recorded without a study partner.

#### Scenario: Grading a card creates a record of the grading

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-log with the front "What does kubectl logs show?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep, reveals the card and presses "Correct"
- **THEN** the product remembers exactly one grading, of ckad-log
- **AND** that grading has the grade Correct and the resulting learning state learning
- **AND** a memory stability greater than 0 and a difficulty greater than 0
- **AND** no study partner

### Requirement: Time to reveal

The time to reveal SHALL be measured in milliseconds from the moment the card was shown to the moment
its answer was last revealed.

#### Scenario: The grading remembers how long the learner took to reveal the answer

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep, the card is shown, the learner reveals it 4 seconds later and then presses "Correct"
- **THEN** the product remembers one grading of ckad-pod taking 4000 milliseconds to reveal the answer

### Requirement: Cards come back the same day

After a grading, a card that is next due before the end of the learner's current day SHALL stay in
the session and be shown again later in it; a card next due later than that SHALL leave the
session. Its place in the session's order is not part of this requirement.

#### Scenario: A learning card returns until it is learned

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-last with the front "What is the last step?", in the new state, due now, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner starts a study session of ckad-prep, reveals the card and presses "Correct"
- **THEN** the flashcard shows "What is the last step?" again, with its answer hidden
- **AND** the product remembers ckad-last in the learning state
- **WHEN** the learner reveals the card and presses "Correct" again
- **THEN** the product remembers ckad-last in the review state
- **AND** the page shows the empty state "All caught up!"

### Requirement: All caught up

When the session has no card left to show, the page SHALL show, in place of the flashcard and the
grading buttons, "All caught up!", "No cards are due for review right now." and "Great job keeping
up with your studies! 🎉".

#### Scenario: Grading with no next card shows the empty state

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-final with the front "What is the final card?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep, reveals the card and presses "Correct"
- **AND** the card is shown again, and the learner reveals it and presses "Correct" again
- **THEN** the text "All caught up!" is shown
- **AND** the text "No cards are due for review right now." is shown
- **AND** the text "Great job keeping up with your studies! 🎉" is shown
- **AND** no flashcard and no grading button is shown

### Requirement: Who may study and grade

Starting a study session and seeing its cards SHALL require a signed-in learner allowed to read
their decks. Grading a card SHALL require a signed-in learner allowed to create decks; anyone else
is refused as forbidden and the card's schedule and gradings stay unchanged.

#### Scenario: Studying requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod, due now
- **WHEN** the learner's request asks to start a study session of ckad-prep
- **THEN** the request is refused as forbidden

#### Scenario: Grading requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod in the new state with 0 repetitions, due now
- **WHEN** the learner's request asks to grade ckad-pod Correct
- **THEN** the request is refused as forbidden
- **AND** ckad-pod is still in the new state with 0 repetitions and no grading is remembered for it
