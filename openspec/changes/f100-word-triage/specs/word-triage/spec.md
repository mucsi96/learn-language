# word-triage Specification Delta

## ADDED Requirements

### Requirement: Undoing the last decision

While a word is shown, the page SHALL offer the button "Undo last decision", with the hint "Undo (Backspace)". It SHALL
take back the latest decision: its word is at once shown again on the front of the flashcard, no longer counts as
decided and waits again. Pressed again, it SHALL take back the one before. Only decisions made since the page was
opened, or since words came back (see "Importing another list"), can be undone; without one the button SHALL be
disabled.

#### Scenario: Undo reverts the last decision

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), and clicks "I know this word"
- **THEN** the heading "denken" and "All decisions saved" are shown, and the product remembers exactly the known word "sehen", without a translation
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" and the counts "Known: 0" and "Remaining: 3" are shown
- **AND** soon after, exactly the words "sehen", "denken" and "Geschichte" wait at word-triage-a1, and the product remembers no known word

#### Scenario: Several decisions, one after another

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** "Undo last decision" is disabled
- **WHEN** the learner clicks "I know this word", "Add as new card" and then "Flashcard", and then "Undo last decision"
- **THEN** the heading "denken" and the counts "Known: 1", "New cards: 0" and "Remaining: 2" are shown
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" and the counts "Known: 0" and "Remaining: 3" are shown, "Triage progress" is at 0 %, and "Undo last decision" is disabled
- **AND** soon after, the product remembers no known word, and word-triage-a1 has no cards

#### Scenario: Decisions from before a reload

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and reloads the page
- **THEN** the heading "denken" is shown and "Undo last decision" is disabled

#### Scenario: Deciding differently after undoing

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "sehen" as "látni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", "Undo last decision" and then "Add as new card"
- **THEN** the heading "denken", the counts "Known: 0" and "New cards: 1" and "All decisions saved" are shown
- **AND** the product remembers no known word, and word-triage-a1 holds exactly one card, the draft sehen-latni

### Requirement: Undoing by keyboard

While a word is shown, Backspace and U SHALL undo the last decision like the button, wherever the focus is on the page.
Without a decision to undo, and once "Triage complete" is shown, they SHALL do nothing.

#### Scenario: Backspace and U

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25)
- **WHEN** the learner opens the Import Words page of word-triage-a1 and presses Backspace
- **THEN** the heading "sehen" and the count "Remaining: 3" are still shown
- **WHEN** the learner presses K twice and then Backspace
- **THEN** the heading "denken" and the count "Known: 1" are shown
- **WHEN** the learner presses U
- **THEN** the heading "sehen" and the count "Known: 0" are shown

#### Scenario: Nothing to undo after the last word

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" and sees the heading "Triage complete"
- **THEN** no button "Undo last decision" is shown
- **WHEN** the learner presses Backspace and then U
- **THEN** the heading "Triage complete" is still shown, and the product remembers exactly the known word "sehen"

### Requirement: Undoing a known word

Undoing the decision that a word is known SHALL delete the word from the known words if that decision added it. A word
that was a known word before the decision SHALL stay one, as it is. When the word has been deleted from the known words
since, undoing SHALL succeed all the same.

#### Scenario: The word was known before the decision

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "Haus" (count 9) and "Film" (count 5), who has since imported "haus, ház" on the Known Words page
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and clicks "Undo last decision"
- **THEN** the heading "Haus" and the count "Remaining: 2" are shown
- **AND** the product remembers exactly one known word, "haus" translated as "ház", and "Haus" and "Film" wait at word-triage-a1

#### Scenario: The word was deleted since

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **AND** the learner has clicked "I know this word" for "sehen" on the Import Words page of word-triage-a1 and deleted "sehen" on the Known Words page in another tab
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" is shown, and no notification beginning with "An error occurred." and no "Unsaved decisions: 1"
- **AND** "sehen" and "denken" wait at word-triage-a1

### Requirement: Undoing a word to learn

Undoing the decision to learn a word SHALL delete for good the card that decision added, as long as it is a draft, also
when the learner has edited it. A card that existed before the decision SHALL stay as it is, in whichever source. When
the card has been deleted since, undoing SHALL succeed all the same. No AI model SHALL be asked.

#### Scenario: Undo removes the draft card created for a word

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), clicks "I know this word" and then, when the heading "denken" is shown, "Add as new card"
- **THEN** the heading "Geschichte" is shown, and soon after word-triage-a1 holds the draft denken-gondolkodni
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "denken" and the count "New cards: 0" are shown
- **AND** soon after, no card denken-gondolkodni exists, "denken" waits at word-triage-a1, and "sehen" is still a known word

#### Scenario: The card existed before the decision

- **GIVEN** a signed-in learner without known words, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12), and which since holds the draft card denken-gondolkodni for "denken", translated as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "Add as new card", sees "All decisions saved" and clicks "Undo last decision"
- **THEN** the heading "denken" and the count "New cards: 0" are shown
- **AND** word-triage-a1 still holds the draft denken-gondolkodni, and "denken" and "sehen" wait there

#### Scenario: The card was deleted since

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **AND** the learner has clicked "Add as new card" for "denken" on the Import Words page of word-triage-a1 and deleted the card denken-gondolkodni on the Cards page in another tab
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "denken" is shown, and no notification beginning with "An error occurred."
- **AND** "denken" and "sehen" wait at word-triage-a1

### Requirement: Cards that are no longer drafts

When the card a decision added is no longer a draft, undoing that decision SHALL fail with the reason "The card created
for this word is no longer a draft". The card and the decision SHALL stay as they are (see "When undoing cannot be
saved").

#### Scenario: The card was completed in another tab

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **AND** the learner has clicked "Add as new card" for "denken" on the Import Words page of word-triage-a1 and completed the card denken-gondolkodni on the Cards page in another tab, so that it waits in review
- **WHEN** the learner clicks "Undo last decision"
- **THEN** a notification shows "An error occurred." followed by "The card created for this word is no longer a draft", and "Unsaved decisions: 1" is shown
- **AND** denken-gondolkodni still waits in review, and only "sehen" waits at word-triage-a1
- **WHEN** the learner reloads the page
- **THEN** the heading "sehen" and the counts "New cards: 1" and "Remaining: 1" are shown

### Requirement: Undoing while decisions are being saved

Undoing SHALL be saved in turn with the decisions, in the order the learner clicked, also when the learner goes on to
another page of the app meanwhile (see "Saving decisions"). The learner never has to wait for a decision to be saved
before undoing it.

#### Scenario: Undoing before the model has answered

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which answers slowly, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "denken" (count 29) and "sehen" (count 12)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "Add as new card" and, while "Saving decisions…" is shown, "Undo last decision"
- **THEN** the heading "denken", the count "New cards: 0" and "Saving decisions…" are shown
- **WHEN** "gpt-5.6-sol" has answered "gondolkodni" and "Saving decisions…" is gone
- **THEN** word-triage-a1 has no cards, and "denken" and "sehen" wait there

#### Scenario: Leaving the page right after undoing

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29), and the product answering slowly
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", "Undo last decision" and then, while "Saving decisions…" is shown, "Back to sources"
- **THEN** soon after, the product remembers no known word, and "sehen" and "denken" wait at word-triage-a1

### Requirement: Undoing a decision that could not be saved

Undoing a decision that could not be saved SHALL show its word again like any other. As there is nothing to take back,
known words and cards SHALL stay as they are, and the decision SHALL no longer count as unsaved.

#### Scenario: Trying again by undoing

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", and saving the decision fails with the reason "Service unavailable"
- **THEN** the heading "denken" and "Unsaved decisions: 1" are shown
- **WHEN** the learner clicks "Undo last decision"
- **THEN** the heading "sehen" and the counts "Known: 0" and "Remaining: 2" are shown, and "Unsaved decisions: 1" is gone
- **WHEN** the learner clicks "I know this word" and saving succeeds
- **THEN** the heading "denken" and "All decisions saved" are shown, and the product remembers exactly the known word "sehen"

### Requirement: When undoing cannot be saved

When undoing cannot be saved, the decision SHALL stay saved with all it did. It SHALL count among the "Unsaved
decisions: N", and the app SHALL show its notification beginning with "An error occurred." (see `app-shell`). The word
stays on the flashcard, but deciding on it is refused (see "Each word is decided once"). Once the page is opened again,
or as in "Importing another list", the decision SHALL count and the word SHALL no longer be shown.

#### Scenario: Undoing fails

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and clicks "Undo last decision", and undoing fails with the reason "Service unavailable"
- **THEN** the heading "sehen", "Unsaved decisions: 1" and the notification "An error occurred." followed by "Service unavailable" are shown
- **AND** the product remembers exactly the known word "sehen", and only "denken" waits at word-triage-a1
- **WHEN** the learner reloads the page
- **THEN** the heading "denken" and the counts "Known: 1" and "Remaining: 1" are shown, and no "Unsaved decisions: 1"

### Requirement: Decisions are kept until the triage is finished

The product SHALL remember the saved decisions of a source, each with its word, until the triage is finished (see
"Importing another list"), also when the service starts again. Whenever the Import Words page is opened, they SHALL
count in "Known", "New cards" and the progress. A decision SHALL be forgotten 14 days after its word was uploaded, or
with its source. The known words and cards it led to stay, except as deleting the source deletes its cards.

#### Scenario: The counts go on after a reload

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29), "Geschichte" (count 25) and "Film" (count 20)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" and then "Add as new card", sees "All decisions saved" and reloads the page
- **THEN** the heading "Geschichte" and the counts "Known: 1", "New cards: 1" and "Remaining: 2" are shown, and "Triage progress" is at 50 %
- **WHEN** the learner clicks "I know this word"
- **THEN** the counts "Known: 2", "New cards: 1" and "Remaining: 1" are shown, and "Triage progress" is at 75 %

#### Scenario: Decisions on words uploaded 15 days ago

- **GIVEN** a signed-in learner with the known word "sehen" and the word triage source "Word Triage A1" (identifier word-triage-a1), at which the learner decided that "sehen", uploaded 15 days ago, is known, and at which "denken" (count 29, no sentences), uploaded 2 days ago, waits
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the heading "denken" and the counts "Known: 0" and "Remaining: 1" are shown
- **AND** "sehen" is still a known word

#### Scenario: Each source has its own counts

- **GIVEN** a signed-in learner with the word triage sources "Roman" (identifier roman), at which the learner decided that "sehen" is known and at which "denken" (count 29) waits, and "Serie" (identifier serie), at which "Film" (count 20) waits
- **WHEN** the learner opens the Import Words page of serie
- **THEN** the heading "Film" and the counts "Known: 0" and "Remaining: 1" are shown

### Requirement: Words to triage on the Sources page

While words wait at a word triage source, its row on the Sources page SHALL show "<N> to triage" under "Attention", N
being the number of waiting words. It SHALL be a link to the source's Import Words page, which can also be opened in a
new tab, named "<source name>: <N> words to triage" for assistive technology. Coming back to the Sources page after an
upload, decisions or undoing SHALL show the new number without a reload, and nothing once no word waits.

#### Scenario: Pending triage queue is announced on the Sources page and can be resumed

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), clicks "I know this word", sees "All decisions saved" and opens the Sources page
- **THEN** the row "Word Triage A1" shows the link "2 to triage", named "Word Triage A1: 2 words to triage", under "Attention", and not "All clear"
- **WHEN** the learner clicks it
- **THEN** the Import Words page of word-triage-a1 is shown with the heading "denken" and the counts "Known: 1" and "Remaining: 2"

#### Scenario: The number follows the decisions

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29), on the Sources page, which shows "2 to triage" in the row "Word Triage A1"
- **WHEN** the learner clicks "2 to triage", then "I know this word", sees "All decisions saved" and clicks "Back to sources"
- **THEN** the row "Word Triage A1" shows "1 to triage" without a reload
- **WHEN** the learner clicks "1 to triage", then "I know this word", sees "All decisions saved" and clicks "Back to sources"
- **THEN** the row "Word Triage A1" shows "All clear" under "Attention", and no count to triage

#### Scenario: Words that waited too long do not count

- **GIVEN** a signed-in learner with the word triage source "Word Triage A1" (identifier word-triage-a1) without cards, at which only "sehen" waited, uploaded 15 days ago
- **WHEN** the learner opens the Sources page
- **THEN** the row "Word Triage A1" shows "All clear" under "Attention"

### Requirement: When the triage cannot be finished

When finishing the triage fails, the app SHALL show the notification "Could not clear the import queue" and its
notification beginning with "An error occurred." (see `app-shell`). "Triage complete" SHALL stay with its counts, and
the learner can click "Import another list" again.

#### Scenario: Finishing fails once

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "sehen" (count 39, no sentences) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and clicks "Import another list", and finishing fails with the reason "Service unavailable"
- **THEN** the notifications "Could not clear the import queue" and "An error occurred." followed by "Service unavailable" are shown
- **AND** the heading "Triage complete" and "Marked as known: 1 · Draft cards created: 0" are still shown
- **WHEN** the learner clicks "Import another list" again and finishing succeeds
- **THEN** the heading "Drop a word list" is shown

### Requirement: Who may undo decisions and finish a triage

Undoing a decision and finishing a triage SHALL require a signed-in learner allowed to create decks; anyone else is
refused as forbidden, and nothing changes.

#### Scenario: Undoing and finishing require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, with the known word "sehen", and the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "denken" (count 29, no sentences) waits and where "sehen" was decided as known, which added it to the known words
- **WHEN** requests from the app's own site ask to undo the decision on "sehen" and to finish the triage of word-triage-a1
- **THEN** both requests are refused as forbidden
- **AND** the product remembers the known word "sehen" and the decision on it, and only "denken" waits at word-triage-a1

### Requirement: Requests to undo or finish that make no sense

Asking without the page to undo the decision on a word that the source does not remember, or through another source,
SHALL be refused as not found. For a word that still waits it SHALL succeed and change nothing. Asking to finish the
triage of a source that is no word triage source SHALL be refused as invalid, and of one that does not exist as not
found. When refused, nothing changes.

#### Scenario: Undoing through another source

- **GIVEN** a signed-in learner allowed to create decks, with the known word "sehen", the word triage source "Word Triage A1" (identifier word-triage-a1) at which "denken" (count 29, no sentences) waits and where "sehen" was decided as known, which added it to the known words, and the word triage source "Serie" (identifier serie) at which no words wait
- **WHEN** requests from the app's own site ask to undo the decision on "sehen" of word-triage-a1 at serie, and at word-triage-a1 a decision on a word that never waited there
- **THEN** both requests are refused as not found, and "sehen" is still a known word
- **WHEN** a request from the app's own site asks to undo the decision on "denken" at word-triage-a1
- **THEN** the request succeeds, and "denken" still waits at word-triage-a1

#### Scenario: The triage was finished in another tab

- **GIVEN** a signed-in learner without known words and cards, with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show the waiting words "sehen" (count 39) and "denken" (count 29), without sentences
- **AND** the learner has clicked "I know this word" in the first tab, then reloaded the second tab, clicked "I know this word" and "Import another list" there and sees "Drop a word list"
- **WHEN** the learner clicks "Undo last decision" in the first tab
- **THEN** the first tab shows "Unsaved decisions: 1", and the product still remembers the known words "denken" and "sehen"

#### Scenario: Finishing at other sources

- **GIVEN** a signed-in learner allowed to create decks, with the PDF source "Goethe A1" (identifier goethe-a1) and without a source with the identifier no-such-source
- **WHEN** requests from the app's own site ask to finish the triage of goethe-a1 and of no-such-source
- **THEN** the first request is refused as invalid and the second as not found

## MODIFIED Requirements

### Requirement: Nothing new in a list

When an upload leaves no word to triage, the app SHALL show the notification "No new words to triage in this file" in
addition to the summary. When no words wait and no decisions are remembered (see "Decisions are kept until the triage is
finished"), the area for a word list SHALL stay, so that another file can be chosen.

#### Scenario: A list of known words

- **GIVEN** a signed-in learner with the known words "sehen" and "denken", on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) at which no words wait
- **WHEN** the learner picks a word list with "sehen" (count 39) and "denken" (count 29), without sentences
- **THEN** the notification "No new words to triage in this file" is shown
- **AND** "2 words in file · 0 to triage · 2 already known · 0 already have cards · 0 duplicates" and the heading "Drop a word list" are shown

### Requirement: Duplicates

A word SHALL wait at a source at most once, ignoring upper and lower case and surrounding spaces. Of a word repeated in
the file, the first SHALL be treated as the word and every further one count as a duplicate, whatever becomes of the
first. A word waiting at the source, or decided there in a triage not finished yet, SHALL be a duplicate unless it is
known, even if it has a card, and keep what was remembered for it. Words of other sources play no part.

#### Scenario: Repeated words in one file

- **GIVEN** a signed-in learner with the known word "sehen" and no cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with, in this order, "sehen" (count 39), "Essen" (count 12, article "das", sentence "Das Essen ist gut."), "essen" (count 30, sentence "Wir essen Brot.") and "Sehen" (count 2)
- **THEN** "4 words in file · 1 to triage · 1 already known · 0 already have cards · 2 duplicates" is shown
- **AND** exactly the word "Essen" waits at word-triage-a1, with the count 12 and the sentence "Das Essen ist gut."

#### Scenario: The same list in a second tab

- **GIVEN** a signed-in learner without known words and cards, with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show "Drop a word list"
- **AND** the learner has uploaded a word list with "sehen" (count 39) in the first tab
- **WHEN** the learner picks a word list with "sehen" (count 5) and "denken" (count 29) in the second tab
- **THEN** the second tab shows "2 words in file · 1 to triage · 0 already known · 0 already have cards · 1 duplicates" and the count "Remaining: 2"
- **AND** "sehen" waits at word-triage-a1 with the count 39

#### Scenario: The same word at another source

- **GIVEN** a signed-in learner without known words and cards, with the word triage sources "Roman" (identifier roman), at which "sehen" waits, and "Serie" (identifier serie), both in the source group "Goethe"
- **WHEN** the learner uploads a word list with "sehen" (count 4) at serie
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" is shown

#### Scenario: Words decided in another tab

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, which translates "denken" as "gondolkodni", with the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1) open in two browser tabs that both show "Drop a word list"
- **AND** the learner has uploaded a word list with "sehen" (count 39), "denken" (count 29) and "Geschichte" (count 25), without sentences, in the first tab, and decided there that "sehen" is known and "denken" is one to learn
- **WHEN** the learner picks a word list with "sehen" (count 5), "denken" (count 4) and "Film" (count 3), without sentences, in the second tab
- **THEN** the second tab shows "3 words in file · 1 to triage · 1 already known · 0 already have cards · 1 duplicates", the heading "Geschichte" and the counts "Known: 1", "New cards: 1" and "Remaining: 2"

### Requirement: Keyboard shortcuts

While a word is shown, the left arrow key and K SHALL decide that it is known, the right arrow key and N that it is one
to learn, and Enter SHALL turn the flashcard, as Space does when the flashcard has the focus. On a button or link with
the focus, Enter SHALL do what the button or link does. Below the buttons the page SHALL show "Tap the card or press
Enter to flip it. Swipe, or use ← / K for known, → / N for a new card, ⌫ to undo."

#### Scenario: Keyboard shortcuts decide candidates

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni" and its sentence as "Rád gondolunk."
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang.")
- **THEN** the heading "sehen" and the text "Tap the card or press Enter to flip it. Swipe, or use ← / K for known, → / N for a new card, ⌫ to undo." are shown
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

While a word is shown, the page SHALL show the counts "Known: N" and "New cards: N" of the decisions of the triage, next
to "Remaining: N", and a progress bar named "Triage progress" with the share of those decisions in all decided and
remaining words. They are the decisions remembered when the page was opened (see "Decisions are kept until the triage is
finished") and those made since. A decision SHALL count at once, before it is saved, and no longer once undone.

#### Scenario: Counting decisions

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39), "denken" (count 29), "Geschichte" (count 25) and "Film" (count 20)
- **WHEN** the learner opens the Import Words page of word-triage-a1
- **THEN** the counts "Known: 0", "New cards: 0" and "Remaining: 4" are shown, and "Triage progress" is at 0 %
- **WHEN** the learner clicks "I know this word"
- **THEN** the counts "Known: 1", "New cards: 0" and "Remaining: 3" are shown, and "Triage progress" is at 25 %
- **WHEN** the learner clicks "Add as new card"
- **THEN** the counts "Known: 1", "New cards: 1" and "Remaining: 2" are shown, and "Triage progress" is at 50 %

### Requirement: Saving decisions

Decisions SHALL be saved one after another, in the order they were made, also when the learner goes on to another page
of the app meanwhile. While one is being saved or undone, the page SHALL show "Saving decisions…", and once all are
saved "All decisions saved", also for decisions remembered from before. While no decision counts and nothing is being
saved, it SHALL show neither.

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

#### Scenario: Nothing left to save after undoing

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word", sees "All decisions saved" and reloads the page
- **THEN** the heading "denken" and "All decisions saved" are shown
- **WHEN** the learner clicks "I know this word" and then "Import another list", picks a word list with "Film" (count 20) and "Haus" (count 9), without sentences, clicks "I know this word" and then "Undo last decision"
- **THEN** the heading "Film" is shown, and soon after neither "Saving decisions…" nor "All decisions saved"

### Requirement: Triage complete

When no word is left to show but decisions count (see "Progress of the triage"), the page SHALL show the heading "Triage
complete", the text "Marked as known: N · Draft cards created: M" with the counts of the decisions, the link "Review
draft cards" to the draft view of the source's Cards page (see `card-management`) and the button "Import another list",
in place of the flashcard, the counts and the buttons. It SHALL be shown again whenever the page is opened, until the
triage is finished.

#### Scenario: After the last word

- **GIVEN** a signed-in learner without known words and cards, with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the word triage source "Word Triage A1" (identifier word-triage-a1) at which wait, without sentences, "sehen" (count 39) and "denken" (count 29)
- **AND** "gpt-5.6-sol" translates "denken" as "gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1, clicks "I know this word" and then "Add as new card"
- **THEN** the heading "Triage complete", "Marked as known: 1 · Draft cards created: 1" and "All decisions saved" are shown
- **AND** neither a "Flashcard", a button "I know this word" or "Add as new card" nor the heading "Drop a word list" is shown
- **WHEN** the learner clicks "Review draft cards"
- **THEN** the draft view of the Cards page of word-triage-a1 is shown, and its table has exactly one row, with ID "denken-gondolkodni"
- **WHEN** the learner opens the Import Words page of word-triage-a1 again
- **THEN** the heading "Triage complete" and "Marked as known: 1 · Draft cards created: 1" are shown, and no heading "Drop a word list"

### Requirement: Importing another list

"Import another list" SHALL first wait until nothing is being saved. When all was saved, it SHALL finish the triage:
decisions and the summary are gone, and the area for a word list, or words uploaded meanwhile, are shown. Otherwise the
words still waiting SHALL be shown again, only saved decisions count, and the app SHALL show the notification "Some
decisions were not saved. The words still waiting are back in the deck."; if none waits, the triage is finished too.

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
- **AND** the heading "sehen" and the counts "Known: 2" and "Remaining: 1" are shown, "Undo last decision" is disabled, and "Unsaved decisions: 1" is gone
- **WHEN** the learner clicks "I know this word" and saving succeeds
- **THEN** the heading "Triage complete", "Marked as known: 3 · Draft cards created: 0" and "All decisions saved" are shown

#### Scenario: A word that was decided before

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1), who decided there that "sehen" is known, sees the heading "Triage complete", and deleted "sehen" on the Known Words page in another tab since
- **WHEN** the learner clicks "Import another list" and picks a word list with "sehen" (count 39, no sentences)
- **THEN** "1 words in file · 1 to triage · 0 already known · 0 already have cards · 0 duplicates" and the heading "sehen" are shown

#### Scenario: Finishing the triage clears the queue

- **GIVEN** a signed-in learner without known words and cards, on the Import Words page of the word triage source "Word Triage A1" (identifier word-triage-a1)
- **WHEN** the learner picks a word list with "sehen" (count 39, word type "verb", sentences "Ich kann dich sehen." and "Wir sehen den Film."), "denken" (count 29, word type "verb", sentence "Wir denken an dich.") and "Geschichte" (count 25, word type "noun", article "die", sentence "Die Geschichte ist lang."), and clicks "I know this word" three times
- **THEN** the heading "Triage complete" is shown
- **WHEN** the learner clicks "Import another list"
- **THEN** the heading "Drop a word list" is shown
- **AND** no words wait at word-triage-a1, no decisions are remembered for it, and the product still remembers exactly the known words "denken", "geschichte" and "sehen"
- **WHEN** the learner reloads the page
- **THEN** the heading "Drop a word list" is shown and no heading "Triage complete"

#### Scenario: Words uploaded in another tab meanwhile

- **GIVEN** a signed-in learner without known words and cards, with the word triage source "Word Triage A1" (identifier word-triage-a1), whose Import Words page shows "Triage complete" and "All decisions saved" in one browser tab after the decision that "sehen" is known
- **AND** "denken" (count 29, no sentences) has been uploaded at word-triage-a1 from another tab since
- **WHEN** the learner clicks "Import another list" in the first tab
- **THEN** the heading "denken" and the counts "Known: 0" and "Remaining: 1" are shown, and no heading "Drop a word list"

### Requirement: Deciding on a phone

On a phone-sized screen the flashcard, its back included, the counts and the buttons for deciding and undoing SHALL fit
the screen width, and the page SHALL NOT scroll sideways, also while the card is dragged. A sentence too long for the
card SHALL scroll inside it. Moving a finger up or down on the card SHALL scroll and decide nothing.

#### Scenario: A long word and a long sentence

- **GIVEN** a signed-in learner on a screen of 390 by 844 pixels, with the word triage source "Word Triage A1" (identifier word-triage-a1) at which only "Donaudampfschifffahrtsgesellschaft" (count 3, word type "noun", article "die", and one sentence, "Die Donaudampfschifffahrtsgesellschaft wurde in Wien gegründet" followed by 60 times " und fuhr weiter" and a full stop) waits
- **WHEN** the learner opens the Import Words page of word-triage-a1 and taps "Flashcard"
- **THEN** the heading "die Donaudampfschifffahrtsgesellschaft", the "Word type" label "Főnév", "3×", the counts and the buttons "I know this word", "Undo last decision" and "Add as new card" are entirely within the screen width
- **AND** the end of the sentence can be reached by scrolling inside the flashcard, and the page does not scroll sideways
- **WHEN** the learner moves a finger 150 pixels up on the flashcard
- **THEN** the heading "die Donaudampfschifffahrtsgesellschaft" and the count "Remaining: 1" are still shown
