# Spec Delta

## MODIFIED Requirements

### Requirement: Choosing a word list

While no words wait and "Triage complete" is not shown (see "Triage complete"), the Import Words page SHALL show an area
with the heading "Drop a word list", the text of the scenario below and the button "Choose JSON file". The learner
chooses a file by dropping it on the area or by picking it with the button, which offers JSON files; of several dropped
files the first counts. The file's name SHALL be shown in the area, and a valid list SHALL be uploaded at once.

#### Scenario: What the area shows

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the heading "Drop a word list", the text "Drag the analyzer JSON here, or pick it from your device. Words you already know and words that already have a card are filtered out automatically." and the button "Choose JSON file" are shown

#### Scenario: Dropping files

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner drops the files "eins.json" with the only word "sehen" (count 39, no sentences) and "zwei.json" with the only word "denken" (count 29, no sentences) together, in this order, on the area
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" and the heading "sehen" are shown
- **AND** exactly the word "sehen" waits at word-triage-a1

#### Scenario: The same file again after correcting it

- **GIVEN** a signed-in learner on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1), who picked the file "words.json" with the content {"words": []} and sees "The word list is empty."
- **WHEN** the learner adds the word "sehen" (count 39, no sentences) to "words.json" and picks the file again
- **THEN** the heading "sehen" is shown and the message is gone

### Requirement: The words that wait

While words wait at the source, the Import Words page SHALL show, instead of the area for a word list, the word that is
next as a heading, without its article, and its first sentence if it has one, both on the front of a flashcard (see
"Turning the flashcard"), and the count "Remaining: N" of all waiting words that are not decided yet. Next is the word
with the highest count, and among equal counts the first in alphabetical order.

#### Scenario: The most frequent word is next

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, uploaded in this order, "denken" (count 29, sentence "Wir denken an dich."), "Geschichte" (count 39, article "die", sentences "Die Geschichte ist lang." and "Ich kenne die Geschichte.") and "sehen" (count 12, no sentences)
- **WHEN** the learner chooses "Import Words" in the actions menu of "Word Triage A1"
- **THEN** the heading "Geschichte", the sentence "Die Geschichte ist lang." and the count "Remaining: 3" are shown
- **AND** neither "Ich kenne die Geschichte." nor the heading "Drop a word list" is shown

#### Scenario: Words that are equally frequent

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "denken" (count 29), "bauen" (count 29) and "sehen" (count 12), without sentences
- **THEN** the heading "bauen" and the count "Remaining: 3" are shown, and no sentence

#### Scenario: A word that becomes known keeps waiting

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only the word "sehen" waits
- **WHEN** the learner imports "sehen" on the Known Words page and opens the Import Words page of word-triage-a1
- **THEN** the heading "sehen" and the count "Remaining: 1" are shown

## ADDED Requirements

### Requirement: Turning the flashcard

The word that is next SHALL be on a flashcard, a control named "Flashcard" that tells assistive technology whether it is
turned. Clicking or tapping it SHALL turn it to its back, and again to its front. On the back the heading SHALL be the
word after its article, if it has one, and the first sentence SHALL still be shown. Every word that becomes next SHALL
start on the front. Turning decides nothing.

#### Scenario: The card flips to reveal the article on the back

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **THEN** the heading "sehen" and "Ich kann dich sehen." are shown, and neither "Wir sehen den Film." nor a "Word type" label
- **WHEN** the learner clicks "Flashcard"
- **THEN** the heading "sehen" is still shown, and the "Word type" label reads "Ige"
- **WHEN** the learner presses the left arrow key twice
- **THEN** the heading "Geschichte" and "Die Geschichte ist lang." are shown, and no "Word type" label
- **WHEN** the learner clicks "Flashcard"
- **THEN** the heading "die Geschichte" and "Die Geschichte ist lang." are shown, and the "Word type" label reads "Főnév"
- **WHEN** the learner presses Enter
- **THEN** the heading "Geschichte" is shown and the heading "die Geschichte" is not
- **AND** "Geschichte" still waits at word-triage-a1 with the article "die"

### Requirement: Details on the back of the flashcard

The back SHALL show the word type as a label named "Word type" with its Hungarian name (see "Hungarian word type names"
in `card-study`), upper and lower case making no difference, and the count as "N×", named "N occurrences in the source".
A word without a word type, or with another one than those, SHALL have no such label. The front SHALL show neither.

#### Scenario: Count and word type

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait "schnell" (count 12, word type "ADJECTIVE", no sentences) and "gemäß" (count 7, word type "adposition", no sentences)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the heading "schnell" is shown, and neither "12×" nor a "Word type" label
- **WHEN** the learner clicks "Flashcard"
- **THEN** the "Word type" label reads "Melléknév", and "12×", named "12 occurrences in the source", is shown
- **WHEN** the learner clicks "I know this word" and then "Flashcard"
- **THEN** the heading "gemäß" and "7×" are shown, and no "Word type" label

### Requirement: Gender colour of a noun

On the back, a word with the article "der" SHALL be shown in blue, with "die" in red and with "das" in green, the colours
of the genders in `card-study`. On the front, and with another or no article, it SHALL have the regular text colour.

#### Scenario: Each article has its colour

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "Film" (count 40, article "der"), "Geschichte" (count 30, article "die"), "Haus" (count 20, article "das") and "sehen" (count 10, no article)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** "Film" is shown in the regular text colour
- **WHEN** the learner clicks "Flashcard"
- **THEN** "der Film" is shown in blue
- **WHEN** the learner clicks "I know this word" and then "Flashcard", three times in a row
- **THEN** "die Geschichte" is shown in red, then "das Haus" in green and then "sehen" in the regular text colour

### Requirement: Words behind the flashcard

Up to two words that follow SHALL be visible behind the flashcard as a stack of cards, so the learner sees that more are
coming. They SHALL NOT be announced to assistive technology and cannot be clicked.

#### Scenario: The stack gets smaller

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** two cards are visible behind the flashcard, and "sehen" is the only word that is a heading
- **WHEN** the learner clicks "I know this word"
- **THEN** one card is visible behind the flashcard of "denken"
- **WHEN** the learner clicks "I know this word"
- **THEN** no card is visible behind the flashcard of "Geschichte"

### Requirement: Deciding on a word

Below the flashcard the page SHALL offer the button "I know this", named "I know this word", for a word the learner knows,
and "Learn it", named "Add as new card", for a word to learn. Either SHALL decide on the word shown, whichever side is
shown, and show the next word at once, without waiting for the decision to be saved. Once a decision is saved, the word
SHALL no longer wait at the source, also after a reload.

#### Scenario: Triages an imported word list into known words and draft cards

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **THEN** "3 words in file · 3 to triage · 0 already known · 0 already have cards · 0 duplicates", the heading "sehen", "Ich kann dich sehen." and the count "Remaining: 3" are shown
- **WHEN** the learner clicks "I know this word"
- **THEN** the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner clicks "Add as new card"
- **THEN** the heading "Geschichte" and the count "New cards: 1" are shown
- **WHEN** the learner clicks "I know this word"
- **THEN** the heading "Triage complete", "Marked as known: 2 · Draft cards created: 1" and "All decisions saved" are shown
- **AND** the product remembers exactly the known words "geschichte" and "sehen", both without a translation
- **AND** word-triage-a1 holds exactly one card, the draft denken-gondolkodni, and no words wait there

#### Scenario: Going on after a reload

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and reloads the page
- **THEN** the heading "denken" and the count "Remaining: 1" are shown

#### Scenario: The next word does not wait for the model

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which answers slowly, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card"
- **THEN** the heading "sehen" is shown before the model has answered

### Requirement: Words the learner knows

A word decided as known SHALL be added to the learner's known words by the rules of `known-words`: in lower case, once,
without its article and without a Hungarian translation. A comma in it SHALL stay part of the word. When it is a known
word by then, that one SHALL stay as it is, and the decision is saved all the same. No AI model SHALL be asked and no card
added.

#### Scenario: A noun is added without its article

- **GIVEN** a signed-in learner without known words and cards, without remembered AI calls, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Geschichte" (count 25, article "die", no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "Flashcard" and then "I know this word"
- **THEN** "All decisions saved" is shown
- **AND** the product remembers exactly one known word, "geschichte", without a translation, and no AI call
- **AND** word-triage-a1 has no cards

#### Scenario: The word is known by then

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Haus" (count 9, no sentences) waits, who has since imported "haus, ház" on the Known Words page
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "I know this word"
- **THEN** "All decisions saved" is shown and no notification beginning with "An error occurred."
- **AND** the product remembers exactly one known word, "haus" translated as "ház", and no words wait at word-triage-a1

### Requirement: Draft cards for words to learn

A word decided as one to learn SHALL become a draft vocabulary card of the source, from page 1, new and due at once like
"Scheduling of a created card" in `page-card-extraction`. It SHALL have the word without its article, its Hungarian
translation, and its first three sentences in their order as examples, each with its Hungarian translation. It SHALL have
no other translations, and no word type, gender, forms, chosen example or picture.

#### Scenario: What the draft card holds

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Geschichte" (count 25, word type "noun", article "die", sentences "Die Geschichte ist lang.", "Ich kenne die Geschichte.", "Er erzählt eine Geschichte." and "Das ist Geschichte.") waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" answers "történet" with "A történet hosszú.", "Ismerem a történetet." and "Elmesél egy történetet."
- **THEN** "All decisions saved" is shown
- **AND** word-triage-a1 holds exactly one card, geschichte-tortenet, a draft vocabulary card from page 1 in the new state with 0 repetitions, due at the time of the click, give or take one minute
- **AND** it has the German word "Geschichte", the Hungarian translation "történet" and exactly the examples "Die Geschichte ist lang." with "A történet hosszú.", "Ich kenne die Geschichte." with "Ismerem a történetet." and "Er erzählt eine Geschichte." with "Elmesél egy történetet."
- **AND** it has no English or Swiss German translation, no word type and no gender
- **AND** the product remembers no known word

#### Scenario: A word without sentences

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" answers "gondolkodni"
- **THEN** word-triage-a1 holds exactly one card, the draft denken-gondolkodni, translated as "gondolkodni" and without examples

### Requirement: Translating a word to learn

The word and the sentences that become examples SHALL be translated into Hungarian in one request by the rules of
"Translations fit for studying" in `draft-completion`. Only the primary model of the task Translation SHALL be asked,
once, as in "The primary translation model answers" in `ebook-dictionary`, and its answer SHALL be logged for that task.

#### Scenario: Only the primary model is asked

- **GIVEN** a signed-in learner without known words and cards, without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film.") waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gemini-3.1-pro-preview" answers "látni" with "Látlak téged." and "Megnézzük a filmet."
- **THEN** word-triage-a1 holds exactly one card, the draft sehen-latni
- **AND** the product remembers exactly one AI call, by "gemini-3.1-pro-preview" for Translation
- **AND** its request held "sehen", "Ich kann dich sehen." and "Wir sehen den Film."

### Requirement: Words to learn that have a card by then

The identifier of the card SHALL follow the rule of "Identifier of a looked-up word's card" in `ebook-dictionary`. When a
card with it exists, in any source and of any readiness, no card SHALL be added and that card SHALL stay as it is. The
decision is saved all the same and counts as one for a new card.

#### Scenario: A card of another source

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation, the JSON source "Menschen A1" (identifier menschen-a1) without a group, holding the vocabulary card denken-gondolkodni for "denken", translated as "gondolkodni", ready to study, and the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "denken" (count 29, word type "verb", sentence "Wir denken an dich.") waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **THEN** "Marked as known: 0 · Draft cards created: 1" and "All decisions saved" are shown
- **AND** word-triage-a1 has no cards, and denken-gondolkodni still belongs to menschen-a1, is ready to study and has no examples
- **AND** no words wait at word-triage-a1

### Requirement: Words that cannot be translated for a card

Deciding to learn a word SHALL fail when Translation has no enabled primary model, or when the model refuses, does not
answer or gives no or a blank translation of the word. No card SHALL be added and the word SHALL keep waiting (see
"Decisions that cannot be saved"). A refusal for billing reasons SHALL raise the provider's alert (see
`provider-billing-alerts`). A sentence the model leaves untranslated SHALL become an example without a translation.

#### Scenario: No model for Translation

- **GIVEN** a signed-in learner without known words and cards, without an enabled model for Translation, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card"
- **THEN** the heading "sehen", "Unsaved decisions: 1" and a notification beginning with "An error occurred." are shown
- **WHEN** the learner reloads the page
- **THEN** the heading "denken" and the count "Remaining: 2" are shown, and word-triage-a1 has no cards

#### Scenario: A billing refusal raises the alert

- **GIVEN** a signed-in learner without known words and cards and without billing alerts, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and OpenAI refuses with "You have no credits remaining."
- **THEN** "Unsaved decisions: 1" and the alert "OpenAI billing needs attention" are shown
- **AND** word-triage-a1 has no cards, and "denken" still waits there

#### Scenario: Incomplete answers

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card" twice, and "gpt-5.6-sol" answers for "denken" with a blank translation and "Rád gondolunk.", and for "Geschichte" with "történet" and no translated sentence
- **THEN** "Unsaved decisions: 1" is shown
- **AND** word-triage-a1 holds exactly one card, the draft geschichte-tortenet, with the only example "Die Geschichte ist lang." without a translation
- **AND** exactly the word "denken" waits at word-triage-a1

### Requirement: Draft cards are completed like others

The draft cards of a word triage source SHALL be shown in the draft view of its Cards page and completed there like every
vocabulary draft (see `draft-completion`): what they have stays, and what is missing is filled in.

#### Scenario: From the triage to a card in review

- **GIVEN** a signed-in learner without known words and cards and without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Translation and of Classification, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, word type "verb", sentence "Wir denken an dich.") waits
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner opens the Import Words page of word-triage-a1 and clicks "Add as new card", and "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **AND** the learner sees "All decisions saved", clicks "Review draft cards", then the header checkbox "Select all 1 cards" and "Complete 1 cards", and "gpt-5.6-sol" answers that "denken" is a verb and gives every translation it is asked for
- **THEN** the message "1 card(s) completed" is shown
- **AND** denken-gondolkodni is a verb that waits in review, still with the Hungarian translation "gondolkodni" and the example "Wir denken an dich." with "Rád gondolunk.", and now with English and Swiss German translations

### Requirement: Swiping the flashcard

Dragging the flashcard sideways, by finger or with the main mouse button, SHALL move it along. Letting go at least 110
pixels to the left of the start SHALL decide that the word is known, and as far to the right that it is one to learn.
From 24 pixels on the card SHALL show "Known" (left) or "Learn" (right). Let go earlier, it SHALL return to its place,
undecided and not turned. A drag of less than 8 pixels is a tap.

#### Scenario: Swiping left and right

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1 and drags the flashcard 150 pixels to the left
- **THEN** "Known" is visible on the card until the learner lets go
- **AND** then the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner drags the flashcard 150 pixels to the right
- **THEN** "Learn" is visible on the card until the learner lets go
- **AND** then the heading "Geschichte", the count "New cards: 1" and "All decisions saved" are shown
- **AND** the product remembers exactly the known word "sehen", and word-triage-a1 holds exactly the draft denken-gondolkodni

#### Scenario: Letting go too early

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Geschichte" (count 25, article "die", no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, drags the flashcard 60 pixels to the left and lets go
- **THEN** the heading "Geschichte" and the counts "Known: 0" and "Remaining: 1" are shown, and "Known" is not visible on the card
- **WHEN** the learner drags the flashcard 150 pixels to the right, back to 5 pixels from the start and lets go
- **THEN** the heading is still "Geschichte", not "die Geschichte", and the count "New cards: 0" is shown

### Requirement: Keyboard shortcuts

While a word is shown, the left arrow key and K SHALL decide that it is known, the right arrow key and N that it is one to
learn, and Enter SHALL turn the flashcard, as Space does when the flashcard has the focus. On a button or link with the
focus, Enter SHALL do what the button or link does. Below the buttons the page SHALL show "Tap the card or press Enter to
flip it. Swipe, or use ← / K for known, → / N for a new card."

#### Scenario: Keyboard shortcuts decide candidates

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **THEN** the heading "sehen" and the text "Tap the card or press Enter to flip it. Swipe, or use ← / K for known, → / N for a new card." are shown
- **WHEN** the learner presses the left arrow key
- **THEN** the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner presses the right arrow key
- **THEN** the heading "Geschichte", the count "New cards: 1" and "All decisions saved" are shown
- **AND** "sehen" is a known word, denken-gondolkodni is a draft card of word-triage-a1, and exactly the word "Geschichte" waits there

#### Scenario: Letters, Space and Enter on a button

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29), "Geschichte" (count 25, article "die") and "Film" (count 20, article "der")
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1 and presses K and then N
- **THEN** the heading "Geschichte" and the counts "Known: 1" and "New cards: 1" are shown
- **WHEN** the learner moves the focus to "Flashcard" and presses Space
- **THEN** the heading "die Geschichte" is shown
- **WHEN** the learner moves the focus to "I know this word" and presses Enter
- **THEN** the heading "Film", not "der Film", and the count "Known: 2" are shown

### Requirement: Progress of the triage

While a word is shown, the page SHALL show the counts "Known: N" and "New cards: N" of the decisions made since the page
was opened, next to "Remaining: N", and a progress bar named "Triage progress" with the share of those decisions in all
decided and remaining words. A decision SHALL count at once, before it is saved.

#### Scenario: Counting decisions

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29), "Geschichte" (count 25) and "Film" (count 20)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the counts "Known: 0", "New cards: 0" and "Remaining: 4" are shown, and "Triage progress" is at 0 %
- **WHEN** the learner clicks "I know this word"
- **THEN** the counts "Known: 1", "New cards: 0" and "Remaining: 3" are shown, and "Triage progress" is at 25 %
- **WHEN** the learner clicks "Add as new card"
- **THEN** the counts "Known: 1", "New cards: 1" and "Remaining: 2" are shown, and "Triage progress" is at 50 %

### Requirement: Saving decisions

Decisions SHALL be saved one after another, in the order they were made, also when the learner goes on to another page of
the app meanwhile. While one is being saved, the page SHALL show "Saving decisions…", and once all are saved "All
decisions saved". Before the first decision it SHALL show neither.

#### Scenario: Deciding faster than saving

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25), and the product answering slowly
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** neither "Saving decisions…" nor "All decisions saved" is shown
- **WHEN** the learner clicks "I know this word" twice in quick succession
- **THEN** the heading "Geschichte" and "Saving decisions…" are shown
- **WHEN** both decisions have been saved
- **THEN** "All decisions saved" is shown, and the product remembers exactly the known words "denken" and "sehen"

#### Scenario: Leaving the page while decisions are being saved

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25), and the product answering slowly
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" twice and then, while "Saving decisions…" is shown, "Back to sources"
- **THEN** soon after, the product remembers exactly the known words "denken" and "sehen", and exactly the word "Geschichte" waits at word-triage-a1

### Requirement: Decisions that cannot be saved

When a decision cannot be saved, its word SHALL keep waiting at the source, and nothing else is added. The page SHALL show
"Unsaved decisions: N", announced to assistive technology, instead of "All decisions saved", and the app its notification
beginning with "An error occurred." (see `app-shell`). The learner can go on deciding, and later decisions SHALL still be
saved. The word is shown again when the page is opened again, or as in "Importing another list".

#### Scenario: A decision that fails to save keeps the word in the queue

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), and clicks "I know this word", and saving the decision fails with the reason "Service unavailable"
- **THEN** the heading "denken", "Unsaved decisions: 1" and the notification "An error occurred." followed by "Service unavailable" are shown
- **WHEN** the learner clicks "I know this word" twice, and saving succeeds
- **THEN** the heading "Triage complete" and "Unsaved decisions: 1" are shown, and not "All decisions saved"
- **WHEN** the learner clicks "Import another list"
- **THEN** the heading "sehen" is shown
- **AND** exactly the word "sehen" waits at word-triage-a1, and the product remembers exactly the known words "denken" and "geschichte"

#### Scenario: Opening the page again

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", saving the decision fails with the reason "Service unavailable", and the learner reloads the page
- **THEN** the heading "sehen" and the count "Remaining: 2" are shown, and no "Unsaved decisions: 1"

### Requirement: Triage complete

When the last waiting word has been decided on the page, it SHALL show the heading "Triage complete", the text "Marked as
known: N · Draft cards created: M" with the counts of the decisions, the link "Review draft cards" to the draft view of
the source's Cards page (see `card-management`) and the button "Import another list", in place of the flashcard, the
counts and the buttons. When the page is opened again, the area for a word list SHALL be shown instead.

#### Scenario: After the last word

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" and then "Add as new card"
- **THEN** the heading "Triage complete", "Marked as known: 1 · Draft cards created: 1" and "All decisions saved" are shown
- **AND** neither a "Flashcard", a button "I know this word" or "Add as new card" nor the heading "Drop a word list" is shown
- **WHEN** the learner clicks "Review draft cards"
- **THEN** the draft view of the Cards page of word-triage-a1 is shown, and its table has exactly one row, with ID "denken-gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1 again
- **THEN** the heading "Drop a word list" is shown and no heading "Triage complete"

### Requirement: Importing another list

"Import another list" SHALL first wait until no decision is being saved. When all were saved, the summary of the upload
SHALL be gone and the area for a word list shown, with the counts starting afresh. Otherwise the words that still wait
SHALL be shown again, only the saved decisions count from then on, and the app SHALL show the notification "Some decisions
were not saved. The words still waiting are back in the deck."

#### Scenario: A second list

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1), who has picked a word list with the only word "sehen" (count 39, no sentences), clicked "I know this word" and sees "All decisions saved"
- **WHEN** the learner clicks "Import another list"
- **THEN** the heading "Drop a word list" is shown, and neither the heading "Triage complete", "All decisions saved" nor a summary
- **WHEN** the learner picks a word list with "sehen" (count 5) and "denken" (count 29), without sentences
- **THEN** "2 words in file · 1 to triage · 1 already known · 0 already have cards · 0 duplicates", the heading "denken" and the counts "Known: 0" and "Remaining: 1" are shown

#### Scenario: Words come back

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **AND** the learner has clicked "I know this word" three times on the Import Words page of word-triage-a1, and only saving the decision on "sehen" failed
- **WHEN** the learner clicks "Import another list"
- **THEN** the notification "Some decisions were not saved. The words still waiting are back in the deck." is shown
- **AND** the heading "sehen" and the counts "Known: 2" and "Remaining: 1" are shown, and "Unsaved decisions: 1" is gone
- **WHEN** the learner clicks "I know this word" and saving succeeds
- **THEN** the heading "Triage complete", "Marked as known: 3 · Draft cards created: 0" and "All decisions saved" are shown

#### Scenario: A word that was decided before

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1), who decided there that "sehen" is known, and deleted "sehen" on the Known Words page since
- **WHEN** the learner opens the Import Words page of word-triage-a1 and picks a word list with "sehen" (count 39, no sentences)
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" and the heading "sehen" are shown

### Requirement: Each word is decided once

A decision on a word that no longer waits at the source SHALL be refused and change nothing. On the page this is a
decision that cannot be saved.

#### Scenario: The same word in two tabs

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show the only waiting word, "sehen" (count 39, no sentences)
- **AND** the learner has clicked "I know this word" in the first tab, which shows "All decisions saved"
- **WHEN** the learner clicks "Add as new card" in the second tab
- **THEN** the second tab shows "Unsaved decisions: 1"
- **AND** word-triage-a1 has no cards, and the product remembers exactly the known word "sehen"
- **WHEN** the learner clicks "Import another list" in the second tab
- **THEN** the second tab shows the heading "Drop a word list"

### Requirement: Deciding on a phone

On a phone-sized screen the flashcard, its back included, the counts and the buttons for deciding SHALL fit the screen
width, and the page SHALL NOT scroll sideways, also while the card is dragged. A sentence too long for the card SHALL
scroll inside it. Moving a finger up or down on the card SHALL scroll and decide nothing.

#### Scenario: A long word and a long sentence

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Donaudampfschifffahrtsgesellschaft" (count 3, word type "noun", article "die", and one sentence, "Die Donaudampfschifffahrtsgesellschaft wurde in Wien gegründet" followed by 60 times " und fuhr weiter" and a full stop) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and taps "Flashcard"
- **THEN** the heading "die Donaudampfschifffahrtsgesellschaft", the "Word type" label "Főnév", "3×", the counts and the buttons "I know this word" and "Add as new card" are entirely within the screen width
- **AND** the end of the sentence can be reached by scrolling inside the flashcard, and the page does not scroll sideways
- **WHEN** the learner moves a finger 150 pixels up on the flashcard
- **THEN** the heading "die Donaudampfschifffahrtsgesellschaft" and the count "Remaining: 1" are still shown

### Requirement: Who may decide on words

Deciding on a word SHALL require a signed-in learner allowed to create decks; anyone else is refused as forbidden, and
nothing changes.

#### Scenario: Deciding requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, without known words, with "gpt-5.6-sol" as the only enabled and primary model of Translation, without remembered AI calls, and the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "sehen" (count 39, no sentences) waits
- **WHEN** requests from the app's own site ask to decide that "sehen" is known and that it is one to learn
- **THEN** both requests are refused as forbidden
- **AND** "sehen" still waits at word-triage-a1, which has no cards, and the product remembers no known word and no AI call

### Requirement: Requests to decide that make no sense

Asking without the page to decide on a word that never waited, or through another source than the one it waits at, SHALL
be refused as not found, and nothing changes.

#### Scenario: A word of another source

- **GIVEN** a signed-in learner allowed to create decks, without known words, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, no sentences) waits, and the word triage source "Serie" (identifier serie) at which no words wait
- **WHEN** requests from the app's own site ask to decide at serie that the word waiting as "sehen" at word-triage-a1 is known, and at word-triage-a1 that a word that never waited there is known
- **THEN** both requests are refused as not found
- **AND** "sehen" still waits at word-triage-a1, and the product remembers no known word
