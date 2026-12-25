## Why

Backlog item **F08 `study-dashboard` (new)** - Home page: the learner sees every source with how many
cards are due today in each learning state and opens study from there.

With F07 the learner can study a source in daily sessions, but the only way to reach a study page
is to know its address. The learner opens the app wanting to know one thing: what is there to study
today, and where. The home page answers that at a glance: every source, with today's due cards
broken down by learning state, and one click into the study page of any source that has something
due.

## What Changes

- The home page welcomes the learner with "Welcome to Learn Language" and "Select a source to start
  learning:", and lists every source as its own tile headed by the source's name, in the same order
  as the Sources page.
- Each tile shows, for each learning state (New, Learning, Review, Relearning), how many of the
  source's cards are due today, as a coloured count named after the state; states with nothing due
  are left out.
- The counts cover only cards ready to study that are due any time before the end of the learner's
  day in their time zone, at most as many as a day's session holds (the source's card limit and
  new-card limit, 50 each by default) taking the earliest due first. Once the day's study session
  of a source has started, the counts show that session's own cards that are still due today.
- A tile with cards due opens the source's study page; a tile with nothing due is still shown,
  dimmed, and cannot be opened.
- While the overview loads, a loading indicator named "Loading study overview" is shown.

## Capabilities

### New Capabilities

- `study-dashboard`: the home page's overview of sources with today's due cards per learning state,
  and opening a source's study from it.

### Modified Capabilities

(none)

## Impact

- Learners see their whole day's workload on opening the app and go straight into study.
- Learners can tell apart new material from reviews and relapses before choosing what to study.
- Later items build on the overview: grouping sources into sections (F44) and the source switcher on
  the study page (F21) show the same due counts.
