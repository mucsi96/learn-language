## ADDED Requirements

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
