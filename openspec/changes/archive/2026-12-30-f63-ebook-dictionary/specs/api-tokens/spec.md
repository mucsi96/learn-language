# Spec Delta

## MODIFIED Requirements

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
