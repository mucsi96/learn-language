# Proposal

## Why

Backlog item **F47 `api-tokens` (new)** - API tokens. The learner wants to use the product from tools
that cannot sign in the way a browser does: an e-book reader that looks up German words, or a script
that downloads the words they know. Such a tool needs its own key, limited to one purpose, that the
learner can hand over once and take back at any time without touching their own sign-in.

## What Changes

- The Settings area gets a page "API Tokens" with a form to generate a token and the list of tokens.
- The learner names a token and explicitly chooses its purpose: "Dictionary (e-book reader)" or
  "Known cards export".
- The new token is downloaded as a small text file, ready to be placed next to the tool that uses it.
  That is the only time the product gives it out.
- The list shows each token's name, purpose and creation time, never the token itself.
- Deleting a token, after confirming it, revokes it at once.

## Capabilities

### New Capabilities

- `api-tokens`: the personal tokens the learner gives to tools outside the app: generating one for a
  chosen purpose, its one-time download, the list, revoking one by deleting it, what a token is
  accepted for, and who may manage tokens.

### Modified Capabilities

None. The settings navigation in `app-shell` already names the place of "API Tokens".

## Impact

- The learner can prepare and revoke access for their e-book reader and their export tool.
- Nothing accepts a token yet. The known-cards export (F48) and the e-book dictionary (F63) will, and
  they rely on the rules for accepting tokens set here.
- A token cannot be renamed, given another purpose or downloaded again; the learner deletes it and
  generates a new one. Tokens do not expire on their own.
- The learner's own sign-in, cards and sources are not affected.
