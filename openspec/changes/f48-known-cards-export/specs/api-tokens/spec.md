# api-tokens Specification Delta

## MODIFIED Requirements

### Requirement: What a token is accepted for

A token SHALL be accepted only by the interface for callers outside the app that belongs to its
purpose. That interface SHALL refuse a request without a token, with an unknown token or with a
deleted token as not signed in, and one with an existing token of the other purpose as forbidden. A
token for the "Known cards export" is accepted by the known cards export (see `known-cards-export`).
Nothing accepts a token for the "Dictionary (e-book reader)" until the e-book dictionary is
delivered.

#### Scenario: Only a token of the right purpose is accepted

- **GIVEN** the dictionary token "Kindle" and the known cards export token "Backup script"
- **WHEN** a tool asks for the known cards export with the token "Backup script"
- **THEN** the request is accepted
- **WHEN** the tool sends the same request with the token "Kindle"
- **THEN** the request is refused as forbidden
- **WHEN** the tool sends the same request without a token, and with the token "invalid-token-that-does-not-exist"
- **THEN** each request is refused as not signed in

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
