# card-study Specification

## Purpose

Studying a source's simple cards: the study page and its start button, a study session that shows the ready cards due by the end of the learner's day earliest first, revealing and hiding a card's formatted answer, grading it Correct or Incorrect, scheduling it with FSRS-6, the record kept of every grading, the empty state when nothing is left, and who may study and grade.

## Requirements

### Requirement: Study page

Every source SHALL have a study page, reachable directly by an address naming the source's
identifier and surviving a reload. Its browser tab title SHALL be "Study | Learn language". When
the source has no study session of the learner's current day, the page SHALL show, before studying,
the heading "Ready to study?", the text "Click start to begin your study session." and a button
named "Start study session".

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

Pressing "Start study session" SHALL start the source's study session of the learner's day. Within
the source's limits, it takes in the source's cards ready to study that are due before the end of
the learner's day in their time zone; drafts, cards waiting in review and later cards are left out.
After the preview of new cards, if one is shown (see `new-card-introduction`), it shows one card at
a time, answer hidden, in the session's order, or "All caught up" when no card is due.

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

#### Scenario: Cards with in review readiness not shown on study page

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two simple cards due yesterday: verstehen with the front "érteni", in the new state and still waiting in review (not ready to study), and lernen with the front "tanulni", ready to study and in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanulni"
- **AND** "érteni" is not shown
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "érteni" has not been shown at any time during the session

#### Scenario: Cards due later today are included but cards due tomorrow are not

- **GIVEN** a signed-in learner at 10:00 in their time zone, with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding three ready simple cards in the new state: jetzt-most with the front "most", due yesterday; spater-kesobb with the front "később", due today at 23:59 in the learner's time zone; and morgen-holnap with the front "holnap", due tomorrow at 10:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "most"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "később"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "most"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "később"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "holnap" has not been shown at any time during the session

#### Scenario: Starting with nothing due shows the empty state

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod in the review state, due in 5 days
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" is shown
- **AND** no flashcard is shown

### Requirement: Simple card faces

A simple card SHALL be shown as a flashcard. Its front shows, above the question, the card's
category (labelled "Category") and topic (labelled "Topic") when the card has them, and then the
front text. Once revealed, the back text is shown below the front, separated from it by a line;
before that the back text is not shown. A simple card SHALL offer an answer field only
when its source has typing practice turned on (see `typing-practice`).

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

Every grading SHALL be remembered as its own record, for as long as its card is neither deleted nor
moved back to draft: which card, the grade, the moment, how long the learner took to reveal the
answer, and the resulting learning state, next due moment, memory stability, difficulty, elapsed
days, scheduled days and learning step. A grading by the learner on their own is recorded without a
study partner.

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
the session and be shown again later in it, when its turn comes in the session's order (see "Order
of the session"), even if its due moment has not been reached yet by then; a card next due later
than that SHALL leave the session.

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

Starting or continuing a study session, finding out whether one exists today, seeing its cards and
skipping a card SHALL require a signed-in learner allowed to read their decks. Grading a card SHALL
require a signed-in learner allowed to create decks; anyone else is refused as forbidden and the
card's schedule and gradings stay unchanged.

#### Scenario: Studying requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod, due now
- **WHEN** the learner's request asks to start a study session of ckad-prep
- **THEN** the request is refused as forbidden

#### Scenario: Skipping requires permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod, due now, in a study session of today
- **WHEN** the learner's request asks to skip ckad-pod in the study session of ckad-prep
- **THEN** the request is refused as forbidden
- **AND** ckad-pod keeps its place in the session

#### Scenario: Grading requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod in the new state with 0 repetitions, due now
- **WHEN** the learner's request asks to grade ckad-pod Correct
- **THEN** the request is refused as forbidden
- **AND** ckad-pod is still in the new state with 0 repetitions and no grading is remembered for it

### Requirement: Welcome back

When the source already has a study session of the learner's current day, the study page SHALL show,
in place of "Ready to study?", the heading "Welcome back!", the text "You have an ongoing study
session from today." and a button named "Continue study session", and no "Start study session"
button. Pressing "Continue study session" resumes that session. The page's address SHALL NOT change
when a session is started or continued.

#### Scenario: Study session shows continue button when returning same day

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni with the front "maradni" and the back "bleiben", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "maradni"
- **AND** the page's address is still the study page address of goethe-a1, unchanged
- **WHEN** the learner reloads the page
- **THEN** the heading "Welcome back!" is shown
- **AND** the text "You have an ongoing study session from today." is shown
- **AND** a button named "Continue study session" is shown
- **AND** no button named "Start study session" is shown
- **WHEN** the learner presses "Continue study session"
- **THEN** the flashcard shows "maradni"

### Requirement: One session per source per day

A study session SHALL belong to one source and one day of the learner, from midnight to midnight in
their time zone. A source SHALL have at most one session per day at a time, independent of other
sources. Until it is discarded (see "Discarding all study sessions"), continuing that day SHALL resume
it in the order it has reached, with the cards it started with and those that joined since. Cards
join only when audio is made for cards (see "Newly ready cards join today's session" in `card-audio`).

#### Scenario: Continuing resumes the session where it was left

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: wiederkommen-visszajonni with the front "visszajönni", due yesterday at 08:00, and warten-varni with the front "várni", due yesterday at 09:00
- **AND** the learner has started a study session of goethe-a1 today, revealed "visszajönni" and pressed "Incorrect"
- **WHEN** the learner reloads the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "várni" with its answer hidden
- **AND** "visszajönni" is not shown

#### Scenario: Sessions of different sources are independent

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "CKAD Prep" (identifier ckad-prep), each holding one ready simple card due now
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner opens the study page of ckad-prep
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown

#### Scenario: A card made ready after the session started does not join it

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now, and the draft simple card ckad-draft with the front "What is a Deployment?", due yesterday
- **AND** the learner has started a study session of ckad-prep today
- **WHEN** ckad-draft is made ready to study, and the learner then reveals "What is a Pod?" and presses "Correct" twice, once each time it is shown
- **THEN** the text "All caught up!" is shown
- **AND** "What is a Deployment?" has not been shown at any time during the session

### Requirement: A new session each day

A session of an earlier day SHALL no longer be offered: from the learner's next midnight on, the
study page shows "Ready to study?" again, and starting builds a new session from the cards due on the
new day. Sessions of earlier days are not kept.

#### Scenario: A session of an earlier day is not continued

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni with the front "maradni", in the new state, due two days ago
- **AND** the learner started a study session of goethe-a1 yesterday in their time zone and did not grade the card
- **WHEN** the learner opens the study page of goethe-a1 today
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown
- **AND** no heading "Welcome back!" and no button "Continue study session" is shown
- **WHEN** the learner presses "Start study session"
- **THEN** the flashcard shows "maradni"

### Requirement: Order of the session

A starting session SHALL order its cards earliest due first; with a new-card limit, the cards that
are not new come first and the new cards after them, each group earliest due first. A session
studied together SHALL instead start in the order of "Each person's hardest cards come first" in
`learning-partners`. In every session a graded or skipped card SHALL move behind all other cards, so
a card graded Incorrect comes back only after every card that was ahead of it.

#### Scenario: Most recently reviewed card moves to back of queue

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding three ready simple cards in the learning state at their second learning step, each with a stability of 0.4 and a difficulty of 5: erste-elso2 with the front "első", due and last graded three days ago; zweite-masodik3 with the front "második", due and last graded two days ago; and dritte-harmadik2 with the front "harmadik", due and last graded yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "első"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "második"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "harmadik"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "első"

#### Scenario: Card graded with Incorrect reappears after other due cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: wiederkommen-visszajonni with the front "visszajönni", due yesterday at 08:00, and warten-varni with the front "várni", due yesterday at 09:00
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "visszajönni"
- **WHEN** the learner reveals it and presses "Incorrect"
- **THEN** the flashcard shows "várni"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "visszajönni"

#### Scenario: Cards that are not new come before new cards

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding three ready simple cards: neu-uj with the front "új", in the new state, due three days ago; alt-regi with the front "régi", in the review state with 3 repetitions, due yesterday; and lern-tanul with the front "tanul", in the learning state, due two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanul"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "régi"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "új"

### Requirement: The card shown next

The card shown SHALL always be the first card in the session's order that is still ready to study
and still due before the end of the learner's current day; cards of the session that no longer meet
this are passed over.

#### Scenario: A card that stopped being ready is passed over

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **AND** the learner has started a study session of ckad-prep today and sees "What is a Pod?"
- **WHEN** ckad-service is turned back into a draft, and the learner reveals "What is a Pod?" and presses "Correct"
- **THEN** the flashcard shows "What is a Pod?" again
- **AND** "What is a Service?" is not shown

### Requirement: Skipping a card

While a card's answer is revealed, a "Card actions" menu next to the grading buttons SHALL offer
"Skip Card". Skipping SHALL move the card behind all the other cards of the session (see "Order of
the session") and show the session's next card with its answer hidden. Skipping is not a grading:
the card's learning state, schedule, repetitions and lapses stay unchanged and no grading is
remembered for it. When the skipped card is the only card left in the session, it is shown again.

#### Scenario: Skip button moves card to back without grading

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state with 0 repetitions and 0 lapses: uberspringen-atugrani with the front "átugrani", due two hours ago, and warten-varni2 with the front "várni", due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "átugrani"
- **WHEN** the learner reveals it, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "várni"
- **AND** "átugrani" is not shown
- **AND** no grading is remembered for uberspringen-atugrani
- **AND** the product remembers uberspringen-atugrani still in the new state with 0 repetitions and 0 lapses
- **WHEN** the learner reveals "várni" and presses "Correct"
- **THEN** the flashcard shows "átugrani"

#### Scenario: Skip is offered only after reveal

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "átugrani" shown and its answer hidden
- **THEN** no "Card actions" menu is shown
- **WHEN** the learner reveals the card
- **THEN** the "Card actions" menu is shown and offers "Skip Card"

#### Scenario: Skipping the only card shows it again

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding only the ready simple card uberspringen-atugrani with the front "átugrani", in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals the card, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "átugrani" with its answer hidden
- **AND** no grading is remembered for uberspringen-atugrani

### Requirement: Turning a card over with the keyboard

While a card is shown on the study page, pressing Enter, h or l SHALL turn it over exactly as
clicking the flashcard does: a hidden answer is revealed (and the grading buttons and the "Card
actions" menu appear), a revealed answer is hidden again. The letter keys work in lower and upper
case. Revealing with a key counts as revealing for the time to reveal (see "Time to reveal").

#### Scenario: Enter key reveals and unreveals card

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding only the ready simple card keyboard-reveal-test with the front "billentyűzet" and the back "Tastatur", in the learning state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "billentyűzet"
- **AND** the button "Correct" is not shown
- **WHEN** the learner presses Enter
- **THEN** the flashcard shows "Tastatur"
- **AND** the button "Correct" is shown
- **WHEN** the learner presses Enter again
- **THEN** the flashcard shows "billentyűzet"
- **AND** "Tastatur" is not shown
- **AND** the button "Correct" is not shown

#### Scenario: h and l both turn the card over

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner presses h
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses h
- **THEN** the button "Correct" is not shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is not shown

#### Scenario: Upper-case letters turn the card over too

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner presses Shift and h together
- **THEN** the answer is revealed and the button "Correct" is shown

#### Scenario: A key reveal counts for the time to reveal

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep, the card is shown, the learner presses Enter 4 seconds later and then presses "Correct"
- **THEN** the product remembers one grading of ckad-pod taking 4000 milliseconds to reveal the answer

### Requirement: Enter on a focused button or link

The turning keys SHALL work wherever the focus is on the study page, except that Enter pressed while
a button or link has the focus keeps doing what that button or link does and does not turn the card
over.

#### Scenario: Enter on a focused button does not turn the card over

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" revealed, and the "Card actions" menu button focused
- **WHEN** the learner presses Enter
- **THEN** the "Card actions" menu opens and offers "Skip Card"
- **AND** the card's answer stays revealed

### Requirement: Grading with the keyboard

While the shown card's answer is revealed, pressing j SHALL grade it Incorrect and pressing k SHALL
grade it Correct, exactly as pressing the "Incorrect" or "Correct" button does (see "Grading a
card"), wherever the focus is on the page, also while a button has the focus. The letter keys work
in lower and upper case. While the answer is hidden, j and k SHALL do nothing: no grading is
remembered and the card stays shown with its answer hidden.

#### Scenario: h and l toggle the card and j and k grade answers

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the learning state: letter-keys-wrong with the front "piros", due four hours ago, and letter-keys-correct with the front "zöld", due two hours ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "piros"
- **WHEN** the learner presses j, then k, then Ctrl and h together
- **THEN** the button "Correct" is not shown
- **AND** no grading is remembered
- **WHEN** the learner presses h
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses h
- **THEN** the button "Correct" is not shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses l
- **THEN** the button "Correct" is not shown
- **WHEN** the learner presses h, so the button "Correct" is shown, moves the focus to the button "Correct" and presses j
- **THEN** the flashcard shows "zöld"
- **WHEN** the learner presses l, so the button "Correct" is shown, and presses k
- **THEN** the product remembers a grading of letter-keys-wrong with the grade Incorrect
- **AND** a grading of letter-keys-correct with the grade Correct

### Requirement: Grading with the remote control

While the shown card's answer is revealed, the coloured keys of a remote control SHALL grade it:
Red grades it Incorrect and Green grades it Correct, exactly as the grading buttons do. The Yellow
and Blue keys do nothing. While the answer is hidden, the coloured keys SHALL do nothing: no grading
is remembered and the card stays shown with its answer hidden. The remote's Enter (OK) key turns
the card over like Enter on a keyboard.

#### Scenario: Green color key grades card as Correct when revealed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: green-key-test-1 with the front "távirányító", due two hours ago, and green-key-test-2 with the front "televízió", due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "távirányító"
- **WHEN** the learner presses Enter
- **THEN** the button "Correct" is shown
- **WHEN** the learner presses the Green key of the remote control
- **THEN** the flashcard shows "televízió"
- **AND** the button "Correct" is not shown
- **AND** the product remembers a grading of green-key-test-1 with the grade Correct

#### Scenario: All color keys map to correct grades

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the learning state at their second learning step, each with a stability of 0.4, a difficulty of 5 and 1 repetition, last graded two days ago: color-keys-card-1 with the front "piros", due four hours ago, and color-keys-card-3 with the front "zöld", due two hours ago
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session", sees "piros", clicks the flashcard so the button "Incorrect" is shown, and presses the Red key of the remote control
- **THEN** the button "Incorrect" is not shown
- **AND** the flashcard shows "zöld"
- **WHEN** the learner clicks the flashcard so the button "Incorrect" is shown, and presses the Green key of the remote control
- **THEN** the product remembers exactly two gradings: one of color-keys-card-1 with the grade Incorrect and one of color-keys-card-3 with the grade Correct

#### Scenario: Color keys do not grade when card is not revealed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding only the ready simple card no-grade-unrevealed with the front "védelem", in the new state, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **AND** the flashcard shows "védelem" with its answer hidden
- **AND** the learner presses the Green key and then the Red key of the remote control
- **THEN** the flashcard still shows "védelem"
- **AND** the button "Correct" is not shown
- **AND** no grading is remembered for no-grade-unrevealed

#### Scenario: Yellow and Blue keys do nothing

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "védelem" revealed
- **WHEN** the learner presses the Yellow key and then the Blue key of the remote control
- **THEN** the flashcard still shows "védelem" with its answer revealed
- **AND** no grading is remembered

### Requirement: Study keys leave typing and shortcuts alone

The study keys (Enter, h, l, j, k and the Red and Green remote keys) SHALL do nothing while the
focus is in a text field or the learner is composing text, so typing never turns or grades a card,
and when pressed together with Ctrl, Alt or the Command/Windows key, so the browser's and the
system's shortcuts keep working. The one exception is Enter in the field "Your answer" of a
simple card, which reveals the card's answer (see `typing-practice`).

#### Scenario: Keys with Ctrl, Alt or Command do nothing

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner presses Ctrl and h together, Alt and l together, and Command and Enter together
- **THEN** the answer is still hidden and the button "Correct" is not shown
- **WHEN** the learner reveals the card and presses Ctrl and k together
- **THEN** the flashcard still shows "piros" with its answer revealed
- **AND** no grading is remembered

#### Scenario: Typing in a text field does not turn or grade the card

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" revealed, and the focus in a text field on the study page
- **WHEN** the learner types "hjkl" and presses Enter
- **THEN** the flashcard still shows "piros" with its answer revealed
- **AND** no grading is remembered

### Requirement: Study keys act once

A study key that repeats because it is held down SHALL act only once, on the first press. The study
keys SHALL do nothing while no card is shown (before the session starts, while the next card is
loading and on the "All caught up!" page) and while a grading is being saved, so a card is graded
at most once.

#### Scenario: Holding a grading key grades only one card

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: letter-keys-wrong with the front "piros", due four hours ago, and letter-keys-correct with the front "zöld", due two hours ago, and "piros" shown with its answer revealed
- **WHEN** the learner holds k down so that it repeats
- **THEN** the flashcard shows "zöld" with its answer hidden
- **AND** the product remembers exactly one grading, of letter-keys-wrong with the grade Correct

#### Scenario: Holding Enter turns the card over only once

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the simple card whose front is "piros" shown and its answer hidden
- **WHEN** the learner holds Enter down so that it repeats
- **THEN** the answer is revealed and the button "Correct" is shown

#### Scenario: A second grading key while saving grades only once

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding two ready simple cards in the new state: letter-keys-wrong with the front "piros", due four hours ago, and letter-keys-correct with the front "zöld", due two hours ago, "piros" shown with its answer revealed, and the product answering slowly
- **WHEN** the learner presses k and, while the grading is being saved, presses j
- **THEN** the flashcard shows "zöld" with its answer hidden
- **AND** the product remembers exactly one grading, of letter-keys-wrong with the grade Correct
- **AND** no grading is remembered for letter-keys-correct

#### Scenario: Keys on the All caught up page do nothing

- **GIVEN** a signed-in learner on the study page of the JSON source "Goethe A1" (identifier goethe-a1) showing "All caught up!"
- **WHEN** the learner presses Enter, h, k and the Green key of the remote control
- **THEN** "All caught up!" is still shown
- **AND** no flashcard and no grading button is shown

### Requirement: Vocabulary card front

Before a vocabulary card is revealed, the flashcard SHALL show as its heading the card's Hungarian
translation, in the regular text colour, with the word type label, the chosen example's Hungarian
sentence and that example's favourite pictures. The front SHALL NOT show the German word, its
gender, its forms, the German example sentence, or the English and Swiss German translations.

#### Scenario: The front shows the Hungarian meaning and the chosen example

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni from page 9, in the new state and due now, for the German verb "abfahren" with the gender neuter, the forms "fährt ab", "fuhr ab" and "abgefahren", and the translations "elindulni, elhagyni" (Hungarian), "to leave" (English) and "abfahra, verlah" (Swiss German)
- **AND** the card has two examples: first "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.") with a favourite yellow picture, then the chosen example "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?") with a favourite green picture
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "elindulni, elhagyni"
- **AND** no heading "abfahren" is shown
- **AND** the flashcard's "Word type" label reads "Ige"
- **AND** "Gender: Neuter" is not shown
- **AND** "fährt ab", "fuhr ab" and "abgefahren" are not shown
- **AND** "Tizenkét órakor indulunk." is not shown
- **AND** "Mikor indul a vonat?" is shown
- **AND** no picture named "Wir fahren um zwölf Uhr ab." is shown
- **AND** a picture named "Mikor indul a vonat?" is shown, and it is the green picture

### Requirement: Vocabulary card back

A revealed vocabulary card SHALL show, in place of the front's heading and sentence, the German word
as its heading, coloured by its gender, its forms in order separated by ", ", and the chosen
example's German sentence. The word type label and the pictures stay. It SHALL NOT show the
Hungarian translation or sentence, nor the English and Swiss German translations. Hiding the answer
shows the front again.

#### Scenario: The back shows the German word with gender, forms and example

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni from page 9, in the learning state and due now, for the German verb "abfahren" with the gender neuter, the forms "fährt ab", "fuhr ab" and "abgefahren", and the translations "elindulni, elhagyni" (Hungarian), "to leave" (English) and "abfahra, verlah" (Swiss German)
- **AND** the card has two examples: first "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.") with a favourite yellow picture, then the chosen example "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?") with a favourite green picture
- **WHEN** the learner opens the study page of goethe-a1, presses "Start study session" and clicks "elindulni, elhagyni" on the flashcard
- **THEN** the flashcard shows "abfahren"
- **AND** "elindulni, elhagyni" is not shown
- **AND** "abfahra, verlah" is not shown
- **AND** the flashcard's "Word type" label reads "Ige"
- **AND** the flashcard shows "Gender: Neuter"
- **AND** "fährt ab", "fuhr ab" and "abgefahren" are shown
- **AND** "Wir fahren um zwölf Uhr ab." is not shown
- **AND** "Wann fährt der Zug ab?" is shown
- **AND** "Mikor indul a vonat?" is not shown
- **AND** a picture named "Wann fährt der Zug ab?" is shown, and it is the green picture
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: Forms are listed in their order

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni, due now, for the German verb "abfahren" translated as "elindulni" in Hungarian, with the forms "fährt ab", "fuhr ab" and "abgefahren"
- **WHEN** the learner starts a study session of goethe-a1 and reveals the card
- **THEN** the flashcard shows the text "fährt ab, fuhr ab, abgefahren"

#### Scenario: Hiding the answer shows the Hungarian front again

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1) with the revealed vocabulary card for the German verb "abfahren" translated as "elindulni, elhagyni", whose chosen example is "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?")
- **WHEN** the learner clicks the flashcard
- **THEN** the flashcard shows the heading "elindulni, elhagyni" and "Mikor indul a vonat?"
- **AND** "abfahren" and "Wann fährt der Zug ab?" are not shown
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Word type label

When a vocabulary card has a word type, the flashcard SHALL show it on both faces as a label named
"Word type" holding the word type's Hungarian name (see "Hungarian word type names"), in a colour of
its own for each word type. A card without a word type shows no "Word type" label.

#### Scenario: A noun is labelled Főnév on both faces

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card zeitung-ujsag, due now, for the German noun "die Zeitung" translated as "újság" in Hungarian, with the gender feminine
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard's "Word type" label reads "Főnév"
- **WHEN** the learner reveals the card
- **THEN** the flashcard's "Word type" label still reads "Főnév"

### Requirement: Hungarian word type names

The word type label SHALL use these Hungarian names: verb "Ige", adjective "Melléknév", adverb
"Határozószó", pronoun "Névmás", preposition "Elöljárószó", conjunction "Kötőszó", interjection
"Indulatszó", article "Névelő", numeral "Számnév", determiner "Determináns", noun "Főnév",
expression "Kifejezés" and other "Egyéb".

#### Scenario: An adjective is labelled Melléknév

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card schnell-gyors, due now, for the German adjective "schnell" translated as "gyors" in Hungarian
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard's "Word type" label reads "Melléknév"

### Requirement: Gender of the German word

When a vocabulary card has a gender, the revealed card SHALL show the German word in the gender's
colour (masculine blue, feminine red, neuter green) and SHALL name the gender for assistive
technology as "Gender: Masculine", "Gender: Feminine" or "Gender: Neuter". The front shows neither
the colour nor the gender. A card without a gender shows the German word in the regular text colour
and no gender text.

#### Scenario: Each gender has its colour on the back

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state: tisch-asztal for the noun "der Tisch" (Hungarian "asztal", masculine), due three hours ago; zeitung-ujsag for the noun "die Zeitung" (Hungarian "újság", feminine), due two hours ago; and haus-haz for the noun "das Haus" (Hungarian "ház", neuter), due one hour ago
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the heading "asztal" is shown in the regular text colour and "Gender: Masculine" is not shown
- **WHEN** the learner reveals the card
- **THEN** "der Tisch" is shown in blue and the flashcard shows "Gender: Masculine"
- **WHEN** the learner presses "Correct" and reveals the next card
- **THEN** "die Zeitung" is shown in red and the flashcard shows "Gender: Feminine"
- **WHEN** the learner presses "Correct" and reveals the next card
- **THEN** "das Haus" is shown in green and the flashcard shows "Gender: Neuter"

### Requirement: Chosen example on vocabulary cards

A vocabulary card SHALL show only its chosen example: its Hungarian sentence on the front and its
German sentence on the back. The card's other examples, their sentences and their pictures are not
shown. A card without a chosen example (for example a card imported from JSON, whose example is not
chosen) shows no example sentence and no picture on either face.

#### Scenario: Another example's sentences are not shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card abfahren-elindulni, due now, for the German verb "abfahren" translated as "elindulni", with the examples "Wir fahren um zwölf Uhr ab." (Hungarian "Tizenkét órakor indulunk.") and the chosen "Wann fährt der Zug ab?" (Hungarian "Mikor indul a vonat?")
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** "Mikor indul a vonat?" is shown and "Tizenkét órakor indulunk." is not
- **WHEN** the learner reveals the card
- **THEN** "Wann fährt der Zug ab?" is shown and "Wir fahren um zwölf Uhr ab." is not

### Requirement: Missing parts of a vocabulary card

Parts a vocabulary card does not have SHALL be left out of the flashcard: no forms when it has
none, no example sentence or picture without a chosen example, and no front sentence when the
chosen example has no Hungarian sentence.

#### Scenario: A card without a chosen example shows only the word

- **GIVEN** a signed-in learner with the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding only the ready vocabulary card wortschatz-haus, in the new state and due now, for the German word "das Haus" translated as "ház" in Hungarian, without word type, gender or forms, and with one example "Das Haus ist groß." that is not chosen
- **WHEN** the learner starts a study session of wortschatz
- **THEN** the flashcard shows the heading "ház"
- **AND** no "Word type" label and no picture are shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows the heading "das Haus" in the regular text colour
- **AND** "Das Haus ist groß." is not shown
- **AND** no gender text, no "Word type" label and no picture are shown
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: A chosen example without a Hungarian sentence shows no front sentence

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card gehen-menni, due now, for the German verb "gehen" translated as "menni", whose chosen example "Ich gehe nach Hause." has no Hungarian sentence and no picture
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the flashcard shows the heading "menni" and the "Word type" label "Ige"
- **AND** "Ich gehe nach Hause." is not shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "gehen" and "Ich gehe nach Hause."

### Requirement: Example pictures on vocabulary cards

A vocabulary card SHALL show every picture of its chosen example that the learner marked as a
favourite, on both faces; pictures not marked as favourite are not shown. Each picture is named by
the example sentence the face shows: the Hungarian sentence on the front, the German sentence on the
back. While a picture is still loading, a placeholder is shown in its place.

#### Scenario: Only favourite pictures of the chosen example are shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card bahnhof-palyaudvar, due now, for the German noun "der Bahnhof" translated as "pályaudvar", whose chosen example "Der Bahnhof ist groß." (Hungarian "A pályaudvar nagy.") has two pictures: a green one marked as favourite and a yellow one not marked as favourite
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** exactly one picture is shown on the flashcard, named "A pályaudvar nagy.", and it is the green picture
- **WHEN** the learner reveals the card
- **THEN** exactly one picture is shown on the flashcard, named "Der Bahnhof ist groß.", and it is the green picture

#### Scenario: Several favourite pictures are all shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card bahnhof-palyaudvar, due now, for the German noun "der Bahnhof" translated as "pályaudvar", whose chosen example "Der Bahnhof ist groß." (Hungarian "A pályaudvar nagy.") has two favourite pictures, a green one and a yellow one
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** two pictures named "A pályaudvar nagy." are shown on the flashcard, the green one and the yellow one

### Requirement: Studying vocabulary cards

Vocabulary cards SHALL be studied like simple cards: they take part in the study session and its
order, are revealed and hidden by clicking anywhere on the flashcard or with the study keys, and are
graded, scheduled, recorded and skipped in the same way.

#### Scenario: A vocabulary card is graded and the next one shown

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready vocabulary cards in the new state: bleiben-maradni for the verb "bleiben" translated as "maradni", due two hours ago, and warten-varni for the verb "warten" translated as "várni", due one hour ago
- **WHEN** the learner starts a study session of goethe-a1, sees the heading "maradni", presses Enter and then presses "Correct"
- **THEN** the flashcard shows the heading "várni" with its answer hidden
- **AND** the product remembers exactly one grading of bleiben-maradni, with the grade Correct
- **AND** bleiben-maradni is in the learning state with 1 repetition

### Requirement: Sentence card front

Before a sentence card is revealed, the flashcard SHALL show the Hungarian translation of the card's
chosen sentence, as plain text exactly as written, together with the chosen sentence's favourite
pictures. The front SHALL NOT show the German sentence, nor its English or Swiss German translations.

#### Scenario: The front shows the Hungarian sentence and its picture

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card a1b2c3d4 from page 5, in the new state and due now, whose chosen sentence is the German "Guten Morgen, wie geht es Ihnen?" translated as "Jó reggelt, hogy van?" in Hungarian and "Good morning, how are you?" in English, with a favourite yellow picture
- **WHEN** the learner opens the study page of speech-a1 and presses "Start study session"
- **THEN** the flashcard shows "Jó reggelt, hogy van?"
- **AND** "Guten Morgen, wie geht es Ihnen?" is not shown
- **AND** "Good morning, how are you?" is not shown
- **AND** a picture named "Jó reggelt, hogy van?" is shown on the flashcard, and it is the yellow picture
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Sentence card back

A revealed sentence card SHALL show the German sentence of its chosen sentence in place of the
Hungarian one, as plain text exactly as written. The pictures stay. It SHALL NOT show the Hungarian,
English or Swiss German translations. Hiding the answer shows the front again.

#### Scenario: The back shows the German sentence and its picture

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card e5f6g7h8 from page 6, in the learning state and due now, whose chosen sentence is the German "Ich fahre jeden Tag mit dem Bus zur Arbeit." translated as "Minden nap busszal járok dolgozni." in Hungarian and "I take the bus to work every day." in English, with a favourite green picture
- **WHEN** the learner opens the study page of speech-a1, presses "Start study session" and clicks "Minden nap busszal járok dolgozni." on the flashcard
- **THEN** the flashcard shows "Ich fahre jeden Tag mit dem Bus zur Arbeit."
- **AND** "Minden nap busszal járok dolgozni." is not shown
- **AND** "I take the bus to work every day." is not shown
- **AND** a picture named "Ich fahre jeden Tag mit dem Bus zur Arbeit." is shown on the flashcard, and it is the green picture
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: Hiding the answer shows the Hungarian sentence again

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with the revealed sentence card whose chosen sentence is the German "Ich fahre jeden Tag mit dem Bus zur Arbeit." translated as "Minden nap busszal járok dolgozni." in Hungarian, with a favourite green picture
- **WHEN** the learner clicks the flashcard
- **THEN** the flashcard shows "Minden nap busszal járok dolgozni."
- **AND** "Ich fahre jeden Tag mit dem Bus zur Arbeit." is not shown
- **AND** a picture named "Minden nap busszal járok dolgozni." is shown, and it is the green picture
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Pictures on sentence cards

A sentence card SHALL show every picture of its chosen sentence that the learner marked as a
favourite, and no other, on both faces: beside the sentence on wide screens and above it on phones
(see "Pictures beside the text on wide screens" and "Pictures above the text on phones"). Each is
named by the sentence the face shows: Hungarian on the front, German on the back. While a picture is
still loading, a placeholder is shown in its place. A card without favourite pictures shows none.

#### Scenario: Only favourite pictures are shown

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card wetter-heute, due now, whose chosen sentence is the German "Das Wetter ist heute sehr schön." translated as "Ma nagyon szép az idő." in Hungarian, with two pictures: a green one marked as favourite and a yellow one not marked as favourite
- **WHEN** the learner starts a study session of speech-a1
- **THEN** exactly one picture is shown on the flashcard, named "Ma nagyon szép az idő.", and it is the green picture
- **WHEN** the learner reveals the card
- **THEN** exactly one picture is shown on the flashcard, named "Das Wetter ist heute sehr schön.", and it is the green picture

#### Scenario: A sentence card without pictures shows only its sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card guten-abend, due now, whose chosen sentence is the German "Guten Abend!" translated as "Jó estét!" in Hungarian, without pictures
- **WHEN** the learner starts a study session of speech-a1
- **THEN** the flashcard shows "Jó estét!" and no picture
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "Guten Abend!" and no picture
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Missing parts of a sentence card

Parts a sentence card does not have SHALL be left out of the flashcard: without a Hungarian
translation the front shows no sentence, only the pictures; a card whose sentence is not chosen (for
example a card imported from JSON, whose sentence is not chosen) shows no sentence and no picture on
either face. Such a card can still be revealed and graded.

#### Scenario: A sentence without a Hungarian translation shows no front sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card ich-gehe, due now, whose chosen sentence is the German "Ich gehe nach Hause." without a Hungarian translation and without pictures
- **WHEN** the learner starts a study session of speech-a1
- **THEN** a flashcard is shown
- **AND** "Ich gehe nach Hause." is not shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "Ich gehe nach Hause."
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: A card whose sentence is not chosen shows no sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card saetze-abend, due now, with the German sentence "Guten Abend!" translated as "Jó estét!" in Hungarian, that is not chosen
- **WHEN** the learner starts a study session of speech-a1
- **THEN** a flashcard is shown
- **AND** "Jó estét!" is not shown
- **WHEN** the learner reveals the card
- **THEN** "Guten Abend!" is not shown
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Studying sentence cards

Sentence cards SHALL be studied like simple cards: they take part in the study session and its
order, are revealed and hidden by clicking anywhere on the flashcard or with the study keys, and are
graded, scheduled, recorded and skipped in the same way.

#### Scenario: A sentence card is graded until it is learned

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card i9j0k1l2 from page 7, in the new state and due now, whose chosen sentence is the German "Das Wetter ist heute sehr schön." translated as "Ma nagyon szép az idő." in Hungarian and "The weather is very nice today." in English, with a favourite yellow picture
- **WHEN** the learner opens the study page of speech-a1 and presses "Start study session"
- **THEN** the flashcard shows "Ma nagyon szép az idő."
- **WHEN** the learner clicks "Ma nagyon szép az idő." and presses "Correct"
- **THEN** the flashcard shows "Ma nagyon szép az idő." again, with its answer hidden
- **AND** the product remembers i9j0k1l2 in the learning state with 1 repetition and one grading with the grade Correct
- **WHEN** the learner clicks "Ma nagyon szép az idő." and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the product remembers i9j0k1l2 in the review state with 2 repetitions

#### Scenario: A sentence card is revealed and graded with the keyboard

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding two ready sentence cards in the new state: guten-abend with the German "Guten Abend!" translated as "Jó estét!", due two hours ago, and danke-schoen with the German "Danke schön!" translated as "Köszönöm szépen!", due one hour ago
- **WHEN** the learner starts a study session of speech-a1, sees "Jó estét!" and presses Enter
- **THEN** the flashcard shows "Guten Abend!" and the button "Incorrect" is shown
- **WHEN** the learner presses j
- **THEN** the flashcard shows "Köszönöm szépen!" with its answer hidden
- **AND** the product remembers exactly one grading of guten-abend, with the grade Incorrect

### Requirement: Gaps in a grammar sentence

The German sentence of a grammar card SHALL mark each word or group of words to practise by
enclosing it in square brackets, for example "Ich gehe [jeden] Tag in die Schule.". Each such
bracketed part is a gap; a sentence may have any number of gaps, including none. The flashcard never
shows the brackets: on it, a gap stands in place of its bracketed words. A pair of brackets with
nothing between them is not a gap and is shown as written.

#### Scenario: Several gaps in one sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card perfekt-zwei, in the new state and due now, whose chosen sentence is the German "Ich [habe] gestern Pizza [gegessen]." translated as "Tegnap pizzát ettem." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Ich", "gestern Pizza" and two gaps
- **AND** "habe" and "gegessen" cannot be read on the flashcard
- **AND** no "[" or "]" is shown
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows the sentence "Ich habe gestern Pizza gegessen." with "habe" and "gegessen" highlighted
- **AND** no "[" or "]" is shown

#### Scenario: A sentence without gaps is shown whole on both faces

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card ohne-luecke, due now, whose chosen sentence is the German "Ich wohne in Berlin." translated as "Berlinben lakom." in Hungarian
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard shows "Ich wohne in Berlin." and no gap
- **WHEN** the learner reveals the card
- **THEN** the flashcard shows "Ich wohne in Berlin." with no highlighted words

### Requirement: Grammar card front

Before a grammar card is revealed, the flashcard SHALL show the German sentence of the card's chosen
sentence with each gap shown as a blank: a visibly marked space roughly as wide as the missing
words, whose words cannot be read, neither on the screen nor by assistive technology, which names
each blank "Gap". The rest of the sentence is shown as written. The grading buttons are not shown.

#### Scenario: Grammar card study shows sentence with gaps on front, full sentence on reveal

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-test-card from page 1, in the new state and due now, whose chosen sentence is the German "Ich gehe [jeden] Tag in die Schule." translated as "Minden nap iskolába megyek." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Ich gehe" and "Tag in die Schule." with one gap between them
- **AND** "jeden" cannot be read on the flashcard
- **AND** the flashcard's "Hungarian translation" reads "Minden nap iskolába megyek."
- **AND** the buttons "Incorrect" and "Correct" are not shown
- **WHEN** the learner clicks "Ich gehe" on the flashcard
- **THEN** the flashcard shows no gap
- **AND** "jeden" is shown highlighted, between "Ich gehe" and "Tag in die Schule."
- **AND** the flashcard's "Hungarian translation" still reads "Minden nap iskolába megyek."
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Grammar card back

A revealed grammar card SHALL show the whole German sentence, with the words of every gap filled in
at their place and highlighted, so the learner sees which words were missing; assistive technology
announces them as highlighted text. Everything else on the card stays as on the front. Hiding the
answer shows the gaps again.

#### Scenario: Hiding the answer shows the gaps again

- **GIVEN** a signed-in learner studying the source "Grammar A1" (identifier grammar-a1) with the revealed grammar card whose chosen sentence is the German "Ich gehe [jeden] Tag in die Schule." translated as "Minden nap iskolába megyek." in Hungarian
- **WHEN** the learner clicks the flashcard
- **THEN** the flashcard shows "Ich gehe" and "Tag in die Schule." with one gap between them
- **AND** "jeden" cannot be read on the flashcard
- **AND** the flashcard's "Hungarian translation" reads "Minden nap iskolába megyek."
- **AND** the buttons "Incorrect" and "Correct" are not shown

### Requirement: Hungarian translation on grammar cards

When the chosen sentence of a grammar card has a Hungarian translation, the flashcard SHALL show it
on both faces, as plain text exactly as written, above the German sentence, named "Hungarian
translation" for assistive technology.

#### Scenario: Grammar card shows Hungarian translation above the sentence on both sides

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-translation-order-card from page 9, in the new state and due now, whose chosen sentence is the German "Wir [fahren] nach Hause." translated as "Hazamegyünk." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Hungarian translation" reads "Hazamegyünk."
- **AND** it is shown above the gap of the sentence
- **WHEN** the learner clicks "Wir" on the flashcard
- **THEN** the flashcard's "Hungarian translation" still reads "Hazamegyünk."
- **AND** it is shown above the highlighted "fahren"

### Requirement: Hint on grammar cards

When a grammar card has a hint, the flashcard SHALL show it on both faces, as plain text exactly as
written, above the Hungarian translation and the German sentence, named "Hint" for assistive
technology. A card without a hint shows nothing named "Hint".

#### Scenario: Grammar card study shows German hint on front when present

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-hint-card from page 5, in the new state and due now, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Hint" reads "sein"
- **WHEN** the learner clicks "Heute" on the flashcard
- **THEN** the flashcard's "Hint" still reads "sein"

#### Scenario: Grammar card study omits hint element when card has no hint

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-no-hint-card from page 6, in the new state and due now, without a hint, whose chosen sentence is the German "Der Hund läuft durch den [Park]." translated as "A kutya átfut a parkon." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Der Hund läuft durch den" followed by one gap
- **AND** "Park" cannot be read on the flashcard
- **AND** nothing named "Hint" is shown on the flashcard

#### Scenario: Grammar card shows hint above the sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-hint-order-card from page 7, in the new state and due now, with the hint "Perfekt", whose chosen sentence is the German "Ich [habe] gegessen." translated as "Ettem." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Hint" reads "Perfekt"
- **AND** it is shown above the gap of the sentence

### Requirement: Grammar topic on grammar cards

When a grammar card has a grammar topic, the flashcard SHALL show the topic's name on both faces, as
a label at the top of the card above everything else, named "Grammar topic" for assistive
technology. A long topic name is cut short on one line rather than wrapping. A card without a
grammar topic shows nothing named "Grammar topic".

#### Scenario: Grammar card shows grammar topic name on both sides

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-topic-card from page 9, in the new state and due now, with the grammar topic "Präsens", whose chosen sentence is the German "Ich [gehe] nach Hause." translated as "Hazamegyek." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard's "Grammar topic" reads "Präsens"
- **WHEN** the learner clicks "Ich" on the flashcard
- **THEN** the flashcard's "Grammar topic" still reads "Präsens"

#### Scenario: Grammar card without grammar topic shows no topic

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card no-topic-card from page 10, in the new state and due now, without a grammar topic, whose chosen sentence is the German "Wir [lernen] Deutsch." translated as "Németül tanulunk." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** a flashcard is shown
- **AND** nothing named "Grammar topic" is shown on the flashcard

### Requirement: Missing parts of a grammar card

Parts a grammar card does not have SHALL be left out of the flashcard. Without a Hungarian
translation, nothing named "Hungarian translation" is shown. A card whose sentence is not chosen
(such as a card imported from JSON) shows no sentence and no Hungarian translation on either face,
but still its hint and grammar topic. Such a card can still be revealed and graded.

#### Scenario: A sentence without a Hungarian translation shows only the sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card ohne-ungarisch, due now, whose chosen sentence is the German "Sie [kauft] Brot." without a Hungarian translation
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard shows "Sie" and "Brot." with one gap between them
- **AND** nothing named "Hungarian translation" is shown
- **WHEN** the learner reveals the card
- **THEN** "kauft" is shown highlighted
- **AND** nothing named "Hungarian translation" is shown

#### Scenario: A card whose sentence is not chosen shows no sentence

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card json-grammar-1, due now, with the grammar topic "Perfekt" and the hint "Use sein with movement verbs.", whose German sentence "Ich [bin] gestern nach Hause gegangen." translated as "Tegnap hazamentem." in Hungarian is not chosen
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard's "Grammar topic" reads "Perfekt" and its "Hint" reads "Use sein with movement verbs."
- **AND** "Tegnap hazamentem." and "gestern nach Hause gegangen." are not shown
- **WHEN** the learner reveals the card
- **THEN** "Ich bin gestern nach Hause gegangen." and "Tegnap hazamentem." are not shown
- **AND** the buttons "Incorrect" and "Correct" are shown

### Requirement: Flashcard size

The flashcard SHALL take the same size on a given screen whatever card it shows, its type, its face
and whether it has pictures or not, so the card does not jump in size from one card to the next or
when it is revealed; content too long for the card scrolls inside the card (see "Long cards scroll
inside themselves").

#### Scenario: Grammar card without image keeps the same size as image cards

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-size-card from page 8, due now, without pictures, whose chosen sentence is the German "Ich [lese] ein Buch." translated as "Könyvet olvasok." in Hungarian
- **AND** the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card speech-size-card, due now, whose chosen sentence is the German "Ich lese ein Buch." translated as "Könyvet olvasok." in Hungarian, with a favourite yellow picture
- **WHEN** the learner opens the study page of grammar-a1, presses "Start study session" and sees the "Hungarian translation" "Könyvet olvasok."
- **AND** then, on the same screen, opens the study page of speech-a1, presses "Start study session" and sees the yellow picture on the flashcard
- **THEN** the sentence card's flashcard has exactly the same position, width and height as the grammar card's flashcard had

#### Scenario: Revealing a card does not change its size

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) on a screen 390 pixels wide and 844 pixels high, with the sentence card "Könyvet olvasok." shown and its answer hidden
- **WHEN** the learner reveals the card
- **THEN** the flashcard has exactly the same position, width and height as before

### Requirement: Studying grammar cards

Grammar cards SHALL be studied like simple cards: they take part in the study session and its
order, are revealed and hidden by clicking anywhere on the flashcard or with the study keys, and are
graded, scheduled, recorded and skipped in the same way.

#### Scenario: Grammar card grading functionality

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding only the ready grammar card grammar-grade-card from page 2, in the new state and due now, whose chosen sentence is the German "Er [trinkt] jeden Morgen Kaffee." translated as "Minden reggel kávét iszik." in Hungarian
- **WHEN** the learner opens the study page of grammar-a1 and presses "Start study session"
- **THEN** the flashcard shows "Er" and "jeden Morgen Kaffee." with one gap between them, and "trinkt" cannot be read
- **WHEN** the learner clicks "Er" on the flashcard and presses "Correct"
- **THEN** the flashcard shows the same card again, with its gap hidden
- **AND** the product remembers grammar-grade-card in the learning state with 1 repetition and one grading with the grade Correct
- **WHEN** the learner clicks "Er" on the flashcard and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the product remembers grammar-grade-card in the review state with 2 repetitions

#### Scenario: A grammar card is revealed and graded with the keyboard

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding two ready grammar cards in the new state: lesen-buch with the German "Ich [lese] ein Buch." translated as "Könyvet olvasok.", due two hours ago, and lernen-deutsch with the German "Wir [lernen] Deutsch." translated as "Németül tanulunk.", due one hour ago
- **WHEN** the learner starts a study session of grammar-a1, sees "Könyvet olvasok." and presses Enter
- **THEN** "lese" is shown highlighted and the button "Incorrect" is shown
- **WHEN** the learner presses j
- **THEN** the flashcard shows "Németül tanulunk." with its gap hidden
- **AND** the product remembers exactly one grading of lesen-buch, with the grade Incorrect

### Requirement: Card limit of a session

A source added through the "Add Source" dialog SHALL have a card limit, a number of at least 1
(50 unless the learner changed it, see the `source-management` capability). When a day's session of the source starts, it SHALL
take the cards that qualify (see "Starting a study session") earliest due first, up to the card
limit; the later due cards are left out of that day's session.

#### Scenario: Study session respects source card limit

- **GIVEN** a signed-in learner with the JSON source "Limited Source" (identifier limited-source, card type Vocabulary, card limit 3, new-card limit 50) holding five ready vocabulary cards in the new state: wort1 translated as "szó1", due yesterday; wort2 translated as "szó2", due 2 days ago; wort3 translated as "szó3", due 3 days ago; wort4 translated as "szó4", due 4 days ago; and wort5 translated as "szó5", due 5 days ago
- **WHEN** the learner opens the study page of limited-source and presses "Start study session"
- **THEN** a flashcard showing "szó5" is shown
- **AND** today's session of limited-source holds exactly three cards: wort5, wort4 and wort3
- **AND** the "Limited Source" tile on the home page shows a count of 3 labelled "New"

### Requirement: New-card limit of a session

A source added through the "Add Source" dialog SHALL have a new-card limit, a number of at least
1 (50 unless the learner changed it). Of the cards a starting session takes within the card limit, it SHALL keep every card
that is not new and at most the new-card limit of cards in the new state, the earliest due ones.
New cards left out are not replaced by other cards, so a session can hold fewer cards than the card
limit while more cards are due.

#### Scenario: Study session respects source new card limit

- **GIVEN** a signed-in learner with the JSON source "New Limited Source" (identifier new-limited-source, card type Vocabulary, card limit 50, new-card limit 2) holding five ready vocabulary cards: in the new state, neuwort1 translated as "újszó1", due yesterday, neuwort2 translated as "újszó2", due 2 days ago, and neuwort3 translated as "újszó3", due 3 days ago; and in the review state with 3 repetitions, altwort1 translated as "régiszó1", due yesterday, and altwort2 translated as "régiszó2", due 2 days ago
- **WHEN** the learner opens the study page of new-limited-source and presses "Start study session"
- **THEN** a flashcard showing "régiszó2" is shown
- **AND** today's session of new-limited-source holds exactly four cards: altwort1, altwort2, neuwort3 and neuwort2
- **AND** neuwort1 is not in the session
- **AND** the "New Limited Source" tile on the home page shows a count of 2 labelled "New" and a count of 2 labelled "Review"

#### Scenario: The card limit is applied before the new-card limit

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 3, new-card limit 1) holding four ready simple cards: erst-elso with the front "első" and zweit-masodik with the front "második", both in the new state and due 3 and 2 days ago; and dritt-harmadik with the front "harmadik" and viert-negyedik with the front "negyedik", both in the review state with 3 repetitions and due yesterday at 08:00 and yesterday at 09:00, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "harmadik"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "első"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "első" again
- **AND** "második" and "negyedik" have not been shown at any time during the session

### Requirement: Limits apply when a session starts

The card limit and the new-card limit SHALL be applied when a day's session starts. Changing them
later SHALL NOT add cards to a session already started that day or take any out; they then only count
for cards that join it afterwards (see "Limits for cards joining today's session" in `card-audio`). A
session of a later day follows the limits as they are then.

#### Scenario: Changing the limits does not change a session already started

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding three ready simple cards in the new state: eins-egy with the front "egy", due yesterday at 08:00; zwei-ketto with the front "kettő", due yesterday at 09:00; and drei-harom with the front "három", due yesterday at 10:00
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner opens "Edit" for "Goethe A1" on the Sources page, enters 1 as "Card Limit" and clicks "Update"
- **AND** opens the home page
- **THEN** the "Goethe A1" tile shows a count of 3 labelled "New"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the flashcard shows "egy"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "kettő"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the flashcard shows "három"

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

### Requirement: Study queue dots

While a session is studied, the grading area below the flashcard SHALL show one dot for each card
left in the session: every card of the session that is still ready to study and still due before
the end of the learner's current day, the card being shown included. The dots SHALL be shown
whether the answer is hidden or revealed, without any visible text or number. Assistive technology
SHALL find them as a list named "Study queue" within a group named "Due cards".

#### Scenario: One labelled dot per due card in each state

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding ten ready vocabulary cards due yesterday: three in the new state, two in the learning state, one in the review state and four in the relearning state
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the group "Due cards" shows exactly ten dots: three labelled "State: New", two labelled "State: Learning", one labelled "State: Review" and four labelled "State: Relearning"
- **AND** the group "Due cards" shows no text

#### Scenario: The dots are shown before and after the answer is revealed

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **WHEN** the learner starts a study session of ckad-prep and sees "What is a Pod?" with its answer hidden
- **THEN** two dots are shown and no grading button is shown
- **WHEN** the learner reveals the card
- **THEN** the same two dots are shown in the same place
- **AND** the buttons "Incorrect" and "Correct" are shown

#### Scenario: Cards left out of the session or no longer ready have no dot

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple, card limit 3) holding four ready simple cards in the new state, with the fronts "What is a Pod?" due four hours ago, "What is a Service?" due three hours ago, "What is a Job?" due two hours ago and "What is a Node?" due one hour ago
- **WHEN** the learner starts a study session of ckad-prep
- **THEN** three dots are shown
- **WHEN** the card "What is a Service?" is turned back into a draft, and the learner reloads the page and presses "Continue study session"
- **THEN** two dots are shown

### Requirement: Colour and label of a dot

Each dot SHALL have the colour of its card's current learning state, the same colours as the due
counts of the home page: blue for New, green for Learning, amber for Review and red for Relearning.
Each dot SHALL be labelled "State: " followed by the state's name for assistive technology, and
pointing at it with the mouse SHALL show the state's name, followed by " — Current card" for the
card being shown.

#### Scenario: Each state has its own colour

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding four ready simple cards: one in the learning state due four days ago, one in the review state due three days ago, one in the relearning state due two days ago and one in the new state due yesterday
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the dots are, in order, green labelled "State: Learning", amber labelled "State: Review", red labelled "State: Relearning" and blue labelled "State: New"

#### Scenario: Pointing at a dot names its state

- **GIVEN** a signed-in learner studying the JSON source "Goethe A1" (identifier goethe-a1), whose session has two cards left: the one being shown in the learning state, then one in the new state
- **WHEN** the learner points at the first dot with the mouse
- **THEN** "Learning — Current card" is shown for it
- **WHEN** the learner points at the second dot
- **THEN** "New" is shown for it

### Requirement: Order of the dots

The dots SHALL be in the order of the session (see "Order of the session"), so the first dot is the
card being shown and the last one the card that comes last. A session studied together SHALL show
the cards of both people together, in the order of their turns.

#### Scenario: The dots are in the order of the session

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 50) holding three ready simple cards: neu-uj with the front "új", in the new state, due three days ago; alt-regi with the front "régi", in the review state with 3 repetitions, due yesterday; and lern-tanul with the front "tanul", in the learning state, due two days ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "tanul"
- **AND** the dots are labelled, in order, "State: Learning", "State: Review", "State: New"

### Requirement: Dot of the current card

The dot of the card being shown SHALL be larger than the others (one and a half times their size)
and outlined, and SHALL be marked for assistive technology as the current step of the list. No other
dot is. The flashcard itself SHALL NOT show the card's learning state.

#### Scenario: Only the current card's dot is larger and marked

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding two ready vocabulary cards in the review state with 3 repetitions: one translated as "Szó 0", due two days ago, and one translated as "Szó 1", due yesterday
- **WHEN** the learner starts a study session of goethe-a1 and sees "Szó 0"
- **THEN** the first dot is one and a half times the size of the second, outlined and marked as the current step
- **AND** the second dot is neither outlined nor marked as the current step
- **AND** the flashcard shows no label starting with "State:"

### Requirement: Dots follow the session

After each grading or skip the dots SHALL show the session as it then is: the dot of a card that
stays in the session moves to the end, in the colour of the state the card now has; the dot of a
card that leaves the session disappears; and the next card's dot becomes the current one.
Continuing a session SHALL show the dots of the cards left in it, in the order it has reached.

#### Scenario: Dots follow a session studied alone through grading, skipping and continuing

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Dot queue" (identifier dot-queue, card type Vocabulary, card limit 3) without a learning partner, holding four ready vocabulary nouns in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 5 days ago: "Wort 0" translated as "Szó 0", due 4 days ago; "Wort 1" ("Szó 1"), due 3 days ago; "Wort 2" ("Szó 2"), due 2 days ago; and "Wort 3" ("Szó 3"), due yesterday
- **WHEN** the learner opens the study page of dot-queue and presses "Start study session"
- **THEN** the flashcard shows "Szó 0" and three dots are shown, all labelled "State: Review", the first marked as current
- **WHEN** the learner presses h and then "Incorrect"
- **THEN** the flashcard shows "Szó 1"
- **AND** the dots are, in order, "State: Review", "State: Review", "State: Relearning", the first marked as current and the last not
- **WHEN** the learner presses h and then "Correct"
- **THEN** the flashcard shows "Szó 2"
- **AND** two dots are left, in order "State: Review", "State: Relearning", the first marked as current
- **WHEN** the learner presses h, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "Szó 0"
- **AND** the dots are, in order, "State: Relearning", "State: Review", the first marked as current
- **WHEN** the learner reloads the page and presses "Continue study session"
- **THEN** the flashcard shows "Szó 0"
- **AND** the dots are, in order, "State: Relearning", "State: Review", the first marked as current

#### Scenario: Dots follow a session studied together through both people's turns

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Dot partner" and the JSON source "Dot queue" (identifier dot-queue, card type Vocabulary, card limit 3) with "Dot partner" as its learning partner, holding four ready vocabulary nouns in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 5 days ago with no grading remembered for either person: "Szó 0" due 4 days ago, "Szó 1" due 3 days ago, "Szó 2" due 2 days ago and "Szó 3" due yesterday
- **WHEN** the learner opens the study page of dot-queue and presses "Start study session"
- **THEN** three dots are shown, all labelled "State: Review", the first marked as current
- **AND** the session's order is "Szó 0", "Szó 2", "Szó 1" when "Test" starts, and "Szó 2", "Szó 0", "Szó 1" when "Dot partner" starts
- **WHEN** the learner presses h and then "Incorrect"
- **THEN** the flashcard shows the session's second card and the turn indicator shows the other person
- **AND** the dots are, in order, "State: Review", "State: Review", "State: Relearning", the first marked as current and the last not
- **WHEN** the learner presses h and then "Correct"
- **THEN** the flashcard shows the session's third card
- **AND** two dots are left, in order "State: Review", "State: Relearning", the first marked as current
- **WHEN** the learner presses h, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows the session's first card again
- **AND** the dots are, in order, "State: Relearning", "State: Review", the first marked as current
- **WHEN** the learner reloads the page and presses "Continue study session"
- **THEN** the dots are, in order, "State: Relearning", "State: Review", the first marked as current

#### Scenario: A failed grading leaves the dots unchanged

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep) with two simple cards in the new state left in the session, the first one, "What is a Pod?", shown and revealed
- **WHEN** the learner presses "Correct" and saving the grading fails
- **THEN** two dots labelled "State: New" are still shown, the first marked as current

### Requirement: When no dots are shown

No dot SHALL be shown before a session is started or continued, while it is being started, or when
the session has no card left ("All caught up!"). Switching to another source SHALL remove the dots
of the source left; once that other source's session is started or continued, its own dots are
shown.

#### Scenario: No dots before the session starts

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the button "Start study session" is shown
- **AND** no dot is shown

#### Scenario: The dots disappear when the last review card is completed

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card dot-progress-review for the verb "lernen" translated as "tanulni" (Hungarian), "learn" (English) and "lerne" (Swiss German), in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, due now
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** exactly one dot is shown, labelled "State: Review"
- **WHEN** the learner clicks the flashcard heading "tanulni" and presses "Correct"
- **THEN** the heading "All caught up!" is shown
- **AND** no dot is shown

#### Scenario: The dots change with the source

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), both card type Vocabulary, all their cards ready and due yesterday
- **AND** goethe-a1 holds three cards in the new state and two in the learning state, and goethe-a2 one in the new state and four in the learning state
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** three dots labelled "State: New" and two labelled "State: Learning" are shown
- **WHEN** the learner presses the button "Goethe A1" and chooses "Goethe A2"
- **THEN** the button "Start study session" is shown and no dot is shown
- **WHEN** the learner presses "Start study session"
- **THEN** one dot labelled "State: New" and four labelled "State: Learning" are shown

### Requirement: Dots stay while the next card is fetched

While a grading or skip is being saved and while the next card is being fetched, the dots SHALL stay
visible as they were, the same dot still marked as current, although the loading placeholder takes
the card's place. They change only when the next card is known.

#### Scenario: Dots stay in place while the next card is fetched

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Slow queue" (identifier slow-queue, card type Vocabulary) holding two ready vocabulary nouns in the new state: "first" translated as "first", due two hours ago, and "second" translated as "second", due one hour ago
- **AND** the learner has started a study session of slow-queue, sees "first" and two dots labelled "State: New", and the product takes long to fetch the next card
- **WHEN** the learner presses h and then "Incorrect"
- **THEN** while the next card is being fetched, two dots are still shown, the first marked as current
- **WHEN** the next card has been fetched
- **THEN** the flashcard shows "second"
- **AND** the dots are, in order, "State: New", "State: Learning", the first marked as current
- **AND** neither dot has disappeared at any time in between

### Requirement: Movement of the dots

When the dots change after a grading or skip, each dot SHALL glide from its old place to its new one,
change its colour and size gradually, and fade away when its card leaves the session, so the learner
can follow what became of each card. For people whose device asks for reduced motion, all these
changes SHALL happen at once, without movement.

#### Scenario: A graded card's dot glides to the end

- **GIVEN** a signed-in learner whose device does not ask for reduced motion, studying the JSON source "Dot queue" (identifier dot-queue) with three cards in the review state left in the session, the first one revealed
- **WHEN** the learner presses "Incorrect"
- **THEN** the first card's dot moves gradually to the last place while it turns from amber to red
- **AND** the other two dots move gradually one place forward

#### Scenario: Reduced motion changes the dots at once

- **GIVEN** a signed-in learner whose device asks for reduced motion, studying the JSON source "Dot queue" (identifier dot-queue) with three cards in the review state left in the session, the first one revealed
- **WHEN** the learner presses "Incorrect" and the next card is shown
- **THEN** the dots are at once in the order "State: Review", "State: Review", "State: Relearning", without any movement

### Requirement: Room for large queues

Every card left SHALL have its dot, however many there are. The dots wrap onto further rows as
needed within an area at most 60 pixels high; when they need more, the area SHALL scroll up and down
inside itself, never sideways, so the dots do not push the flashcard, the grading buttons or the
header out of place.

#### Scenario: Fifty dots stay within a bounded area

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary, card limit 50, new-card limit 50) holding 100 ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1 on a screen 768 pixels wide and 1024 pixels high and presses "Start study session"
- **THEN** exactly 50 dots labelled "State: New" are shown
- **AND** the area of the dots is more than 200 pixels wide, more than 8 and at most 60 pixels high, and does not scroll sideways
- **AND** the button "Goethe A1" in the header is inside the visible screen

#### Scenario: More dots than fit are reached by scrolling the area

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary, card limit 100, new-card limit 100) holding 100 ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner opens the study page of goethe-a1 on a screen 390 pixels wide and 844 pixels high and presses "Start study session"
- **THEN** the area of the dots holds 100 dots, is at most 60 pixels high and does not scroll sideways
- **WHEN** the learner scrolls inside the area to its end
- **THEN** the last dot is visible

### Requirement: Place of the dots

On screens at least 768 pixels wide the dots SHALL be on the left of the grading area, starting at
its left edge, in the same row as the "Incorrect" and "Correct" buttons and before them. On narrower
screens they SHALL take a row of their own over the full width of the grading area, below the
buttons.

#### Scenario: Dots are beside the buttons on a tablet or desktop

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner starts a study session of goethe-a1 on a screen 768 pixels wide and 1024 pixels high and reveals the card
- **THEN** the dots are in the same row as the button "Incorrect", entirely to the left of it
- **AND** the first dot is at the left edge of the grading area
- **AND** the same is true on a screen 1400 pixels wide and 900 pixels high

#### Scenario: Dots are below the buttons on a phone

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding three ready vocabulary cards in the new state, due yesterday
- **WHEN** the learner starts a study session of goethe-a1 on a screen 390 pixels wide and 844 pixels high and reveals the card
- **THEN** the dots are entirely below the buttons "Incorrect" and "Correct"
- **AND** the area of the dots is as wide as the grading area

### Requirement: Confetti when all is caught up

Whenever the study page comes to show "All caught up!" (see "All caught up"), colourful confetti
SHALL fall over the whole visible page, once, and disappear by itself. The confetti is decoration
only: it SHALL NOT keep the learner from using anything on the page while it falls, and assistive
technology SHALL NOT announce it. It is not shown before a session is started or continued, nor
while a card is shown.

#### Scenario: Confetti celebration appears when all cards are caught up

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card confetti-test-card for the verb "feiern" translated as "ünnepelni" (Hungarian), "to celebrate" (English) and "fiire" (Swiss German), in the new state, due now, at a time of day at least 10 minutes before the learner's midnight
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows the heading "ünnepelni" and no confetti is shown
- **WHEN** the learner clicks the heading "ünnepelni" and presses "Correct"
- **AND** the card is shown again, and the learner clicks the heading "ünnepelni" and presses "Correct" again
- **THEN** the text "All caught up!" is shown
- **AND** confetti is shown over the page

#### Scenario: The page can be used while the confetti falls

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "Goethe A2" (identifier goethe-a2), whose session of goethe-a1 has just reached "All caught up!", the confetti still falling
- **WHEN** the learner presses the button "Goethe A1" in the header and chooses "Goethe A2"
- **THEN** the study page of goethe-a2 is shown with the button "Start study session"
- **AND** no confetti is shown

### Requirement: Session statistics

Below the texts of the "All caught up!" page, the page SHALL show the statistics of the source's
study session of the learner's current day, in a region named "Session statistics": the total time,
the average time per card, the number of good and of struggled cards, and the accuracy. They SHALL
NOT be shown before a session is started or continued, nor while a card is shown.

#### Scenario: Session statistics appear after completing all cards

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) without a learning partner, holding two ready vocabulary cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered: the feminine noun "Statistik" translated as "statisztika" (Hungarian), "statistics" (English) and "Statistik" (Swiss German), due two hours ago, and the neuter noun "Ergebnis" translated as "eredmény" (Hungarian), "result" (English) and "Ergebnis" (Swiss German), due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** no region "Session statistics" is shown
- **WHEN** the learner clicks the heading "statisztika" and presses "Correct"
- **AND** clicks the heading "eredmény" and presses "Incorrect"
- **AND** clicks the heading "eredmény", shown again, and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the region "Session statistics" is shown
- **AND** "Total time" and "Average per card" each show a time in seconds, such as "3s"
- **AND** "Good reviews" shows "1"
- **AND** "Struggled reviews" shows "1"
- **AND** "Accuracy" shows "50%" and its bar is half filled

#### Scenario: The statistics are shown again when returning the same day

- **GIVEN** a signed-in learner who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) studied alone, with "Good reviews" showing "1", "Struggled reviews" showing "1" and "Accuracy" showing "50%"
- **WHEN** the learner reloads the page
- **THEN** the heading "Welcome back!" is shown and no region "Session statistics" is shown
- **WHEN** the learner presses "Continue study session"
- **THEN** the text "All caught up!" and confetti are shown
- **AND** "Good reviews" shows "1", "Struggled reviews" shows "1" and "Accuracy" shows "50%"

#### Scenario: Statistics of a session in which nothing was graded

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding only the ready simple card ckad-pod in the review state, due in 5 days
- **WHEN** the learner opens the study page of ckad-prep and presses "Start study session"
- **THEN** the text "All caught up!" and confetti are shown
- **AND** "Total time" shows "0s" and "Average per card" shows "0s"
- **AND** "Good reviews" shows "0", "Struggled reviews" shows "0" and "Accuracy" shows "0%"

### Requirement: Figures of the statistics

Each figure SHALL be a group with a name, a visible label and its value: "Total time" (labelled
"Total time"), "Average per card" ("Avg per card"), "Good reviews" ("Good"), "Struggled reviews"
("Struggled") and "Accuracy" ("Accuracy"). The accuracy is shown as a percentage and as a bar filled
to that percentage.

#### Scenario: Each figure has its label

- **GIVEN** a signed-in learner whose session of today of the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple), studied alone, held four cards, each graded once today, three Correct and one Incorrect, each after 5000 milliseconds to reveal the answer, and has no card left
- **WHEN** the learner opens the study page of ckad-prep and presses "Continue study session"
- **THEN** the group "Total time" shows "20s" labelled "Total time"
- **AND** the group "Average per card" shows "5s" labelled "Avg per card"
- **AND** the group "Good reviews" shows "3" labelled "Good"
- **AND** the group "Struggled reviews" shows "1" labelled "Struggled"
- **AND** the group "Accuracy" shows "75%" labelled "Accuracy", with a bar filled to 75%

### Requirement: Gradings the statistics count

The statistics SHALL be made from the gradings, since the start of the learner's current day in
their time zone, of the cards of the source's session of that day. All the gradings of one card by
one person SHALL count together as one result, however often the card came back. Gradings of other
days and of cards outside the session SHALL NOT count, and a skipped card counts only once it is
graded.

#### Scenario: Only today's gradings of the session's cards count

- **GIVEN** a signed-in learner with the JSON sources "CKAD Prep" (identifier ckad-prep, card type Simple) and "Goethe A1" (identifier goethe-a1, card type Simple), neither with a learning partner
- **AND** ckad-prep holds only the ready simple card ckad-pod with the front "What is a Pod?", in the relearning state at its first relearning step with a stability of 10, a difficulty of 5 and 3 repetitions, due now, whose last grading, Incorrect after 20 seconds, was yesterday at 23:59 in the learner's time zone
- **AND** the learner has today graded one card in a session of goethe-a1 Incorrect
- **WHEN** the learner starts a study session of ckad-prep, reveals "What is a Pod?" 4 seconds after it is shown and presses "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** "Total time" shows "4s"
- **AND** "Good reviews" shows "1", "Struggled reviews" shows "0" and "Accuracy" shows "100%"

#### Scenario: A card graded several times counts once

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep and grades "What is a Pod?" Correct both times it is shown
- **THEN** the text "All caught up!" is shown
- **AND** "Good reviews" shows "1", "Struggled reviews" shows "0" and "Accuracy" shows "100%"

### Requirement: Good, struggled and accuracy

A result SHALL count as struggled when at least one of its gradings has a grade below Good (Again,
which "Incorrect" gives, or Hard), even if the card was answered correctly before or afterwards, and
as good otherwise. The accuracy SHALL be the share of good results among all results, rounded to a
whole percent, and 0% when there is no result.

#### Scenario: One wrong answer makes a card struggled

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-prep and grades "What is a Pod?", each time it is shown, first Correct, then Incorrect, then Correct and then Correct
- **THEN** the text "All caught up!" is shown
- **AND** "Good reviews" shows "0", "Struggled reviews" shows "1" and "Accuracy" shows "0%"

#### Scenario: Accuracy is rounded to a whole percent

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding three ready simple cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, with the fronts "What is a Pod?" due three hours ago, "What is a Service?" due two hours ago and "What is a Job?" due one hour ago
- **WHEN** the learner starts a study session of ckad-prep, grades "What is a Pod?" and "What is a Service?" Correct, "What is a Job?" Incorrect and, when it is shown again, Correct
- **THEN** "Good reviews" shows "2", "Struggled reviews" shows "1" and "Accuracy" shows "67%"

### Requirement: Total and average time

The total time SHALL be the sum, over all results, of the time to reveal (see "Time to reveal") of
the result's first grading of the day; the times of its later gradings are left out, and a grading
without a remembered time counts as no time. The average per card SHALL be the total time divided by
the number of results, or no time when there is none.

#### Scenario: Only the first time a card is answered counts

- **GIVEN** a signed-in learner, at a time of day at least 10 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding two ready simple cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago, with the fronts "What is a Pod?" due two hours ago and "What is a Service?" due one hour ago
- **WHEN** the learner starts a study session of ckad-prep, reveals "What is a Pod?" 4 seconds after it is shown and presses "Correct"
- **AND** reveals "What is a Service?" 8 seconds after it is shown and presses "Incorrect"
- **AND** reveals "What is a Service?", shown again, 30 seconds after it is shown and presses "Correct"
- **THEN** "Total time" shows "12s"
- **AND** "Average per card" shows "6s"

### Requirement: How times are written

Times in the statistics SHALL be rounded to whole seconds, half a second upwards. A time below one
minute is written as its seconds, such as "45s"; a time of a minute or more as minutes and seconds,
such as "2m 5s" or "1m 0s". An hour or more is still written in minutes, such as "61m 5s".

#### Scenario: Times of a minute or more show minutes and seconds

- **GIVEN** a signed-in learner whose session of today of the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple), studied alone, held two cards, each graded once today, Correct, one after 95000 and the other after 30000 milliseconds to reveal the answer, and has no card left
- **WHEN** the learner opens the study page of ckad-prep and presses "Continue study session"
- **THEN** "Total time" shows "2m 5s"
- **AND** "Average per card" shows "1m 3s"

#### Scenario: Full minutes and more than an hour

- **GIVEN** a signed-in learner whose sessions of today of the JSON sources "CKAD Prep" (identifier ckad-prep) and "Goethe A1" (identifier goethe-a1), both studied alone, each held one card, graded once today, Correct, the one of ckad-prep after 59600 and the one of goethe-a1 after 3665000 milliseconds to reveal the answer, and have no card left
- **WHEN** the learner opens the study page of ckad-prep and presses "Continue study session"
- **THEN** "Total time" shows "1m 0s"
- **WHEN** the learner opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** "Total time" shows "61m 5s"

### Requirement: Statistics per person when studying together

After a session studied together with a learning partner, the region "Session statistics" SHALL show,
in place of the figures for the whole session, the same five figures for each person who graded at
least one card of it, made only from that person's results, the learner's first. When nobody graded
a card, the figures for the whole session are shown as for a session studied alone.

#### Scenario: Session statistics show each person when studying with a partner

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner
- **AND** goethe-a1 holds two ready vocabulary cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded earlier today with no grading remembered for either person: the masculine noun "Partner" translated as "partner" (Hungarian), "partner" (English) and "Partner" (Swiss German), due two hours ago, and the masculine noun "Freund" translated as "barát" (Hungarian), "friend" (English) and "Fründ" (Swiss German), due one hour ago
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the turn indicator shows the starter, "Test" or "Alice"
- **WHEN** the card is graded "Correct" on the turn of "Test" (the card "partner") and "Incorrect" on the turn of "Alice" (the card "barát"), in the order of their turns
- **AND** the card "barát" is shown again, on the turn of "Alice", and graded "Correct"
- **THEN** the text "All caught up!" is shown
- **AND** the region "Session statistics" shows the group "Test statistics", in which "Total time" and "Average per card" each show a time in seconds, "Good reviews" shows "1", "Struggled reviews" shows "0" and "Accuracy" shows "100%"
- **AND** after it the group "Alice statistics", in which "Total time" and "Average per card" each show a time in seconds, "Good reviews" shows "0", "Struggled reviews" shows "1" and "Accuracy" shows "0%"
- **AND** no figures for the whole session are shown

#### Scenario: A card that changed hands counts for both people

- **GIVEN** a learner signed in as "Test User", at a time of day at least 10 minutes before the learner's midnight, with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding only the ready vocabulary card lernen-tanulni translated as "tanulni", in the new state, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals "tanulni" 4 seconds after it is shown and presses "Correct"
- **AND** the card is shown again on the other person's turn, is revealed 2 seconds after it is shown and graded "Correct"
- **THEN** the starter's group shows "Total time" as "4s", "Good reviews" as "1" and "Accuracy" as "100%"
- **AND** the other person's group shows "Total time" as "2s", "Good reviews" as "1" and "Accuracy" as "100%"

#### Scenario: A person who graded nothing has no figures

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner, holding only the ready vocabulary card lernen-tanulni translated as "tanulni", in the review state with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 10 days ago, due now
- **WHEN** the learner starts a study session of goethe-a1, reveals the card and presses "Correct"
- **THEN** the region "Session statistics" shows only the group of the starter, "Test statistics" or "Alice statistics"

#### Scenario: Nobody graded a card in a session studied together

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) with "Alice" as its learning partner and no card due today
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the region "Session statistics" shows "Total time" as "0s", "Average per card" as "0s", "Good reviews" as "0", "Struggled reviews" as "0" and "Accuracy" as "0%"
- **AND** neither "Test statistics" nor "Alice statistics" is shown

#### Scenario: A deleted partner's results count for the learner

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", "Test statistics" showing "Good reviews" as "1" and "Struggled reviews" as "0", and "Alice statistics", for another card, showing "Good reviews" as "0" and "Struggled reviews" as "1"
- **WHEN** the learner deletes "Alice" on the Learning Partners page, returns to the study page of goethe-a1 and presses "Continue study session"
- **THEN** the region "Session statistics" shows only the group "Test statistics", with "Good reviews" as "1", "Struggled reviews" as "1" and "Accuracy" as "50%"

### Requirement: Names in the statistics

Each person's figures SHALL be a group named with the person's name followed by "statistics", such as
"Alice statistics", under a heading with the name: the partner's name, or the learner's first name
as the turn indicator shows it (see "Name shown for the learner's turn" in `learning-partners`).

#### Scenario: Each person's figures carry their name

- **GIVEN** a learner whose sign-in provides the first name "Anna" and the full name "Anna Maria Schmidt", who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", each having graded at least one card
- **WHEN** the learner opens the study page of goethe-a1 and presses "Continue study session"
- **THEN** the group "Anna statistics" is shown with the heading "Anna"
- **AND** the group "Alice statistics" is shown with the heading "Alice"

### Requirement: Place of each person's statistics

The figures of two people SHALL be side by side where the screen has room for both, and one below
the other on a phone. The "All caught up!" page SHALL never need sideways scrolling to read them.

#### Scenario: Two people's statistics on a desktop and on a phone

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the JSON source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", each having graded at least one card
- **WHEN** the learner continues the session on a screen 1400 pixels wide and 900 pixels high
- **THEN** the groups "Test statistics" and "Alice statistics" are side by side
- **WHEN** the learner continues the session on a screen 390 pixels wide and 844 pixels high
- **THEN** the group "Alice statistics" is below the group "Test statistics"
- **AND** the page does not scroll sideways

### Requirement: When the statistics cannot be loaded

If the statistics cannot be loaded, the failure SHALL be reported as every failed request is (see
"Failed requests are reported" in `app-shell`), and the "All caught up!" page SHALL stay, with its
texts and confetti, without the statistics.

#### Scenario: Failed statistics leave the celebration in place

- **GIVEN** a signed-in learner studying the JSON source "CKAD Prep" (identifier ckad-prep) whose session has one card left, in the review state, shown and revealed
- **WHEN** the learner presses "Correct" and loading the statistics fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the text "All caught up!" and confetti are shown
- **AND** no region "Session statistics" is shown

### Requirement: Who may see session statistics

Seeing the statistics of a study session SHALL require a signed-in learner allowed to read their
decks; anyone else is refused as forbidden.

#### Scenario: Session statistics require permission to read decks

- **GIVEN** a signed-in learner who may not read decks, and the JSON source "CKAD Prep" (identifier ckad-prep) with a study session of today
- **WHEN** the learner's request asks for the statistics of today's study session of ckad-prep
- **THEN** the request is refused as forbidden

### Requirement: The study page fits the screen

While a card is studied, the header, the flashcard and the grading controls SHALL together fill
exactly the visible screen, on every screen from a phone to a desktop, for every card type and on
both faces. The page SHALL NOT scroll in any direction: the header stays at the top and the grading
controls at the bottom, whatever the learner scrolls.

#### Scenario: A vocabulary card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Study layout" (identifier layout, card type Vocabulary) holding only the ready vocabulary card strategy-card, in the new state and due now, for the verb "abdecken" translated as "lefed, befed" (Hungarian) and "to cover" (English), with the forms "deckt ab", "deckte ab" and "hat abgedeckt", whose chosen example is "Die Tabelle deckte das Thema nicht ab." (Hungarian "A táblázat nem fedte le a témát.") with a favourite yellow picture
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "lefed, befed" and is entirely inside the visible screen
- **AND** the picture on the flashcard is entirely visible
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "lefed, befed" on the flashcard
- **THEN** the flashcard shows "abdecken", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A sentence card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Study layout" (identifier layout, card type Speech) holding only the ready sentence card strategy-card, in the new state and due now, whose chosen sentence is the German "Die Tabelle deckte das Thema nicht ab." translated as "A táblázat nem fedte le a témát." in Hungarian, with a favourite yellow picture
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "A táblázat nem fedte le a témát." and is entirely inside the visible screen
- **AND** the picture on the flashcard is entirely visible
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "A táblázat nem fedte le a témát." on the flashcard
- **THEN** the flashcard shows "Die Tabelle deckte das Thema nicht ab.", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A grammar card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Study layout" (identifier layout, card type Grammar) holding only the ready grammar card strategy-card, in the new state and due now, whose chosen sentence is the German "Er [würde] am liebsten nach Italien reisen." translated as "Legszívesebben Olaszországba utazna." in Hungarian
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "Legszívesebben Olaszországba utazna." and is entirely inside the visible screen
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "Legszívesebben Olaszországba utazna." on the flashcard
- **THEN** the flashcard shows "würde", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A simple card fits every screen

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the JSON source "Study layout" (identifier layout, card type Simple) holding only the ready simple card strategy-card, in the new state and due now, with the category "Core Concepts - 13%", the front "Run a **temporary** interactive busybox pod (deleted automatically when it exits) that runs `wget -O- 192.0.2.10:80`" and a back made of a bash code block holding `kubectl run busybox --image=busybox --rm -it --restart=Never -- wget -O- 192.0.2.10:80`, the paragraph "`--rm` deletes the pod right after it exits; `-it` shows the output interactively; `--restart=Never` sets `restartPolicy: Never` so the pod actually terminates when the command finishes (needed for `--rm` to kick in). Ideal for one-off connectivity checks and throwaway commands, e.g. `-- /bin/sh -c 'echo hello world'`.", and the link "kubectl run reference" to https://kubernetes.io/docs/reference/generated/kubectl/kubectl-commands#run
- **WHEN** the learner opens the study page of layout and presses "Start study session", on each of the screens 1440 by 900, 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows "Run a temporary interactive busybox pod" and is entirely inside the visible screen
- **AND** the study queue shows one dot labelled "State: New", entirely visible
- **WHEN** the learner clicks "Run a temporary interactive busybox pod" on the flashcard
- **THEN** the flashcard shows "kubectl run reference", if needed after scrolling inside the card
- **AND** the buttons "Incorrect", "Correct" and "Card actions" are entirely visible and end at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and is exactly as wide and as high as the screen
- **AND** the button "Profile menu" and the button "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

### Requirement: Room the flashcard takes

The flashcard SHALL take all the height left between the header and the grading controls, 16 pixels
from each, and the width of the screen less a margin of 16 pixels on each side, up to a width of
1168 pixels, centred on wider screens. Below the grading controls and the area of the dots, 16 pixels
SHALL stay free. The margins at the sides and at the bottom are measured from the part of the screen
that the device leaves free (see "Clear of the device's own areas"), not from the screen's edges.

#### Scenario: The flashcard's margins on each screen

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with the sentence card "Könyvet olvasok." shown
- **THEN** on a screen 1440 pixels wide and 900 pixels high the flashcard starts 136 pixels from the left edge and ends 136 pixels from the right edge
- **AND** on screens of 1024 by 768, 768 by 1024, 767 by 1024 and 390 by 844 pixels it starts 16 pixels from the left edge and ends 16 pixels from the right edge
- **WHEN** the learner reveals the card
- **THEN** on each of these screens the lowest of the grading controls, the area of the dots included, ends 16 pixels above the bottom of the screen

### Requirement: Clear of the device's own areas

On devices that keep part of the screen for themselves (a status bar, a camera cutout, rounded
corners or a home bar), the header's controls, the flashcard and the grading controls SHALL lie
outside those parts, at every edge. When the app installed on an iPhone or iPad is open, the device's
status bar with the clock and battery SHALL be above the header, never over it.

#### Scenario: Vocabulary study fits between the status bar and the home bar

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card layout-card from page 1, due now, for the feminine noun "die Entscheidung" translated as "döntés" (Hungarian) and "decision" (English), with the form "die Entscheidungen", whose chosen example is "Wir müssen heute eine wichtige Entscheidung treffen." (Hungarian "Ma egy fontos döntést kell hoznunk.") with a favourite picture 800 pixels wide and 600 pixels high
- **WHEN** the learner opens the study page of goethe-a1 and presses "Start study session", on each of the screens 1024 by 768, 768 by 1024 and 390 by 844 pixels
- **THEN** the flashcard shows the heading "döntés" and the picture, and everything on it is visible without scrolling
- **AND** the page is exactly as wide and as high as the screen
- **WHEN** the learner clicks the heading "döntés"
- **THEN** the flashcard shows the heading "die Entscheidung", "die Entscheidungen" and the picture, and everything on it is visible without scrolling
- **AND** the page is exactly as wide and as high as the screen
- **AND** the button "Correct" is entirely visible and ends at least 20 pixels above the bottom of the screen
- **WHEN** the learner tries to scroll down with the pointer over the card
- **THEN** the page has not scrolled and the button "Profile menu" starts at least 24 pixels below the top of the screen
- **WHEN** the learner presses "Profile menu"
- **THEN** the menu opens and offers "Settings"

#### Scenario: A phone held sideways with a cutout

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with a revealed sentence card, on a screen 844 pixels wide and 390 pixels high, the device keeping 47 pixels at the left, 47 pixels at the right and 21 pixels at the bottom for itself
- **THEN** the link "Learn language", the button "Profile menu" and the buttons "Incorrect", "Correct" and "Card actions" are all at least 47 pixels from the left and right edges
- **AND** the flashcard starts 63 pixels from the left edge and ends 63 pixels from the right edge
- **AND** the lowest of the grading controls, the area of the dots included, ends 37 pixels above the bottom of the screen

### Requirement: Long cards scroll inside themselves

A card whose content is higher than the flashcard SHALL scroll up and down inside the flashcard, on
both faces, so that all of it can be read while the header and the grading controls stay in place.
Each card shown next SHALL start at its top. A line of code too long for the card scrolls sideways
inside its code block, without making the card or the page wider.

#### Scenario: A long vocabulary card scrolls on a phone

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Vocabulary) holding only the ready vocabulary card long-card, in the new state and due now, for the verb "abdecken" translated as "lefed, befed" (Hungarian) and "to cover" (English), with the forms "deckt ab", "deckte ab" and "hat abgedeckt", whose chosen example is "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende." (Hungarian "A táblázat nem fedte le a témát.") with a favourite yellow picture
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "lefed, befed" on the flashcard
- **THEN** the button "Correct" is entirely visible
- **AND** the picture on the flashcard is more than 100 pixels high
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long sentence card scrolls on a phone

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Speech) holding only the ready sentence card long-card, in the new state and due now, whose chosen sentence is the German "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende." translated as "A táblázat nem fedte le a témát." in Hungarian, with a favourite yellow picture
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "A táblázat nem fedte le a témát." on the flashcard
- **THEN** the button "Correct" is entirely visible
- **AND** the picture on the flashcard is more than 100 pixels high
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long grammar card scrolls on a phone

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Grammar) holding only the ready grammar card long-card, in the new state and due now, whose chosen sentence is the German "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende.", without a gap, translated as "Legszívesebben Olaszországba utazna." in Hungarian
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "Legszívesebben Olaszországba utazna." on the flashcard
- **THEN** the button "Correct" is entirely visible
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long simple card scrolls on a phone

- **GIVEN** a signed-in learner with the JSON source "Study layout" (identifier layout, card type Simple) holding only the ready simple card long-card, in the new state and due now, with the front "Run a **temporary** interactive busybox pod" and the back "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende."
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and clicks "Run a temporary interactive busybox pod" on the flashcard
- **THEN** the button "Correct" is entirely visible
- **WHEN** the learner scrolls down with the pointer over the card
- **THEN** the content of the card scrolls until "Ende." is visible
- **AND** the page has not scrolled, and the buttons "Profile menu" and "Correct" are exactly where they were
- **WHEN** the learner presses "Correct"
- **THEN** the grading is saved and the button "Correct" is no longer shown until the next reveal

#### Scenario: A long front can be read before revealing

- **GIVEN** a signed-in learner with the JSON source "CKAD Scroll" (identifier ckad-scroll, card type Simple) holding only the ready simple card multi-container-pods with the topic "Multi-container pods", the category "Workloads", the back "The answer." and a front of 40 paragraphs, "Front line 1 with descriptive explanatory text." to "Front line 40 with descriptive explanatory text.", followed by the paragraph "END_OF_FRONT_MARKER", due now
- **WHEN** the learner opens the study page of ckad-scroll on a screen 1000 pixels wide and 600 pixels high and presses "Start study session"
- **THEN** "Front line 1 with descriptive explanatory text." is visible
- **WHEN** the learner scrolls to the end inside the flashcard
- **THEN** "END_OF_FRONT_MARKER" is inside the visible screen

#### Scenario: The next card starts at its top

- **GIVEN** a signed-in learner with the JSON source "CKAD Scroll" (identifier ckad-scroll, card type Simple) holding two ready simple cards in the review state, whose fronts each have 40 paragraphs: the first card's from "Pod line 1" to "Pod line 40", due two hours ago, and the second card's from "Job line 1" to "Job line 40", due one hour ago
- **WHEN** the learner starts a study session of ckad-scroll on a screen 390 pixels wide and 844 pixels high, reveals the first card, scrolls to its end and presses "Correct"
- **THEN** the second card is shown with "Job line 1" visible

#### Scenario: A long line of code stays inside the card

- **GIVEN** a signed-in learner with the JSON source "Study layout" (identifier layout, card type Simple) holding only the ready simple card code-card with the front "Run busybox" and a back made of a bash code block holding the single line `kubectl run busybox --image=busybox --rm -it --restart=Never -- wget -O- 192.0.2.10:80`, due now
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high and reveals the card
- **THEN** neither the page nor the flashcard scrolls sideways
- **AND** scrolling sideways inside the code block brings "192.0.2.10:80" into view

### Requirement: Pictures beside the text on wide screens

On screens at least 768 pixels wide, vocabulary and sentence cards SHALL show their picture in the
left 55% of the flashcard, over its full height and up to its edges, and the text to the right of it.
The picture fills that area without being distorted; what does not fit is cut off at its edges. When
the text is too long, only the text scrolls and the picture stays in place. Several pictures share
the area.

#### Scenario: The picture fills the left part of the card

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Vocabulary) holding only the ready vocabulary card strategy-card, in the new state and due now, for the verb "abdecken" translated as "lefed, befed" (Hungarian) and "to cover" (English), with the forms "deckt ab", "deckte ab" and "hat abgedeckt", whose chosen example is "Die Tabelle deckte das Thema nicht ab." (Hungarian "A táblázat nem fedte le a témát.") with a favourite yellow picture
- **WHEN** the learner starts a study session of layout and reveals the card, on each of the screens 1440 by 900, 1024 by 768 and 768 by 1024 pixels
- **THEN** the picture starts at the left and top edges of the flashcard, is as high as the flashcard and 55% as wide
- **AND** the picture is not distorted
- **AND** nothing on the card needs scrolling
- **AND** the same is true for a sentence card with the German "Die Tabelle deckte das Thema nicht ab.", the Hungarian "A táblázat nem fedte le a témát." and a favourite yellow picture

#### Scenario: A long text scrolls beside its picture

- **GIVEN** a signed-in learner studying the source "Study layout" (identifier layout) on a screen 1024 pixels wide and 768 pixels high, with a revealed sentence card with a favourite yellow picture, whose German sentence is "Das ist ein ausführliches Beispiel." repeated 40 times and followed by "Ende."
- **WHEN** the learner scrolls down with the pointer over the text
- **THEN** "Ende." becomes visible
- **AND** the picture has not moved and still fills the left part of the card

### Requirement: Place of the text on wide screens

On screens at least 768 pixels wide, the word or sentence of a vocabulary or sentence card SHALL
start near the top of the area to the right of the picture, about 56 pixels below the top of the
flashcard, on both faces. The texts in that area are centred from left to right in it, not from top
to bottom.

#### Scenario: The word and the sentence start near the top

- **GIVEN** a signed-in learner on a screen 1024 pixels wide and 768 pixels high, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card bleiben-maradni for the verb "bleiben" translated as "maradni", and the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card with the German "Ich lese ein Buch." and the Hungarian "Könyvet olvasok.", both due now and with a favourite yellow picture
- **WHEN** the learner starts a study session of goethe-a1
- **THEN** the heading "maradni" starts between 40 and 80 pixels below the top of the flashcard and is centred from left to right in the area to the right of the picture
- **WHEN** the learner reveals the card
- **THEN** the same is true for the heading "bleiben"
- **WHEN** the learner starts a study session of speech-a1
- **THEN** the same is true for the sentence "Könyvet olvasok.", and for "Ich lese ein Buch." once the card is revealed

### Requirement: Pictures above the text on phones

On screens narrower than 768 pixels, vocabulary and sentence cards SHALL show their picture above
the text, over the full width of the flashcard, filling the height that the text leaves, without
being distorted. However long the text, the picture SHALL stay at least 160 pixels high, or a quarter
of the screen's height where that is less, and scrolls together with the text.

#### Scenario: Long vocabulary cards keep their picture while scrolling

- **GIVEN** a signed-in learner, the device keeping 24 pixels at the top and 20 pixels at the bottom of the screen for itself, with the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card long-layout-card from page 1, due now, for the feminine noun "die Entscheidung" translated as "döntés" (Hungarian) and "decision" (English), with the form "die Entscheidungen", whose chosen example is "Wir müssen heute eine wichtige Entscheidung treffen." repeated 12 times (Hungarian "Ma egy fontos döntést kell hoznunk.") with a favourite picture 800 pixels wide and 600 pixels high
- **WHEN** the learner starts a study session of goethe-a1 on a screen 390 pixels wide and 844 pixels high and clicks the heading "döntés"
- **THEN** the picture is entirely visible and at least 160 pixels high
- **WHEN** the learner scrolls down to the end of the card with the pointer over it
- **THEN** the picture has moved up together with the text, its top above the top of the screen
- **AND** the page has not scrolled, the button "Profile menu" is exactly where it was and the button "Correct" is entirely visible
- **WHEN** the learner scrolls back to the top of the card
- **THEN** the picture is entirely visible again and at least 160 pixels high

#### Scenario: A short text leaves the rest of the card to the picture

- **GIVEN** a signed-in learner with the source "Study layout" (identifier layout, card type Speech) holding only the ready sentence card strategy-card, in the new state and due now, whose chosen sentence is the German "Die Tabelle deckte das Thema nicht ab." translated as "A táblázat nem fedte le a témát." in Hungarian, with a favourite yellow picture
- **WHEN** the learner starts a study session of layout on a screen 390 pixels wide and 844 pixels high
- **THEN** the picture starts at the top of the flashcard and is as wide as the flashcard
- **AND** the sentence "A táblázat nem fedte le a témát." is below it, at the bottom of the flashcard, and nothing on the card needs scrolling

### Requirement: Text keeps its place without a picture

A vocabulary or sentence card without a favourite picture, or whose picture is still loading, SHALL
show its text in the same area of the flashcard as a card with a picture. Grammar and simple cards,
which have no pictures, SHALL use the full width of the flashcard for their text: a grammar card's
sentence is in the middle of the card, a simple card's text starts at the top.

#### Scenario: A sentence card without pictures

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1, card type Speech) holding only the ready sentence card guten-abend, due now, whose chosen sentence is the German "Guten Abend!" translated as "Jó estét!" in Hungarian, without pictures
- **WHEN** the learner starts a study session of speech-a1 on a screen 1024 pixels wide and 768 pixels high
- **THEN** "Jó estét!" is shown in the right 45% of the flashcard, and the left part is empty
- **AND** "Jó estét!" starts between 40 and 80 pixels below the top of the flashcard and is centred from left to right in that right part
- **WHEN** the learner studies the same card on a screen 390 pixels wide and 844 pixels high
- **THEN** "Jó estét!" is shown at the bottom of the flashcard, and the part above it is empty

#### Scenario: Grammar and simple cards use the whole card

- **GIVEN** a signed-in learner on a screen 1024 pixels wide and 768 pixels high, with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding a ready grammar card with the German "Ich [lese] ein Buch." and the Hungarian "Könyvet olvasok.", and the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding a ready simple card with the front "What is a Pod?", both due now
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the sentence is centred in the flashcard from left to right, and the sentence with its translation from top to bottom
- **WHEN** the learner starts a study session of ckad-prep
- **THEN** "What is a Pod?" is shown at the top left of the flashcard

### Requirement: Place of the grading controls

The grading controls SHALL be in one row 16 pixels below the flashcard: "Incorrect", then "Correct",
then "Card actions", ending at the flashcard's right edge. On screens at least 768 pixels wide
"Incorrect" starts 16 pixels to the right of the picture area (see "Pictures beside the text on wide
screens"), for cards without pictures too; on narrower screens it starts at the flashcard's left
edge.

#### Scenario: Controls line up with the card on tablets and desktops

- **GIVEN** a signed-in learner studying a card of the source "Study layout" (identifier layout), which has one card left, on each of the screens 1440 by 900, 1024 by 768 and 768 by 1024 pixels
- **WHEN** the learner reveals the card
- **THEN** the buttons "Incorrect" and "Correct" are side by side at the same height, equally wide and equally high, at least 48 pixels high and 16 pixels below the flashcard
- **AND** "Incorrect" starts 16 pixels to the right of the point at 55% of the flashcard's width
- **AND** "Card actions" is to the right of "Correct" and ends at the right edge of the flashcard
- **AND** the area of the dots, and the first dot in it, start at the left edge of the flashcard; the area ends 8 pixels before "Incorrect" and is vertically centred on the buttons
- **AND** the area of the dots is exactly where it was before the card was revealed
- **AND** all this is the same for a vocabulary, a sentence, a grammar and a simple card

#### Scenario: Controls line up with the card on phones

- **GIVEN** a signed-in learner studying a card of the source "Study layout" (identifier layout), which has one card left, on each of the screens 767 by 1024 and 390 by 844 pixels
- **WHEN** the learner reveals the card
- **THEN** the buttons "Incorrect" and "Correct" are side by side at the same height, equally wide and equally high, at least 44 pixels high and 16 pixels below the flashcard
- **AND** "Incorrect" starts at the left edge of the flashcard
- **AND** "Card actions" is to the right of "Correct" and ends at the right edge of the flashcard
- **AND** the area of the dots is below the buttons, starts at the left edge of the flashcard with the first dot, and is exactly as wide as the flashcard
- **AND** the area of the dots is exactly where it was before the card was revealed
- **AND** all this is the same for a vocabulary, a sentence, a grammar and a simple card

### Requirement: Size of the grading buttons

"Incorrect" and "Correct" SHALL have exactly the same size, and be at least 44 pixels high, or at
least 48 pixels on screens at least 768 pixels wide, so they are easy to tap.

#### Scenario: Grading buttons are large enough to tap

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with a revealed sentence card
- **THEN** on a screen 390 pixels wide and 844 pixels high "Incorrect" and "Correct" are equally wide and equally high, at least 44 pixels high
- **AND** on a screen 768 pixels wide and 1024 pixels high they are equally wide and equally high, at least 48 pixels high

### Requirement: Room kept for the grading controls

While the answer is hidden, the room of the grading controls SHALL stay free, so that revealing or
hiding a card moves neither the flashcard nor the dots.

#### Scenario: Dots do not move when a card is revealed

- **GIVEN** a signed-in learner studying the source "Speech A1" (identifier speech-a1) with a sentence card shown, its answer hidden, on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner reveals the card and then hides the answer again
- **THEN** the flashcard and the area of the dots have been in exactly the same place all the time
- **AND** the same is true on a screen 1024 pixels wide and 768 pixels high

### Requirement: Header stays while other study content scrolls

Before a session is started or continued and on the "All caught up!" page, content higher than the
screen SHALL scroll below the header, which stays at the top of the screen, and all of the content
SHALL be reachable by scrolling, clear of the device's own areas.

#### Scenario: Reading long statistics on a small phone

- **GIVEN** a learner signed in as "Test User" who has today finished a session of the source "Goethe A1" (identifier goethe-a1) together with the learning partner "Alice", each having graded at least one card
- **WHEN** the learner continues the session on a screen 390 pixels wide and 568 pixels high and scrolls down to the end
- **THEN** the "Accuracy" of the group "Alice statistics" is entirely visible
- **AND** the button "Profile menu" is exactly where it was before scrolling

### Requirement: Daily Sessions page

The Settings area (see `app-shell`) SHALL offer the page "Daily Sessions", last in its navigation,
with the heading "Daily Sessions", the browser tab title "Daily Sessions | Learn language", the text
"Remove every stored daily study session. Useful when you want to start the day over from scratch."
and a button named "Cleanup daily sessions". The button is offered whether or not there are
sessions today. The page SHALL be reachable directly by its address and SHALL survive a reload.

#### Scenario: Opening Daily Sessions from the settings

- **GIVEN** a signed-in learner without study sessions
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" holds a link "Daily Sessions", below "Learning Partners"
- **WHEN** the learner clicks "Daily Sessions"
- **THEN** the heading "Daily Sessions" is shown
- **AND** the text "Remove every stored daily study session. Useful when you want to start the day over from scratch." is shown
- **AND** the button "Cleanup daily sessions" is shown and can be pressed
- **AND** the link "Daily Sessions" is marked as the current page
- **AND** the browser tab title is "Daily Sessions | Learn language"
- **WHEN** the learner reloads the page
- **THEN** the heading "Daily Sessions" and the button "Cleanup daily sessions" are shown again

#### Scenario: Daily Sessions fits a phone screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the Daily Sessions page
- **THEN** the navigation "Settings navigation", the heading "Daily Sessions" and the button "Cleanup daily sessions" are all within the screen width
- **AND** the page does not scroll sideways
- **WHEN** the learner presses "Cleanup daily sessions"
- **THEN** the dialog "Confirmation" with its buttons "No" and "Yes" is entirely visible

### Requirement: Confirming the cleanup

"Cleanup daily sessions" SHALL ask in a dialog titled "Confirmation": "Delete all daily study
sessions? This cannot be undone." The dialog offers "No" and "Yes". "Yes" closes it and discards the
sessions (see "Discarding all study sessions"). "No", or closing the dialog in any other way, such as
with Escape, SHALL keep every session as it is.

#### Scenario: Answering No keeps the sessions

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card baum-fa for the noun "Baum" translated as "fa" (Hungarian), "tree" (English) and "Baum" (Swiss German), in the new state, due now
- **AND** a study session of goethe-a1 started today, holding baum-fa
- **WHEN** the learner opens the Daily Sessions page and presses "Cleanup daily sessions"
- **THEN** a dialog titled "Confirmation" is shown with the text "Delete all daily study sessions? This cannot be undone."
- **WHEN** the learner presses "No"
- **THEN** the dialog closes
- **AND** today's session of goethe-a1 still holds exactly one card, baum-fa
- **WHEN** the learner opens the study page of goethe-a1
- **THEN** the heading "Welcome back!" and the button "Continue study session" are shown

#### Scenario: Escape keeps the sessions

- **GIVEN** a signed-in learner with a study session of the JSON source "Goethe A1" (identifier goethe-a1) started today, on the Daily Sessions page with the dialog "Confirmation" open
- **WHEN** the learner presses Escape
- **THEN** the dialog closes
- **AND** the study page of goethe-a1 still shows "Welcome back!" and the button "Continue study session"

### Requirement: Discarding all study sessions

Confirming with "Yes" SHALL discard every study session the product remembers, of every source and
whoever started it, all at once. The learner stays on the Daily Sessions page. From then on, without
reloading the app, each source's study page SHALL show "Ready to study?" with "Start study session",
and its due counts on the home page and in the source switcher SHALL be those of a source whose
session of the day has not started. Without any session, confirming SHALL succeed and change nothing.

#### Scenario: Cleanup removes all study sessions

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding only the ready vocabulary card haus-haz for the noun "Haus" translated as "ház" (Hungarian), "house" (English) and "Huus" (Swiss German), in the new state, due now
- **AND** a study session of goethe-a1 started today, holding exactly one card, haus-haz
- **WHEN** the learner opens the Daily Sessions page and presses "Cleanup daily sessions"
- **THEN** a dialog is shown with the text "Delete all daily study sessions? This cannot be undone."
- **WHEN** the learner presses "Yes"
- **THEN** the dialog closes and the heading "Daily Sessions" is still shown
- **AND** the product remembers no study session of goethe-a1
- **AND** goethe-a1 still holds the card haus-haz

#### Scenario: Every source can be started again

- **GIVEN** a signed-in learner with the JSON sources "Goethe A1" (identifier goethe-a1) and "CKAD Prep" (identifier ckad-prep), each holding one ready simple card in the new state, due now
- **AND** the learner has started a study session of both sources today
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes" and goes to the study page of goethe-a1 through the home page, without reloading
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown
- **AND** no heading "Welcome back!" is shown
- **AND** the same is true for the study page of ckad-prep

#### Scenario: The home page counts as before the session

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) holding the ready simple card bleiben-maradni in the new state, due yesterday, and the draft simple card warten-varni in the new state, due yesterday
- **AND** the learner has started a study session of goethe-a1 today, warten-varni was made ready afterwards, and the "Goethe A1" tile on the home page shows a count of 1 labelled "New"
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes" and clicks "Learn language" in the header
- **THEN** the "Goethe A1" tile shows a count of 2 labelled "New"

#### Scenario: Cleanup without any session

- **GIVEN** a signed-in learner without study sessions, on the Daily Sessions page
- **WHEN** the learner presses "Cleanup daily sessions" and confirms with "Yes"
- **THEN** the dialog closes and no error is shown
- **AND** the button "Cleanup daily sessions" can be pressed again

### Requirement: Progress survives the cleanup

Discarding the sessions SHALL NOT change any card, its readiness, learning state or schedule, nor
any remembered grading, and SHALL leave the Pomodoro as it is.

#### Scenario: Gradings and schedules are kept

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding only the ready simple card ckad-pod with the front "What is a Pod?", in the new state, due now
- **AND** the learner has started a study session of ckad-prep today, which started a Pomodoro, and graded "What is a Pod?" Correct once
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page and confirms with "Yes"
- **THEN** the product remembers ckad-pod ready to study, in the learning state with 1 repetition, still due 10 minutes after it was graded
- **AND** exactly one grading of ckad-pod, with the grade Correct
- **WHEN** the learner opens the study page of ckad-prep
- **THEN** the progress bar "Study Pomodoro" is shown, and the remembered end of the Pomodoro is still 25 minutes after its start

### Requirement: Starting again after the cleanup

After the sessions were discarded, "Start study session" SHALL build a source's new session as the
first start of a day does (see "Starting a study session"): from the cards due at that moment, with
the source's card limit, new-card limit and learning partner of that moment. Both limits apply in
full again, whatever was studied earlier that day.

#### Scenario: A changed card limit applies on the same day

- **GIVEN** a signed-in learner with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 1, new-card limit 50) holding two ready simple cards in the review state: erst-elso with the front "első", due two days ago, and zweit-masodik with the front "második", due yesterday
- **AND** the learner has started a study session of goethe-a1 today, holding only erst-elso, and has graded no card
- **WHEN** the learner sets the "Card Limit" of goethe-a1 to 2, presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "első"
- **AND** today's session of goethe-a1 holds exactly two cards, erst-elso and zweit-masodik

#### Scenario: The new-card limit counts afresh

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "Goethe A1" (identifier goethe-a1, card type Simple, card limit 50, new-card limit 1) holding two ready simple cards in the new state: erst-elso with the front "első", due two days ago, and zweit-masodik with the front "második", due yesterday
- **AND** the learner has started a study session of goethe-a1 today, holding only erst-elso, and graded it Correct once, so that it is in the learning state
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the flashcard shows "első"
- **AND** today's session of goethe-a1 holds exactly two cards, erst-elso and then zweit-masodik

#### Scenario: A partner chosen today joins after the cleanup

- **GIVEN** a learner signed in as "Test User", with the learning partner "Alice" and the JSON source "Goethe A1" (identifier goethe-a1, card type Simple) without a learning partner, holding two ready simple cards in the new state, due yesterday
- **AND** the learner has started a study session of goethe-a1 today
- **WHEN** the learner gives goethe-a1 "Alice" as its learning partner, presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of goethe-a1 and presses "Start study session"
- **THEN** the turn indicator shows "Test" or "Alice"
- **AND** today's session of goethe-a1 gives one of its cards to the learner and one to "Alice"

### Requirement: Results of today after starting again

A card already graded today SHALL take part in the new session only if it is due again before the
end of the learner's day. The statistics and the export of struggled cards SHALL cover the new
session's cards, counting all of today's gradings of those cards, also the ones made before the
sessions were discarded.

#### Scenario: Statistics after starting again

- **GIVEN** a signed-in learner, at a time of day at least 20 minutes before the learner's midnight, with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) without a learning partner, holding two ready simple cards in the review state, each with a stability of 10, a difficulty of 5 and 3 repetitions, last graded 3 days ago: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **AND** the learner has started a study session of ckad-prep today and graded "What is a Pod?" Correct and then "What is a Service?" Incorrect
- **WHEN** the learner presses "Cleanup daily sessions" on the Daily Sessions page, confirms with "Yes", opens the study page of ckad-prep and presses "Start study session"
- **THEN** the flashcard shows "What is a Service?"
- **WHEN** the learner reveals it and presses "Correct"
- **THEN** the text "All caught up!" is shown, and "What is a Pod?" has not been shown since the cleanup
- **AND** "Good reviews" shows "0", "Struggled reviews" shows "1" and "Accuracy" shows "0%"
- **AND** the button "Export struggled cards as PDF" is shown

### Requirement: Cleanup while a card is being studied elsewhere

When the sessions are discarded while a study page is open in another tab or on another device, a
grading made there afterwards SHALL still be saved and schedule its card. That page SHALL then show
"All caught up!" without statistics and without the export of struggled cards, because its session no
longer exists. Opening the study page again offers "Start study session".

#### Scenario: Grading the shown card after the cleanup in another tab

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding two ready simple cards in the new state: ckad-pod with the front "What is a Pod?", due two hours ago, and ckad-service with the front "What is a Service?", due one hour ago
- **AND** a study session of ckad-prep started today, with "What is a Pod?" shown and revealed in one browser tab
- **WHEN** the learner discards the sessions on the Daily Sessions page in a second tab and then presses "Incorrect" in the first tab
- **THEN** the first tab shows the text "All caught up!" and no error
- **AND** no region "Session statistics" and no button "Export struggled cards as PDF" is shown
- **AND** the product remembers exactly one grading of ckad-pod, with the grade Incorrect, and ckad-pod in the learning state
- **WHEN** the learner reloads the first tab
- **THEN** the heading "Ready to study?" and the button "Start study session" are shown

### Requirement: Cleanup in progress or failed

While the sessions are being discarded, "Cleanup daily sessions" SHALL be disabled. If discarding
fails, the failure SHALL be reported as every failed request is (see "Failed requests are reported"
in `app-shell`), every session SHALL be kept, and the button SHALL be enabled again.

#### Scenario: The button is disabled while discarding

- **GIVEN** a signed-in learner with a study session of the JSON source "Goethe A1" (identifier goethe-a1) started today, on the Daily Sessions page, the product answering slowly
- **WHEN** the learner presses "Cleanup daily sessions" and confirms with "Yes"
- **THEN** the button "Cleanup daily sessions" is disabled until the sessions are discarded
- **AND** it is enabled afterwards

#### Scenario: A failed cleanup keeps the sessions

- **GIVEN** a signed-in learner with a study session of the JSON source "Goethe A1" (identifier goethe-a1) started today, on the Daily Sessions page
- **WHEN** the learner presses "Cleanup daily sessions", confirms with "Yes" and discarding fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the button "Cleanup daily sessions" is enabled
- **AND** the study page of goethe-a1 still shows "Welcome back!" and the button "Continue study session"

### Requirement: Who may discard study sessions

Discarding the study sessions SHALL require a signed-in learner allowed to create decks; anyone else
is refused as forbidden and every session is kept.

#### Scenario: Discarding requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the JSON source "Goethe A1" (identifier goethe-a1) with a study session of today holding one card
- **WHEN** a request from the app's own site asks to discard all study sessions
- **THEN** the request is refused as forbidden
- **AND** today's session of goethe-a1 still holds its card
