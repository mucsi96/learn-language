# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **The choice.** `sources.typing_practice` is stored and edited on the Sources page. Nothing reads it while studying.
- **The card shown.** `useNextCard` reads `GET /api/study/sessions/{id}/next-card`. After a grading or a skip its query is
  reset, so the loading placeholder shows in between and `StudyTurn` is mounted afresh, also for the same card.
  Within one showing, `Flashcard` and `SimpleFaces` stay mounted while the answer is revealed and hidden.
- **An earlier visit.** The query keeps its last card for a while after the study page is left. On return that card is
  shown until the fresh one arrives.
- **The keys.** `useStudyKeys` listens on the window. It leaves presses in text fields, held keys, composed text and
  shortcuts alone, and prevents the default action of the keys it uses.
- **The click.** The whole `Flashcard` section turns the card when clicked.
- **Code blocks.** `.markdown pre` in `index.css` is `font-mono text-sm leading-normal`.
- **Answer Check.** `chat_model_settings::primary_model(conn, ChatTask::AnswerCheck)` gives the enabled primary model
  that is still offered. `GET /api/chat-model-settings` needs the role that may create decks; studying does not.

## Goals / Non-Goals

**Goals:** everything about typing in one component inside the simple card's faces; the study page's turn, grading and
keys stay as they are.

**Non-Goals:** no request with the typed answer, no comparison with the back text, nothing prepared for the verdict of F69.

## Decisions

### Data model

- **No migration.** `sources.typing_practice` and `chat_model_settings` exist as `schema.sql` defines them, and typed
  answers are not remembered.

### API

`GET /api/study/sessions/{id}/next-card` keeps its role and status codes. Cards of type `SIMPLE` get two fields:

| Field | Meaning |
| --- | --- |
| `typingPractice: boolean` | the card's source has typing practice turned on |
| `answerCheckAvailable: boolean` | the task Answer Check has a primary model |

- **They come with the card.** Reasons: the choice is read afresh for every card shown, the field never appears later than
  its card, and a learner who may only read decks can use it. `useSource` and `useChatModels` were the alternative; the
  first may answer from its cache, and the second is refused for that learner.
- **Two plain booleans on the simple card only.** Reason: they are independent facts, and no other card type has the field.

### Server: `server/src/study/`

- `store::due_card` also selects `sources::typing_practice`, joined through the session's source, into
  `DueCard.typing_practice`. Reason: it is read in the same snapshot as the card.
- The handler `next_card` asks `chat_model_settings::primary_model` when the card is simple, and passes the answer on when it
  builds `StudyCard::Simple`. Reason: the study queries stay free of model settings, as in the other features.

### Client: `client/src/study/`

- **`TypedAnswer.tsx`** is new:
  `TypedAnswer({ revealed, checkAvailable, onReveal })`. `SimpleFaces` renders it between the front and the back when
  `card.typingPractice` is true; `Flashcard` hands its `onToggle` down as `onReveal`. While hidden it shows the field, once
  revealed the typed text.
  - **It holds the typed text in its own state.** Reason: it lives exactly as long as the card stays shown, so the text
    survives hiding the answer and is empty for every next card, without any code for it.
- **The field** is a small component in the same file, mounted whenever the answer is hidden: a visible `Label` "Your
  answer" and the shadcn `Input`, with `autoComplete`, `autoCorrect` and `autoCapitalize` off and `spellCheck={false}`.
  Reason: the browser suggests nothing, and commands are left as typed.
  - **Focus**: an effect on mount calls `focus({ preventScroll: true })` and puts the cursor behind the text. Reason:
    `autoFocus` would scroll a long card to its end.
  - **Enter** is handled by the field's own `onKeyDown`, which prevents the default and calls `onReveal`. It ignores
    held keys, composed text and Ctrl, Alt or Command with the check that `studyKeyAction` makes first, which moves into an
    exported function `isPlainPress` in `studyKeys.ts`. Reason: `useStudyKeys` needs no exception, as it leaves text fields
    alone; the removed field gives the focus back to the page, where the study keys work at once.
  - **A key held since before the field appeared types nothing.** Until the first press that is no repeat, the field
    prevents repeated ones. Reason: holding k to grade, or h to hide, would otherwise fill the field that has just got the
    focus.
  - **Clicks** on the label and the input stop there. Reason: the label gives the focus to the field, so it belongs to it.
- **The typed answer after the reveal** is a `role="group"` named by its visible label "Your answer", as in
  `GrammarFaces`, with the text in one paragraph of `whitespace-pre-wrap wrap-anywhere`. It is plain text, so nothing is formatted.
  It is not rendered when `text.trim()` is empty.
- **Typography**: one constant in `TypedAnswer.tsx`, `font-mono text-sm leading-normal font-normal`, for the input and the
  paragraph. Reason: these are the classes of `.markdown pre`, and a test compares the computed styles.
- **The notice** is a `role="alert"` paragraph inside that group, in `text-muted-foreground`, rendered when
  `checkAvailable` is false. Reason: an alert is announced when it is added to the page, and inside the group it comes
  with the typed answer and never without it.
- **`useNextCard` gets `gcTime: 0`**, as other queries that must not show an earlier visit. Reason: after changing typing
  practice or the primary model on another page, the outdated card would otherwise be shown first.

### External services

- None is called, so the test pod's mocks stay as they are.

## Scenario coverage

All tests are `ui` tests. `typing` is the new `test/tests/typing-practice.ui.test.ts`, `study` is
`test/tests/card-study.ui.test.ts`.

| Scenario | File | Test title |
| --- | --- | --- |
| Study mode lets the user type the answer before revealing | typing | "types the answer before revealing it" |
| Only simple cards have the field | typing | "only simple cards have the answer field" |
| Turning typing practice off during a session | typing | "turning typing practice off applies to a started session" |
| The field is focused for each card | typing | "the answer field has the focus for each card" |
| A long front starts at its top | typing | "a long front with an answer field starts at its top" |
| Letters that are study keys are typed | typing | "study keys are typed into the answer field" |
| Answering and grading with the keyboard alone | typing | "answers and grades with the keyboard alone" |
| Holding Enter in the field reveals only once | typing | "holding Enter in the answer field reveals only once" |
| Clicking the card reveals and keeps the typed answer | typing | "clicking the card reveals it and keeps the typed answer" |
| Revealing without an answer | typing | "spaces alone are no answer" |
| The typed answer is shown exactly as typed | typing | "shows the answer exactly as typed" |
| A long typed answer wraps on a phone | typing | "a long typed answer wraps on a phone" |
| Typed text matches a code block before and after the reveal | typing | "typed text looks like a code block" |
| Correcting the answer after hiding it again | typing | "corrects the answer after hiding it again" |
| The same card shown again starts empty | typing | "the same card shown again starts with an empty field" |
| Answer checking is unavailable | typing | "tells that the answer could not be checked" |
| No notice with a primary model | typing | "shows no notice with a primary model" |
| A card without category and topic shows only its front | study | "a card without category and topic shows only its front" (exists) |
| Keys with Ctrl, Alt or Command do nothing | study | "study keys with Ctrl, Alt or Command do nothing" (exists) |
| Typing in a text field does not turn or grade the card | study | "typing in a text field does not turn or grade the card" (exists) |

- "a held study key types nothing into the next answer field" in `typing` has no scenario of its own. It covers that a held key
  acts once and that every card starts with an empty field.
- The field is found as `textbox` and the shown answer as `group`, both named "Your answer". "Nothing labelled" checks
  that neither is there.
- "answers and grades with the keyboard alone" sets the browser's clock, as "a key reveal counts for the time to reveal" does.
- Typography is compared through the computed `fontFamily`, `fontStyle`, `fontWeight`, `fontSize`, `lineHeight` and
  `letterSpacing`.
- There are no `api` tests, because everything is visible in the app, and no unit tests, because there is no complex logic.

## Risks / Trade-offs

- [The menu "Card actions" returns the focus when it closes and could take it from the next card's field after "Skip
  Card"] → "the same card shown again starts with an empty field" checks the focus after skipping. If the menu interferes,
  its popup's `finalFocus` is the place to correct it.
- [Phones may zoom in on a field whose text is smaller than 16 pixels] → accepted, as the specs ask for the size of code
  blocks.
- [Selecting text with the mouse and letting go outside the field counts as a click on the card and reveals it] → accepted;
  the typed text is kept, and hiding the answer brings it back.

## Open questions

- **Clicking the label "Your answer"**: gives the focus to the field and does not reveal the answer.
- **Where the cursor is when the field shows an earlier text**: behind it, ready to go on typing.
- **Shift and Enter in the field**: reveals like Enter, as Shift does not change the other study keys either.
- **The primary model changes while a card is shown**: the notice follows what was known when the card was fetched; the
  next card knows the change.
