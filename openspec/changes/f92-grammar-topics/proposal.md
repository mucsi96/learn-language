# Proposal

## Why

Backlog item **F92 `grammar-topics` (new)** - Grammar topics. Grammar cards practise one point of
grammar each, such as "Akkusativ" or "Dativ", and a card already shows its topic while studying. To
give many cards the same topic without typing it again and spelling it differently, the learner
needs one list of the topics they work on.

## What Changes

- The Settings area gets a page "Grammar Topics", which explains what topics are for and lists the
  learner's topics alphabetically, or says that there are none yet.
- The learner adds a topic by typing its name. Every topic needs a name, and no two topics have the
  same one.
- The learner renames a topic in a dialog.
- The learner deletes a topic after confirming it.
- Renaming or deleting a topic never changes cards: a card keeps the topic name it was given.

## Capabilities

### New Capabilities

- `grammar-topics`: the learner's list of grammar topics: the settings page that lists, adds,
  renames and deletes them, and who may see and change them.

### Modified Capabilities

(none)

## Impact

- The learner can prepare the topics that grammar cards will be created for.
- No other page offers the topics yet. Choosing one when creating grammar cards from a page comes
  with F93. The page's description already tells what topics are for.
- The product remembers the learner's grammar topics by name.
- Existing grammar cards and the topics they show stay as they are.
