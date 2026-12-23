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
"Select a source to start learning:". While the home page's study overview is loading, only its
loading indicator is shown and the welcome appears once loading ends.

#### Scenario: displays welcome message
- **WHEN** the user opens `/`
- **THEN** a heading with the exact name "Welcome to Learn Language" is visible

#### Scenario: Welcome after loading
- **WHEN** the user opens `/` and the study overview is still loading
- **THEN** no heading "Welcome to Learn Language" is visible
- **AND WHEN** loading ends
- **THEN** the heading "Welcome to Learn Language" and the text "Select a source to start
  learning:" are visible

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

### Requirement: API error notification

Every request the running client sends to the server or the gateway (the API under `/api/` and the
user info at `/oauth2/userinfo`) that fails SHALL show one notification whose text is
`An error occurred. ` followed by the request's failure message. The configuration request the client sends before it starts (`GET /api/environment`)
SHALL NOT show it. The notification SHALL NOT change what the page itself shows for the failure.

#### Scenario: A failed request shows the error notification
- **WHEN** the database does not answer and the user opens `/sources`, so `GET /api/sources` is
  answered with `503`
- **THEN** the text
  `An error occurred. Http failure response for <base URL>/api/sources: 503 Service Unavailable`
  is visible
- **AND** a button "Dismiss" is visible
- **AND** the heading "Sources" is visible and no table is shown

#### Scenario: Successful requests show no notification
- **WHEN** the user opens `/sources` and the sources "Goethe A1", "Goethe A2" and "Goethe B1" are listed
- **THEN** no text starting with "An error occurred." is visible

### Requirement: Requests are sent once

A failed request SHALL NOT be retried. A page's data SHALL NOT be requested again only because the
window regains focus or the network reconnects.

#### Scenario: A failed request is not sent again when the window regains focus
- **WHEN** the error notification for `GET /api/sources` has closed and the window regains focus
- **THEN** no further `GET /api/sources` request is sent
- **AND** no text starting with "An error occurred." is visible

### Requirement: API failure message

For an answer outside 200-299 the failure message SHALL be
`Http failure response for <URL>: <status> <status text>` (absolute URL; reason phrase, else `OK`).
Without any answer, or when a 200-299 answer's body breaks off before it is complete, it SHALL be
`Http failure response for <URL>: 0 Unknown Error` (URL as written).
A 200-299 answer whose non-empty body is not valid JSON SHALL give
`Http failure during parsing for <URL>` (absolute URL); an empty body is no failure.

#### Scenario: Answer with a reason phrase
- **WHEN** `GET /api/sources` is answered `503` with the reason phrase "Service Unavailable" from
  `http://localhost:8170/api/sources`
- **THEN** the message is `Http failure response for http://localhost:8170/api/sources: 503 Service Unavailable`

#### Scenario: Reason phrase missing
- **WHEN** `GET /api/sources` is answered `503` without a reason phrase from
  `https://learn.example/api/sources`
- **THEN** the notification text is
  `An error occurred. Http failure response for https://learn.example/api/sources: 503 OK`

#### Scenario: Network failure
- **WHEN** `GET /api/sources` gets no answer at all
- **THEN** the notification text is
  `An error occurred. Http failure response for /api/sources: 0 Unknown Error`

#### Scenario: Success answer whose body breaks off
- **WHEN** `GET /api/sources` is answered `200` and the connection drops while the body is sent
- **THEN** the notification text is
  `An error occurred. Http failure response for /api/sources: 0 Unknown Error`

#### Scenario: Success answer that is not JSON
- **WHEN** `GET /api/sources` is answered `200` from `https://learn.example/api/sources` with the
  body `<html>`
- **THEN** the notification text is
  `An error occurred. Http failure during parsing for https://learn.example/api/sources`

### Requirement: Notification display

The notification SHALL be announced to assistive technology, sit at the top end of the screen and
have one action, a button "Dismiss", that closes it. It SHALL close on its own 4 seconds after it
opened. Only one notification SHALL be open at a time: a new one replaces the open one and starts
its own 4 seconds. It SHALL stay open while the user navigates within the app.

#### Scenario: Dismiss closes the notification
- **WHEN** the error notification for `GET /api/sources` is open and the user clicks "Dismiss"
- **THEN** no text starting with "An error occurred." is visible
- **AND** no button "Dismiss" is shown

#### Scenario: The notification closes on its own
- **WHEN** the error notification for `GET /api/sources` has opened
- **THEN** it is still visible 3 seconds later
- **AND** it is gone 4 seconds after it opened, without any user action

#### Scenario: Notification on a phone
- **WHEN** the error notification for `GET /api/sources` is open on a 375 px wide screen
- **THEN** its full text and the button "Dismiss" are visible
- **AND** the page does not scroll sideways
