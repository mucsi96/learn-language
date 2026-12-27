# Proposal

## Why

Backlog item **F33 `struggled-cards-export` (new)** - Print struggled cards. The cards a learner got
wrong today are the ones worth another look away from the screen. The session statistics say how many
there were, but not which. A sheet to print and keep at hand turns them into something to practise
with, and after studying together each person needs their own.

## What Changes

- After a session in which some card was answered wrong today, the "All caught up!" page offers
  "Export struggled cards". The "Welcome back!" page offers it too, so the sheet can still be fetched
  later the same day.
- It downloads a PDF, ready to print, with the source's name, a date and a table of the struggled
  cards for each card type. Vocabulary, sentence and grammar cards have the question and the answer
  side by side; a simple card is an empty row, without its texts.
- After studying together with a learning partner, each person who struggled gets their own pages,
  carrying their name and only their cards.
- When every card was answered correctly, nothing is offered.

## Capabilities

### New Capabilities

- `struggled-cards-export`: when the export of the day's struggled cards is offered, which cards it
  holds and in what order, what the PDF shows of each card type, and how it is divided between two
  people studying together.

### Modified Capabilities

None. What counts as struggled is already defined by the session statistics in `card-study` and
applies here unchanged.

## Impact

- Learners get a paper companion to their session. Whoever does not use it only sees one more button.
- Exporting changes nothing about the cards, their schedules, the session or its statistics, and
  the product keeps no copy of the PDF.
- Marking suggested words as known from the "All caught up!" page stays with F40. Its backlog entry now
  says that its button has to be as easy to tap as the one added here.
