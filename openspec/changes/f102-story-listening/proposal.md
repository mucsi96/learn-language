# Proposal

## Why

Backlog item **F102 `story-listening` (extend)** - Reliable story preparation. Preparing a story takes a while and costs a
call to an AI model. The learner should be able to rely on it: whatever happens meanwhile - a second tab, a restart, a
model that fails - the story ends up prepared, and nothing that was already done is done or paid for again. A simple
story without anything new to learn is a good outcome and should look like one.

## What Changes

- A story is prepared once, however many tabs or sources ask for it at the same time.
- A preparation interrupted by a restart is finished by the product itself. The learner does not have to open the story
  again.
- A story's text is kept as soon as it has been read. Preparing it again after the model failed uses this text and does
  not need the story storage.
- A story in which the model finds nothing worth learning is prepared like any other, and its page says so.
- Sources with the same collection folder share their stories and everything prepared for them. Each shows its own level.
- When an update of the product changes which words are picked from a story, or how, the stories prepared before are
  prepared again by themselves from their kept text, so that all stories follow the same rules.

Deliberate decisions:

- Every preparation asks the model that is the primary one of Extraction at that time. After a failure the learner can
  therefore choose another model and retry.
- The rules for picking words do not change with this increment, so no story is prepared again because of it.
- What a story without words, or words for women, mean for listening follows with the prerequisites in F103 and the
  player in F105. The backlog names the story without words there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `story-listening`: preparing happens once, survives restarts, is retried from the kept text, accepts stories with
  nothing to learn, is shared by sources of the same collection folder, and is repeated when the rules for picking words
  change.

## Impact

- Learners wait less and see fewer failures; a story storage that is down no longer stands in the way of a retry.
- Fewer paid AI calls: one for each story, and one more only after a failure, an interruption or a change of the rules.
- After an update that changes the rules, each prepared story costs one call to the primary Extraction model.
- No cards and no known words are added or changed.
