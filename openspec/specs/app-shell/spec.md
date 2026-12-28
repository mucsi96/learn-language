# app-shell Specification

## Purpose

The signed-in frame of Learn Language that every page lives in: the header that leads home, the learner's profile, page titles, access protection for reading and changing data, error notification and quiet retry of rate-limited requests, freshness after releases, installability and usage telemetry.

## Requirements

### Requirement: App header

Every page of the app SHALL show a header with a link named "Learn language" that leads to the home
page, and a button named "Profile menu" that opens the profile menu. This item delivers only the
home page; the scenario that starts on another page is verified with the first page other than the
home page that a later item adds, and every later page SHALL satisfy it.

#### Scenario: Header links to the home page

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the home page
- **THEN** the header shows a link named "Learn language"
- **AND** the link leads to the home page

#### Scenario: Header link returns home from another page

- **GIVEN** a signed-in learner on a page other than the home page (the first such page a later item adds)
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

The learner's displayed name SHALL be their full name; only when the sign-in provides no full name
at all, their user name; only when it provides neither, their email address. Surrounding whitespace
SHALL be ignored. A full name or user name that is provided but empty or only whitespace SHALL NOT
fall back to the next one: the chosen value is then blank, and the profile menu shows no name and
the "Profile menu" button shows no initials.

#### Scenario: No full name falls back to the user name, then the email address

- **GIVEN** a learner without a full name, with the user name "lena.k" and the email address "lena@example.com"
- **WHEN** the learner opens the profile menu
- **THEN** the menu shows "lena.k" and the button shows "L"
- **AND** for a learner with neither full name nor user name and the email address "lena@example.com", the menu shows "lena@example.com" and the button shows "L"

#### Scenario: A blank full name does not fall back

- **GIVEN** a learner whose full name is "   ", with the user name "lena.k" and the email address "lena@example.com"
- **WHEN** the learner opens the home page
- **THEN** the "Profile menu" button shows no initials
- **AND** the profile menu shows no name

### Requirement: Page titles

The browser tab title SHALL be "Learn language" on the home page and "<page title> | Learn language"
on every other page, where each page names its own title. This item delivers only the home page;
every page a later item adds SHALL name its title and show it in this form, and that item states
the title.

#### Scenario: Home page title

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the home page
- **THEN** the browser tab title is "Learn language"

### Requirement: Signing in happens before the app loads

The learner SHALL be signed in by the hosting gateway before any page is shown. The app SHALL NOT
start a sign-in, keep sign-in secrets in the browser or add credentials to its data requests.
Opening any page's address directly, however deeply nested, or reloading it SHALL show that page.
At start, stored entries whose names begin with "oidc." SHALL be removed; all others are kept.

#### Scenario: Deep link and reload work without browser-held sign-in tokens

- **GIVEN** a signed-in learner whose browser holds the stored entries "oidc.user:learner" with an access token "old-token", "oidc.state" with "old-state" and "unrelated-preference" with "keep"
- **WHEN** the learner opens directly the address of a page other than the home page, nested at least two levels below it (this item has only the home page, so this is verified with the first such page a later item adds, and every later page satisfies it)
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
authentication. The rule applies to every request that reads or changes data.

#### Scenario: Reading requires a valid sign-in

- **GIVEN** the app runs at http://localhost:8170, and a request that reads data (this item adds no data of its own, so this is verified with the first read a later item adds, and every later read satisfies it)
- **WHEN** any request that reads data is sent without any sign-in
- **THEN** the request is refused as not signed in
- **WHEN** it is sent with the invalid sign-in token "invalid"
- **THEN** the request is refused as not signed in
- **WHEN** it is sent with a valid sign-in
- **THEN** the request succeeds

### Requirement: Changes only from the app's own site

A request that changes data SHALL be refused as forbidden, even with a valid sign-in, unless it
demonstrably comes from the app's own site. No stated origin, an empty ("null") origin, another
website, an address that only begins like the app's own, and a claim of having been forwarded for
another host SHALL all be refused. A change from the app's own site with a valid sign-in SHALL
succeed. The rule applies to every request that changes data.

#### Scenario: Changes from another site are refused

- **GIVEN** the app runs at http://localhost:8170, a valid sign-in, and a request that changes data (this item adds no change of its own, so this is verified with the first change a later item adds, and every later change satisfies it)
- **WHEN** any request that changes data is sent with that sign-in and no origin, with the origin "null", with the origin "https://attacker.example" and with the origin "http://localhost:8170.attacker.example"
- **THEN** each of the four requests is refused as forbidden
- **AND** nothing is changed
- **WHEN** the same request is sent with the origin "https://attacker.example" while claiming to have been forwarded for the host "attacker.example" over https
- **THEN** it is refused as forbidden
- **WHEN** the same request is sent with that sign-in from the origin http://localhost:8170
- **THEN** it succeeds

### Requirement: Failed requests are reported

When any request the app makes for data fails, the app SHALL show a notification beginning with
"An error occurred." followed by the reason.

#### Scenario: A failed request is reported

- **GIVEN** a signed-in learner on a page that requests data (verified with the first such page a later item adds)
- **WHEN** any request the app makes for data fails with the reason "Service unavailable"
- **THEN** a notification shows "An error occurred." followed by the reason "Service unavailable"

### Requirement: Rate-limited requests are retried quietly

When the service turns a data request away as too frequent, the app SHALL retry it up to 6 times.
Before each retry it SHALL wait as long as the service asks, given in seconds or as a date and
time, at most 30 seconds; a time already past means at once. Without such a request it SHALL wait a
random delay between half and all of 1, 2, 4, 8, 16, then 30 seconds. A successful retry SHALL show
no error; only when all retries are used up is the failure shown.

#### Scenario: A rate-limited request is retried without an error

- **GIVEN** a signed-in learner on a page that requests data (verified with the first such page a later item adds)
- **WHEN** any request the app makes for data is turned away twice for being too frequent, with the service asking to wait 1 second, and then succeeds
- **THEN** the request's result is shown
- **AND** no error notification appears

#### Scenario: Retries are limited

- **GIVEN** a signed-in learner on a page that requests data (verified with the first such page a later item adds)
- **WHEN** any request the app makes for data is turned away for being too frequent 7 times in a row, each time with the service asking to wait 0 seconds
- **THEN** the request is sent 7 times in all: once, then 6 retries, and no more
- **AND** a notification beginning with "An error occurred." is shown

#### Scenario: A requested wait given as a past date and time

- **GIVEN** a signed-in learner on a page that requests data (verified with the first such page a later item adds)
- **WHEN** any request the app makes for data is turned away once for being too frequent, with the service asking to wait until a date and time already past, and then succeeds
- **THEN** the request is retried at once
- **AND** the request's result is shown without an error notification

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
- **AND** nothing the server sends at run time carries a telemetry address or a sign-in client identity

### Requirement: Settings entry in the profile menu

The profile menu SHALL offer a "Settings" entry after "Sources" (later items may add entries
between them and after "Settings"). It SHALL be a link, so it can also be opened in a new tab, and
choosing it SHALL open the Settings area on the first page of its navigation.

#### Scenario: Navigating to the settings from the profile menu

- **GIVEN** a signed-in learner on the home page
- **WHEN** the learner opens the profile menu
- **THEN** the menu offers a "Settings" entry, below "Sources", that is a link
- **WHEN** the learner chooses "Settings"
- **THEN** the Settings area is shown with the navigation "Settings navigation"
- **AND** the first page of the navigation is shown (with the pages delivered so far, "Known Words" with the heading "Import Known Words")

### Requirement: Settings navigation

The Settings area SHALL show a side navigation named "Settings navigation" next to the chosen
settings page. It SHALL hold one link per settings page, each opening its page, with the link of
the page shown marked as the current one. Pages SHALL appear in this order as the items that bring
them are delivered: "Voices", "Data Models", "Image Models", "Known Words", "Learning Partners",
"Source Groups", "Grammar Topics", "API Tokens", "Daily Sessions".

#### Scenario: The settings navigation links to Learning Partners

- **GIVEN** a signed-in learner
- **WHEN** the learner opens the Settings area by its address
- **THEN** the navigation "Settings navigation" is shown
- **AND** it holds a link "Learning Partners"
- **WHEN** the learner clicks "Learning Partners"
- **THEN** the heading "Learning Partners" is shown
- **AND** the "Learning Partners" link is marked as the current page
- **WHEN** the learner reloads the page
- **THEN** the navigation "Settings navigation" and the heading "Learning Partners" are shown again

### Requirement: Settings addresses and small screens

Opening the Settings area's own address SHALL show the first page of the navigation. Every settings
page's address SHALL be reachable directly and SHALL survive a reload. On a phone-sized screen the
navigation and the page SHALL fit the screen width without scrolling sideways.

#### Scenario: Settings fit a phone screen

- **GIVEN** a signed-in learner on a phone-sized screen (390 by 844)
- **WHEN** the learner opens the Learning Partners page
- **THEN** the navigation "Settings navigation", the heading "Learning Partners", "Partner name" and "Add" are all within the screen width
- **AND** the page does not scroll sideways
