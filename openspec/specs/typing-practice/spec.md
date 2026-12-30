# typing-practice Specification

## Purpose

Typing the answer to a simple card before revealing it: when the answer field is offered, its focus and keys, how the typed answer is shown beside the expected one, how long it is kept, and the notice when it cannot be checked.

## Requirements

### Requirement: Answer field on simple cards

While the answer of a simple card is hidden on the study page and the card's source has typing practice turned on, the
flashcard SHALL show below the front text a one-line text field labelled "Your answer", empty when the card is shown.
Cards of other types and cards of sources with typing practice turned off SHALL NOT show the field.
The field SHALL NOT suggest texts entered earlier.

#### Scenario: Study mode lets the user type the answer before revealing

- **GIVEN** a signed-in learner with the JSON source "CKAD Typing" (identifier ckad-typing, card type Simple, level A1, typing practice on) holding only the ready simple card ckad-typing-pod with the front "What is a **Pod**?" and the back "The smallest deployable unit.", in the review state with a stability of 10 days, a difficulty of 5 and 3 repetitions, due now
- **WHEN** the learner opens the study page of ckad-typing and presses "Start study session"
- **THEN** the flashcard shows "What is a Pod?" and below it an empty field "Your answer"
- **AND** "The smallest deployable unit." is not shown
- **WHEN** the learner clicks the field "Your answer"
- **THEN** "The smallest deployable unit." is still not shown
- **WHEN** the learner enters "The smallest unit in Kubernetes" and presses Enter
- **THEN** the flashcard shows "The smallest deployable unit."
- **AND** the flashcard shows "The smallest unit in Kubernetes" labelled "Your answer"
- **AND** the field "Your answer" is no longer shown
- **WHEN** the learner presses "Correct"
- **THEN** "All caught up!" is shown

#### Scenario: Only simple cards have the field

- **GIVEN** a signed-in learner with the JSON source "Mixed Deutsch" (identifier mixed-deutsch, card types Vocabulary and Simple, typing practice on) holding two ready cards in the review state: the vocabulary card haus-haz for "Haus", translated as "ház" (Hungarian), due two hours ago, and the simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", due one hour ago
- **WHEN** the learner starts a study session of mixed-deutsch
- **THEN** the flashcard shows "ház" and no field "Your answer"
- **WHEN** the learner reveals the card and presses "Correct"
- **THEN** the flashcard shows "What is a Pod?" and the field "Your answer"

### Requirement: Changing typing practice during a session

Turning typing practice on or off for a source SHALL apply to every card shown from then on, also in a session already
started.

#### Scenario: Turning typing practice off during a session

- **GIVEN** a signed-in learner with the JSON source "CKAD Typing" (identifier ckad-typing, card type Simple, typing practice on) holding only the ready simple card ckad-typing-pod with the front "What is a Pod?", due now, who has started today's session of ckad-typing and sees the field "Your answer"
- **WHEN** the learner turns off "Practice typing the answer" for "CKAD Typing" on the Sources page, returns to the study page of ckad-typing and presses "Continue study session"
- **THEN** the flashcard shows "What is a Pod?" and no field "Your answer"

### Requirement: The answer field has the focus

The field "Your answer" SHALL have the focus whenever it appears, for the first card, for every following card and when
a revealed answer is hidden again, so the learner can type without clicking. Giving it the focus SHALL NOT scroll the
card: a card with a long front still starts at its top.

#### Scenario: The field is focused for each card

- **GIVEN** a signed-in learner with the JSON source "CKAD Typing Focus" (identifier ckad-typing-focus, card type Simple, typing practice on) holding two ready simple cards in the review state, each with a stability of 10 days, a difficulty of 5 and 3 repetitions: ckad-typing-focus-pod with the front "What is a **Pod**?" and the back "The smallest deployable unit.", due two hours ago, and ckad-typing-focus-service with the front "What is a **Service**?" and the back "A stable endpoint for a set of pods.", due one hour ago
- **WHEN** the learner opens the study page of ckad-typing-focus and presses "Start study session"
- **THEN** the field "Your answer" has the focus
- **WHEN** the learner types "typed without clicking" on the keyboard
- **THEN** the field holds "typed without clicking"
- **WHEN** the learner presses Enter and then the button "Correct"
- **THEN** the flashcard shows "What is a Service?"
- **AND** the field "Your answer" is empty and has the focus

#### Scenario: A long front starts at its top

- **GIVEN** a signed-in learner with the JSON source "CKAD Scroll" (identifier ckad-scroll, card type Simple, typing practice on) holding only a ready simple card whose front has 40 paragraphs, from "Pod line 1" to "Pod line 40", due now
- **WHEN** the learner starts a study session of ckad-scroll on a screen 390 pixels wide and 844 pixels high
- **THEN** "Pod line 1" is visible and the field "Your answer" has the focus
- **WHEN** the learner scrolls to the end inside the flashcard
- **THEN** the field "Your answer" is entirely visible
- **AND** the page has not scrolled

### Requirement: Revealing from the answer field

Enter pressed in the field "Your answer" SHALL reveal the card's answer, also when the field is empty, and counts for
the time to reveal like any other reveal (see `card-study`). Every other key SHALL only edit the text, the study keys h,
l, j and k included. After the reveal, the study keys SHALL turn and grade the card as on any other card, without a
click first. Typing an answer SHALL NOT grade the card.

#### Scenario: Letters that are study keys are typed

- **GIVEN** a signed-in learner studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "What is a Pod?" and back "The smallest deployable unit." shown and its answer hidden
- **WHEN** the learner types "hjkl" on the keyboard
- **THEN** the field "Your answer" holds "hjkl"
- **AND** "The smallest deployable unit." is not shown and no grading is remembered

#### Scenario: Answering and grading with the keyboard alone

- **GIVEN** a signed-in learner with the JSON source "CKAD Typing" (identifier ckad-typing, card type Simple, typing practice on) holding only the ready simple card ckad-typing-pod with the front "What is a Pod?" and the back "The smallest deployable unit.", in the review state, due now
- **WHEN** the learner starts a study session of ckad-typing, the card is shown, and the learner types "A group of containers" and presses Enter 4 seconds after the card was shown
- **THEN** the answer is revealed and no grading is remembered
- **WHEN** the learner presses k
- **THEN** the product remembers one grading of ckad-typing-pod with the grade Correct, taking 4000 milliseconds to reveal the answer
- **AND** "All caught up!" is shown

#### Scenario: Holding Enter in the field reveals only once

- **GIVEN** a signed-in learner studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "What is a Pod?" shown and "A group of containers" typed into "Your answer"
- **WHEN** the learner holds Enter down so that it repeats
- **THEN** the answer is revealed and stays revealed, and the button "Correct" is shown

### Requirement: Clicking a card with an answer field

Clicking the field "Your answer" SHALL NOT reveal the card's answer. Clicking the flashcard anywhere else SHALL reveal it
and keep what was typed.

#### Scenario: Clicking the card reveals and keeps the typed answer

- **GIVEN** a signed-in learner studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "What is a Pod?" and back "The smallest deployable unit." shown and "A group of containers" typed into "Your answer"
- **WHEN** the learner clicks the field "Your answer"
- **THEN** the answer is still hidden
- **WHEN** the learner clicks "What is a Pod?" on the flashcard
- **THEN** the flashcard shows "The smallest deployable unit." and "A group of containers" labelled "Your answer"

### Requirement: Typed answer after the reveal

Once the answer is revealed, the typed answer SHALL be shown labelled "Your answer" between the front and the back, in
place of the field, exactly as typed and never formatted as Markdown. A long answer SHALL wrap inside the card. When
nothing or only spaces were typed, nothing labelled "Your answer" SHALL be shown after the reveal.

#### Scenario: Revealing without an answer

- **GIVEN** a signed-in learner without enabled models, studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "What is a Pod?" and back "The smallest deployable unit." shown and its answer hidden
- **WHEN** the learner types three spaces into "Your answer" and presses Enter
- **THEN** the flashcard shows "The smallest deployable unit."
- **AND** nothing labelled "Your answer" and no notice is shown

#### Scenario: The typed answer is shown exactly as typed

- **GIVEN** a signed-in learner studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "How do you list all pods?" and back "Use kubectl." shown and its answer hidden
- **WHEN** the learner enters "kubectl get pods  **-A**" and presses Enter
- **THEN** below "How do you list all pods?" and above "Use kubectl." the flashcard shows "kubectl get pods  **-A**" labelled "Your answer", with both spaces and the asterisks and nothing in bold

#### Scenario: A long typed answer wraps on a phone

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "Run busybox" shown and its answer hidden
- **WHEN** the learner enters "kubectl run busybox --image=busybox --rm -it --restart=Never -- wget -O- 192.0.2.10:80" and presses Enter
- **THEN** the whole typed answer is shown on several lines inside the flashcard
- **AND** neither the page nor the flashcard scrolls sideways

### Requirement: Typography of the typed answer

The text in the field "Your answer" and the typed answer shown after the reveal SHALL have the same typography as the
code blocks on the flashcard: the same typeface, style, weight, size, line height and letter spacing.

#### Scenario: Typed text matches a code block before and after the reveal

- **GIVEN** a signed-in learner with the JSON source "CKAD Typing Font" (identifier ckad-typing-font, card type Simple, typing practice on) holding only the ready simple card ckad-typing-font-pod whose front is "Explain this command:" followed by a fenced code block in the language sh holding `kubectl get pods`, with the back "Lists the pods.", due now
- **WHEN** the learner starts a study session of ckad-typing-font
- **THEN** the field "Your answer" has the same typeface, style, weight, size, line height and letter spacing as the code "kubectl get pods"
- **WHEN** the learner enters "Lists all pods" and presses Enter
- **THEN** "Lists all pods", labelled "Your answer", has that same typography

### Requirement: How long the typed answer is kept

The typed answer SHALL be kept as long as its card stays shown: hiding the answer again shows the field with the typed
text, which can be changed, and the next reveal shows the changed text. Every card shown next SHALL start with an empty
field, also when it is the same card again. The product SHALL NOT remember typed answers.

#### Scenario: Correcting the answer after hiding it again

- **GIVEN** a signed-in learner studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "What is a Pod?" revealed and "A container" shown labelled "Your answer"
- **WHEN** the learner presses h
- **THEN** the field "Your answer" holds "A container" and has the focus
- **WHEN** the learner changes it to "A group of containers" and presses Enter
- **THEN** "A group of containers" is shown labelled "Your answer"

#### Scenario: The same card shown again starts empty

- **GIVEN** a signed-in learner with the JSON source "CKAD Typing" (identifier ckad-typing, card type Simple, typing practice on) holding only the ready simple card ckad-typing-pod with the front "What is a Pod?", in the new state, due now
- **WHEN** the learner starts a study session of ckad-typing, enters "A container", presses Enter and then the button "Incorrect"
- **THEN** the flashcard shows "What is a Pod?" with its answer hidden and the field "Your answer" empty and focused
- **WHEN** the learner enters "A virtual machine", presses Enter, opens "Card actions" and chooses "Skip Card"
- **THEN** the flashcard shows "What is a Pod?" with its answer hidden and the field "Your answer" empty and focused

### Requirement: Notice when the answer cannot be checked

A typed answer can be checked only with a primary model of the task Answer Check (see `ai-model-settings`). While there
is none, the notice "Could not check your answer." SHALL be shown with the typed answer after the reveal, and announced
by assistive technology. The notice SHALL NOT keep the learner from grading the card. No notice SHALL be shown before
the reveal, when nothing or only spaces were typed, or because no answer has been checked although a primary model is
chosen.

#### Scenario: Answer checking is unavailable

- **GIVEN** a signed-in learner without enabled models, and the JSON source "CKAD Check No Model" (identifier ckad-check-nomodel, card type Simple, AI interaction language English, typing practice on) holding only the ready simple card ckad-check-nomodel-pod with the front "What is a **Pod**?" and the back "The smallest deployable unit.", due now
- **WHEN** the learner starts a study session of ckad-check-nomodel and enters "The smallest deployable unit." into "Your answer"
- **THEN** no notice is shown
- **WHEN** the learner presses Enter
- **THEN** the notice "Could not check your answer." is shown with the typed answer
- **AND** nothing marks the typed answer as correct
- **WHEN** the learner presses "Correct"
- **THEN** the product remembers one grading of ckad-check-nomodel-pod with the grade Correct

#### Scenario: No notice with a primary model

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Answer Check, studying the JSON source "CKAD Typing" (identifier ckad-typing, typing practice on) with the simple card whose front is "What is a Pod?" and back "The smallest deployable unit." shown and its answer hidden
- **WHEN** the learner enters "The smallest deployable unit." and presses Enter
- **THEN** the typed answer is shown labelled "Your answer"
- **AND** the notice "Could not check your answer." is not shown
