## Why

Backlog item **F09 `card-study` (extend)** - Keyboard and remote control: the learner can study
without the mouse.

With F06 and F07 the learner studies by clicking the flashcard and the grading buttons. Learners
often study away from the desk: on a laptop with only the keyboard, or on a television with a
remote control. Reaching for the mouse for every card slows a session down and is impossible on a
television. The learner needs to turn a card over and grade it with single key presses, without
those keys getting in the way when they are typing or using other shortcuts.

## What Changes

- While a card is shown, Enter, h and l turn it over: they reveal the answer, and hide it again
  when it is already revealed.
- With the answer revealed, j grades the card Incorrect and k grades it Correct, exactly as the
  grading buttons do.
- The coloured keys of a remote control grade too, once the answer is revealed: Red is Incorrect
  and Green is Correct. The other coloured keys do nothing.
- Grading keys do nothing while the answer is hidden.
- The study keys are ignored while the learner types in a text field, when pressed together with
  Ctrl, Alt or the Command/Windows key, when a key is held down and repeats, and while a card is
  loading or a grading is being saved. Enter on a focused button or link keeps doing what that
  button or link does.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: keyboard and remote control shortcuts for revealing and grading the shown card,
  and when those shortcuts are ignored.

## Impact

- Learners can work through a whole study session with the keyboard alone.
- Learners can study on a television with its remote control.
- Typing elsewhere on the page and the browser's own shortcuts keep working as before; a held key
  never grades several cards at once.
