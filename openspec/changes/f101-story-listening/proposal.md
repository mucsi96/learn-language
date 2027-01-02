# Proposal

## Why

Backlog item **F101 `story-listening` (new)** - Audio story collections: an audio collection source lists the stories
stored in its folder. Listening to short stories is a good way to meet German in context, but a story is only enjoyable
when its words are known. The learner already keeps recorded stories with their texts in a storage folder. The app should
list them and find out which words of a story are worth learning, as the basis for learning them before listening.

## What Changes

- A new source type, "Audio Collection", for vocabulary cards only. It names a collection folder in the learner's story
  storage, which stays the same for good. Its actions menu offers "Stories" instead of "Pages".
- The "Stories" page lists the stories of the folder in numbered order, with a search. It reads the folder on every visit
  and with "Refresh catalogue", so that uploaded, renamed and removed stories show up by themselves. An incomplete story
  or a storage that cannot be read is reported instead of showing an outdated or partial list.
- Opening a story prepares it: its text is read and the primary model of Extraction picks the vocabulary worth learning.
  The page then shows the text and the words with their sentences. What was prepared is kept.
- "New card introduction" is confirmed for every source type, now that the last one exists.
- The source switcher on the page viewer and the JSON page opens the "Stories" page of such a source.

Deliberate decisions:

- The stories are numbered folders with a recording and a text, uploaded outside the app. The app only reads them.
- The list shows number, title, level and status. It shows no duration, because the folder does not tell it.
- One incomplete story makes the whole list fail, naming that story, so that a mistake in the upload is noticed.
- Once prepared, a story keeps the text it was prepared from, even if the stored text changes. Published stories are not
  expected to change.
- Until F103 the story page lists all words found, whether the learner knows them or not.
- Preparing under difficult conditions (several tabs, restarts, retrying without reading the text again, stories with
  nothing to learn, sharing between sources) follows in F102, listening itself and its entry on the home page in F105.

## Capabilities

### New Capabilities

- `story-listening`: audio collection sources and their collection folder, the "Stories" page, what a story in the
  folder is, and preparing a story's vocabulary.

### Modified Capabilities

- `source-management`: "Audio Collection" is offered as a source type, with Vocabulary as its only card type; the actions
  menu of such a source offers "Stories"; "New card introduction" is covered for every source type.
- `source-pages`: choosing an audio collection in the switcher opens its "Stories" page.
- `json-card-import`: the same from the JSON page.

## Impact

- Learners can browse their recorded stories in the app and see the vocabulary of each.
- Listing stories asks no AI model and costs nothing. Preparing a story costs one call to the primary Extraction model.
- The product needs permission to read the story storage. It never changes anything there.
- No cards and no known words are added or changed. Existing sources do not change.
