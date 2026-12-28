# Proposal

## Why

Backlog item **F48 `known-cards-export` (new)** - Export known words. The learner wants to use the
German words they know or are learning outside the product, for example in a script that prepares
reading texts or backs up their vocabulary. They can already generate a token for the "Known cards
export", but nothing accepts it yet. This change delivers the export that token is for.

## What Changes

- A tool holding an export token can download, at any time and from anywhere, every German word the
  learner has a card for or knows, as one list.
- The tool can limit the cards to one or more source groups. Known words belong to no group and are
  always included.
- The list is ready to use: in lowercase, each word once, in alphabetical order.
- A tool without a valid token is refused, and so is one holding a token for the e-book dictionary.
- The rules for accepting tokens now apply to a real interface, so deleting an export token visibly
  ends the tool's access at once.

## Capabilities

### New Capabilities

- `known-cards-export`: the list of words a tool outside the app downloads with an export token:
  which words it holds, their form and order, how to ask for certain source groups, and who is
  refused.

### Modified Capabilities

- `api-tokens`: the export is the first interface that accepts a token. What a token is accepted for
  and how long it is valid are now described with it.

## Impact

- The learner can keep other tools in step with their vocabulary without copying words by hand.
- Tools rely on this interface as it is described, so its address, names and answers are fixed.
- The export must be reachable from outside without the learner's sign-in. The hosting platform has
  to let exactly this one request through to the product; the token alone protects it.
- Anyone holding an export token can read the learner's words, and nothing else, until the learner
  deletes the token.
- Nothing changes on the learner's screens, and exporting never changes words, cards or groups.
- Words keep their article here, unlike the known lemmas given to other apps in the cluster (F46).
- The e-book dictionary (F63) stays a separate increment; until then nothing accepts a dictionary
  token.
