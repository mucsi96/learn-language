# Proposal

## Why

Backlog item **F51 `ai-usage-tracking` (new)** - AI usage log. The product is about to use paid AI
models to translate, illustrate and voice cards. The learner pays for every call and chooses which
models to use, so they need to see what each call used, what it cost and how long it took. The log
comes before the first AI feature, so that no call goes unseen.

## What Changes

- The profile menu offers "Model usage", which opens a page with the tabs "Usage Logs" and "Model
  Summary".
- "Usage Logs" lists the remembered chat, image and audio calls, newest first, with time, type,
  model, task, usage, how many such calls one dollar buys, and seconds. It can be sorted, and
  filtered by date, type and task. It starts with today's calls.
- A chat call opens to show the model's response.
- The calls of one day, narrowed by the other filters, can be cleared.
- "Model Summary" compares the models of each task by number of calls, ratings and total cost.

## Capabilities

### New Capabilities

- `ai-usage-tracking`: what the product remembers about its AI calls, the usage log with its filters,
  sorting, responses and clearing, the summary of models per task, and who may see and clear it.

### Modified Capabilities

None.

## Impact

- The learner can compare models by price and speed before enabling them for a task, and keep an eye
  on spending.
- No feature makes AI calls yet, so a new product's log starts empty. A product set up on stored data
  shows the calls remembered there. Each later item that makes AI calls adds them to the log and
  states how their cost is worked out: images (F53), draft completion (F56), audio (F59) and the
  others. The backlog says so.
- Giving ratings, comparing answers to the same request and copying a response come with F65. The
  summary already shows ratings that are remembered.
- Cards, sources and study are not affected.
