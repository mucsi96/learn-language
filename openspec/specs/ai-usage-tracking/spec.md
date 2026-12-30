# ai-usage-tracking Specification

## Purpose

The learner's view of what the AI models did and cost: the log of chat, image and audio calls with its filters, sorting, responses and clearing, the summary of models per task, and who may see and clear it.

## Requirements

### Requirement: Model Usage page

The app SHALL have a page with the main heading "Model Usage Logs", below it the text "Track AI model
usage and costs across chat, image, and audio services.", and the browser tab title "Model Usage |
Learn language". It SHALL offer two tabs, "Usage Logs", shown first, and "Model Summary". The page
SHALL be reachable directly by its address and SHALL survive a reload.

#### Scenario: Page title

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Model Usage page directly by its address
- **THEN** the browser tab title is "Model Usage | Learn language"
- **AND** the heading "Model Usage Logs" and the text "Track AI model usage and costs across chat, image, and audio services." are shown
- **AND** the tabs "Usage Logs" and "Model Summary" are offered, with "Usage Logs" chosen
- **WHEN** the learner reloads the page
- **THEN** the heading "Model Usage Logs" is shown again

### Requirement: Model usage entry in the profile menu

The profile menu SHALL offer the entry "Model usage" directly after "Settings". It SHALL be a link,
so it can also be opened in a new tab, and SHALL open the Model Usage page.

#### Scenario: Navigates to model usage from profile menu

- **GIVEN** a signed-in learner on the home page
- **WHEN** the learner opens the profile menu
- **THEN** the menu offers "Model usage", below "Settings", as a link to the Model Usage page
- **WHEN** the learner chooses "Model usage"
- **THEN** the main heading "Model Usage Logs" is shown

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

### Requirement: Calls stay until they are cleared

Remembered calls SHALL stay until the learner clears them, also when their model or task is no longer
offered. The log is one for the whole product, not one per learner.

#### Scenario: Calls of models and tasks no longer offered stay

- **GIVEN** the product remembers a chat call of today by "gpt-5-nano", a model it no longer offers, for source content extraction, a task it no longer does
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the "Usage Logs" table has a row with Model "gpt-5-nano" and Operation "Source Content Extraction (retired)"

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

### Requirement: Type, task and usage of a call

"Type" SHALL show "CHAT", "IMAGE" or "AUDIO", each with its own symbol. "Operation" SHALL show the
task by its name in the filter "Operation". "Usage" SHALL read "<input> / <output> tokens" for a chat
call, "<n> image(s)" for an image call and "<n> chars" for an audio call, with 0 for an amount that
is not known.

#### Scenario: Displays image model usage logs

- **GIVEN** the product remembers only an image call of today by "ideogram-4" for Image Generation with 1 image, a cost of $0.04 and 5 seconds
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the table has exactly one row, with Model "ideogram-4", Type "IMAGE", Operation "Image Generation", Usage "1 image(s)", Per $1 "25" and Seconds "5"

#### Scenario: Displays audio model usage logs

- **GIVEN** the product remembers only an audio call of today by "eleven_v3" for Audio Generation with 250 characters, a cost of $0.005 and 3 seconds
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the table has exactly one row, with Model "eleven_v3", Type "AUDIO", Operation "Audio Generation", Usage "250 chars", Per $1 "200" and Seconds "3"

### Requirement: Time of a call

"Time" SHALL show when the call was made in the learner's time zone, in the form "3/5/26, 2:30 PM".

#### Scenario: Time in the learner's time zone

- **GIVEN** a signed-in learner in the time zone Europe/Budapest, whose clock shows 15:00 on 5 March 2026, and a remembered chat call made on 5 March 2026 at 13:30 UTC
- **WHEN** the learner opens the Model Usage page
- **THEN** the row's Time is "3/5/26, 2:30 PM"

### Requirement: Cost and duration of a call

"Per $1" SHALL show how many calls of the same cost one US dollar pays for, rounded down to a whole
number, and "0" when the call cost nothing or its cost is not known. "Seconds" SHALL show how long
the call took in seconds, to the millisecond and without trailing zeros.

#### Scenario: Calls per dollar are rounded down

- **GIVEN** the product remembers four chat calls of today, made in this order: "gpt-5.5" for $0.03 in 1.234 seconds, "gpt-6-sol" for $0.007 in 10 seconds, "gpt-6-astra" for $1.50 in 62.5 seconds and "grok-4.3" for $0 in 0.05 seconds
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the row "gpt-5.5" shows Per $1 "33" and Seconds "1.234"
- **AND** the row "gpt-6-sol" shows Per $1 "142" and Seconds "10"
- **AND** the row "gpt-6-astra" shows Per $1 "0" and Seconds "62.5"
- **AND** the row "grok-4.3" shows Per $1 "0" and Seconds "0.05"

### Requirement: Every call is reachable

The table SHALL list every call that matches the filters, however many there are, without paging
controls: scrolling reaches all of them.

#### Scenario: A day with many calls

- **GIVEN** the product remembers 250 chat calls of today by "gpt-5.6-sol", with 1 to 250 input tokens and 10 output tokens each, the call with 1 input token made first and the one with 250 last
- **WHEN** a signed-in learner opens the Model Usage page and scrolls to the end of the table
- **THEN** each of the 250 calls has been shown once, from "250 / 10 tokens" down to "1 / 10 tokens"

### Requirement: Loading the usage

While the calls or the summary are loading, their tab SHALL show a loading indicator, and the summary
SHALL NOT claim that there is no data yet. When loading fails, the app SHALL show its error
notification (see `app-shell`).

#### Scenario: Loading indicator

- **GIVEN** a signed-in learner and one remembered chat call of today by "gpt-5.6-sol" for Translation, with both the calls and the summary taking a while to load
- **WHEN** the learner opens the Model Usage page
- **THEN** a loading indicator is shown and no row
- **WHEN** the learner chooses the tab "Model Summary"
- **THEN** a loading indicator is shown and "No model data yet" is not
- **WHEN** loading has finished
- **THEN** the table "Translation summary" has the row "gpt-5.6-sol"

#### Scenario: Loading fails

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Model Usage page and loading the calls fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the table has no rows

### Requirement: Filters of the usage log

Above the table the tab SHALL offer the filters "Date", "Type" and "Operation", named "Filter by
date", "Filter by type" and "Filter by operation" for assistive technology. The table SHALL show only
the calls that match all three.

#### Scenario: Filters narrow the log down together

- **GIVEN** the product remembers four calls of today: chat calls by "gpt-5.6-sol" for Translation and for Classification, an image call by "ideogram-4" for Image Generation and an audio call by "eleven_v3" for Audio Generation
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the table has four rows
- **WHEN** the learner chooses "CHAT" in the filter "Type"
- **THEN** the table has exactly the two rows with the Operations "Translation" and "Classification"
- **WHEN** the learner also chooses "Translation" in the filter "Operation"
- **THEN** the table has exactly the row with the Operation "Translation"
- **WHEN** the learner chooses "IMAGE" in the filter "Type"
- **THEN** the table shows its headers and no rows
- **WHEN** the learner chooses "All operations"
- **THEN** the table has exactly the row "ideogram-4"

### Requirement: Type and operation filters

"Type" SHALL offer "All types", "CHAT", "IMAGE" and "AUDIO". "Operation" SHALL offer "All operations"
and the 13 tasks of the scenario below, in its order. Both SHALL start at their "All" choice.

#### Scenario: Choices of the type and operation filters

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Model Usage page
- **THEN** the filter "Type" shows "All types" and the filter "Operation" shows "All operations"
- **AND** "Type" offers exactly "All types", "CHAT", "IMAGE" and "AUDIO", in this order
- **AND** "Operation" offers exactly "All operations", "Translation", "Extraction", "Classification", "Duplicate Detection", "Image Generation", "Image Description", "Audio Generation", "Explanation", "Answer Check", "Transcription", "Lesson Description", "Card Generation" and "Source Content Extraction (retired)", in this order

### Requirement: Date filter

The filter "Date" SHALL offer "All dates" and then the last 30 days, newest first: "Today",
"Yesterday" and the 28 days before in the form "Mar 5". It SHALL start at "Today". A day SHALL run
from midnight to midnight in the learner's time zone. "All dates" SHALL also show calls older than 30
days.

#### Scenario: The log starts with today

- **GIVEN** the product remembers three chat calls: one of today by "gpt-5.6-sol", one of yesterday by "grok-4.6" and one of 40 days ago by "gpt-5.5"
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the filter "Date" shows "Today" and the table has exactly the row "gpt-5.6-sol"
- **WHEN** the learner chooses "Yesterday"
- **THEN** the table has exactly the row "grok-4.6"
- **WHEN** the learner chooses "All dates"
- **THEN** the rows are, from top to bottom, "gpt-5.6-sol", "grok-4.6", "gpt-5.5"

#### Scenario: Days on offer

- **GIVEN** a signed-in learner whose clock shows 12:00 on 7 March 2026
- **WHEN** the learner opens the filter "Date" on the Model Usage page
- **THEN** it offers 31 choices, beginning with "All dates", "Today", "Yesterday", "Mar 5" and "Mar 4" and ending with "Feb 6"

#### Scenario: A day begins at the learner's midnight

- **GIVEN** a signed-in learner in the time zone Europe/Budapest, whose clock shows 10:00 on 5 March 2026, and two remembered chat calls: "gpt-5.6-sol" made at 00:00 and "grok-4.6" made at 23:59 the evening before, both Budapest time
- **WHEN** the learner opens the Model Usage page
- **THEN** the table has exactly the row "gpt-5.6-sol"
- **WHEN** the learner chooses "Yesterday"
- **THEN** the table has exactly the row "grok-4.6"

### Requirement: Filters stay while the app is open

The three filters SHALL keep their choices when the learner goes to another page of the app and comes
back. Loading the app anew SHALL set them back to "Today", "All types" and "All operations".

#### Scenario: Coming back to the page

- **GIVEN** a signed-in learner on the Model Usage page who has chosen "Yesterday", "CHAT" and "Translation"
- **WHEN** the learner chooses "Sources" in the profile menu and then "Model usage"
- **THEN** the filters show "Yesterday", "CHAT" and "Translation"
- **WHEN** the learner reloads the page
- **THEN** the filters show "Today", "All types" and "All operations"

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

### Requirement: Order of calls with equal values

Calls with the same value in the sorted column SHALL stay newest first, in ascending and in
descending order alike.

#### Scenario: Equal values stay newest first

- **GIVEN** a signed-in learner on the Model Usage page and three remembered chat calls of today by "gpt-5.6-sol", made in this order: for Translation, for Classification and for Explanation
- **WHEN** the learner clicks the header "Model"
- **THEN** the Operations are, from top to bottom, "Explanation", "Classification", "Translation"
- **WHEN** the learner clicks the header "Model" again
- **THEN** the Operations are still "Explanation", "Classification", "Translation"

### Requirement: The sorted column is marked

The header the log is sorted by SHALL show its direction, visibly and for assistive technology, and
no other header SHALL show one. Opening or reloading the page SHALL start without sorting by a
column.

#### Scenario: A reload ends the sorting

- **GIVEN** a signed-in learner on the Model Usage page and two remembered chat calls of today, made in this order: "gpt-5.6-sol" with 1.2 seconds and "grok-4.6" with 10 seconds
- **WHEN** the learner clicks the header "Seconds"
- **THEN** the rows are, from top to bottom, "gpt-5.6-sol", "grok-4.6" and only "Seconds" is marked, as sorted ascending
- **WHEN** the learner reloads the page
- **THEN** the rows are "grok-4.6", "gpt-5.6-sol" and no header shows a direction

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

### Requirement: One response at a time

One response SHALL be shown at a time: opening another replaces it. When the call is no longer in the
table, its response SHALL NOT be shown either.

#### Scenario: Another response replaces the one shown

- **GIVEN** a signed-in learner on the Model Usage page and two remembered chat calls of today for Translation: "gpt-5.6-sol" with the response "Hund" and "grok-4.6" with a response of the two lines "Katze" and "Kater"
- **WHEN** the learner clicks the row "gpt-5.6-sol"
- **THEN** "Hund" is shown
- **WHEN** the learner presses "Expand" in the row "grok-4.6" with the keyboard
- **THEN** "Katze" and "Kater" are shown on two lines and "Hund" is not shown
- **WHEN** the learner chooses "IMAGE" in the filter "Type"
- **THEN** no response is shown

### Requirement: Calls that cannot be opened

Image calls, audio calls and chat calls with an empty response SHALL NOT offer the button "Expand",
and clicking their rows SHALL show nothing.

#### Scenario: Calls without a response to show

- **GIVEN** a signed-in learner on the Model Usage page and three remembered calls of today: an image call by "ideogram-4", an audio call by "eleven_v3" and a chat call by "gpt-5.5" with an empty response
- **THEN** no row offers a button "Expand"
- **WHEN** the learner clicks each of the three rows
- **THEN** the heading "Response" is not shown

### Requirement: Clearing a day's calls

While a day is chosen in the filter "Date", the tab SHALL offer a button named "Clear logs" with the
hint "Clear filtered logs". Clicking it SHALL at once and for good remove every call that matches the
three filters, however many there are, and nothing else; the table and the summary SHALL follow. With
"All dates" the button SHALL NOT be offered, so the whole log is never cleared in one go.

#### Scenario: Clears logs when clicking delete button

- **GIVEN** the product remembers a chat call of today by "gpt-5.6-sol" for Translation with 100 input and 50 output tokens, a cost of $0.002, 1 second and the response {"translation": "test"}
- **WHEN** a signed-in learner opens the Model Usage page
- **THEN** the table has one row
- **WHEN** the learner points at the button "Clear logs"
- **THEN** the hint "Clear filtered logs" is shown
- **WHEN** the learner clicks the button
- **THEN** the table has no rows
- **AND** the product no longer remembers the call
- **WHEN** the learner chooses the tab "Model Summary"
- **THEN** "No model data yet" is shown

#### Scenario: Only the filtered calls are cleared

- **GIVEN** the product remembers five calls: of today, chat calls by "gpt-5.6-sol" for Translation and for Classification and an image call by "ideogram-4" for Image Generation; of yesterday, chat calls by "grok-4.6" for Translation and for Classification
- **WHEN** a signed-in learner opens the Model Usage page, chooses "Yesterday", "CHAT" and "Translation" and clicks "Clear logs"
- **THEN** the table has no rows
- **WHEN** the learner chooses "All dates", "All types" and "All operations"
- **THEN** the table has exactly four rows: the three of today and the one by "grok-4.6" for Classification
- **AND** no button "Clear logs" is offered

#### Scenario: Clearing covers the learner's day

- **GIVEN** a signed-in learner in the time zone Europe/Budapest, whose clock shows 10:00 on 5 March 2026, and two remembered chat calls: "gpt-5.6-sol" made at 00:00 and "grok-4.6" made at 23:59 the evening before, both Budapest time
- **WHEN** the learner opens the Model Usage page and clicks "Clear logs"
- **THEN** the product remembers only the call by "grok-4.6"

#### Scenario: Clearing fails

- **GIVEN** a signed-in learner on the Model Usage page and one remembered chat call of today by "gpt-5.6-sol"
- **WHEN** the learner clicks "Clear logs" and clearing fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** the table still has the row "gpt-5.6-sol"

### Requirement: Clearing always names a day

The product SHALL refuse as invalid a wish to clear calls that names no day, something that is not a
day, or an unknown type or task, even when asked to without the page, and clear nothing.

#### Scenario: Invalid wishes to clear are refused

- **GIVEN** a signed-in learner allowed to create decks and one remembered chat call of today by "gpt-5.6-sol" for Translation
- **WHEN** requests from the app's own site ask to clear calls without a day, of the day "someday", of today with the unknown type "video", and of today with the unknown task "poetry"
- **THEN** each of the four requests is refused as invalid
- **AND** the product still remembers the call

### Requirement: Model summary

The tab "Model Summary" SHALL cover all remembered calls, whatever the filters of the log. For each
task with calls it SHALL show a heading with the task's name and a table named "<task> summary", such
as "Translation summary", tasks in alphabetical order. Each table SHALL have one row per model and
the columns "Model", "Total Calls", "Rated Calls", "Avg Rating" and "Total Cost".

#### Scenario: Displays model summary tab

- **GIVEN** the product remembers three chat calls of today for Translation: "gpt-5.6-sol" for $0.002, rated 5; "gpt-5.6-sol" for $0.003, rated 2; and "gemini-3.1-pro-preview" for $0.001, rated 4
- **WHEN** a signed-in learner opens the Model Usage page and chooses the tab "Model Summary"
- **THEN** the table "Translation summary" has exactly two rows
- **AND** the first row shows Model "gemini-3.1-pro-preview", Total Calls "1", Rated Calls "1", Avg Rating "4.00" and Total Cost "$0.0010"
- **AND** the second row shows Model "gpt-5.6-sol", Total Calls "2", Rated Calls "2", Avg Rating "3.50" and Total Cost "$0.0050"

#### Scenario: Summary of several tasks over all days

- **GIVEN** the product remembers five calls: of today, "gpt-5.6-sol" for Translation for $0.002, not rated, "grok-4.6" for Translation for $0.001, not rated, and "ideogram-4" for Image Generation for $0.04; of 40 days ago, "gpt-5.5" for Translation for $0.03, rated 1, and "gpt-5.5" for Translation for $0.03, not rated
- **WHEN** a signed-in learner opens the Model Usage page, chooses "IMAGE" in the filter "Type" and then the tab "Model Summary"
- **THEN** the headings "Image Generation" and "Translation" are shown, in this order
- **AND** the rows of "Translation summary" are, from top to bottom, "gpt-5.5" with Total Calls "2", Rated Calls "1", Avg Rating "1.00" and Total Cost "$0.0600", "gpt-5.6-sol" with "1", "0", "-" and "$0.0020", and "grok-4.6" with "1", "0", "-" and "$0.0010"
- **AND** the table "Image Generation summary" has exactly the row "ideogram-4" with "1", "0", "-" and "$0.0400"

### Requirement: Ratings and costs in the summary

"Avg Rating" SHALL be the average of the rated calls with two decimals, half rounded up, marked with a
star, or "-" without rated calls. "Total Cost" SHALL be the sum in US dollars with four decimals;
calls of unknown cost count as nothing. Models SHALL be ordered by average rating, highest first,
unrated models last, equal ones by name.

#### Scenario: Averages and equal ratings

- **GIVEN** the product remembers six chat calls of today for Translation: "gpt-5.6-sol" three times for $0.002 each, rated 5, 4 and 4; "grok-4.6" once for $1,234.5, rated 3; "claude-sonnet-5" once, of unknown cost, rated 3; and "gpt-5.5" once for $0.03, not rated
- **WHEN** a signed-in learner opens the Model Usage page and chooses the tab "Model Summary"
- **THEN** the rows of "Translation summary" are, from top to bottom, "gpt-5.6-sol" with Avg Rating "4.33" and Total Cost "$0.0060", "claude-sonnet-5" with "3.00" and "$0.0000", "grok-4.6" with "3.00" and "$1,234.5000", and "gpt-5.5" with "-" and "$0.0300"

### Requirement: Summary without calls

When no calls are remembered, the tab "Model Summary" SHALL show the heading "No model data yet" and
the text "Model summaries will appear here once AI models are used and rated."

#### Scenario: Empty summary

- **GIVEN** a signed-in learner and a product that remembers no AI calls
- **WHEN** the learner opens the Model Usage page and chooses the tab "Model Summary"
- **THEN** "No model data yet" and "Model summaries will appear here once AI models are used and rated." are shown and no table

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

### Requirement: Who may see and clear model usage

Seeing the calls, seeing the summary and clearing calls SHALL each require a signed-in learner allowed
to create decks. A learner without that permission is refused as forbidden and nothing changes.

#### Scenario: Model usage requires permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and one remembered chat call of today by "gpt-5.6-sol"
- **WHEN** the learner's requests ask for the calls and for the summary, and a request from the app's own site asks to clear today's calls
- **THEN** each of the three requests is refused as forbidden
- **AND** the product still remembers the call

### Requirement: Calls that are logged

The product SHALL log every AI call that the provider answered, with the model that was asked, also
when the feature then cannot use the answer. A chat answer that cannot be read as what was asked for
SHALL be logged with an empty response. A call that the provider refused or did not answer SHALL NOT
be logged.

#### Scenario: Making pictures is logged

- **GIVEN** a signed-in learner with "gpt-5.6-sol" as the primary model of Image Description, the vocabulary card abfahren-elindulni with the example "Wann fährt der Zug ab?", no remembered AI calls, and each of the versions 2.6 and 2.5 in turn, each time with the image count 1 for its Sunburst and its Flare model and 0 for the other two
- **WHEN** the learner clicks "Add example image" on the card's Edit Card page and opens the Model Usage page once the pictures are ready
- **THEN** the table "Usage Logs" has exactly three rows
- **AND** one row has Type "CHAT", Model "gpt-5.6-sol" and Operation "Image Description", and its response holds two different scene descriptions
- **AND** two rows have Type "IMAGE", Operation "Image Generation" and Usage "1 image(s)", one with the version's Sunburst model, such as "gpt-image-2.6-sunburst-medium", and one with its Flare model, such as "gpt-image-2.6-flare-medium"

#### Scenario: An answer that cannot be read

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the primary model of Image Description, the vocabulary card abfahren-elindulni with the example "Wann fährt der Zug ab?", and no remembered AI calls
- **WHEN** the learner clicks "Add example image" and "gpt-5.6-sol" answers "Sorry, I cannot help with that." instead of scene descriptions
- **THEN** the product remembers exactly one AI call, by "gpt-5.6-sol" for Image Description, with an empty response

#### Scenario: A refused image call is not logged

- **GIVEN** a signed-in learner with only the image count 1 for GPT Image 2.6 Flare, "gpt-5.6-sol" as the primary model of Image Description, the vocabulary card abfahren-elindulni with the example "Wann fährt der Zug ab?", and no remembered AI calls
- **WHEN** the learner clicks "Add example image", "gpt-5.6-sol" describes the scene and the image provider refuses to make the picture
- **THEN** the product remembers exactly one AI call, by "gpt-5.6-sol" for Image Description

### Requirement: Cost of a chat call

The cost of a chat call SHALL be its input tokens times the model's input price plus its output
tokens, including those spent on thinking, times its output price, each part rounded half up to a
millionth of a dollar. The prices are the providers' standard prices for one million tokens in the
scenario below, whatever the length of the call and whether or not input was cached.

#### Scenario: Prices of the chat models

- **GIVEN** a chat call with 1,000 input and 500 output tokens by each of the 19 chat models the product offers, in turn
- **WHEN** the call is logged
- **THEN** its remembered cost is the one in this table, which follows from the model's prices:

  | Model | Input price | Output price | Cost of the call |
  | --- | --- | --- | --- |
  | gpt-6.1-sol | $2.00 | $10.00 | $0.007 |
  | gpt-6-astra | $10.00 | $50.00 | $0.035 |
  | gpt-6-sol | $2.00 | $10.00 | $0.007 |
  | gpt-5.5 | $5.00 | $30.00 | $0.02 |
  | gpt-5.6-sol | $5.00 | $30.00 | $0.02 |
  | gpt-5.6-terra | $2.00 | $12.00 | $0.008 |
  | gpt-5.6-luna | $0.20 | $1.20 | $0.0008 |
  | claude-sonnet-4-5 | $3.00 | $15.00 | $0.0105 |
  | claude-sonnet-5 | $2.00 | $10.00 | $0.007 |
  | claude-haiku-4-5 | $1.00 | $5.00 | $0.0035 |
  | claude-opus-4-8 | $5.00 | $25.00 | $0.0175 |
  | claude-opus-5-5 | $4.00 | $20.00 | $0.014 |
  | grok-4.6 | $2.00 | $6.00 | $0.005 |
  | grok-4.3 | $1.25 | $2.50 | $0.0025 |
  | gemini-3.1-pro-preview | $2.00 | $12.00 | $0.008 |
  | gemini-3-flash-preview | $0.50 | $3.00 | $0.002 |
  | gemini-3.5-flash | $1.50 | $7.50 | $0.00525 |
  | gemini-3.6-flash | $1.50 | $7.50 | $0.00525 |
  | gemini-3.7-flash | $1.50 | $7.50 | $0.00525 |

#### Scenario: Each part of the cost is rounded

- **GIVEN** a chat call by "grok-4.3", priced $1.25 for input and $2.50 for output, with 3 input tokens and 1 output token
- **WHEN** the call is logged
- **THEN** its remembered cost is $0.000007: $0.00000375 rounded to $0.000004, plus $0.0000025 rounded to $0.000003

### Requirement: Cost of an image call

The cost of an image call by any of the four image models the product offers SHALL be worked out from
the tokens the provider reports: $5 per million text input tokens, $8 per million image input tokens
and $30 per million output tokens, added up and then rounded half up to a millionth of a dollar.

#### Scenario: Cost of a picture

- **GIVEN** a signed-in learner and an image call of today by each of "gpt-image-2.6-sunburst-medium", "gpt-image-2.6-flare-medium", "gpt-image-2.5-sunburst-medium" and "gpt-image-2.5-flare-medium", for each of which the provider reported 20 text input tokens, no image input tokens and 439 output tokens
- **WHEN** the learner opens the Model Usage page
- **THEN** each of the four rows shows Usage "1 image(s)" and Per $1 "75"
- **AND** the product remembers for each call 1 image, 20 input tokens, 439 output tokens and the cost $0.01327

#### Scenario: Image input tokens have their own price

- **GIVEN** an image call by "gpt-image-2.6-flare-medium" for which the provider reported 20 text input tokens, 100 image input tokens and 1,756 output tokens
- **WHEN** the call is logged
- **THEN** its remembered cost is $0.05358

### Requirement: Cost of an audio call

Every text read aloud SHALL be one audio call for Audio Generation, logged with the number of
characters of the text as written on the card. Its cost SHALL be that number times the voice model's
price for 1,000 characters, as in the scenario below.

#### Scenario: Prices of the voice models

- **GIVEN** an audio call with 250 characters by each of the four voice models the product offers, in turn
- **WHEN** the call is logged
- **THEN** its remembered cost is the one in this table, which follows from the model's price:

  | Model | Price for 1,000 characters | Cost of the call |
  | --- | --- | --- |
  | eleven_v4 | $0.08 | $0.02 |
  | eleven_v3 | $0.20 | $0.05 |
  | eleven_turbo_v2_5 | $0.20 | $0.05 |
  | gemini-3.1-flash-tts-preview | $0.02 | $0.005 |

#### Scenario: Previewing a voice is logged

- **GIVEN** a signed-in learner with the German Gemini voice Kore, only the vocabulary card haus-haz for "Haus" with the chosen example "Das Haus ist groß.", and no remembered AI calls
- **WHEN** the learner clicks "Preview voice" on the Voices page (see `card-audio`), hears both texts and opens the Model Usage page
- **THEN** the table "Usage Logs" has exactly two rows, both with Type "AUDIO", Model "gemini-3.1-flash-tts-preview" and Operation "Audio Generation", one with Usage "4 chars" and one with "18 chars"
- **AND** the product remembers the cost $0.00008 for the first and $0.00036 for the second

#### Scenario: A refused audio call is not logged

- **GIVEN** a signed-in learner with the German voice Test Voice DE of the model Eleven v4, only the vocabulary card haus-haz for "Haus" without examples, and no remembered AI calls
- **WHEN** the learner clicks "Preview voice" on the Voices page and ElevenLabs refuses to read the text
- **THEN** the product remembers no AI call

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
