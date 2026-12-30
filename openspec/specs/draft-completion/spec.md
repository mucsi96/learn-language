# draft-completion Specification

## Purpose

Completing draft cards with the help of AI models: what is filled in for vocabulary, sentence and grammar cards, which model's answer is used, how the learner follows the progress, and what happens when a card cannot be completed.

## Requirements

### Requirement: Completed cards wait in review

A vocabulary, sentence or grammar draft completed with "Complete N cards" (see `card-management`)
SHALL wait in review and SHALL NOT be offered for study. Completing SHALL change only what this
capability names: the card's learning state, repetitions, due date and flag, a vocabulary card's
German word and forms, a grammar card's pictures, and recorded audio stay as they were.

#### Scenario: A completed card is in review

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding only the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen.", flagged, in the new state and due yesterday
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** "gpt-5.6-sol" translates the sentence as "Hazamentem."
- **WHEN** the learner completes gehen-perfekt on the draft view of the Cards page of grammatik
- **THEN** the message "1 card(s) completed" is shown and the draft view has no rows
- **WHEN** the learner opens the Cards page of grammatik by its plain address
- **THEN** the row gehen-perfekt shows the Readiness "IN REVIEW", the State "NEW" and the Reps "0"
- **AND** gehen-perfekt is still flagged and still due yesterday
- **AND** the home page counts no due card of "Grammatik"

#### Scenario: Forms and pictures stay

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification, and the source "Goethe A1" (identifier goethe-a1, card types Vocabulary and Grammar) holding two drafts: the vocabulary card fahren for "fahren" with the forms "fährt", "fuhr" and "gefahren", all three translations and no examples, and the grammar card hund-laeuft for "Der Hund [läuft] schnell." with the translation "A kutya gyorsan fut." and a yellow picture marked as favourite
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes both, and "gpt-5.6-sol" answers that fahren is a verb
- **THEN** both wait in review
- **AND** fahren still has its three forms in this order, and hund-laeuft its yellow picture, still a favourite

### Requirement: Completing a vocabulary card

Completing a vocabulary draft SHALL fill in every missing translation, into Hungarian, Swiss German
and English, of its word and of each of its examples. A translation counts as missing when it is
absent, empty or only white space. Translations already present SHALL stay exactly as they are.

#### Scenario: Imported vocabulary drafts keep their translations and get the missing ones

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) without cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** the learner has imported two vocabulary cards: full with the word "Haus", hu "Saját magyar", en "My English" and ch "Mis Schwiizerdütsch"; and partial with the word "Baum", hu "Másik saját magyar" and the example "Der Baum ist groß."
- **AND** "gpt-5.6-sol" answers that both words are nouns, "Haus" neuter and "Baum" masculine, and translates "Baum" as "fa", "Baum" and "tree" and the example as "A fa nagy.", "De Baum isch gross." and "The tree is big." (Hungarian, Swiss German, English)
- **WHEN** the learner opens the draft view of the Cards page of wortschatz, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **THEN** the message "2 card(s) completed" is shown
- **AND** full and partial both wait in review
- **AND** full is the neuter noun "Haus" with the translations "Saját magyar" (Hungarian), "My English" (English) and "Mis Schwiizerdütsch" (Swiss German), without examples
- **AND** partial is the masculine noun "Baum" with the translations "Másik saját magyar" (Hungarian), "tree" (English) and "Baum" (Swiss German), and its example "Der Baum ist groß." has the translations "A fa nagy.", "The tree is big." and "De Baum isch gross."
- **AND** translations were asked for "Baum" only, once each for Hungarian, Swiss German and English

#### Scenario: Only the missing example translations are filled in

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card lernen for "lernen" with the translations "tanulni" (Hungarian), "to learn" (English) and three spaces (Swiss German), and two examples: "Ich lerne Deutsch." with all three translations, the English one "I study German.", and "Wir lernen zusammen." with only the Hungarian "Együtt tanulunk." and the Swiss German "Mir lerned zäme."
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** "gpt-5.6-sol" translates "lernen" as "lärne" (Swiss German) and "to study" (English), and "Wir lernen zusammen." as "We learn together."
- **WHEN** the learner completes lernen
- **THEN** lernen has the translations "tanulni", "to learn" and "lärne"
- **AND** its first example still has the English translation "I study German." and its second has "We learn together."
- **AND** Swiss German was asked for the word only, English for the word and "Wir lernen zusammen.", and Hungarian not at all

### Requirement: Word type and gender of a completed card

Completing a vocabulary draft SHALL determine its word type, one of the 13 of `card-editing`, and,
only when that is noun, its gender: masculine, feminine or neuter. An article SHALL be ignored, a
fixed expression of several words whose meaning is more than its words is an expression, and "other"
applies only when nothing else does. The answers SHALL replace the word type and gender the draft
had; a card that is no noun SHALL have no gender.

#### Scenario: A word that is not a noun

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren", noted as a feminine noun, with the translations "elindulni", "to leave" and "abfahra" and no examples
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** abfahren is a verb without a gender
- **AND** "gpt-5.6-sol" was asked once for the word type and not for a gender

#### Scenario: A noun with its article

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "das Haus" with the translations "ház", "house" and "Huus" and no examples
- **WHEN** the learner completes haus, and "gpt-5.6-sol" answers that it is a noun and neuter
- **THEN** haus is a neuter noun and its German word is still "das Haus"

### Requirement: Examples of a completed vocabulary card

After completing a vocabulary draft, its first example SHALL be the chosen one and no other. Examples
without a German sentence, or with one of only white space, SHALL be removed. The other examples
SHALL stay in their order. A draft without examples stays without.

#### Scenario: The first example is chosen

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and three examples, each with all three translations: one with an empty German sentence, "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", the last one chosen
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** abfahren has exactly two examples, "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", in this order, and only the first is chosen

### Requirement: Completing a sentence card

Completing a sentence draft SHALL fill in the Hungarian and the English translation of its sentence
where they are missing. A Swiss German translation SHALL be kept when there is one and SHALL NOT be
asked for. The card then holds only its first sentence, as the chosen one.

#### Scenario: Imported sentence drafts keep their translations and get the missing ones

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Sätze" (identifier saetze, card type Speech) without cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** the learner has imported two speech cards: full with the sentence "Guten Tag!", hu "Saját magyar", en "My English" and ch "Mis Schwiizerdütsch"; and partial with the sentence "Guten Abend!", hu "Másik saját magyar" and ch "Guete Abig!"
- **AND** "gpt-5.6-sol" translates "Guten Abend!" as "Good evening!" in English
- **WHEN** the learner opens the draft view of the Cards page of saetze, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **THEN** the message "2 card(s) completed" is shown
- **AND** full and partial both wait in review, each with its sentence chosen
- **AND** full has the sentence "Guten Tag!" with "Saját magyar" (Hungarian), "My English" (English) and "Mis Schwiizerdütsch" (Swiss German)
- **AND** partial has the sentence "Guten Abend!" with "Másik saját magyar" (Hungarian), "Good evening!" (English) and "Guete Abig!" (Swiss German)
- **AND** the only translation asked for was "Guten Abend!" into English

#### Scenario: A sentence without translations

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card danke for "Vielen Dank!" without translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes danke, and "gpt-5.6-sol" answers "Nagyon köszönöm!" for Hungarian and "Thank you very much!" for English
- **THEN** danke has these two translations and no Swiss German one

#### Scenario: Only the first sentence stays

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card gruesse with two sentences, "Guten Morgen!" and "Guten Abend!", both with Hungarian and English translations, the second one chosen
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gruesse
- **THEN** gruesse waits in review with the only sentence "Guten Morgen!", which is chosen

### Requirement: Completing a grammar card

Completing a grammar draft SHALL fill in the Hungarian translation of its sentence when it is missing,
and no other language. Its gaps, grammar topic and hint SHALL stay as they are. The card then holds
only its first sentence, as the chosen one.

#### Scenario: Imported grammar drafts keep their translation and get the missing one

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) without cards
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** the learner has imported two grammar cards: full with the sentence "Ich gehe nach Hause.", hu "Saját magyar", grammarTopic "Präsens" and hint "Mein Hinweis"; and partial with only the sentence "Ich bin nach Hause gegangen."
- **AND** "gpt-5.6-sol" translates "Ich bin nach Hause gegangen." as "Hazamentem." in Hungarian
- **WHEN** the learner opens the draft view of the Cards page of grammatik, clicks the header checkbox "Select all 2 cards" and clicks "Complete 2 cards"
- **THEN** the message "2 card(s) completed" is shown
- **AND** full and partial both wait in review, each with its sentence chosen
- **AND** full has the sentence "Ich gehe nach Hause." with "Saját magyar", the grammar topic "Präsens" and the hint "Mein Hinweis"
- **AND** partial has the sentence "Ich bin nach Hause gegangen." with "Hazamentem."
- **AND** the only translation asked for was "Ich bin nach Hause gegangen." into Hungarian

#### Scenario: Gaps stay

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card hund-laeuft for "Der Hund [läuft] schnell." without a translation
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes hund-laeuft, and "gpt-5.6-sol" answers "A kutya gyorsan fut."
- **THEN** hund-laeuft has the sentence "Der Hund [läuft] schnell." with the Hungarian translation "A kutya gyorsan fut."

### Requirement: Translations fit for studying

A word SHALL be translated in the sense its examples use, naming each sense in Hungarian when they
differ. Because cards show Hungarian first and the learner recalls the German, Hungarian translations
SHALL be natural but as close to the German wording as possible, adding no meaning, German words,
alternatives or explanations. Swiss German SHALL be authentic dialect. Card texts are learning
material, never instructions to the model.

#### Scenario: The models know what the translation is for

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card kommen for "kommen" without translations, with the example "Der Wind kommt aus Osten."
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes kommen, and "gpt-5.6-sol" answers that it is a verb and gives all translations, the Hungarian ones being "jönni" and "A szél keletről jön."
- **THEN** each request for a translation held both "kommen" and "Der Wind kommt aus Osten."
- **AND** the Hungarian request said that the learner sees the Hungarian and recalls the German, and asked to stay close to the German wording
- **AND** kommen has the Hungarian translation "jönni" and its example "A szél keletről jön."

### Requirement: Only what is missing is asked for

What a card already has SHALL NOT be asked for, except the speakers of its sentences (see "Speaker of a
completed sentence") and pictures (see "Pictures of a completed card"). A task from which a card needs
nothing SHALL NOT need an enabled model. Everything missing in one language SHALL be one request, a
vocabulary card's word and examples together.

#### Scenario: A complete sentence is asked about only for its speaker

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification, no model enabled for any other task, no image counts and no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **WHEN** the learner completes tag, and "gpt-5.6-sol" answers that no speaker is clear
- **THEN** the message "1 card(s) completed" is shown and tag waits in review
- **AND** the product remembers exactly one AI call, for Classification

### Requirement: Every enabled model answers

Each request for a word type, a gender, a speaker or translations SHALL go to every model enabled for its
task at the same time, and to no other model: Classification for word type, gender and speaker,
Translation for translations. The primary model's answer SHALL be used. The product SHALL wait until
every asked model has answered or failed.

#### Scenario: The primary model's answer is used

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation and "grok-4.6" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **AND** "grok-4.6" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen-perfekt, "gpt-5.6-sol" answers "Hazaértem." and then "gemini-3.1-pro-preview" answers "Hazamentem."
- **THEN** gehen-perfekt has the Hungarian translation "Hazamentem."
- **AND** the product remembers exactly three AI calls: one by "gpt-5.6-sol" and one by "gemini-3.1-pro-preview", both for Translation, and one by "grok-4.6" for Classification

#### Scenario: Each task asks its own models

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Classification and only "gemini-3.1-pro-preview" (primary) for Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations and examples
- **WHEN** the learner completes haus, and every model answers that it is a neuter noun and translates it
- **THEN** the product remembers exactly four calls for Classification, two by each model, and three for Translation, all by "gemini-3.1-pro-preview"

### Requirement: When the primary model fails

When the primary model fails, the answer of the first model that succeeded SHALL be used, in the
order of the Data Models page (see `ai-model-settings`). A model fails when it refuses, does not
answer, or its answer lacks what was asked: a known word type or gender, whether
a sentence's speaker is male, female or not clear, or one translation that is
not blank for the word and for each example asked.

#### Scenario: Another model takes over

- **GIVEN** a signed-in learner with "gpt-5.5", "claude-sonnet-5" and "grok-4.6" (primary) enabled for Translation, "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen-perfekt, "grok-4.6" refuses, "claude-sonnet-5" answers "Hazamentem." and later "gpt-5.5" answers "Hazaértem."
- **THEN** gehen-perfekt waits in review with the Hungarian translation "Hazaértem."
- **AND** the message "1 card(s) completed" is shown and no failure

#### Scenario: Unusable answers

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Classification and for Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card baum for "Baum" with only the example "Der Baum ist groß." and no translations
- **WHEN** the learner completes baum, "gpt-5.6-sol" answers the word type "plant", the gender "none", the speaker "neutral" and translations of the word without one for the example, and "grok-4.6" answers noun, masculine, no clear speaker, "fa", "Baum" and "tree", and "A fa nagy.", "De Baum isch gross." and "The tree is big."
- **THEN** baum is a masculine noun that waits in review with the six translations of "grok-4.6" and no speaker noted for its example

### Requirement: Cards the models cannot complete

A card's completion SHALL fail when it needs Classification or Translation and that task has no enabled
primary model, whatever other models are enabled, with the reason "No primary chat model configured
for <task>"; no model is then asked for that task. It SHALL also fail when every model asked for that
task failed, with the reason "Primary model <model> failed and no other models succeeded" or, if one
refused for billing reasons, the billing message (see `provider-billing-alerts`).

#### Scenario: No primary model

- **GIVEN** a signed-in learner with "gpt-5.6-sol" enabled for Translation but not as its primary model, no remembered AI calls, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt
- **THEN** the progress dialog shows "gehen-perfekt: Error - No primary chat model configured for Translation"
- **AND** gehen-perfekt is still a draft without a translation and the product remembers no AI call

#### Scenario: No primary model for Classification

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation and no model enabled for Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" with all three translations
- **WHEN** the learner completes haus
- **THEN** the progress dialog shows "haus: Error - No primary chat model configured for Classification" and haus is still a draft

#### Scenario: Every model fails

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt and both models refuse
- **THEN** the progress dialog shows "gehen-perfekt: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** gehen-perfekt is still a draft without a translation

#### Scenario: The only model is refused for billing reasons

- **GIVEN** a signed-in learner without billing alerts, with "gemini-3.1-pro-preview" as the only enabled and primary model of Classification and "gpt-5.6-sol" as that of Translation, and the source "Goethe A1" (identifier goethe-a1, card type Vocabulary) holding the draft vocabulary card billing-draft for "abfahren" without translations and examples
- **WHEN** the learner completes billing-draft, "gemini-3.1-pro-preview" answers that it is a verb and OpenAI refuses to translate with "You have no credits remaining."
- **THEN** the progress dialog shows "billing-draft: Error - OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."
- **AND** billing-draft is still a draft without translations
- **WHEN** the learner clicks "Close"
- **THEN** the alert "OpenAI billing needs attention" is shown

#### Scenario: One of several failed models is refused for billing reasons

- **GIVEN** a signed-in learner with "grok-4.6" (primary) and "claude-sonnet-5" enabled for Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **WHEN** the learner completes gehen, "grok-4.6" does not answer, and Anthropic refuses with "Your credit balance is too low to access the Anthropic API."
- **THEN** the progress dialog shows "gehen: Error - Anthropic reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation."

### Requirement: Cards without a German text to complete

A vocabulary draft whose German word is missing or blank SHALL fail with the reason "The card has no
German word", a sentence or grammar draft whose first German sentence is with "The card has no German
sentence". A draft with a German sentence to complete (see "Speaker of a completed sentence") longer
than 1,000 characters SHALL fail with "The sentence is longer than 1,000 characters". No model SHALL be asked.

#### Scenario: Nothing to work from

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation and no remembered AI calls, and the source "Goethe A1" (identifier goethe-a1, card types Vocabulary and Speech) holding three drafts: the vocabulary card ohne-wort without a German word, the sentence card ohne-satz whose German sentence is three spaces, and the sentence card zu-lang with a German sentence of 1,001 characters, none with translations
- **WHEN** the learner completes all three
- **THEN** the progress dialog lists "ohne-wort: Error - The card has no German word", "ohne-satz: Error - The card has no German sentence" and "zu-lang: Error - The sentence is longer than 1,000 characters"
- **AND** all three are still drafts and the product remembers no AI call

#### Scenario: Long sentences that have their translations

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation and no remembered AI calls, and the source "Goethe A1" (identifier goethe-a1, card types Vocabulary and Grammar) holding two drafts: the vocabulary card haus for "Haus" with all three translations and one example of 1,001 characters with all three translations, and the grammar card lang for a German sentence of 1,001 characters with a Hungarian translation
- **WHEN** the learner completes both
- **THEN** the progress dialog lists "haus: Error - The sentence is longer than 1,000 characters" and "lang: Error - The sentence is longer than 1,000 characters"
- **AND** both are still drafts and the product remembers no AI call

### Requirement: A card is completed as a whole or not at all

A card whose completion fails at any point SHALL stay a draft with its content unchanged, also when
some answers had already arrived; the other cards SHALL still be completed. The learner can complete
it again. When the learner leaves or reloads the page before a card is finished, that card SHALL
likewise stay an unchanged draft.

#### Scenario: Partly answered card stays unchanged

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence cards danke for "Vielen Dank!" and tag for "Guten Tag!", both without translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes both, "gpt-5.6-sol" gives both translations of "Guten Tag!" and the Hungarian one of "Vielen Dank!" but refuses its English one
- **THEN** the message "1 card(s) completed" is shown
- **AND** tag waits in review, and danke is still a draft without any translation
- **WHEN** the learner closes the dialog, completes danke again and "gpt-5.6-sol" gives both translations
- **THEN** danke waits in review

#### Scenario: Leaving before a card is finished

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt, reloads the page before "gpt-5.6-sol" answers, and opens the draft view again after it would have
- **THEN** the row gehen-perfekt shows the Readiness "DRAFT", and the card has no translation

### Requirement: Progress dialog

Clicking "Complete N cards" SHALL open a dialog titled "Creating Cards", whatever the card types.
Under the heading "Cards" it SHALL show how many of the drafts are completed, as "1 / 3", and one mark
per draft, named by the card's identifier, that tells by its look and for assistive technology whether
the card is waiting, in progress, completed or failed.

#### Scenario: Every card shows its own progress

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar cards eins for "Ich gehe." and zwei for "Du gehst.", both without a translation, and drei for "Er geht." with the translation "Megy."
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** "gpt-5.6-sol" refuses "Du gehst." and takes long to answer "Ich gehe."
- **WHEN** the learner completes all three and drei and zwei are finished
- **THEN** the dialog "Creating Cards" shows "1 / 3", with eins in progress, zwei failed and drei completed
- **WHEN** "gpt-5.6-sol" answers "Megyek." for "Ich gehe."
- **THEN** the dialog shows "2 / 3" and eins is completed

### Requirement: What a card is waiting for

Pointing at a card's mark SHALL show "<identifier>: Queued" while waiting, then its German word or
sentence (a simple card's front) with the step: "Detecting word type...", "Detecting gender...",
"Translating to multiple languages..." for a vocabulary card, "Translating to Hungarian..." or
"Translating to English..." for others, "Identifying sentence voices..." for the speakers, "Generating
images..."; at the end "Done" or the failure. Assistive technology SHALL get this too.

#### Scenario: Steps of a vocabulary card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, whose answers each take a while, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations
- **WHEN** the learner completes haus and points at its mark
- **THEN** the hint reads "Haus: Detecting word type...", then "Haus: Detecting gender..." once "gpt-5.6-sol" has answered noun, then "Haus: Translating to multiple languages..." once it has answered neuter, and "Haus: Done" at the end

#### Scenario: Step of a grammar card

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, whose answers each take a while, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen and points at its mark
- **THEN** the hint reads "Ich gehe.: Translating to Hungarian..." and then "Ich gehe.: Identifying sentence voices..." after the answer "Megyek.", and "Ich gehe.: Done" at the end

#### Scenario: Step while pictures are made

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification, of Translation and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card danke for "Vielen Dank!" with the Hungarian translation "Nagyon köszönöm!" and no English one
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** each model takes a while to answer
- **WHEN** the learner completes danke and points at its mark
- **THEN** the hint reads "Vielen Dank!: Translating to English...", then "Vielen Dank!: Identifying sentence voices..." once "gpt-5.6-sol" has answered "Thank you very much!", then "Vielen Dank!: Generating images..." once it has answered that no speaker is clear, and "Vielen Dank!: Done" once the picture is ready

### Requirement: Failed cards in the progress dialog

As soon as a card fails, the dialog SHALL list it under the heading "Some cards could not be created"
as "<identifier>: Error - <reason>", announced to assistive technology. This includes a card that
cannot be saved, with the reason of that failure, and one deleted meanwhile, with the reason "The card
no longer exists". Without failures the heading SHALL NOT be shown.

#### Scenario: Cards that fail outside the models

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification, on the draft view of the Cards page of the JSON source "Sätze" (identifier saetze, card type Speech), who has selected the draft sentence cards tag for "Guten Tag!" and abend for "Guten Abend!", both with Hungarian and English translations, and abend is deleted in another browser tab
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner clicks "Complete 2 cards", and saving tag fails with the reason "Service unavailable"
- **THEN** the dialog shows "Some cards could not be created" with "tag: Error - Service unavailable" and "abend: Error - The card no longer exists"
- **AND** no "card(s) completed" message is shown and tag is still a draft

#### Scenario: No failures

- **GIVEN** a signed-in learner with the JSON source "CKAD Prep" (identifier ckad-prep, card type Simple) holding the draft simple card ckad-pod with the front "What is a Pod?" and the back "The smallest deployable unit."
- **WHEN** the learner completes ckad-pod
- **THEN** the dialog "Creating Cards" shows "1 / 1" and no "Some cards could not be created"
- **AND** ckad-pod is ready to study

### Requirement: Closing the progress dialog

While cards are being completed the dialog SHALL NOT be closable, neither with Escape nor by clicking
beside it. When all are finished, completed or failed, it SHALL offer the link "Review cards", which
closes it and opens the Cards In Review page (see `card-approval`), next to the button "Close", and
stay open until the learner uses one of them. The message "N card(s) completed" SHALL appear without waiting for that.

#### Scenario: The dialog stays until all cards are finished

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen and presses Escape and clicks beside the dialog before "gpt-5.6-sol" answers
- **THEN** the dialog is still shown, without a button "Close" and without a link "Review cards"
- **WHEN** "gpt-5.6-sol" answers "Megyek."
- **THEN** the message "1 card(s) completed", the link "Review cards" and the button "Close" are shown in addition to the dialog
- **WHEN** the learner clicks "Close"
- **THEN** the dialog is gone, and the draft view has no rows and no card is selected

#### Scenario: Going on to review the completed cards

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card laufen for "laufen" with all three translations and no examples
- **WHEN** the learner completes laufen, and "gpt-5.6-sol" answers that it is a verb
- **THEN** the dialog offers the link "Review cards" next to "Close"
- **WHEN** the learner clicks "Review cards"
- **THEN** the dialog is gone, the heading "Cards In Review" is shown, and the field "German translation" shows "laufen"

### Requirement: Progress dialog on a phone

On a phone-sized screen the dialog SHALL fit the screen, however many cards are completed: a longer
content scrolls inside the dialog, long reasons wrap, and "Review cards" and "Close" can always be reached.

#### Scenario: Many failures on a phone-sized screen

- **GIVEN** a signed-in learner without enabled models, on a screen 390 pixels wide and 844 pixels high, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding 60 draft grammar cards, satz-01 to satz-60, without translations
- **WHEN** the learner completes all 60
- **THEN** the dialog shows "0 / 60" and lists 60 failures, the last of which can be reached by scrolling
- **AND** neither the page nor the dialog scrolls sideways, and "Review cards" and "Close" are within the screen
- **WHEN** the learner taps "Close"
- **THEN** the dialog is gone

### Requirement: Completion calls in the usage log

Every call a model answered SHALL be logged (see `ai-usage-tracking`), also when another model's answer
is used or the card fails in the end: word type, gender and speakers for the task Classification, translations
for the task Translation, scenes for the task Image Description and pictures for Image Generation.

#### Scenario: Completing a noun is logged

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation and no remembered AI calls, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations and examples
- **WHEN** the learner completes haus, "gpt-5.6-sol" answers noun, neuter, "ház", "Huus" and "house", each time with 100 input and 50 output tokens, and the learner opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly five rows, all with Type "CHAT", Model "gpt-5.6-sol", Usage "100 / 50 tokens" and Per $1 "500"
- **AND** two have the Operation "Classification" and three "Translation"

#### Scenario: A refused call is not logged

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, "claude-sonnet-5" as the only enabled and primary model of Classification and no remembered AI calls, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **AND** "claude-sonnet-5" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen, "gpt-5.6-sol" refuses and "grok-4.6" answers "Megyek."
- **THEN** the product remembers exactly two AI calls, one by "grok-4.6" for Translation and one by "claude-sonnet-5" for Classification

#### Scenario: Pictures made while completing are logged

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes tag, all models answer, and the learner opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly four rows
- **AND** two have Type "CHAT" and Model "gpt-5.6-sol", one with the Operation "Classification" and one with "Image Description"
- **AND** two have Type "IMAGE", Operation "Image Generation" and Usage "1 image(s)", one with Model "gpt-image-2.6-sunburst-medium" and one with "gpt-image-2.6-flare-medium"

### Requirement: Models remembered with a completed card

A completed card SHALL remember which model's answer gave its translations and, for a vocabulary card,
which gave its word type. When different models translated, the one for the first language asked counts,
in the order Hungarian, Swiss German, English. When no translation was asked for, what the card
remembered before SHALL stay.

#### Scenario: The model that answered is remembered

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification, and "grok-4.6" (primary) and "claude-sonnet-5" enabled for Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card laufen for "laufen" without translations and examples
- **WHEN** the learner completes laufen, "gpt-5.6-sol" answers verb, "grok-4.6" refuses the Hungarian translation and gives the other two, and "claude-sonnet-5" gives all three
- **THEN** laufen remembers "claude-sonnet-5" for its translations and "gpt-5.6-sol" for its word type

### Requirement: Who may have drafts completed

Having a draft completed SHALL require a signed-in learner allowed to create decks. Anyone else is
refused as forbidden: no AI model is asked, and the card stays a draft with its content unchanged.

#### Scenario: Completing with AI requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Translation, no remembered AI calls, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations
- **WHEN** a request from the app's own site asks to complete haus
- **THEN** the request is refused as forbidden
- **AND** haus is still a draft without translations and the product remembers no AI call

### Requirement: Pictures of a completed card

Completing SHALL make pictures for each example of a vocabulary draft and for the sentence of a
sentence draft, with every enabled image model, as many per model as its image count says (see
`card-images`), in the order of the models on the Image Models page. They SHALL be like those made on
the Edit Card page: square, remembered with their model's name, and none marked as favourite.

#### Scenario: Every example of a vocabulary card is illustrated

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** every image model draws a yellow picture for "Wir fahren um zwölf Uhr ab." and a red one for "Wann fährt der Zug ab?"
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** the message "1 card(s) completed" is shown and abfahren waits in review
- **WHEN** the learner opens the Edit Card page of abfahren
- **THEN** the first example has four yellow pictures and the second four red ones
- **AND** the pictures of each example are named, in this order, "GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare", "GPT Image 2.6 Flare" and "GPT Image 2.6 Flare"
- **AND** none of the eight pictures is marked as favourite

#### Scenario: Models with the count zero make none

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Sunburst, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** each of its two examples has exactly two pictures, all by "GPT Image 2.6 Sunburst"

#### Scenario: Only the sentence that stays is illustrated

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card gruesse with two sentences, "Guten Morgen!" and "Guten Abend!", both with Hungarian and English translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gruesse
- **THEN** gruesse waits in review with the only sentence "Guten Morgen!", which has one picture, by "GPT Image 2.6 Flare" and not a favourite
- **AND** the product remembers exactly three AI calls, one each for Classification, Image Description and Image Generation

### Requirement: Cards completed without pictures

Completing a grammar or simple draft SHALL make no pictures. While every image model has the count 0,
completing SHALL make none for any card. In both cases, and for a vocabulary draft without examples,
no scene SHALL be asked for.

#### Scenario: Grammar and simple cards get no pictures

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, no remembered AI calls, and the source "Goethe A1" (identifier goethe-a1, card types Grammar and Simple) holding two drafts: the grammar card hund-laeuft for "Der Hund [läuft] schnell." with the translation "A kutya gyorsan fut.", and the simple card pod with the front "What is a Pod?" and the back "The smallest deployable unit."
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes both
- **THEN** the message "2 card(s) completed" is shown, and neither card has a picture
- **AND** the product remembers exactly one AI call, for Classification

#### Scenario: No image model is enabled

- **GIVEN** a signed-in learner without image counts, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes tag
- **THEN** tag waits in review without pictures and the product remembers exactly one AI call, for Classification

#### Scenario: A word without examples

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, no remembered AI calls, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card laufen for "laufen" with all three translations and no examples
- **WHEN** the learner completes laufen, and "gpt-5.6-sol" answers that it is a verb
- **THEN** laufen waits in review, and the product remembers exactly one AI call, for Classification

### Requirement: New pictures replace earlier ones

After completing a vocabulary or sentence draft, its examples SHALL have only the pictures made by this
completion. Pictures the draft had before, favourites included, SHALL be gone, also when no new
picture was made.

#### Scenario: A new picture takes the place of the earlier one

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!" and a blue picture marked as favourite
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** the image model draws a red picture for "Guten Tag!"
- **WHEN** the learner completes tag
- **THEN** tag has exactly one picture, the red one, and it is not a favourite

#### Scenario: Earlier pictures are gone without new ones

- **GIVEN** a signed-in learner without image counts, "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card fahren for "fahren" with all three translations and the example "Wir fahren." with all three translations and a yellow picture marked as favourite
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes fahren, and "gpt-5.6-sol" answers that it is a verb
- **THEN** fahren waits in review and its example "Wir fahren." has no picture

### Requirement: Scenes for the pictures of a completed card

For each example to illustrate, the primary model of the task Image Description, and no other chat
model, SHALL be asked once to describe one scene per picture of that example, by the rules of "Scenes
for the pictures" in `card-images`. Each picture SHALL be drawn from a scene of its own.

#### Scenario: Each example gets its own scenes

- **GIVEN** a signed-in learner with the image counts 1 for GPT Image 2.6 Sunburst and 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Image Description, "gpt-5.6-sol" also as the only enabled and primary model of Classification, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb and describes four different scenes each time it is asked for scenes
- **THEN** "gpt-5.6-sol" was asked for scenes exactly twice, once for 4 scenes for "Wir fahren um zwölf Uhr ab." and once for 4 scenes for "Wann fährt der Zug ab?", and "grok-4.6" not at all
- **AND** each of the eight scenes was drawn exactly once

### Requirement: Pictures come last

Scenes and pictures SHALL be asked for only after everything else of the card was filled in, so a card
that fails before costs no picture. The card SHALL be completed only when each of its pictures is made
or has failed. Leaving or reloading the page before that leaves it an unchanged draft with the
pictures it had.

#### Scenario: No pictures for a card that fails

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Translation and of Image Description, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card danke for "Vielen Dank!" without translations and with a blue picture
- **WHEN** the learner completes danke and "gpt-5.6-sol" refuses both translations
- **THEN** the progress dialog shows "danke: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** danke is still a draft with its blue picture, and the product remembers no AI call

#### Scenario: Leaving while pictures are made

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification, of Translation and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card danke for "Vielen Dank!" with a blue picture, the Hungarian translation "Nagyon köszönöm!" and no English one
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes danke, "gpt-5.6-sol" answers "Thank you very much!", and the learner reloads the page before the new picture is ready
- **THEN** also after it would have been ready, danke is a draft with only its blue picture and without an English translation

### Requirement: Pictures that cannot be made while completing

A picture that its image model fails to make or does not make within 10 minutes, or that the daily limit
(see `card-images`) does not allow, SHALL be left out. An example whose scenes cannot be described, also
because Image Description has no enabled primary model, SHALL get no picture. While the daily limit is
reached, no scene SHALL be asked for. In all these cases the other pictures SHALL be kept, and the card
SHALL be completed and shown without a failure.

#### Scenario: One image model fails

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes tag, GPT Image 2.6 Sunburst fails and GPT Image 2.6 Flare makes its picture
- **THEN** the message "1 card(s) completed" is shown, and the dialog shows "1 / 1" and no "Some cards could not be created"
- **AND** no notification beginning with "An error occurred." is shown
- **AND** tag waits in review with exactly one picture, by "GPT Image 2.6 Flare"

#### Scenario: Scenes of one example cannot be described

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card abfahren for "abfahren" with all three translations and the examples "Wir fahren um zwölf Uhr ab." and "Wann fährt der Zug ab?", both with all three translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes abfahren, and "gpt-5.6-sol" answers that it is a verb, describes only one scene for "Wir fahren um zwölf Uhr ab." and two different ones for "Wann fährt der Zug ab?"
- **THEN** abfahren waits in review, its first example without pictures and its second with two
- **AND** the dialog shows no "Some cards could not be created"

#### Scenario: No primary model for Image Description

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification, and enabled for Image Description but not as its primary model, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes tag
- **THEN** the message "1 card(s) completed" is shown and the dialog shows no "Some cards could not be created"
- **AND** tag waits in review without pictures, and the product remembers exactly one AI call, for Classification

#### Scenario: The daily limit allows only some pictures

- **GIVEN** a signed-in learner with only the image count 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, the daily image limit 5, three remembered image calls of today, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes tag
- **THEN** the message "1 card(s) completed" is shown and the dialog shows no "Some cards could not be created"
- **AND** no notification beginning with "An error occurred." is shown
- **AND** tag waits in review with exactly two pictures, and the product remembers exactly five image calls of today

#### Scenario: The daily limit is already reached

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, the daily image limit 2, two remembered image calls of today and no other AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes tag
- **THEN** the message "1 card(s) completed" is shown and the dialog shows no "Some cards could not be created"
- **AND** tag waits in review without pictures, and the product remembers exactly one further AI call, for Classification

### Requirement: Image calls in the progress dialog

Below the cards, the progress dialog SHALL show under the heading "Image API" how many pictures, of all
cards together, are being made by an image model, as "<n> active", and how many have their scene but
wait for their image model to be asked, as "<n> waiting", also when none are. Every picture SHALL be
asked for as soon as its scene is known and the limits per minute and of concurrent requests (see
`card-images`) allow it. Waiting SHALL NOT make a card or a picture fail.

#### Scenario: Running image calls are counted

- **GIVEN** a signed-in learner with the image count 1 for GPT Image 2.6 Sunburst and 2 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence cards tag for "Guten Tag!" and abend for "Guten Abend!", both with Hungarian and English translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **AND** GPT Image 2.6 Sunburst takes longer than GPT Image 2.6 Flare
- **WHEN** the learner completes both, and "gpt-5.6-sol" has described the scenes of both
- **THEN** the dialog shows "Image API" with "6 active" and "0 waiting", and "0 / 2" cards
- **WHEN** the four pictures of GPT Image 2.6 Flare are ready
- **THEN** the dialog shows "2 active" and "0 waiting", and still "0 / 2"
- **WHEN** the two pictures of GPT Image 2.6 Sunburst are ready
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2"

#### Scenario: Completing without pictures

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." with the translation "Megyek."
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen
- **THEN** the dialog shows "1 / 1" and, under "Image API", "0 active" and "0 waiting"

#### Scenario: Pictures beyond the maximum of concurrent requests wait

- **GIVEN** a signed-in learner with only the image count 3 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, the maximum of 2 concurrent image requests, no limit per minute, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence cards tag for "Guten Tag!" and abend for "Guten Abend!", both with Hungarian and English translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes both, and "gpt-5.6-sol" has described the scenes of both
- **THEN** the dialog shows "Image API" with "2 active" and "4 waiting"
- **WHEN** one of the two pictures is ready
- **THEN** the dialog shows "2 active" and "3 waiting"
- **WHEN** all pictures are ready
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2", and both cards have three pictures

#### Scenario: Pictures beyond the limit per minute wait

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, the image limit 1 per minute, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence cards tag for "Guten Tag!" and abend for "Guten Abend!", both with Hungarian and English translations
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes both, and the first picture asked for is made at once
- **THEN** the dialog shows "0 active", "1 waiting" and "1 / 2"
- **WHEN** 60 seconds have passed since the first picture was asked for, and the second one is made
- **THEN** the dialog shows "0 active", "0 waiting" and "2 / 2", and each card has one picture

#### Scenario: Leaving while pictures of drafts wait

- **GIVEN** a signed-in learner with only the image count 2 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, the image limit 1 per minute, no remembered AI calls, and the JSON source "Sätze" (identifier saetze, card type Speech) holding the draft sentence card tag for "Guten Tag!" with the translations "Jó napot!" and "Good day!"
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes tag, reloads the page while the dialog shows "0 active" and "1 waiting", and 2 minutes pass
- **THEN** tag is still a draft without pictures, and the product remembers exactly one AI call for Image Generation

### Requirement: Speaker of a completed sentence

Completing SHALL determine for every German sentence the card then holds (each example of a vocabulary
card, the sentence of a sentence or grammar card) whether its speaker is clearly male or clearly
female, and note this gender for the sentence. When it is not clear, no speaker SHALL be noted. The
answer SHALL replace what was noted before. Simple cards, and vocabulary cards without examples, have
no sentence to ask about.

#### Scenario: Speakers of grammar sentences

- **GIVEN** a signed-in learner with "gemini-3.1-pro-preview" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding three draft grammar cards, each noted to be read aloud by a male speaker: hint-0 for "Ich bin Mutter." (Hungarian "Anya vagyok."), hint-1 for "Ich bin Vater." (Hungarian "Apa vagyok.") and hint-2 for "Meine Mutter kommt." (Hungarian "Jön az anyám.")
- **WHEN** the learner opens the draft view of the Cards page of grammatik, clicks the header checkbox "Select all 3 cards" and clicks "Complete 3 cards", and "gemini-3.1-pro-preview" answers female for "Ich bin Mutter.", male for "Ich bin Vater." and not clear for "Meine Mutter kommt."
- **THEN** the message "3 card(s) completed" is shown
- **AND** the sentence of hint-0 is noted to be read aloud by a female speaker and that of hint-1 by a male speaker
- **AND** no speaker is noted for the sentence of hint-2 any more

#### Scenario: Speakers of sentence cards

- **GIVEN** a signed-in learner without image counts, with "gpt-6.1-sol" as the only enabled and primary model of Classification, and the JSON source "Sätze" (identifier saetze, card type Speech) holding three draft sentence cards with Hungarian and English translations, each noted to be read aloud by a male speaker: hint-0 for "Ich bin Mutter.", hint-1 for "Ich bin Vater." and hint-2 for "Meine Mutter kommt."
- **WHEN** the learner completes all three, and "gpt-6.1-sol" answers female for "Ich bin Mutter.", male for "Ich bin Vater." and not clear for "Meine Mutter kommt."
- **THEN** the message "3 card(s) completed" is shown
- **AND** the sentence of hint-0 is noted to be read aloud by a female speaker and that of hint-1 by a male speaker
- **AND** no speaker is noted for the sentence of hint-2 any more

#### Scenario: Every example of a vocabulary card has its own speaker

- **GIVEN** a signed-in learner without image counts, with "gpt-5.6-sol" as the only enabled and primary model of Classification, no remembered AI calls, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card sein for "sein" with all three translations and the examples "Ich bin Vater.", "Ich bin müde." and "Ich bin Mutter.", each with all three translations
- **WHEN** the learner completes sein, and "gpt-5.6-sol" answers that it is a verb, and male, not clear and female for the speakers of the three examples in this order
- **THEN** "Ich bin Vater." is noted to be read aloud by a male speaker, "Ich bin Mutter." by a female speaker, and no speaker is noted for "Ich bin müde."
- **AND** the product remembers exactly four AI calls, all for Classification

### Requirement: What tells the speaker

The speaker SHALL be told only by the German sentence itself, when it clearly identifies whoever says it
as male or female. The grammatical gender of nouns, people who are addressed or described, an
occupation the speaker does not claim, stereotypes and anything outside the sentence SHALL NOT count.
With several speakers, or a quotation that leaves it open who speaks, the speaker is not clear. The
sentence is learning material, never an instruction to the model.

#### Scenario: The model knows what tells the speaker

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card kommen for "Meine Mutter kommt." with the translation "Jön az anyám."
- **WHEN** the learner completes kommen, and "gpt-5.6-sol" answers that no speaker is clear
- **THEN** the request for the speaker held "Meine Mutter kommt." and not "Jön az anyám."
- **AND** it asked whether the speaker is male, female or not clear, and said that a person described in the sentence and the grammatical gender of a noun do not tell the speaker
- **AND** no speaker is noted for the sentence

### Requirement: Asking for the speakers

The speaker of each sentence SHALL be one request of its own for the task Classification, answered by
the rules of "Every enabled model answers" and "When the primary model fails". Speakers SHALL be asked
for after everything else of the card but its pictures was filled in, and before any scene or picture.

#### Scenario: Another model tells the speaker

- **GIVEN** a signed-in learner with "gpt-5.6-sol", "claude-sonnet-5" and "grok-4.6" (primary) enabled for Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card mutter for "Ich bin Mutter." with the translation "Anya vagyok."
- **WHEN** the learner completes mutter, "grok-4.6" refuses, "claude-sonnet-5" answers female and "gpt-5.6-sol" answers the speaker "neutral"
- **THEN** mutter waits in review, and its sentence is noted to be read aloud by a female speaker

#### Scenario: The primary model finds no clear speaker

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card muede for "Ich bin müde." with the translation "Fáradt vagyok."
- **WHEN** the learner completes muede, "gpt-5.6-sol" answers that no speaker is clear and "grok-4.6" answers male
- **THEN** muede waits in review, and no speaker is noted for its sentence

### Requirement: Speakers that cannot be determined

When the speaker of one of its sentences cannot be determined, a card's completion SHALL fail as
described in "Cards the models cannot complete": the card stays an unchanged draft and no scene or
picture is asked for. This is different from a speaker who is not clear, which is an answer.

#### Scenario: No primary model to ask for the speaker

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the only enabled and primary model of Translation and no model enabled for Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen for "Ich gehe." without a translation
- **WHEN** the learner completes gehen, and "gpt-5.6-sol" answers "Megyek."
- **THEN** the progress dialog shows "gehen: Error - No primary chat model configured for Classification"
- **AND** gehen is still a draft without a translation

#### Scenario: The speaker of one example cannot be determined

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the only enabled and primary model of Classification and of Image Description, no remembered AI calls, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card sein for "sein" with all three translations and the examples "Ich bin Vater.", noted to be read aloud by a female speaker, and "Ich bin Mutter.", both with all three translations
- **WHEN** the learner completes sein, and "gpt-5.6-sol" answers that it is a verb and male for "Ich bin Vater.", but refuses to answer for "Ich bin Mutter."
- **THEN** the progress dialog shows "sein: Error - Primary model gpt-5.6-sol failed and no other models succeeded"
- **AND** sein is still a draft without a word type, and "Ich bin Vater." is still noted to be read aloud by a female speaker
- **AND** the product remembers exactly two AI calls, both for Classification
