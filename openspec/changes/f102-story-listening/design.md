# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Claims**: `stories/store.rs` claims a story with one `UPDATE` and a lease of 6 minutes, and only the holder of the token finishes it. So a story is already prepared once, whatever the number of tabs or sources. `content_items` belongs to a collection folder and not to a source, so sources with the same folder already share its rows.
- **Retrying**: `POST /api/stories/{id}/preparation` answers the story as it then is, also when it is prepared, and the page shows that answer. A preparation reads the primary model when it runs.
- **What is missing**: the text is only kept together with the words; a story whose lease has ended reads as `unprepared` and waits until somebody opens it; nothing tells by which rules words were picked; a story without words shows an empty list.
- **Work in the background** is a loop that `main.rs` spawns, as `delete_expired_photos`.

## Goals / Non-Goals

**Goals:** the database alone says what is still to do, so that any start of the server can go on from there. No new route and no new status.

**Non-Goals:** keeping a model's answer that arrived but was not remembered. Preparing in parallel or limiting it. Updating the page of a prepared or failed story while it stays open (see "Open questions").

## Decisions

### Data model

`content_items` as in `schema.sql`, with one new column, added to `schema.sql` in the same pull request:

| Column | Holds |
| --- | --- |
| `rules_version integer DEFAULT 1 NOT NULL` | new: the version of the rules by which the words in `preparation` were picked |
| `preparation` | `{ "transcript", "words" }` once prepared, as now. From when the text was read until then, only `{ "transcript" }` |
| `status`, `error`, `lease_token`, `lease_until` | as now |

- **The text goes into `preparation`**, not into a column of its own. Reason: a prepared story has it there already, so it has one place, and no row has to change.
- **A column for the version**, not a value in `preparation`. Reason: the default gives the stories prepared so far the version 1, which are the present rules, and the query stays typed.
- The migration `add_rules_version` is `ADD COLUMN IF NOT EXISTS`. A server without this change can run on the new table.

### Server: one claim, three ways to get it (`stories/store.rs`)

`Claim` also has the collection folder and the `transcript` if it is kept, so a preparation needs nothing but its claim. All three set `preparing`, a new token and lease, no `error`, and take the words out of `preparation` with the text staying.

| Function | Claims |
| --- | --- |
| `claim(collection, id)` | the story, when it is `unprepared` or `failed`: opened, or "Retry preparation" |
| `claim_interrupted()` | every story that is `preparing` with a lease that has ended |
| `claim_outdated(version)` | the first story, by collection folder and folder, that is `prepared` with a lower `rules_version`. One statement, with the row locked and locked ones skipped |

- `current_status` goes away: an interrupted story reads as `preparing` until it is taken up. `claim` leaves it to the loop, so there is one way to recover.
- `keep_text(claim, transcript)` stores `{ "transcript" }`, only for the token's holder.
- `finish` stores the words with the text and the present `rules_version`, or the reason of the failure. A failure leaves `preparation` as it is: the text, if it was read.
- `find` gives what was prepared only for a `prepared` story, so a kept text never reaches the page of a failed one.

### Server: preparing (`stories/preparation.rs`)

1. The primary model of Extraction, as now.
2. The text: the claim's, or else read from the storage, checked for its title and story, and kept with `keep_text` before the model is asked.
3. The question, the check of the answer, `finish`, as now.

- A kept text is without its title and was checked when it was read. So a title changed since does not matter, and the page's heading is the one last listed.
- A panic while finding words counts as a failure with the reason "Internal server error". Reason: otherwise its lease would end, and the loop would pay for the same call again and again. The words are found in a task of their own, whose `JoinError` tells a panic.

### Server: two loops

`main.rs` spawns both. Each pauses for `stories::CHECK_PAUSE`, one minute, after a round, and logs a failed round and tries again in the next.

- **`finish_interrupted`** claims what was interrupted and prepares each in a task of its own. Reason: one slow model must not delay the others past the 15 minutes. At worst a story is prepared 6 minutes of lease, 1 minute of pause and less than 6 minutes of preparing after a restart, which is less than 13.
- **`renew_outdated`** claims one outdated story, prepares it, and goes on with the next until there is none. It is a loop of its own, because it can take long.
- Both run all the time rather than once at the start. Reasons: a lease ends only later, and while an update is rolled out, the server before it may still finish a story by its own rules. It costs two small queries a minute.
- A story that failed stays failed until the learner retries, also across restarts. Only `prepared` ones are outdated.
- **Alternative**: taking up everything that is `preparing` at once at the start. Rejected, because the server before it may still be working on it during an update.

### Server: the version of the rules (`stories/question.rs`)

`RULES_VERSION: i32 = 1` stands beside the prompt. Its comment says: raise it by one with every change to which words are asked for or what is asked about them; a mere rewording does not need it. **Alternative**: a hash of the prompt. Rejected, as any rewording would then cost one call for each story.

This change leaves the prompt and the version as they are, so nothing is prepared again.

### Settings

`CHECK_PAUSE` can be shortened with `STORY_CHECK_PAUSE_MS`, as `STORY_STORAGE_TIMEOUT_MS` does for the storage. `Config` has it as `story_check_pause`; with the Key Vault it is always the constant. The lease has no setting: a short one could end while a test holds back an answer, and the story would be asked about twice.

### Client (`stories/`)

- `StoryPage`: a prepared story without words shows "No words worth learning were found in this story." in place of the whole section "Story vocabulary", below "Transcript used".
- Nothing else changes. `useStory` already asks every second while a story is being prepared, in every tab and for every source, and a retry already shows what it is answered. The level comes from the source the page belongs to.

### Test pod and helpers

- `STORY_CHECK_PAUSE_MS` is `"1000"` in `test-pod.yaml`.
- `mock_ai`: a question for the words of a story can also be held back or refused by the story's text, as others can by the text they are about. Needed for one of two stories to fail.
- `test/pod.ts`: `whileStopped(container, action)` stops a container, runs `action`, starts it again and waits until it is healthy. Needed to have stories prepared by earlier rules when the updated product starts. Tried with `podman stop` and `podman start` in a pod: the container stays stopped meanwhile.
- `test/db.ts`: `createStory` takes `rulesVersion`, by default 1; 0 stands for earlier rules. `endLease(title)` puts the end of a lease into the past, in place of waiting 6 minutes.
- `test/stories.ts`: `addCollection` takes the level; the locator of the text for a story without words.

## Scenario coverage

Tests in `test/tests/`. `reliable` is the new `story-reliability.ui.test.ts`, `preparing` is `story-preparation.ui.test.ts`, `story` is `story-page.ui.test.ts` and `collections` is `audio-collections.ui.test.ts`.

| Scenario | Test |
| --- | --- |
| Concurrent tabs prepare once and the prepared vocabulary survives a restart | reliable: "two tabs prepare a story once, and a restart keeps it" |
| Retrying in two tabs | reliable: "retrying in a second tab shows what was prepared" |
| A restart while the model is answering | reliable: "an interrupted preparation is finished without the learner" |
| Retries failed vocabulary extraction without reading the stored text again | reliable: "a retry after the model failed needs no storage" |
| The story was changed after the model failed | reliable: "a retry uses the text that was read first" |
| The text could not be read | reliable: "a text that could not be read is read again" |
| Accepts an empty result when nothing is worth learning | reliable: "a story with nothing to learn is prepared" |
| Sources sharing a collection reuse prepared content | reliable: "sources with the same folder share what was prepared" |
| A story being prepared through another source | reliable: "a story is prepared once for two sources" |
| Finds the vocabulary again in the kept text using updated exclusions | reliable: "changed rules find the words again in the kept text" |
| Words for women become the masculine words | reliable: "changed rules replace words for women" |
| Preparing again fails for one of two stories | reliable: "stories are renewed one after another, and one may fail" |
| Reading the text and the words | story: "shows the words and, when asked, the text" (exists) |
| German alphabetical order | story: "lists the words in German order" (exists) |
| Opening a prepared story again | preparing: "prepares a story only once" (exists) |
| A prepared story while the storage cannot be read | story: "needs no storage once prepared" (exists) |
| Adding a deleted source again | collections: "a source added again has its prepared stories" (exists) |
| The model fails once | preparing: "a failed story can be prepared again" (exists) |
| Trying again with another model | reliable: "a retry asks the model that is primary by then" |

How the less obvious ones are tested:

- **Two tabs** are two pages of one browser context. The answer is held back until both show "Preparing your story".
- **A restart while the model is answering**: the answer is held back until the mock has the question. The learner leaves the app, the storage refuses, the server is restarted and still remembers the story as `preparing`, and then `endLease` stands for the time that passes. The database says when the story is prepared, before its page is opened.
- **Nothing read from the storage** is checked with the requests the storage mock recorded.
- **Changed rules**: the first test arranges the story while the server is stopped, so it proves the start. The other two arrange theirs while it runs, as the loop finds them just the same and a restart costs seconds.
- **Not before the first one is answered**: the first answer is held back for a little longer than the pause between two rounds.
- **The rules in the request**: the list of what to leave out is shared with "asks for the words worth learning" in `preparing`.

Changed tests in `preparing`: "an interrupted preparation starts again" is deleted, as the new test of a restart takes its place, and "a noun needs an article" expects the kept text without words.

Tests that restart the server take longer than 5 seconds. They are the three whose scenario has the product start: the interruption, the two tabs and the first one of changed rules.

## Risks / Trade-offs

- [A preparation interrupted after the model answered is paid for twice] → Only a stop in that moment does it; the specs allow one more call after an interruption.
- [After a change of the rules while the provider is down or no primary model is set, every prepared story ends as failed and has to be retried by hand] → As specified. Nothing is paid for and every text is kept.
- [Somebody changes the prompt and forgets the version] → The comment stands beside it. The stories prepared before then keep their words until the next version.
- [A renewal that was interrupted is finished beside the next one] → Two calls at once, only after a restart during a renewal.
- [Two servers during an update] → Claims are made in the database, and a server never renews stories of a higher version.

## Migration Plan

The migration only adds a column with a default and runs at the start, as all do. The version before ignores the column, but it cannot show a story that has a kept text and no words: going back to it needs `UPDATE content_items SET preparation = NULL WHERE status <> 'prepared'`, after which those texts are read again. While an update is rolled out, the page of such a story may show "Content could not be retrieved." for a moment. No setting and no secret is needed in production.

## Open questions

What the specs leave open, with the simplest choice made for it:

- **A page that already shows a failed or a prepared story while it is prepared again elsewhere.** Chosen: it does not change by itself. The specs have "Retry preparation" show the result there, and a reload does as well. Pages that show the story being prepared follow it.
- **A page that is open while the product restarts.** Chosen: as for any story that cannot be loaded, it shows "Content could not be retrieved." with "Retry", which then shows the story being prepared.
- **The stories without a primary model when the rules changed.** Chosen: they fail with the usual reason, as any preparation does.
- **The order in which stories are prepared again.** Chosen: by collection folder and then by story folder.
- **An interruption before the text was read.** Chosen: it is read when the preparation is taken up, and preparing fails with the storage's reason if it refuses then.
- **Words of a story while it is prepared again, and after that failed.** Chosen: they are removed when it begins, as the specs show none of them in either case.
