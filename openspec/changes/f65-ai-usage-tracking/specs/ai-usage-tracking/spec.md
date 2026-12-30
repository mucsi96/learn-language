# ai-usage-tracking Specification

## ADDED Requirements

### Requirement: Rating a chat call

Every chat call in the usage log SHALL offer five stars under "Rating", as buttons named "Rate 1 stars"
to "Rate 5 stars". Clicking one SHALL remember that rating in place of any earlier one. The stars up to
the rating SHALL be shown filled, and the rating SHALL be recognizable for assistive technology, too.
The stars SHALL work with the keyboard and SHALL NOT open or close a response. Rating SHALL NOT change
the order of the rows, and the model summary SHALL follow.

#### Scenario: Allows rating usage logs

- **GIVEN** the product remembers only a chat call of today by "gpt-5.6-sol" for Translation with 100 input and 50 output tokens, a cost of $0.002, 1 second and the response {"translation": "test"}, not rated
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** exactly five stars are offered, from "Rate 1 stars" to "Rate 5 stars", none of them filled
- **WHEN** the learner clicks "Rate 4 stars"
- **THEN** the first four stars are filled and the fifth is not
- **AND** the response is not shown
- **WHEN** the learner chooses the tab "Model Summary"
- **THEN** the table "Translation summary" has exactly the row "gpt-5.6-sol" with Total Calls "1", Rated Calls "1", Avg Rating "4.00" and Total Cost "$0.0020"

#### Scenario: Changing a rating with the keyboard

- **GIVEN** a signed-in learner on the Model Usage page and two remembered chat calls of today for Translation, made in this order: "gpt-5.6-sol" with the response "Hund", rated 4, and "grok-4.6" with the response "Katze", not rated
- **WHEN** the learner moves the keyboard focus to "Rate 2 stars" in the row "gpt-5.6-sol" and presses Enter
- **THEN** that row shows a rating of 2 stars, the row "grok-4.6" shows none, and the rows are still, from top to bottom, "grok-4.6", "gpt-5.6-sol"
- **WHEN** the learner reloads the page
- **THEN** the row "gpt-5.6-sol" shows a rating of 2 stars

#### Scenario: A call with an empty response can be rated

- **GIVEN** a signed-in learner on the Model Usage page and one remembered chat call of today by "gpt-5.5" for Translation with an empty response
- **WHEN** the learner clicks "Rate 1 stars"
- **THEN** the row shows a rating of 1 star

### Requirement: Clearing a rating

Clicking the star that is the call's rating SHALL clear the rating, so that the call counts as not rated.

#### Scenario: Allows clearing rating by clicking the same star

- **GIVEN** the product remembers only a chat call of today by "gpt-5.6-sol" for Translation with 100 input and 50 output tokens, a cost of $0.002, 1 second and the response {"translation": "test"}, rated 4
- **WHEN** a signed-in learner opens the Model Usage page and clicks "Rate 4 stars"
- **THEN** no star is filled
- **WHEN** the learner chooses the tab "Model Summary"
- **THEN** the table "Translation summary" has exactly the row "gpt-5.6-sol" with Total Calls "1", Rated Calls "0", Avg Rating "-" and Total Cost "$0.0020"

### Requirement: Only chat calls are rated

Image and audio calls SHALL NOT offer stars.

#### Scenario: Does not show rating for image models

- **GIVEN** the product remembers only an image call of today by "ideogram-4" for Image Generation with 1 image, a cost of $0.04 and 5 seconds
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the table has the row "ideogram-4" and no star is offered

#### Scenario: Does not show rating for audio models

- **GIVEN** the product remembers only an audio call of today by "eleven_v3" for Audio Generation with 250 characters, a cost of $0.005 and 3 seconds
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the table has the row "eleven_v3" and no star is offered

### Requirement: Identical answers share a rating

Rating a call or clearing its rating SHALL do the same to every other call that answered the same
request with exactly the same response, whatever the filters show and whatever rating it had. Other
calls SHALL keep their rating. A call whose request is not known SHALL be rated alone.

#### Scenario: Auto-rates duplicate logs with same response content

- **GIVEN** the product remembers three chat calls of today by "gpt-5.6-sol" that answered the same Translation request, each with 100 input and 50 output tokens, a cost of $0.002 and 1 second, made in this order: two with the response {"translation": "hello"} and one with {"translation": "different"}, none rated
- **WHEN** a signed-in learner opens the Model Usage page and clicks "Rate 4 stars" in the bottom row
- **THEN** the two rows at the bottom show a rating of 4 stars and the top row shows none
- **WHEN** the learner chooses the tab "Model Summary"
- **THEN** the table "Translation summary" has exactly the row "gpt-5.6-sol" with Total Calls "3", Rated Calls "2", Avg Rating "4.00" and Total Cost "$0.0060"

#### Scenario: Identical answers are changed and cleared together

- **GIVEN** a signed-in learner on the Model Usage page and two remembered chat calls of today that answered the same Translation request with the response "Hund": "gpt-5.6-sol", rated 5, and "grok-4.6", rated 2
- **WHEN** the learner clicks "Rate 3 stars" in the row "gpt-5.6-sol"
- **THEN** both rows show a rating of 3 stars
- **WHEN** the learner clicks "Rate 3 stars" in the row "grok-4.6"
- **THEN** neither row shows a rating

#### Scenario: Other requests keep their ratings

- **GIVEN** a signed-in learner on the Model Usage page and four remembered chat calls of today for Translation, all with the response "Hund" and not rated: "gpt-5.6-sol" for one request, "grok-4.6" for another, and "gpt-5.5" and "claude-sonnet-5" whose requests are not known
- **WHEN** the learner clicks "Rate 5 stars" in the row "gpt-5.6-sol" and "Rate 2 stars" in the row "gpt-5.5"
- **THEN** the row "gpt-5.6-sol" shows a rating of 5 stars and the row "gpt-5.5" one of 2 stars
- **AND** the rows "grok-4.6" and "claude-sonnet-5" show none

### Requirement: Ratings that cannot be saved

When a rating cannot be saved, the app SHALL show its error notification (see `app-shell`) and the call
SHALL show the rating it had before. The product SHALL refuse a rating that is not a whole number from 1
to 5 and a rating of an image or audio call as invalid, and a rating of a call it does not remember as
not found, even when asked to without the page.

#### Scenario: Saving a rating fails

- **GIVEN** a signed-in learner on the Model Usage page and one remembered chat call of today by "gpt-5.6-sol", rated 4
- **WHEN** the learner clicks "Rate 2 stars" and saving fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the row shows a rating of 4 stars

#### Scenario: Invalid ratings are refused

- **GIVEN** a signed-in learner allowed to create decks, and two remembered calls of today: a chat call by "gpt-5.6-sol", rated 4, and an image call by "ideogram-4"
- **WHEN** requests from the app's own site ask to rate the chat call with 0, with 6, with 2.5 and with "good", and the image call with 5
- **THEN** each of the five requests is refused as invalid
- **AND** the chat call is still rated 4 and the image call is not rated

#### Scenario: Rating a call that was cleared

- **GIVEN** a signed-in learner with the Model Usage page open in two browser tabs, both showing one remembered chat call of today by "gpt-5.6-sol"
- **WHEN** the learner clicks "Clear logs" in the first tab and then "Rate 5 stars" in the second
- **THEN** the rating is refused as not found and the second tab shows a notification beginning with "An error occurred."

### Requirement: Who may rate calls

Rating a call and clearing a rating SHALL require a signed-in learner allowed to create decks. A learner
without that permission is refused as forbidden and nothing changes.

#### Scenario: Rating requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and one remembered chat call of today by "gpt-5.6-sol", rated 4
- **WHEN** requests from the app's own site ask to rate the call with 5 and to clear its rating
- **THEN** both requests are refused as forbidden
- **AND** the call is still rated 4

### Requirement: Answers to the same request

The chat calls with which the product asks several models the same question at the same time SHALL
belong to one request. Every question SHALL be a request of its own, also when one action of the learner
leads to several.

#### Scenario: Two models translate a sentence

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" and "gemini-3.1-pro-preview" (primary) enabled for Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt, "gpt-5.6-sol" answers "Hazaértem." and "gemini-3.1-pro-preview" answers "Hazamentem.", and the learner opens the Model Usage page
- **THEN** the table has exactly two rows, and only "gemini-3.1-pro-preview" is marked "primary"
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

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, and the JSON source "Grammatik" (identifier grammatik, card type Grammar) holding the draft grammar card gehen-perfekt for "Ich bin nach Hause gegangen." without a translation
- **WHEN** the learner completes gehen-perfekt, "gpt-5.6-sol" answers "Hazamentem." with its whole answer on one line, "grok-4.6" answers "Hazamentem." with its answer spread over several lines and, before the translation, the remark "Perfekt mit sein" that was not asked for, and the learner opens the Model Usage page
- **THEN** the row "gpt-5.6-sol" is marked "primary" and the row "grok-4.6" shows "identical"
- **WHEN** the learner clicks "Rate 4 stars" in the row "grok-4.6"
- **THEN** both rows show a rating of 4 stars
- **WHEN** the learner clicks the row "grok-4.6"
- **THEN** "Hazamentem." is shown on a line of its own, no line has a sign, and "Perfekt mit sein" is not shown

#### Scenario: Answers that differ in one value

- **GIVEN** a signed-in learner without remembered AI calls, with "gpt-5.6-sol" as the only enabled and primary model of Classification, "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, and the JSON source "Wortschatz" (identifier wortschatz, card type Vocabulary) holding the draft vocabulary card lernen for "lernen" with the examples "Ich lerne Deutsch." and "Wir lernen zusammen.", the word and both examples with their English and Swiss German translations but without Hungarian ones
- **WHEN** the learner completes lernen, "gpt-5.6-sol" answers that it is a verb and translates "tanulni", "Németül tanulok." and "Együtt tanulunk.", "grok-4.6" translates "tanulni", "Németet tanulok." and "Együtt tanulunk.", both with their whole answer on one line, and the learner opens the Model Usage page
- **THEN** the row "grok-4.6" shows "+1" and "-1" under "Diff"
- **WHEN** the learner clicks the row "grok-4.6"
- **THEN** under "Diff vs Primary" the line with "tanulni" has no sign, the next line begins with "- " and holds "Németül tanulok.", the next begins with "+ " and holds "Németet tanulok.", and the next, with "Együtt tanulunk.", has no sign
- **AND** no other line has a sign
- **WHEN** the learner clicks "Copy to clipboard"
- **THEN** the clipboard holds "tanulni", "Németet tanulok." and "Együtt tanulunk." on three consecutive lines, indented alike and without signs, and does not hold "Németül tanulok."

### Requirement: Values of a remembered answer

A remembered answer SHALL hold only the values that were asked for, in the order they were asked for,
whatever else the model added and whatever order it used. The entries of a list SHALL stay in the model's
order, and the values themselves SHALL stay as the model gave them.

#### Scenario: Values are remembered in the order they were asked for

- **GIVEN** a signed-in learner without remembered AI calls, the dictionary token "Kindle" (see `ebook-dictionary`), and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** the e-reader looks up "Haus" from "Wir sehen ein Haus." in the book "Level Book", into Hungarian, and "gpt-5.5" answers on one line, in this order, with the form "die Häuser", the example's translation "A ház kicsi.", the example "Das Haus ist klein.", the translation "a ház" and the base form "das Haus"
- **AND** the learner opens the Model Usage page and clicks the row "gpt-5.5"
- **THEN** the response shows, from top to bottom and each on a line of its own, "das Haus", "a ház", "Das Haus ist klein.", "A ház kicsi." and "die Häuser"
- **AND** the first four lines are indented by two spaces and the line with "die Häuser" by four

### Requirement: Primary answer of a request

When the table holds two or more calls of one request, exactly one of them SHALL be marked "primary"
beside its model: the call by the model that is now the primary model of the task (see
`ai-model-settings`), the newest if there are several, or, without such a call, the newest call of the
request. Sorting SHALL NOT change which call is marked, and the rows SHALL stay in the order of the log.

#### Scenario: Shows primary badge on one model in group

- **GIVEN** a signed-in learner without a primary model of Translation, and two remembered chat calls of today that answered the same Translation request, made in this order: "gpt-5.6-sol" in 0.5 seconds with "response a" and "gemini-3.1-pro-preview" in 0.8 seconds with "response b"
- **WHEN** the learner opens the Model Usage page
- **THEN** "primary" is shown once, in the row "gemini-3.1-pro-preview"
- **WHEN** the learner clicks the header "Seconds"
- **THEN** the rows are, from top to bottom, "gpt-5.6-sol", "gemini-3.1-pro-preview" and "primary" is still shown only in the row "gemini-3.1-pro-preview"

#### Scenario: Another primary model is chosen

- **GIVEN** a signed-in learner with "gpt-5.6-sol" (primary) and "grok-4.6" enabled for Translation, and two remembered chat calls of today that answered the same Translation request: "gpt-5.6-sol" with the response "Hund" and "grok-4.6" with the two lines "Hund" and "Hündin"
- **WHEN** the learner opens the Model Usage page
- **THEN** the row "gpt-5.6-sol" is marked "primary" and the row "grok-4.6" shows "+1"
- **WHEN** the learner makes "grok-4.6" the primary model of Translation on the Data Models page and opens the Model Usage page again
- **THEN** the row "grok-4.6" is marked "primary" and the row "gpt-5.6-sol" shows "-1"

### Requirement: Calls without another answer

A call that is alone in the table for its request, or whose request is not known, SHALL NOT be marked
"primary" and SHALL NOT be compared.

#### Scenario: Calls without another answer are not marked

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Translation, and three remembered chat calls of today for Translation: "gpt-5.6-sol" for a request no other call answered, and "gpt-5.6-sol" and "grok-4.6" whose requests are not known
- **WHEN** the learner opens the Model Usage page
- **THEN** no row is marked "primary" and no row shows anything under "Diff"

### Requirement: Differences from the primary answer

Under "Diff", every other call of the request SHALL show how its response differs from the primary
answer, compared line by line with as few differences as possible: "+<n>" for the lines only it has and
"-<n>" for the lines only the primary answer has, each only when there are any, or "identical" when the
responses are the same. "Diff" SHALL be empty for the primary answer, for calls that are not compared,
and when either response is empty.

#### Scenario: Groups logs of the same request and shows diff summary

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Translation, and two remembered chat calls of today that answered the same Translation request, each with 100 input and 50 output tokens: "gpt-5.6-sol" for $0.002 in 0.5 seconds with the three lines "line1", "line2", "line3", and "gemini-3.1-pro-preview" for $0.001 in 0.8 seconds with the four lines "line1", "modified", "extra", "line3"
- **WHEN** the learner opens the Model Usage page
- **THEN** the table has exactly two rows
- **AND** the row "gemini-3.1-pro-preview" shows "+2" and "-1" under "Diff" and is not marked "primary"
- **AND** the row "gpt-5.6-sol" is marked "primary" and shows nothing under "Diff"

#### Scenario: Shows identical label when grouped logs have same response

- **GIVEN** a signed-in learner without a primary model of Translation, and two remembered chat calls of today that answered the same Translation request with the response "same content": "gpt-5.6-sol" in 0.5 seconds and "gemini-3.1-pro-preview" in 0.8 seconds
- **WHEN** the learner opens the Model Usage page
- **THEN** "identical" is shown once, in the row that is not marked "primary"

#### Scenario: Nothing to compare with an empty answer

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Translation, and two remembered chat calls of today that answered the same Translation request: "gpt-5.6-sol" with an empty response and "grok-4.6" with the response "Hund"
- **WHEN** the learner opens the Model Usage page
- **THEN** the row "gpt-5.6-sol" is marked "primary" and neither row shows anything under "Diff"
- **WHEN** the learner clicks the row "grok-4.6"
- **THEN** the heading "Response" and the text "Hund" are shown

### Requirement: Differences line by line

Opening a call that is compared with the primary answer SHALL show, under the heading "Diff vs Primary"
instead of "Response", all lines of both answers in their order: a line only the primary answer has
beginning with "- ", a line only this answer has beginning with "+ ", and a line both have once, without
a sign. Where lines were replaced, those of the primary answer SHALL come first. Added and removed lines
SHALL also differ in color. The primary answer itself SHALL open under "Response".

#### Scenario: Shows diff view in expanded state for non-primary logs

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Translation, and two remembered chat calls of today that answered the same Translation request: "gpt-5.6-sol" with the two lines "hello" and "world", and "gemini-3.1-pro-preview" with the two lines "hello" and "earth"
- **WHEN** the learner opens the Model Usage page and clicks the row "gemini-3.1-pro-preview"
- **THEN** the heading "Diff vs Primary" is shown and "Response" is not
- **AND** below it are exactly the lines "hello", "- world" and "+ earth", in this order
- **WHEN** the learner clicks the row "gpt-5.6-sol"
- **THEN** the heading "Response" and the lines "hello" and "world" are shown, and "Diff vs Primary" is not

#### Scenario: Opening an identical answer

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Translation, and two remembered chat calls of today that answered the same Translation request, "gpt-5.6-sol" and "grok-4.6", both with the two lines "Hund" and "Hündin"
- **WHEN** the learner opens the Model Usage page and clicks the row "grok-4.6"
- **THEN** the heading "Diff vs Primary" and the lines "Hund" and "Hündin", without a sign, are shown

### Requirement: Copying an answer

An opened answer SHALL offer a button named "Copy to clipboard", with the same text as its hint. Clicking
it SHALL put the call's full response on the clipboard, exactly as it is remembered and without the signs
of a comparison, also when the comparison is shown, and SHALL leave the answer open.

#### Scenario: Shows copy to clipboard button in expanded state

- **GIVEN** a signed-in learner on the Model Usage page and one remembered chat call of today by "gpt-5.6-sol" for Translation with the response {"translation": "test"}
- **THEN** no button "Copy to clipboard" is offered
- **WHEN** the learner clicks the row and points at the button "Copy to clipboard"
- **THEN** the hint "Copy to clipboard" is shown
- **WHEN** the learner clicks the button
- **THEN** the clipboard holds {"translation": "test"} and the response is still shown

#### Scenario: Copying a compared answer

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Translation, and two remembered chat calls of today that answered the same Translation request: "gpt-5.6-sol" with the two lines "hello" and "world", and "gemini-3.1-pro-preview" with the two lines "hello" and "earth"
- **WHEN** the learner opens the Model Usage page, clicks the row "gemini-3.1-pro-preview" and then "Copy to clipboard"
- **THEN** the clipboard holds the two lines "hello" and "earth", without signs and without "world"

## MODIFIED Requirements

### Requirement: What is remembered about an AI call

For each AI call the product SHALL remember the model, whether it was a chat, image or audio call,
the task it was made for, when it was made, how long it took, its cost in US dollars and what it
used: input and output tokens for a chat call, the number of images and the input and output tokens
for an image call, the number of characters for an audio call. For a chat call it SHALL also remember
the model's response, the request it answered and the learner's rating from 1 to 5, if there is one.

#### Scenario: Remembered calls survive a restart

- **GIVEN** the product remembers a chat call of today by "gpt-5.6-sol" for Translation with 150 input and 50 output tokens, a cost of $0.0025, 1.2 seconds and the response "Hund"
- **WHEN** the product is restarted and a signed-in learner opens the Model Usage page
- **THEN** the "Usage Logs" table has exactly one row, with Model "gpt-5.6-sol", Operation "Translation", Usage "150 / 50 tokens", Per $1 "400" and Seconds "1.2"

#### Scenario: Requests and ratings survive a restart

- **GIVEN** "gpt-5.6-sol" is the primary model of Translation, and the product remembers two chat calls of today that answered the same Translation request: "gpt-5.6-sol" with the response "Hund", rated 5, and "grok-4.6" with the response "Köter", rated 2
- **WHEN** the product is restarted and a signed-in learner opens the Model Usage page
- **THEN** the row "gpt-5.6-sol" is marked "primary" and shows a rating of 5 stars
- **AND** the row "grok-4.6" shows "+1" and "-1" under "Diff" and a rating of 2 stars

### Requirement: Usage log table

The tab "Usage Logs" SHALL show a table named "Usage Logs" with one row per remembered call that
matches the filters, newest first, and the columns "Time", "Type", "Model", "Operation", "Usage",
"Diff", "Per $1", "Seconds" and "Rating", in this order. Without calls to show, the table
SHALL show its headers and no rows.

#### Scenario: Displays chat model usage logs

- **GIVEN** the product remembers two chat calls of today: first "gpt-5.6-sol" for Translation with 150 input and 50 output tokens, a cost of $0.0025, 1.2 seconds and the response {"translation": "test1"}; then "gemini-3.1-pro-preview" for Classification with 100 input and 25 output tokens, a cost of $0.0012, 0.8 seconds and the response {"classification": "test"}
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the table has exactly two rows
- **AND** the first row shows Model "gemini-3.1-pro-preview", Type "CHAT", Operation "Classification", Usage "100 / 25 tokens", Per $1 "833" and Seconds "0.8"
- **AND** the second row shows Model "gpt-5.6-sol", Type "CHAT", Operation "Translation", Usage "150 / 50 tokens", Per $1 "400" and Seconds "1.2"

#### Scenario: Nothing remembered yet

- **GIVEN** a signed-in learner and a product that remembers no AI calls
- **WHEN** the learner opens the Model Usage page
- **THEN** the table shows the headers "Time", "Type", "Model", "Operation", "Usage", "Diff", "Per $1", "Seconds" and "Rating", in this order, and no rows

### Requirement: Sorting the usage log

Clicking the header "Time", "Type", "Model", "Operation" or "Seconds" SHALL sort all calls that match
the filters by that column in ascending order, a second click in descending order, and a third click
SHALL bring back newest first. Another header takes over the sorting, starting with ascending. Text
sorts alphabetically. "Usage", "Diff", "Per $1" and "Rating" SHALL NOT be sortable. The headers
SHALL work with the keyboard.

#### Scenario: Sorting by seconds

- **GIVEN** a signed-in learner on the Model Usage page and three remembered chat calls of today, made in this order: "gpt-5.6-sol" with 1.2 seconds, "grok-4.6" with 10 seconds and "gpt-5.5" with 0.8 seconds
- **THEN** the rows are, from top to bottom, "gpt-5.5", "grok-4.6", "gpt-5.6-sol" and no header shows a direction
- **WHEN** the learner clicks the header "Seconds"
- **THEN** the rows are "gpt-5.5", "gpt-5.6-sol", "grok-4.6" and "Seconds" is marked as sorted ascending
- **WHEN** the learner clicks the header "Seconds" again
- **THEN** the rows are "grok-4.6", "gpt-5.6-sol", "gpt-5.5" and "Seconds" is marked as sorted descending
- **WHEN** the learner clicks the header "Seconds" a third time
- **THEN** the rows are "gpt-5.5", "grok-4.6", "gpt-5.6-sol" and no header shows a direction

#### Scenario: Sorting by the other columns

- **GIVEN** a signed-in learner on the Model Usage page and three remembered calls of today, made in this order: a chat call by "gpt-5.6-sol" for Translation, an image call by "ideogram-4" for Image Generation and an audio call by "eleven_v3" for Audio Generation
- **WHEN** the learner clicks the header "Time"
- **THEN** the rows are, from top to bottom, "gpt-5.6-sol", "ideogram-4", "eleven_v3"
- **WHEN** the learner clicks the header "Type"
- **THEN** the rows are "eleven_v3", "gpt-5.6-sol", "ideogram-4" and only "Type" shows a direction
- **WHEN** the learner clicks the header "Model"
- **THEN** the rows are "eleven_v3", "gpt-5.6-sol", "ideogram-4"
- **WHEN** the learner moves the keyboard focus to the header "Operation" and presses Enter
- **THEN** the rows are "eleven_v3", "ideogram-4", "gpt-5.6-sol"
- **WHEN** the learner clicks the headers "Usage", "Diff", "Per $1" and "Rating"
- **THEN** the rows stay as they are

### Requirement: Response of a chat call

The row of a chat call with a response SHALL offer a button named "Expand". The button, or a click
anywhere on the row, SHALL show the call's full response, with its line breaks, under the heading
"Response"; doing so again SHALL hide it. For an answer that is compared with the primary answer, the
comparison SHALL take the place of the response (see "Differences line by line").

#### Scenario: Expands chat log to show response

- **GIVEN** the product remembers a chat call of today by "gpt-5.6-sol" for Translation with 100 input and 50 output tokens, a cost of $0.002, 1 second and the response {"translation": "dog"}
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the text {"translation": "dog"} is not shown
- **WHEN** the learner clicks the row
- **THEN** the heading "Response" and the text {"translation": "dog"} are shown
- **WHEN** the learner clicks the row again
- **THEN** the text {"translation": "dog"} is not shown

### Requirement: Model usage on a phone

On a phone-sized screen the page SHALL fit the screen width without scrolling sideways. A table wider
than the screen SHALL scroll sideways inside itself, and so SHALL a response or a
comparison with long lines unless its lines are wrapped.

#### Scenario: Model Usage page on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, and a remembered chat call of today by "gemini-3.1-pro-preview" for Translation that took 1.2 seconds, whose response is one line of 300 characters without spaces
- **WHEN** the learner opens the Model Usage page
- **THEN** the heading "Model Usage Logs", both tabs, the three filters and the button "Clear logs" are within the screen width
- **AND** the value "1.2" can be reached, scrolling the table sideways if needed
- **WHEN** the learner clicks the row
- **THEN** the response is shown and its end can be reached
- **WHEN** the learner chooses the tab "Model Summary"
- **THEN** the Total Cost of "gemini-3.1-pro-preview" can be reached
- **AND** at no point does the page scroll sideways

#### Scenario: Rating and comparing on a phone-sized screen

- **GIVEN** a signed-in learner on a screen 390 pixels wide and 844 pixels high, "gpt-5.6-sol" as the primary model of Translation, and two remembered chat calls of today that answered the same Translation request: "gpt-5.6-sol" with the response "Hund" and "grok-4.6" with a response of one line of 300 characters without spaces
- **WHEN** the learner opens the Model Usage page and clicks "Rate 5 stars" in the row "grok-4.6", scrolling the table sideways if needed
- **THEN** the row shows a rating of 5 stars
- **WHEN** the learner clicks the row "grok-4.6"
- **THEN** the comparison is shown, the end of its long line can be reached and the button "Copy to clipboard" is within the screen width
- **AND** at no point does the page scroll sideways
