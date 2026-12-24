## ADDED Requirements

### Requirement: App header

Every page of the app SHALL show a header with a link named "Learn language" that leads to the home
page, and a button named "Profile menu" that opens the profile menu.

#### Scenario: Header links to the home page

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the home page
- **THEN** the header shows a link named "Learn language"
- **AND** the link leads to the home page

#### Scenario: Header link returns home from another page

- **GIVEN** a signed-in learner on a page other than the home page
- **WHEN** the learner follows the "Learn language" link
- **THEN** the home page is shown

### Requirement: Learner profile

The "Profile menu" button SHALL show the initials of the learner's displayed name: the first
character of each whitespace-separated word, in upper case. Opening the profile menu SHALL show the
displayed name; later items add the menu's entries. While no name is available, the button SHALL
show no initials.

#### Scenario: Initials in the header

- **GIVEN** a learner signed in as "Test User"
- **WHEN** the learner opens the home page
- **THEN** the "Profile menu" button shows "TU"

#### Scenario: Full name in the profile menu

- **GIVEN** a learner signed in as "Test User"
- **WHEN** the learner opens the profile menu
- **THEN** the menu shows "Test User"

#### Scenario: Initials of a longer, lower-case name

- **GIVEN** a learner whose full name is " anna maria Schmidt "
- **WHEN** the learner opens the home page
- **THEN** the "Profile menu" button shows "AMS"
- **AND** the profile menu shows "anna maria Schmidt"

### Requirement: Displayed name

The learner's displayed name SHALL be their full name; when the sign-in provides no full name,
their user name; when it provides neither, their email address. Surrounding whitespace SHALL be
ignored.

#### Scenario: No full name falls back to the user name, then the email address

- **GIVEN** a learner without a full name, with the user name "lena.k" and the email address "lena@example.com"
- **WHEN** the learner opens the profile menu
- **THEN** the menu shows "lena.k" and the button shows "L"
- **AND** for a learner with neither full name nor user name and the email address "lena@example.com", the menu shows "lena@example.com" and the button shows "L"

### Requirement: Page titles

The browser tab title SHALL be "Learn language" on the home page and "<page title> | Learn language"
on every other page, where each page names its own title (for example "Sources | Learn language").

#### Scenario: Home page title

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the home page
- **THEN** the browser tab title is "Learn language"

#### Scenario: Title of a named page

- **GIVEN** a signed-in learner and a page whose title is "Sources"
- **WHEN** the learner opens that page
- **THEN** the browser tab title is "Sources | Learn language"

### Requirement: Signing in happens before the app loads

The learner SHALL be signed in by the hosting gateway before any page of the app is shown. The app
itself SHALL NOT start a sign-in, SHALL NOT keep sign-in secrets in the browser and SHALL NOT attach
credentials to its own data requests. Opening a page's address directly, and reloading any page,
SHALL show that page to a signed-in learner. When the app starts, browser-stored entries whose names
begin with "oidc." SHALL be removed, and every other stored entry SHALL be kept.

#### Scenario: Deep link and reload work without browser-held sign-in tokens

- **GIVEN** a signed-in learner whose browser holds the stored entries "oidc.user:learner" with an access token "old-token", "oidc.state" with "old-state" and "unrelated-preference" with "keep"
- **WHEN** the learner opens a page's address directly (any page of the app, for example the home page)
- **THEN** that page is shown with its heading
- **AND** the "Profile menu" button shows "TU"
- **AND** the app never contacted the sign-in provider from the browser
- **AND** none of the app's data requests carried credentials added by the app
- **AND** no stored entry whose name begins with "oidc." remains
- **AND** "unrelated-preference" still holds "keep"
- **WHEN** the learner reloads the page
- **THEN** the same page is shown again with its heading

### Requirement: Only signed-in learners can read and change data

Every request to read or change the learner's data SHALL be refused as not signed in unless it
carries a valid sign-in of a learner with access to the app. Reading data with a valid sign-in SHALL
succeed. Only interfaces explicitly specified for callers outside the app may use other
authentication.

#### Scenario: Reading requires a valid sign-in

- **GIVEN** the app runs at http://localhost:8170
- **WHEN** the learner's data is read without any sign-in
- **THEN** the request is refused as not signed in
- **WHEN** it is read with the invalid sign-in token "invalid"
- **THEN** the request is refused as not signed in
- **WHEN** it is read with a valid sign-in
- **THEN** the request succeeds

### Requirement: Changes only from the app's own site

A request that changes data SHALL be refused as forbidden, even with a valid sign-in, unless it
demonstrably comes from the app's own site. No stated origin, an empty ("null") origin, another
website, an address that only begins like the app's own, and a claim of having been forwarded for
another host SHALL all be refused. A change from the app's own site with a valid sign-in SHALL
succeed.

#### Scenario: Changes from another site are refused

- **GIVEN** the app runs at http://localhost:8170 and a valid sign-in
- **WHEN** a change to the learner's data carrying the text "gateway-origin-test" is sent with that sign-in and no origin, with the origin "null", with the origin "https://attacker.example" and with the origin "http://localhost:8170.attacker.example"
- **THEN** each of the four requests is refused as forbidden
- **WHEN** the change is sent with the origin "https://attacker.example" while claiming to have been forwarded for the host "attacker.example" over https
- **THEN** it is refused as forbidden
- **WHEN** the change is sent with that sign-in from the origin http://localhost:8170
- **THEN** it succeeds

### Requirement: Failed requests are reported

When a data request fails, the app SHALL show a notification beginning with "An error occurred."
followed by the reason.

#### Scenario: A failed request is reported

- **GIVEN** a signed-in learner
- **WHEN** a data request fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by the reason

### Requirement: Rate-limited requests are retried quietly

When the service turns a data request away because requests are too frequent, the app SHALL retry
it up to 6 times. Before each retry it waits as long as the service asks, at most 30 seconds;
otherwise a random delay between half and all of 1, 2, 4, 8, 16 and then 30 seconds for the
successive retries. A retry that succeeds SHALL show no error; only when all retries are used up is
the failure shown.

#### Scenario: A rate-limited request is retried without an error

- **GIVEN** a signed-in learner
- **WHEN** a data request is turned away twice for being too frequent, with the service asking to wait 1 second, and then succeeds
- **THEN** the request's result is shown
- **AND** no error notification appears

#### Scenario: Retries are limited

- **GIVEN** a signed-in learner
- **WHEN** a data request is turned away for being too frequent 7 times in a row
- **THEN** the app stops retrying after the 6th retry
- **AND** a notification beginning with "An error occurred." is shown

### Requirement: Fresh app after a release

The app's start page, every page address and the install manifest SHALL be served with the
instruction that browsers must check for a newer version before reusing them (no-cache), so the
next visit after a release loads the new app. Script and style files whose names carry a
fingerprint of their content SHALL be served as cacheable for a year and never changing
(immutable).

#### Scenario: Start page is revalidated

- **WHEN** the start page document is requested by its file name
- **THEN** it is served as no-cache

#### Scenario: Page addresses are revalidated

- **WHEN** the home page address is requested
- **THEN** it is served as no-cache

#### Scenario: Install manifest is revalidated

- **WHEN** the install manifest is requested
- **THEN** it is served as no-cache

#### Scenario: Fingerprinted assets are cached long-term

- **GIVEN** the start page references at least one script or style file
- **WHEN** each referenced script and style file is requested
- **THEN** each is served as immutable

### Requirement: Installable app

The app SHALL be installable to a device's home screen with the name "Learn Language", the short
name "Learn", the description "Spaced-repetition flashcards built from PDF sources with AI
translations, audio, and contextual examples.", opening at the home page in its own window without
browser controls, in portrait orientation, with app icons of 192 and 512 pixels, including icons
suitable for masked shapes.

#### Scenario: Installing the app

- **GIVEN** a signed-in learner on a phone
- **WHEN** the learner adds the app to the home screen
- **THEN** it is offered as "Learn Language" with the short name "Learn"
- **AND** launching it opens the home page in its own window in portrait orientation

### Requirement: Usage telemetry

The app SHALL send client usage telemetry to the app's own site, identifying itself as
"learn-language-client". The telemetry destination and name SHALL be fixed when the app is built;
the app SHALL NOT receive telemetry settings or sign-in client details from the server at run time.

#### Scenario: Telemetry goes to the app's own site

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the home page
- **THEN** usage telemetry is sent to the same site the app is served from
- **AND** it identifies the app as "learn-language-client"
- **AND** the settings the app loads from the server contain no telemetry address and no sign-in client identity
