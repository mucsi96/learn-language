# Proposal

## Why

Backlog item **F43 `source-groups` (new)** - Source groups. A learner often has several sources that
belong together, such as the volumes of one textbook series, and wants to treat them as one body of
words. Before sources can be grouped, the learner needs groups with names of their own to put them in.

## What Changes

- The Settings area gets a page "Source Groups", which explains what groups are for and lists the
  learner's groups, or says that there are none yet.
- The learner adds a group by typing its name. A group needs a name that contains at least one
  letter or digit.
- Every group gets a readable identifier made from its name, by the same rule as a source's. A new
  group whose identifier is already taken is refused, and the existing group stays as it is.
- The learner deletes a group after confirming it. Sources and cards are never deleted with it.

## Capabilities

### New Capabilities

- `source-groups`: the named groups of related sources: the settings page that lists, adds and
  deletes them, their readable identifiers, and who may see and change them.

### Modified Capabilities

(none)

## Impact

- The learner can prepare the groups that sources will be put into.
- Sources cannot be put into a group yet, and no other page shows groups. That comes with F44,
  together with sharing known words inside a group and what deleting a group means for the sources
  in it. The page's description already tells what groups are for.
- A group cannot be renamed; the learner deletes it and adds a new one.
- The readable identifiers later let other applications name the groups they ask about (F46, F48).
