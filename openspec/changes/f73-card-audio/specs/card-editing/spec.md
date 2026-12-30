## MODIFIED Requirements

### Requirement: Speaker of a sentence

The speaker gender noted for reading a sentence aloud SHALL be kept when a vocabulary, a
sentence or grammar card is saved with its German sentence unchanged, and dropped when the German
sentence was changed. This applies to each example of a vocabulary card by itself. For a grammar card,
adding or removing a gap changes the German sentence.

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

#### Scenario: An example of a vocabulary card keeps its speaker until its German sentence changes

- **GIVEN** a signed-in learner with the source "Goethe A1" (identifier goethe-a1) holding the vocabulary card mutter-anya for "Mutter" (Hungarian "anya") with two examples: the chosen "Ich bin Mutter." (Hungarian "Anya vagyok."), noted to be read aloud by a female speaker, and "Ich bin Vater." (Hungarian "Apa vagyok."), noted to be read aloud by a male speaker
- **WHEN** the learner opens the Edit Card page of mutter-anya and clicks "Update" without a change
- **THEN** the message "Card updated successfully" is shown
- **AND** both examples still have their speakers
- **WHEN** the learner changes the Hungarian translation of the first example to "Én anya vagyok.", selects the radio button of the second example and clicks "Update"
- **THEN** both examples still have their speakers
- **WHEN** the learner changes the first "Example in German" to "Ich gehe einkaufen." and clicks "Update"
- **THEN** no speaker gender is noted for "Ich gehe einkaufen."
- **AND** "Ich bin Vater." is still noted to be read aloud by a male speaker
