# Proposal

## Why

Backlog item **F65 `ai-usage-tracking` (extend)** - Rate and compare model answers. The learner chooses which
models do each AI task, and several can answer the same request. The usage log shows what each answer cost and how
long it took, but not which was better. This change lets the learner compare the answers side by side with the
primary model's and rate them, so that the model summary shows which model is worth its price.

## What Changes

- Every chat call in the usage log can be rated with 1 to 5 stars. Clicking the same star again clears the rating.
- A rating also goes to the identical answers other models gave to the same request, so nothing is rated twice.
- The product remembers which calls were made for the same request. When several of them are in the table, one is
  marked "primary" and the others show how many lines differ from it, or "identical".
- Answers are remembered in one uniform, readable layout, so that they differ only where their values do and not
  in how a model happened to write them.
- Opening such an answer shows its differences from the primary answer line by line.
- An opened answer can be copied to the clipboard.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ai-usage-tracking`: ratings, comparison of the answers to one request, copying an answer; two more columns in
  the usage log.

## Impact

- The columns "Rated Calls" and "Avg Rating" of the model summary, empty until now, fill with the learner's ratings.
- No additional AI calls and no additional cost: only answers that were paid for anyway are compared.
- Answers logged before this change stay as they were remembered.
- Calls logged before this change can be rated, but not compared, because their request is not known.
- Ratings inform the learner only. They never change which models are enabled or primary.
