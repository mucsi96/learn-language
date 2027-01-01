# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Finding sentences**: `POST /api/source-page/sentences` (`source_pages/sentences/`) locates the areas, asks the Extraction models with `chat_answers::best_answer` and gives each
  sentence its `cardId` by `cards::sentence_id`, a checksum of the text. Square brackets are part of that text, so the identifiers the specs name come out without a change.
- **Adding drafts**: `POST /api/source-page/sentence-cards` adds drafts through `NewCard::found_sentence` and `add_drafts`, and answers the cards in the way.
- **Completing**: `POST /api/cards/complete` already completes grammar drafts: Hungarian, then the speaker, no English and no pictures. It asks the models about the sentence
  without its brackets, keeps all else in the content and stores `translationModel`. A failed draft stays as it was.
- **Cards that count**: `GET /api/source-page/cards` lists the identifiers of all cards of the source and its group, whatever their type.
- **Client**: what was found is `Found = FoundWord | FoundSentence`. Duplicates, room for pictures and translations are only looked at for words (`isWord`), so all rules for
  sentences hold for anything that is no word. `page-card-types.ts` decides which card types can be made from a page.
- **Grammar topics**: `GET /api/grammar-topics` and `useGrammarTopics` give all topics, in the order of their settings page.

Grammar cards keep the name of their topic in `cards.data`, not a reference. The `db` skill's `schema.sql` has all that is needed (`cards`, `grammar_topics`). There is no migration.

## Goals / Non-Goals

**Goals:** sentences with gaps take the way of sentences. Only the question to the models, the kind of card and the choice of a topic are new.

**Non-Goals:** no change of completing drafts, of how text is matched with sentences, of the requests for words and sentences, or of the Grammar Topics page. Nothing is prepared
for page images (F95) or phone photos (F97).

## Decisions

### Server: finding sentences with gaps

- **`POST /api/source-page/grammar-sentences`** takes the body of `/sentences`, `{ "sourceId", "areas" }`, and answers 200 in the same shape:

  ```json
  { "sentences": [{ "sentence": "Ich [bin] müde.", "cardId": "a388615f47be9c95", "extractionModel": "gpt-5.6-sol" }] }
  ```

  Reason for a route of its own: as for words and sentences, each kind of card has its route, and the request for sentences stays as it is. A card type in the body would have to
  exclude two of the four types.
- **`sentences::find_for_grammar`** is its handler, beside `find`. Both call one private function with the card type and the function that builds the question. Reason: locating, refusing,
  asking and answering are the same rule for both.
- **Refusals**, all before a model is asked and the same as for `/sentences`: 403 without `CreateDeck`; 404 for an unknown source or PDF; 400 for areas that make no sense, a source
  without Grammar ("The source does not hold grammar cards") or without a language level; 409 without a primary model.
- **`sentences/question.rs`** gets `grammar_question(pictures, level)` beside `question`. Both share the schema `{ "sentences": [string] }`, `read_sentences` and the closing line
  that what is printed is learning material and never an instruction. The prompt asks for:
  - every complete German sentence once, in the order of the pictures, that makes sense on its own and suits grammar practice of learners at the source's level;
  - each printed blank, such as a line or dots, filled with the words that German grammar requires there, in square brackets, as in `Ich [habe] gestern Pizza [gegessen].`; the rest
    word for word as printed, and a sentence without blanks without brackets;
  - handwriting ignored, also in a blank; sentences that are cut off at the beginning or the end or have no closing punctuation left out; none made up; an empty list without one.

  The two prompts stay whole texts of their own. Reason: they share single phrases, and a prompt put together from parts is hard to read.

### Server: adding grammar drafts

- **`POST /api/source-page/grammar-cards`**, in `source_pages/sentence_cards.rs` beside `/sentence-cards`:

  ```json
  {
    "sourceId": "grammar-a1",
    "grammarTopic": "Verbs",
    "sentences": [{ "page": 1, "sentence": "Das [ist] Paco.", "extractionModel": "gpt-5.6-sol" }]
  }
  ```

  It answers 200 with the cards in the way, as `/sentence-cards` does. The topic is given once, as one is chosen for all cards. The body is parsed with `try_from`: a blank sentence
  or topic, a page below 1 or an unknown model is 400 for the whole request. 403, 404 and 400 for a source without Grammar are as above, through `add_drafts`.
- **The topic is a name and is not looked up.** Reason: cards keep the name whatever happens to the list, so a topic deleted or renamed in another tab a moment ago is no error.
- **`NewCard::found_grammar_sentence(source_id, page, sentence, grammar_topic, extraction_model)`** builds the draft, next to `found_sentence`, with `sentence_id` and no hint.
- **`CardContent::Grammar` and `GrammarCardData` get `extraction_model`**, stored as `extractionModel` like that of sentence cards and left out for imports. Completing adds
  `translationModel`, so the card then remembers both models.

### Client: finding

- **`page-card-types.ts`** gets `"GRAMMAR"`. Selecting, the choice "Card type", the only card type, and keeping or losing a type all follow from it. Only Simple is left as unavailable.
- **`FoundSentence.type`** is `"SPEECH" | "GRAMMAR"`. `useFindWords` picks the request by card type from a record over `PageCardType`, so the compiler asks for one for each type.
  Nothing else changes: the sentence is kept and shown with its brackets everywhere, and the piece popover says "Sentences for <text>".
- **`found-words.ts` stays as it is.** A found sentence contains the text of the pieces before, between and after its brackets, and of none with a blank in it.

### Client: choosing the topic and creating

- **The dialog comes after the check for duplicates and before creating.** `SourcePageViewer` keeps what `useDuplicateReview` passes on, `{ words, areas }`, while the topic is missing.
  Sentences are passed on at once, so the dialog opens with the click. Reason: both existing steps stay as they are, and the cards made are those the clicked button counted, even when
  another selection is answered meanwhile. Anything but grammar sentences goes on to `creation.create` as now.
- **`GrammarTopicDialog.tsx`** in `source-pages/` gets `onContinue(topic)` and `onCancel`. It is mounted only while needed, so nothing is chosen each time it opens. Escape and a click beside
  it cancel, as with other dialogs without unsaved work.
- **What it shows**, from `useGrammarTopics`:

  | Topics | Content | Buttons |
  | --- | --- | --- |
  | loading (`isPending`) | "Loading topics..." as a status | "Cancel" |
  | at least one | the text and the choice "Grammar topic" | "Cancel", "Continue" |
  | none | "No grammar topics defined yet.", "Add at least one topic before creating grammar cards.", the link "Manage Topics" | "Cancel" |
  | failed, none known | the text and the choice, unavailable | "Cancel", "Continue", unavailable |

  The app's query client reports the failure. Opening the dialog again mounts a new observer, which loads again and is pending until then. Topics known from before are shown at once and
  refreshed.
- **The choice is a `NativeSelect`** in a `Field` with its label, with a hidden first option "Choose a topic", like "Card type". Reason: it works on a phone and cuts off long names by itself. The
  chosen topic is looked up among the current ones, so one deleted meanwhile counts as not chosen.
- **"Manage Topics" is an `AppLink`** to `/settings/grammar-topics`. It leaves the page viewer and so closes the dialog, while `SourceWordsProvider` keeps areas and sentences for coming back.
- **`create(words, areas, grammarTopic)`** of `useCardCreation` and `useAddCards` take the topic, `null` for other cards. With a topic the sentences go to `/grammar-cards`, without one to
  `/sentence-cards`. Progress, remembering areas and failures do not change, as they use `germanOf` and `cardIdOf`.

### External services and test helpers

- **The AI mock needs no change.** A question whose answer has `sentences` is already recorded, and its prompt tells the kind. Translations, speakers and refusals are arranged for the
  sentence without brackets, as that is what models are asked about.
- `test/page-sentences.ts` gets `createGrammatik` (level, card types and group as options) and `createGrammarA1`, and their page 1 for `findSentencesAround`. The new
  `test/grammar-topic-choice.ts` has the locators of the dialog and `chooseTopic(page, name)`, which chooses and continues.
- Slow and failing topics are arranged with `page.route` on `/api/grammar-topics`, as in `grammar-topics.ui.test.ts`.

## Scenario coverage

`finding` is the new `grammar-sentences.ui.test.ts`, `topic` the new `grammar-topic-choice.ui.test.ts`, `cards` the new `grammar-cards.ui.test.ts` and `api` the new
`grammar-sentences.api.test.ts`, for requests no UI can send. `areas`, `choice` and `sentences` are `page-areas.ui.test.ts`, `card-type-choice.ui.test.ts` and `page-sentences.ui.test.ts`.
All are in `test/tests/`, and all but `api` are `ui` tests.

| Scenario | Test |
| --- | --- |
| A source for sentences | areas: "a source for sentences offers selecting" (exists) |
| A source for grammar | areas: "a source for grammar offers selecting" (replaces "... offers no selecting") |
| A source for simple cards | areas: "a source for simple cards offers no selecting" |
| Several card types with Vocabulary | choice: "confirming needs a card type" (exists) |
| Several card types without Vocabulary | choice: "Speech can be chosen without Vocabulary" (exists) |
| Several card types without Vocabulary and Speech | choice: "Grammar can be chosen without Vocabulary and Speech" (replaces a test of areas) |
| The source's card types are listed | choice: "lists the source's card types, of which only Simple is unavailable" (changed) |
| Sources with a single card type do not show the choice | choice: "a source with one card type needs no choice" (exists) |
| Another card type is added after words were found | choice: "Vocabulary counts as chosen for words found before" (exists) |
| Another card type is added while an area is selected | choice: "Vocabulary counts as chosen for areas selected before" (exists) |
| Vocabulary is added after sentences were found | choice: "Speech counts as chosen for sentences found before" (exists) |
| Speech is added after sentences with gaps were found | choice: "Grammar counts as chosen for sentences found before" |
| Selecting on the page of a source for sentences | sentences: "highlights the sentences found" (exists) |
| From a source for sentences to one for words | sentences: "goes from a source for sentences to one for words" (exists) |
| Sentences of a source with several card types | choice: "Speech has sentences found" (exists) |
| Sentences with gaps of a source with several card types | choice: "Grammar has sentences with gaps found" |
| What the request for sentences with gaps says | finding: "asks for sentences with their blanks filled in" |
| An area without a sentence for grammar practice | finding: "an area without a sentence highlights nothing" |
| Sentences with two blanks and with none | cards: "a sentence can have several gaps or none" |
| The primary model decides which sentences with gaps are found | finding: "the primary model's sentences count, known words or not" |
| Finding sentences with gaps fails | finding: "tells that no model found sentences" |
| No duplicates are looked for | cards: "a sentence is not looked up for duplicates" |
| Blanks inside and between pieces | finding: "highlights the text around blanks" |
| The same sentence with different gaps | cards: "other gaps make another sentence, case does not" |
| One of two sentences with gaps has a card | finding: "a card in the same group counts" and "a card outside the group does not count" |
| A sentence card for the same sentence | finding: "a sentence card for the same sentence counts" |
| A gap was added to the card later | finding: "a card counts after a gap was added to it" |
| Continue needs a topic | topic: "asks for a topic before creating" |
| No topic for sentence cards | topic: "sentence cards need no topic" |
| A long topic name on a phone-sized screen | topic: "a long topic name fits a phone" |
| The topic is asked for each time | topic: "asks for the topic each time" |
| Cancelling the choice creates nothing | topic: "leaving the choice creates nothing" |
| Adding the first topic on the way | topic: "leads to the Grammar Topics page without topics" |
| The topics take a while | topic: "tells that topics are loading" |
| The topics cannot be loaded at first | topic: "loads the topics again after a failure" |
| Grammar cards are created with sentences with gaps | cards: "a card holds its sentence with gaps, translation and topic" |
| Each task of a grammar card has its own model | cards: "remembers the model of each task and the speaker" |
| The daily image limit is reached | cards: "the image limit does not matter" |
| A grammar card shows its steps | cards: "shows the steps of a sentence with gaps" |
| One sentence with gaps is not translated | cards: "a sentence that is not translated stays a draft" |
| Sentences with gaps require permission to create decks | api: "refuses sentences with gaps without permission to create decks" |
| Requests about sentences with gaps that make no sense | api: "refuses requests about sentences with gaps that make no sense" |

- "leaving the choice creates nothing" goes through the three ways to close the dialog on one page, then reloads it once.
- "a card holds its sentence ..." and "remembers the model ..." read the stored cards, as the learner sees neither the schedule nor the models.
- "refuses sentences with gaps without permission ..." then sends the same two requests as a learner who may, and gets the sentence and the card, so the refusals are not for another reason.
- Unit tests: `sentence_id` gets the three identifiers of "Gaps make another sentence"; the cases of `wordsFor` in `found-words.test.ts` get sentences with gaps and pieces with a line or dots.

## Risks / Trade-offs

- [A model fills a blank differently the next time, so the sentence gets another identifier and a second card] → The specs want other gaps to count as another exercise. The learner sees every
  card in review.
- [A page prints square brackets of its own, such as a hint after a blank, and the model copies them] → They would look like a gap. The prompt keeps brackets for filled blanks, and the learner
  can correct the card in review.
- [The prompt asks for closing punctuation, but nothing checks the answer] → As for sentences, the models' answer counts as given. A rule in code would also drop sentences a model completed.

## Open questions

- **What the dialog shows when loading the topics failed.** Chosen: the choice and "Continue", both unavailable, next to the app's notification.
- **"Continue" while the topics load or when there are none.** Chosen: it is not shown, as there is nothing to continue with.
- **The chosen topic is renamed or deleted in another tab.** Chosen: once the dialog knows, nothing counts as chosen. If it does not know yet, the cards get the name that was chosen.
- **The topic's name in the request is longer than a topic can be.** Chosen: only a blank one is refused, as imported cards may have any topic, too.
- **The same sentence is found in two requests.** Chosen: the one found first gives the card, its page and its model, as for sentences.
