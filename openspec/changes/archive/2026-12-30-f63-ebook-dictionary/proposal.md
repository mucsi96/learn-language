# Proposal

## Why

Backlog item **F63 `ebook-dictionary` (new)** - E-book dictionary lookup. A learner reading a German book on an
e-reader meets words an ordinary dictionary explains badly: inflected, split like "fahren … ab", or with several
meanings. The learner can already generate a dictionary token for the e-reader's KOReader plugin, but nothing
accepts it yet. This change delivers the lookup that token is for.

## What Changes

- The KOReader dictionary plugin can send a highlighted word with its sentence, the book's title and author, and
  gets an explanation back that the e-reader shows at once.
- The explanation gives the translation in the sense of the sentence, in English or Hungarian, a new simple
  German example with its translation, and the word's forms.
- The answer comes from the primary model of the task Translation, and the call appears in the usage log.
- A lookup that cannot be done tells the reader why, for example that no model is chosen or that the provider
  refused for billing reasons.
- A request without a valid dictionary token is refused, and so is one with a known cards export token.

## Capabilities

### New Capabilities

- `ebook-dictionary`: looking up a highlighted word from an e-reader: what the explanation holds, which model
  gives it, what happens when it fails, and the exact interface the KOReader dictionary plugin calls.

### Modified Capabilities

- `api-tokens`: dictionary tokens are now accepted, by the e-book dictionary only.

## Impact

- The learner understands a word in its context without leaving the book, at a language level they can read.
- The plugin installed on e-readers does not change, so the address, names and format of this interface are fixed.
- The lookup must be reachable from outside without the learner's sign-in. The hosting platform has to let
  exactly this one request through to the product; the token alone protects it.
- Every lookup costs one AI call. Anyone holding a dictionary token can cause such costs, and nothing else, until
  the learner deletes the token.
- Not part of this change: keeping looked-up words as draft cards, a source per book, and a level the learner
  sets for a book (F64). Until then every example is written for level A2.
