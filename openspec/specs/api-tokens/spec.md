# api-tokens Specification

## Purpose

The personal tokens the learner gives to tools outside the app, managed on the "API Tokens" settings page: generating one with a name and an explicitly chosen purpose, its one-time download as a file, the list with its loading and empty states, revoking a token by deleting it after confirmation, what a token is accepted for and how long, and who may manage tokens.

## Requirements

### Requirement: API Tokens page

The Settings area (see `app-shell`) SHALL offer the page "API Tokens", with the heading "API Tokens"
and the browser tab title "API Tokens | Learn language". The page SHALL be reachable directly by its
address and SHALL survive a reload. On a phone-sized screen it SHALL fit the screen width without
scrolling sideways.

#### Scenario: Opening API Tokens from the settings

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" holds a link "API Tokens", below "Source Groups" and above "Daily Sessions"
- **WHEN** the learner clicks "API Tokens"
- **THEN** the heading "API Tokens" is shown
- **AND** the link "API Tokens" is marked as the current page

#### Scenario: Opening the API Tokens page by its address

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the API Tokens page directly by its address
- **THEN** the heading "API Tokens" is shown
- **AND** the browser tab title is "API Tokens | Learn language"
- **WHEN** the learner reloads the page
- **THEN** the heading "API Tokens" is shown again

#### Scenario: API Tokens fits a phone screen

- **GIVEN** a signed-in learner with the dictionary token "Kindle", on a screen 390 pixels wide and 844 pixels high
- **WHEN** the learner opens the API Tokens page
- **THEN** the navigation "Settings navigation", the heading "API Tokens", the field "Token name", the choice "Purpose" and the buttons "Generate token" and "Delete Kindle" are all within the screen width
- **AND** the page does not scroll sideways

### Requirement: Description of API tokens

Below its heading the page SHALL explain what tokens are for: "Generate API tokens for external
tools. Dictionary tokens let e-book readers access the translation endpoint. Known cards export
tokens allow downloading your known words as JSON from the export endpoint."

#### Scenario: The page explains what tokens are for

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the API Tokens page
- **THEN** the text "Generate API tokens for external tools. Dictionary tokens let e-book readers access the translation endpoint. Known cards export tokens allow downloading your known words as JSON from the export endpoint." is shown below the heading

### Requirement: Loading API tokens

While the tokens are loading, the page SHALL show three placeholder rows instead of the list or the
empty state.

#### Scenario: Placeholder rows while loading

- **GIVEN** a signed-in learner with the dictionary token "Kindle", whose tokens take a while to load
- **WHEN** the learner opens the API Tokens page
- **THEN** three placeholder rows are shown while the tokens load
- **AND** neither "Kindle" nor "No API tokens yet" is shown until they have loaded
- **WHEN** the tokens have loaded
- **THEN** "Kindle" is shown and the placeholder rows are gone

### Requirement: No API tokens yet

When there are no tokens, the page SHALL show "No API tokens yet" with the hint "Generate a token to
use with your e-book reader" instead of the list.

#### Scenario: The empty state is shown without tokens

- **GIVEN** a signed-in learner without API tokens
- **WHEN** the learner opens the API Tokens page
- **THEN** the text "No API tokens yet" is shown
- **AND** the hint "Generate a token to use with your e-book reader" is shown
- **AND** no list named "API tokens" is shown

### Requirement: Token form

Below the description the page SHALL offer a text field "Token name", showing "e.g. Kindle, Tolino"
while it is empty, a choice "Purpose" with exactly the options "Dictionary (e-book reader)" and
"Known cards export", in this order and with none chosen at first, and a button that reads "Generate"
and is named "Generate token".

#### Scenario: The form offers a name and two purposes

- **GIVEN** a signed-in learner on the API Tokens page
- **THEN** the empty field "Token name" shows "e.g. Kindle, Tolino" and "Purpose" has nothing chosen
- **AND** the button "Generate token" reads "Generate"
- **WHEN** the learner opens the choice "Purpose"
- **THEN** exactly the options "Dictionary (e-book reader)" and "Known cards export" are offered, in this order

### Requirement: Generating a token

Clicking "Generate token", or pressing Enter in "Token name", SHALL create a token with the chosen
purpose and the name without surrounding whitespace, download it (see "The token file"), empty the
name and the purpose, and show the token in the list without reloading the page. The product SHALL
remember each token's name, purpose and time of creation. Several tokens MAY have the same name and
purpose; each is a token of its own.

#### Scenario: Generating a dictionary token

- **GIVEN** a signed-in learner without API tokens, on the API Tokens page
- **WHEN** the learner enters "Test Token" as "Token name", chooses the purpose "Dictionary (e-book reader)" and clicks "Generate token"
- **THEN** a file named "ai-dictionary.token" is downloaded
- **AND** the list "API tokens" shows "Test Token" with the purpose "Dictionary (e-book reader)"
- **AND** "Token name" is empty, "Purpose" has nothing chosen and "Generate token" is disabled
- **AND** the product remembers exactly one token, named "Test Token", for the dictionary, created just now

#### Scenario: Generating an export token with Enter trims the name

- **GIVEN** a signed-in learner without API tokens, on the API Tokens page
- **WHEN** the learner chooses the purpose "Known cards export", enters "  Backup script  " as "Token name" and presses Enter
- **THEN** a file named "known-cards-export.token" is downloaded
- **AND** the list "API tokens" shows "Backup script" with the purpose "Known cards export"
- **AND** the product remembers exactly one token, named "Backup script", for the known cards export

#### Scenario: Two tokens with the same name

- **GIVEN** a signed-in learner with the dictionary token "Kindle", on the API Tokens page
- **WHEN** the learner generates another token named "Kindle" with the purpose "Dictionary (e-book reader)"
- **THEN** the list "API tokens" shows "Kindle" twice
- **AND** the downloaded token differs from the first one
- **AND** the product remembers exactly two tokens

### Requirement: A token needs a name and a purpose

"Generate token" SHALL be disabled while the name is empty or only whitespace, while no purpose is
chosen, and while a token is being generated; pressing Enter in any of these cases SHALL do nothing.
The product SHALL refuse as invalid a token whose name is empty, only whitespace or longer than 255
characters, or whose purpose is missing or not one of the two, even when asked to without the page,
and create nothing.

#### Scenario: Token generation requires an explicitly selected purpose

- **GIVEN** a signed-in learner on the API Tokens page
- **WHEN** the learner enters "Needs Purpose" as "Token name"
- **THEN** the "Generate token" button is disabled
- **WHEN** the learner chooses the purpose "Dictionary (e-book reader)"
- **THEN** the "Generate token" button is enabled

#### Scenario: Token generation requires a name

- **GIVEN** a signed-in learner on the API Tokens page
- **WHEN** the learner chooses the purpose "Known cards export"
- **THEN** the "Generate token" button is disabled
- **WHEN** the learner enters "   " as "Token name"
- **THEN** the "Generate token" button is disabled
- **WHEN** the learner enters "Backup script" as "Token name"
- **THEN** the "Generate token" button is enabled

#### Scenario: Enter without a purpose generates nothing

- **GIVEN** a signed-in learner without API tokens, on the API Tokens page
- **WHEN** the learner enters "Kindle" as "Token name" and presses Enter
- **THEN** no file is downloaded and "No API tokens yet" is still shown
- **AND** "Token name" still holds "Kindle"
- **AND** no notification beginning with "An error occurred." is shown
- **AND** the product remembers no token

#### Scenario: No second token while one is being generated

- **GIVEN** a signed-in learner without API tokens, on the API Tokens page, whose tokens take a while to generate
- **WHEN** the learner enters "Kindle" as "Token name", chooses the purpose "Dictionary (e-book reader)", clicks "Generate token" and then presses Enter in "Token name" before the token is generated
- **THEN** the "Generate token" button is disabled while the token is being generated
- **AND** exactly one file is downloaded
- **AND** the product remembers exactly one token

#### Scenario: Invalid tokens are refused

- **GIVEN** a signed-in learner allowed to create decks, without API tokens
- **WHEN** requests from the app's own site ask to generate a dictionary token named "   ", a dictionary token whose name is the letter "a" 256 times, a token named "Kindle" without a purpose, and a token named "Kindle" for the unknown purpose "everything"
- **THEN** each of the four requests is refused as invalid
- **AND** the product remembers no token

### Requirement: The token file

The file SHALL be plain text holding the token and nothing else, because the tool that uses the token
reads it from this file under this name: "ai-dictionary.token" for the purpose "Dictionary (e-book
reader)" (the name the KOReader dictionary plugin looks for in its own folder) and
"known-cards-export.token" for "Known cards export". Every token SHALL be 64 characters long, made
only of the letters A to Z and a to z, digits, "-" and "_", and be generated at random so that it
cannot be guessed.

#### Scenario: The file holds only the token

- **GIVEN** a signed-in learner on the API Tokens page
- **WHEN** the learner generates the token "Kindle" with the purpose "Dictionary (e-book reader)"
- **THEN** the downloaded file is named "ai-dictionary.token"
- **AND** its whole content is 64 characters, each a letter from A to Z or a to z, a digit, "-" or "_", without a space or line break

### Requirement: A token is given out only once

The download after generating SHALL be the only time the product gives out a token. The page SHALL
never show a token, the list the app loads SHALL NOT contain one, and there SHALL be no way to
download it again. What the product keeps to recognise a token SHALL be protected, so that the token
cannot be read from the stored data alone.

#### Scenario: The token cannot be seen again

- **GIVEN** a signed-in learner who has just generated the token "Kindle" with the purpose "Dictionary (e-book reader)" on the API Tokens page and has the downloaded file
- **THEN** the content of the file is not shown on the page
- **WHEN** the learner reloads the page
- **THEN** the entry "Kindle" offers only the button "Delete Kindle"
- **AND** neither the page nor the list of tokens it loaded contains the content of the file
- **AND** nothing the product has stored contains the content of the file in readable form

### Requirement: A failed generation keeps the entries

When generating a token fails, the app SHALL show its error notification (see `app-shell`), no file
SHALL be downloaded, "Token name" and "Purpose" SHALL keep what the learner entered, and "Generate
token" SHALL be enabled again.

#### Scenario: Trying again after a failure

- **GIVEN** a signed-in learner without API tokens, on the API Tokens page
- **WHEN** the learner enters "Kindle" as "Token name", chooses the purpose "Dictionary (e-book reader)" and clicks "Generate token", and generating fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by "Service unavailable"
- **AND** no file is downloaded
- **AND** "Token name" still holds "Kindle", "Purpose" still shows "Dictionary (e-book reader)" and "Generate token" is enabled
- **WHEN** the learner clicks "Generate token" again and generating succeeds
- **THEN** a file named "ai-dictionary.token" is downloaded and the list shows "Kindle"

### Requirement: List of API tokens

When there is at least one token, the page SHALL show a list named "API tokens" with one entry per
token, in the order they were generated, oldest first. Each entry SHALL show the token's name and,
below it, its purpose in the words of the choice "Purpose", " · " and the date and time it was
created in the learner's time zone, in the form "Mar 5, 2026, 2:30:00 PM". Each entry SHALL end with
a button named "Delete <token name>". A long list SHALL scroll inside its own part.

#### Scenario: Tokens are listed with purpose and creation time

- **GIVEN** a signed-in learner in the time zone Europe/Budapest with the dictionary token "Tolino", created on 5 March 2026 at 13:30:00 UTC, and the known cards export token "Backup script", created on 6 March 2026 at 23:15:30 UTC
- **WHEN** the learner opens the API Tokens page
- **THEN** the list "API tokens" shows "Tolino" with "Dictionary (e-book reader) · Mar 5, 2026, 2:30:00 PM", then "Backup script" with "Known cards export · Mar 7, 2026, 12:15:30 AM"
- **AND** the buttons "Delete Tolino" and "Delete Backup script" are shown
- **AND** "No API tokens yet" is not shown

#### Scenario: A long list scrolls inside its own part

- **GIVEN** a signed-in learner with the 30 dictionary tokens "Reader 01" to "Reader 30", generated in this order, on a screen 1400 pixels wide and 900 pixels high
- **WHEN** the learner opens the API Tokens page
- **THEN** "Reader 01" is visible and "Reader 30" is not
- **WHEN** the learner scrolls the list to its end
- **THEN** "Reader 30" is visible and the page itself has not scrolled

### Requirement: Deleting a token

"Delete <token name>" SHALL ask in a dialog titled "Confirmation": Delete API token "<token name>"?
The dialog offers "No" and "Yes". "Yes" closes it and deletes the token for good; the list then no
longer shows it, without reloading the page, and the empty state is shown when no token is left.
"No", or closing the dialog in any other way, such as with Escape, SHALL keep the token. Deleting a
token that is already gone SHALL succeed without an error and change nothing else.

#### Scenario: Deleting the only token

- **GIVEN** a signed-in learner with the dictionary token "Token To Delete", on the API Tokens page
- **WHEN** the learner clicks "Delete Token To Delete"
- **THEN** a dialog titled "Confirmation" is shown with the text Delete API token "Token To Delete"?
- **WHEN** the learner clicks "Yes"
- **THEN** the list "API tokens" is no longer shown and "No API tokens yet" is shown
- **AND** the product remembers no token

#### Scenario: Only the chosen token is deleted

- **GIVEN** a signed-in learner with the dictionary token "Kindle" and the known cards export token "Backup script", on the API Tokens page
- **WHEN** the learner clicks "Delete Kindle" and then "Yes"
- **THEN** the list "API tokens" shows only "Backup script"
- **AND** the product remembers exactly one token, named "Backup script"

#### Scenario: Answering No or pressing Escape keeps the token

- **GIVEN** a signed-in learner with the dictionary token "Kindle", on the API Tokens page
- **WHEN** the learner clicks "Delete Kindle" and then "No"
- **THEN** the "Confirmation" dialog closes and "Kindle" is still shown
- **WHEN** the learner clicks "Delete Kindle" and presses Escape
- **THEN** the "Confirmation" dialog closes and "Kindle" is still shown
- **AND** the product still remembers the token "Kindle"

#### Scenario: A token deleted in another tab

- **GIVEN** a signed-in learner with the dictionary tokens "Kindle" and "Tolino", with the API Tokens page open in two browser tabs that both show them
- **AND** the learner has deleted "Kindle" in the first tab
- **WHEN** the learner clicks "Delete Kindle" and then "Yes" in the second tab
- **THEN** the second tab's list shows only "Tolino"
- **AND** no notification beginning with "An error occurred." is shown

### Requirement: What a token is accepted for

A token SHALL be accepted only by the interface for callers outside the app that belongs to its
purpose. That interface SHALL refuse a request without a token, with an unknown token or with a
deleted token as not signed in, and one with an existing token of the other purpose as forbidden. A
token for the "Known cards export" is accepted by the known cards export (see `known-cards-export`),
one for the "Dictionary (e-book reader)" by the e-book dictionary (see `ebook-dictionary`).

#### Scenario: Only a token of the right purpose is accepted

- **GIVEN** the dictionary token "Kindle" and the known cards export token "Backup script"
- **WHEN** a tool asks for the known cards export with the token "Backup script"
- **THEN** the request is accepted
- **WHEN** the tool sends the same request with the token "Kindle"
- **THEN** the request is refused as forbidden
- **WHEN** the tool sends the same request without a token, and with the token "invalid-token-that-does-not-exist"
- **THEN** each request is refused as not signed in

#### Scenario: A dictionary token is accepted by the e-book dictionary only

- **GIVEN** the dictionary token "Kindle", the known cards export token "Backup script", and "gpt-5.5" as the only enabled and primary model of Translation
- **WHEN** an e-reader looks up "Haus" from the sentence "Wir sehen ein Haus." in the book "Level Book", into Hungarian, with the token "Kindle"
- **THEN** the request is accepted
- **WHEN** the e-reader sends the same request with the token "Backup script"
- **THEN** the request is refused as forbidden

### Requirement: How long a token is valid

A token SHALL be accepted as soon as it is generated and refused as soon as it is deleted. Until it
is deleted it SHALL stay valid, without an expiry date.

#### Scenario: Deleting a token revokes it at once

- **GIVEN** a signed-in learner who has just generated the token "Token To Delete" with the purpose "Known cards export" on the API Tokens page
- **WHEN** a tool asks for the known cards export with the downloaded token
- **THEN** the request is accepted
- **WHEN** the learner clicks "Delete Token To Delete" and then "Yes" on the API Tokens page, and the tool sends the same request again
- **THEN** the request is refused as not signed in

#### Scenario: An old token is still accepted

- **GIVEN** the known cards export token "Backup script", created two years ago
- **WHEN** a tool asks for the known cards export with the token "Backup script"
- **THEN** the request is accepted

### Requirement: A token is not a sign-in

A token SHALL NOT count as a learner's sign-in: every request of the app itself that reads or changes
data SHALL refuse it as not signed in.

#### Scenario: A token does not sign in to the app

- **GIVEN** the dictionary token "Kindle" and its downloaded file
- **WHEN** a request asks the app for the list of API tokens with that token instead of a learner's sign-in
- **THEN** the request is refused as not signed in

### Requirement: Who may manage API tokens

Listing, generating and deleting tokens SHALL each require a signed-in learner allowed to create
decks. A learner without that permission is refused as forbidden and nothing changes.

#### Scenario: API tokens require permission to create decks

- **GIVEN** a signed-in learner who may read decks but not create them, and the dictionary token "Kindle"
- **WHEN** the learner's request asks for the list of API tokens
- **THEN** the request is refused as forbidden
- **WHEN** requests from the app's own site ask to generate a dictionary token named "Tolino" and to delete "Kindle"
- **THEN** each request is refused as forbidden
- **AND** the product still remembers exactly one token, named "Kindle"
