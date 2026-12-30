## MODIFIED Requirements

### Requirement: Answers to the same request

The chat calls with which the product asks several models the same question at the same time SHALL
belong to one request. Every question SHALL be a request of its own, also when one action of the learner
leads to several.

#### Scenario: Two models translate a sentence

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, "claude-sonnet-5" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **AND** "claude-sonnet-5" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen-perfekt, "gpt-5.6-sol" answers "Hazaértem." and "gemini-3.1-pro-preview" answers "Hazamentem.", and the learner opens the Model Usage page
- **THEN** the table has exactly three rows, two with the Operation "Translation" and one, by "claude-sonnet-5", with "Classification", and only "gemini-3.1-pro-preview" is marked "primary"
- **AND** the row "gpt-5.6-sol" shows that its answer differs from the primary one

#### Scenario: Each question is a request of its own

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Classification and only "gpt-5.6-sol" (primary) for Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card haus for "Haus" without translations and examples
- **WHEN** the learner completes haus, both models answer noun and neuter in exactly the same words, "gpt-5.6-sol" translates it, and the learner opens the Model Usage page
- **THEN** of the four rows with the Operation "Classification", the two by "gpt-5.6-sol" are marked "primary" and the two by "grok-4.6" show "identical"
- **AND** none of the three rows with the Operation "Translation" is marked "primary" or shows anything under "Diff"

### Requirement: Layout of a remembered answer

A chat answer the product can use SHALL be remembered, and so shown, compared, rated and copied, in one
readable layout, whatever spacing and line breaks the model used: each value on its own line with its
name, each entry of a list on a line of its own, every level indented by two more spaces. An answer that
cannot be read stays empty (see "Calls that are logged").

#### Scenario: The same answer written differently is identical

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, "claude-sonnet-5" as the only enabled and primary model of Classification, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **AND** "claude-sonnet-5" finds no clear speaker in any sentence
- **WHEN** the learner completes gehen-perfekt, "gpt-5.6-sol" answers "Hazamentem." with its whole answer on one line, "grok-4.6" answers "Hazamentem." with its answer spread over several lines and, before the translation, the remark "Perfekt mit sein" that was not asked for, and the learner opens the Model Usage page
- **THEN** the row "gpt-5.6-sol" is marked "primary" and the row "grok-4.6" shows "identical"
- **WHEN** the learner clicks "Rate 4 stars" in the row "grok-4.6"
- **THEN** both rows show a rating of 4 stars
- **WHEN** the learner clicks the row "grok-4.6"
- **THEN** "Hazamentem." is shown on a line of its own, no line has a sign, and "Perfekt mit sein" is not shown

#### Scenario: Answers that differ in one value

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Classification, "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card lernen for "lernen" with the examples "Ich lerne Deutsch." and "Wir lernen zusammen.", the word and both examples with their English and Swiss German translations but without Hungarian ones
- **AND** "gpt-5.6-sol" finds no clear speaker in any sentence
- **WHEN** the learner completes lernen, "gpt-5.6-sol" answers that it is a verb and translates "tanulni", "Németül tanulok." and "Együtt tanulunk.", "grok-4.6" translates "tanulni", "Németet tanulok." and "Együtt tanulunk.", both with their whole answer on one line, and the learner opens the Model Usage page
- **THEN** the row "grok-4.6" shows "+1" and "-1" under "Diff"
- **WHEN** the learner clicks the row "grok-4.6"
- **THEN** under "Diff vs Primary" the line with "tanulni" has no sign, the next line begins with "- " and holds "Németül tanulok.", the next begins with "+ " and holds "Németet tanulok.", and the next, with "Együtt tanulunk.", has no sign
- **AND** no other line has a sign
- **WHEN** the learner clicks "Copy to clipboard"
- **THEN** the clipboard holds "tanulni", "Németet tanulok." and "Együtt tanulunk." on three consecutive lines, indented alike and without signs, and does not hold "Németül tanulok."
