# Spec Delta

## MODIFIED Requirements

### Requirement: What is remembered about an AI call

For each AI call the product SHALL remember the model, whether it was a chat, image or audio call,
the task it was made for, when it was made, how long it took, its cost in US dollars and what it
used: input and output tokens for a chat call, the number of images and the input and output tokens
for an image call, the number of characters for an audio call. For a chat call it SHALL also remember
the model's response and the learner's rating from 1 to 5, if there is one.

#### Scenario: Remembered calls survive a restart

- **GIVEN** the product remembers a chat call of today by "gpt-5.6-sol" for Translation with 150 input and 50 output tokens, a cost of $0.0025, 1.2 seconds and the response "Hund"
- **WHEN** the product is restarted and a signed-in learner opens the Model Usage page
- **THEN** the "Usage Logs" table has exactly one row, with Model "gpt-5.6-sol", Operation "Translation", Usage "150 / 50 tokens", Per $1 "400" and Seconds "1.2"

## ADDED Requirements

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
