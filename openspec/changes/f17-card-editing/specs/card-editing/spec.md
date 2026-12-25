## ADDED Requirements

### Requirement: Fields of a grammar card

For a grammar card the page SHALL show, in this order: the card's first German sentence with its
gaps in square brackets (multi-line, labelled "German Sentence", named "German sentence"), its
Hungarian translation (multi-line, labelled "Hungarian Translation", named "Hungarian
translation"), the card's hint (single-line, labelled "Hint (German)", named "Hint in German"), the
button "Add Gap from Selection", the gaps and the preview. Anything missing shows an empty field.
The learner can change every field, brackets included.

#### Scenario: Grammar card editing shows the complete sentence and its gaps

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1, card type Grammar) holding the grammar card grammar-edit-card from page 1, whose chosen sentence is the German "Der Hund [läuft] schnell." translated as "A kutya gyorsan fut." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-edit-card
- **THEN** the heading reads "Grammar"
- **AND** the field "German sentence" shows "Der Hund [läuft] schnell."
- **AND** the field "Hungarian translation" shows "A kutya gyorsan fut."
- **AND** the preview shows "Der Hund _____ schnell."

#### Scenario: Grammar card editing displays the existing hint

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-hint-edit-card from page 7, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-hint-edit-card
- **THEN** the field "Hint in German" shows "sein"

#### Scenario: A grammar card without a hint shows an empty hint field

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-no-hint-edit-card from page 8, without a hint, whose chosen sentence is the German "Der Hund läuft durch den [Park]." translated as "A kutya átfut a parkon." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-no-hint-edit-card
- **THEN** the field "Hint in German" is empty
- **AND** the field "German sentence" shows "Der Hund läuft durch den [Park]."

### Requirement: Gaps of a grammar card

Under the heading "Gaps" the page SHALL list, in order, the gaps of the sentence as it currently
reads in the "German sentence" field, following it as the learner types. Each shows its words, is
named "Gap: " followed by them, and has "Remove gap", which removes that gap's brackets in the
field, keeping its words and the other gaps. Without gaps the page SHALL show instead: Select text
in the sentence above and click "Add Gap from Selection" to create gaps.

#### Scenario: Grammar card editing allows removing gaps

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-remove-gap-card from page 3, whose chosen sentence is the German "Wir [gehen] ins Kino." translated as "Moziba megyünk." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-remove-gap-card
- **THEN** the preview shows "Wir _____ ins Kino."
- **AND** the gaps list shows one gap, "gehen"
- **WHEN** the learner clicks "Remove gap"
- **THEN** the preview shows "Wir gehen ins Kino."
- **AND** the field "German sentence" shows "Wir gehen ins Kino."
- **AND** the text 'Select text in the sentence above and click "Add Gap from Selection" to create gaps.' is shown
- **AND** grammar-remove-gap-card still has the German sentence "Wir [gehen] ins Kino."

#### Scenario: Removing one of several gaps keeps the others

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card perfekt-zwei, whose chosen sentence is the German "Ich [habe] gestern Pizza [gegessen]."
- **THEN** the gaps list shows, in order, "habe" and "gegessen"
- **WHEN** the learner clicks "Remove gap" of the gap "gegessen"
- **THEN** the field "German sentence" shows "Ich [habe] gestern Pizza gegessen."
- **AND** the gaps list shows only "habe"

#### Scenario: The gaps follow the typed sentence

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card ohne-luecke, whose chosen sentence is the German "Ich wohne in Berlin."
- **THEN** the text 'Select text in the sentence above and click "Add Gap from Selection" to create gaps.' is shown
- **WHEN** the learner changes the field "German sentence" to "Ich [wohne] in [Berlin]."
- **THEN** the gaps list shows, in order, "wohne" and "Berlin"

### Requirement: Adding a gap from a selection

"Add Gap from Selection" SHALL enclose the words the learner has selected in the "German sentence"
field in square brackets, so they become a new gap, leaving the rest of the sentence as it was. It
SHALL do nothing when nothing is selected, when the selection holds only spaces, or when the
selection includes a square bracket. Adding a gap changes only the page until "Update" is clicked.

#### Scenario: Grammar card editing allows adding gaps from selection

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-add-gap-card from page 2, whose chosen sentence is the German "Sie trinkt Kaffee." translated as "Ő kávét iszik." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-add-gap-card, selects "trinkt" in the field "German sentence" and clicks "Add Gap from Selection"
- **THEN** the preview shows "Sie ______ Kaffee."
- **AND** the field "German sentence" shows "Sie [trinkt] Kaffee."
- **AND** the gaps list shows one gap, "trinkt"

#### Scenario: Adding a gap without a selection does nothing

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-add-gap-card, whose chosen sentence is the German "Sie trinkt Kaffee."
- **WHEN** the learner places the cursor after "Sie" in the field "German sentence" without selecting anything and clicks "Add Gap from Selection"
- **THEN** the field "German sentence" still shows "Sie trinkt Kaffee."
- **AND** the preview shows "Sie trinkt Kaffee."

#### Scenario: A selection of only spaces or with a bracket is not turned into a gap

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-remove-gap-card, whose chosen sentence is the German "Wir [gehen] ins Kino."
- **WHEN** the learner selects the space between "ins" and "Kino." and clicks "Add Gap from Selection"
- **THEN** the field "German sentence" still shows "Wir [gehen] ins Kino."
- **WHEN** the learner selects "[gehen] ins" and clicks "Add Gap from Selection"
- **THEN** the field "German sentence" still shows "Wir [gehen] ins Kino."
- **AND** the gaps list shows one gap, "gehen"

### Requirement: Preview of a grammar sentence

Under the heading "Preview (with gaps)" the page SHALL show the German sentence as it currently
reads in the "German sentence" field, with each gap replaced by one underscore per character of the
gap's words (so "läuft" becomes "_____") and the rest of the sentence as written. A pair of square
brackets with nothing between them is not a gap and is shown as written. The preview SHALL follow
the field as the learner types and as gaps are added or removed, before saving.

#### Scenario: The preview follows the typed sentence

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-edit-card, whose chosen sentence is the German "Der Hund [läuft] schnell."
- **WHEN** the learner changes the field "German sentence" to "Der [Hund] läuft [sehr schnell]."
- **THEN** the preview shows "Der ____ läuft ____________."
- **AND** grammar-edit-card still has the German sentence "Der Hund [läuft] schnell."

#### Scenario: Empty brackets are shown as written

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-edit-card
- **WHEN** the learner changes the field "German sentence" to "Der Hund [] schnell."
- **THEN** the preview shows "Der Hund [] schnell."
- **AND** the text 'Select text in the sentence above and click "Add Gap from Selection" to create gaps.' is shown

### Requirement: Saving a grammar card

"Update" SHALL save, for a grammar card, the German sentence with its gaps and the Hungarian
translation exactly as shown (an empty translation removes it), and the hint without spaces at its
start and end; an empty or blank hint SHALL be removed. Saving SHALL keep the grammar topic and the
recorded audio. The card holds one sentence: only the sentence shown is kept, with no other
translation, and it becomes the one shown while studying, even when it was not chosen before.

#### Scenario: Grammar card editing saves gaps

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-save-card from page 4, whose chosen sentence is the German "Das Kind spielt im Garten." translated as "A gyerek a kertben játszik." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-save-card, selects "spielt" in the field "German sentence", clicks "Add Gap from Selection", changes the field "Hungarian translation" to "A gyerek éppen a kertben játszik." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of grammar-save-card is the German "Das Kind [spielt] im Garten." translated as "A gyerek éppen a kertben játszik." in Hungarian

#### Scenario: Grammar card editing saves an edited hint

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-hint-edit-card from page 7, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-hint-edit-card, changes the field "Hint in German" to "sein / der" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** grammar-hint-edit-card has the hint "sein / der"

#### Scenario: Grammar card editing allows adding a hint to a card without one

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-no-hint-edit-card from page 8, without a hint, whose chosen sentence is the German "Der Hund läuft durch den [Park]." translated as "A kutya átfut a parkon." in Hungarian
- **WHEN** the learner opens the Edit Card page of grammar-no-hint-edit-card, types "der Park" into the field "Hint in German" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** grammar-no-hint-edit-card has the hint "der Park"

#### Scenario: The hint is saved without surrounding spaces, and an empty hint is removed

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-hint-edit-card with the hint "sein"
- **WHEN** the learner changes the field "Hint in German" to "  sein / haben  " and clicks "Update"
- **THEN** grammar-hint-edit-card has the hint "sein / haben"
- **WHEN** the learner changes the field "Hint in German" to "   " and clicks "Update"
- **THEN** grammar-hint-edit-card has no hint
- **AND** while studying, its flashcard shows nothing named "Hint"

#### Scenario: Saving keeps the grammar topic and the learning progress

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the ready grammar card grammar-topic-card with the grammar topic "Präsens", in the review state with 4 repetitions and due in 2 days, whose chosen sentence is the German "Ich [gehe] nach Hause." translated as "Hazamegyek." in Hungarian
- **WHEN** the learner opens its Edit Card page, changes the field "Hungarian translation" to "Megyek haza." and clicks "Update"
- **THEN** the sentence of grammar-topic-card is the German "Ich [gehe] nach Hause." translated as "Megyek haza." in Hungarian
- **AND** it still has the grammar topic "Präsens"
- **AND** it is still ready to study, in the review state with 4 repetitions and due in 2 days

#### Scenario: Saving makes the grammar sentence the chosen one

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding only the ready grammar card json-grammar, due now, with the German sentence "Wir [lernen] Deutsch." translated as "Németül tanulunk." in Hungarian, that is not chosen
- **WHEN** the learner opens the Edit Card page of json-grammar and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **WHEN** the learner starts a study session of grammar-a1
- **THEN** the flashcard's "Hungarian translation" reads "Németül tanulunk."
- **AND** the flashcard shows "Wir" and "Deutsch." with one gap between them

### Requirement: A grammar card keeps its German sentence

While the "German sentence" field is empty, "Update" SHALL save the grammar card exactly as it was
the last time that field was filled (as opened, when it has not been filled since): the saved card
keeps its German sentence, and changes made to any field while it is empty SHALL NOT be saved.
"Card updated successfully" is still shown (but see "Update again after a save").

#### Scenario: Emptying the German sentence keeps the last version that had one

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-hint-edit-card, with the hint "sein", whose sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **WHEN** the learner empties the field "German sentence", changes the field "Hint in German" to "haben" and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of grammar-hint-edit-card is still the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian
- **AND** it still has the hint "sein"

## MODIFIED Requirements

### Requirement: Saving with Update

Changes on the page SHALL NOT change the card until the learner clicks "Update", which saves the
card's content as shown (a vocabulary card's word, translations, word type, gender, forms, examples
and chosen example; sentence, grammar and simple cards as their own requirements say) and then shows
"Card updated successfully". Saving SHALL keep the card's source, pictures, readiness, learning
state, repetitions, due date and learning history. Leaving without "Update" discards the changes.

#### Scenario: Card edits stored locally until save

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card lernen-tanulni from page 5, for the German verb "lernen" with the forms "lernt", "lernte" and "gelernt", the translations "tanulni" (Hungarian), "to learn" (English) and "lärne" (Swiss German), and the chosen example "Ich lerne Deutsch." with a yellow picture
- **WHEN** the learner opens the Edit Card page of lernen-tanulni and changes the Hungarian translation to "megtanulni"
- **THEN** lernen-tanulni still has the Hungarian translation "tanulni"
- **WHEN** the learner clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** lernen-tanulni has the Hungarian translation "megtanulni"

#### Scenario: Leaving without Update discards the changes

- **GIVEN** a signed-in learner on the Edit Card page of the vocabulary card lernen-tanulni with the Hungarian translation "tanulni"
- **WHEN** the learner changes the Hungarian translation to "megtanulni", goes back to the Cards page without clicking "Update" and opens lernen-tanulni again
- **THEN** the field "Hungarian translation" shows "tanulni"
- **AND** lernen-tanulni still has the Hungarian translation "tanulni"

#### Scenario: Saving keeps the learning progress

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the ready vocabulary card lernen-tanulni in the review state with 5 repetitions, due in 3 days
- **WHEN** the learner opens its Edit Card page, changes the English translation to "to study" and clicks "Update"
- **THEN** lernen-tanulni has the English translation "to study"
- **AND** it is still ready to study, in the review state with 5 repetitions and due in 3 days
- **AND** the Cards page of goethe-a1 still lists it with State "REVIEW" and Reps "5"

#### Scenario: Saving a simple card keeps the learning progress

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep) holding the ready simple card ckad-pod with the back "The smallest deployable unit.", in the review state with 3 repetitions, due in 5 days
- **WHEN** the learner opens its Edit Card page, changes the field "Back text" to "The smallest unit you can deploy." and clicks "Update"
- **THEN** ckad-pod has the back "The smallest unit you can deploy."
- **AND** it is still ready to study, in the review state with 3 repetitions and due in 5 days

#### Scenario: The studied card shows the saved content

- **GIVEN** a signed-in learner who changed the Hungarian translation of the ready vocabulary card lernen-tanulni, due now, from "tanulni" to "megtanulni" and clicked "Update"
- **WHEN** the learner studies the source "Goethe A1"
- **THEN** the flashcard of lernen-tanulni shows "megtanulni"

#### Scenario: Leaving a grammar card without Update discards the changes

- **GIVEN** a signed-in learner on the Edit Card page of the grammar card grammar-add-gap-card, whose chosen sentence is the German "Sie trinkt Kaffee."
- **WHEN** the learner selects "Kaffee" in the field "German sentence", clicks "Add Gap from Selection", leaves the page without clicking "Update" and opens grammar-add-gap-card again
- **THEN** the field "German sentence" shows "Sie trinkt Kaffee."
- **AND** grammar-add-gap-card still has the German sentence "Sie trinkt Kaffee."

### Requirement: Speaker of a sentence

The speaker gender noted for reading a sentence aloud SHALL be kept when a sentence card or a
grammar card is saved with its German sentence unchanged, and dropped when the German sentence was
changed. For a grammar card, adding or removing a gap changes the German sentence.

#### Scenario: Changing the German sentence

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card e5f6g7h8, whose chosen sentence is the German "Ich fahre mit dem Bus." translated as "Busszal megyek." in Hungarian, noted to be read aloud by a female speaker
- **WHEN** the learner changes the field "German sentence" to "Ich fahre mit der Bahn." and clicks "Update"
- **THEN** the message "Card updated successfully" is shown
- **AND** the sentence of e5f6g7h8 is the German "Ich fahre mit der Bahn." translated as "Busszal megyek." in Hungarian
- **AND** no speaker gender is noted for it any more

#### Scenario: Unchanged German sentence keeps its speaker

- **GIVEN** a signed-in learner with the source "Speech A1" (identifier speech-a1) holding the sentence card e5f6g7h8, whose chosen sentence is the German "Ich fahre mit dem Bus." translated as "Busszal megyek." in Hungarian, noted to be read aloud by a female speaker
- **WHEN** the learner changes the field "Hungarian translation" to "Busszal utazom." and clicks "Update"
- **THEN** the sentence of e5f6g7h8 is still noted to be read aloud by a female speaker

#### Scenario: A grammar sentence keeps its speaker until its German sentence changes

- **GIVEN** a signed-in learner with the source "Grammar A1" (identifier grammar-a1) holding the grammar card grammar-hint-edit-card, with the hint "sein", whose chosen sentence is the German "Heute [bin] ich müde." translated as "Ma fáradt vagyok." in Hungarian, noted to be read aloud by a male speaker
- **WHEN** the learner changes the field "Hint in German" to "sein / der" and clicks "Update"
- **THEN** the sentence of grammar-hint-edit-card is still noted to be read aloud by a male speaker
- **WHEN** the learner selects "müde" in the field "German sentence", clicks "Add Gap from Selection" and clicks "Update"
- **THEN** the sentence of grammar-hint-edit-card is the German "Heute [bin] ich [müde]."
- **AND** no speaker gender is noted for it any more
