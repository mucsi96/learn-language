# app-shell Specification

## Purpose

The frame every page of Learn Language shares: the header with the home link and the profile menu,
the document title, the home page welcome, client telemetry and the client environment
endpoint.

## Requirements

### Requirement: Header home link

Every page SHALL show a header with a link whose accessible name is "Learn language" and whose
`href` is `/`. Following it SHALL open the home page.

#### Scenario: title
- **WHEN** the signed-in user opens `/`
- **THEN** a link named "Learn language" is visible
- **AND** that link has the attribute `href` equal to `/`

### Requirement: Profile name

The application SHALL take the signed-in user's display name from the gateway's user info
(`GET /oauth2/userinfo`, JSON with `email`, optional `preferredUsername` and optional
`additionalClaims.name`): the `name` claim, else `preferredUsername`, else `email`, with leading and
trailing whitespace removed. An empty result SHALL count as no profile.

#### Scenario: Name claim wins
- **WHEN** the user info is `{"email":"test-user@example.com","additionalClaims":{"name":"Test User"}}`
- **THEN** the display name is "Test User"

#### Scenario: Username and email fallbacks
- **WHEN** the user info has no `additionalClaims.name` but `preferredUsername` "tuser"
- **THEN** the display name is "tuser"
- **AND WHEN** it has neither, only `email` "test-user@example.com"
- **THEN** the display name is "test-user@example.com"

### Requirement: Profile menu button shows initials

The header SHALL show a button with the accessible name "Profile menu" whose text is the user's
initials: the first character of each whitespace-separated part of the display name, joined and
upper-cased. Until the profile is known (or when there is none) the button SHALL show no text.

#### Scenario: shows user initials in header
- **WHEN** the user "Test User" opens `/`
- **THEN** the button "Profile menu" has the text "TU"

#### Scenario: Every name part gives an initial
- **WHEN** the display name is "anna maria schmidt"
- **THEN** the button "Profile menu" has the text "AMS"

### Requirement: Profile menu shows the user's name

Activating the "Profile menu" button SHALL open a menu that shows the user's display name as plain
text (not a menu item), followed by a menu item "Sources" that is a link to `/sources`. Following it
SHALL open the Sources page. Links to other feature pages SHALL appear in this menu only once their
pages exist.

#### Scenario: shows user name in popup
- **WHEN** the user "Test User" opens `/` and clicks the button "Profile menu"
- **THEN** the text "Test User" is visible

#### Scenario: navigates to sources from popup
- **WHEN** the user opens `/` and clicks the button "Profile menu"
- **THEN** the menu item "Sources" has the attribute `href` equal to `/sources`
- **AND WHEN** the user clicks the menu item "Sources"
- **THEN** a heading of level 1 named "Sources" is visible

### Requirement: Document title

The document title SHALL be "Learn language" on pages without their own title, and
"<page title> | Learn language" on pages that define one.

#### Scenario: home page title
- **WHEN** the user opens `/`
- **THEN** the document title is "Learn language"

### Requirement: Home page welcome

The home page (`/`) SHALL show a heading "Welcome to Learn Language" followed by the text
"Select a source to start learning:".

#### Scenario: displays welcome message
- **WHEN** the user opens `/`
- **THEN** a heading with the exact name "Welcome to Learn Language" is visible

### Requirement: Unknown paths keep the shell

A path that matches no page SHALL still show the header (home link and profile menu) with an empty
page area; no error page is shown.

#### Scenario: Unknown address
- **WHEN** the user opens `/no-such-page`
- **THEN** the link "Learn language" and the button "Profile menu" are visible
- **AND** no heading "Welcome to Learn Language" is shown

### Requirement: Client telemetry to the app origin

When the client starts, before it loads any configuration from the server, it SHALL start
collecting telemetry (Faro) and send it with `POST` to `/_telemetry/collect` on the origin the page
was loaded from. The app name in each payload (`meta.app.name`) SHALL be `learn-language-client`
and the app version `1.0.0`, both fixed at build time. Console output of every level SHALL be
collected.

#### Scenario: Faro uses build-time configuration and the app origin
- **WHEN** the user opens `/`
- **THEN** the browser sends a `POST` request whose URL ends with `/_telemetry/collect`
- **AND** the request URL's origin equals the page's origin
- **AND** the JSON body's `meta.app.name` is `learn-language-client`
- **AND** the JSON returned by `GET /api/environment` has no property `clientLogUrl` and no property `clientId`

### Requirement: Client environment endpoint

`GET /api/environment` SHALL require a valid access token with the API scope, like every other API
route, but SHALL NOT require any role. With one it SHALL answer `200` with a JSON object that does
not contain the client auth or telemetry fields `clientId` and `clientLogUrl`.

#### Scenario: Environment without a token
- **WHEN** a client calls `GET /api/environment` without an `Authorization` header
- **THEN** the response status is `401`

#### Scenario: Environment with an invalid token
- **WHEN** a client calls `GET /api/environment` with the header `Authorization: Bearer invalid`
- **THEN** the response status is `401`

#### Scenario: Environment for a signed-in user
- **WHEN** a client calls `GET /api/environment` with a valid access token
- **THEN** the response status is `200` and the body is a JSON object
- **AND** the object has no property `clientLogUrl` and no property `clientId`

#### Scenario: Environment without the readDecks role
- **WHEN** a client calls `GET /api/environment` with a valid access token whose only role is
  `createDeck`
- **THEN** the response status is `200` and the body is a JSON object
- **AND** the object has no property `clientLogUrl` and no property `clientId`
