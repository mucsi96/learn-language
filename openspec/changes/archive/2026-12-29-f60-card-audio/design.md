# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Which texts need audio** is decided on the server, in `server/src/cards/audio/texts.rs`: `needed(data)`
  reads a vocabulary card, `missing` compares with the audio the card has. `store.rs` uses both, in
  `candidates` for the list of cards and in `complete` for saving. Both queries take vocabulary cards only.
- **The browser runs the work** in `client/src/cards/audio-making.ts`: it takes the cards in the order of the
  list, picks the voice with `voiceFor` (always the first usable one), has each text read and saves the card.
- **A voice reads** through `POST /api/voices/{id}/speech`, for every offered model and both providers. A voice
  whose model is not offered fails there with "Audio generation failed" before any provider is asked.
- **Sentence and grammar cards** keep their sentences in `cards.data` under `examples`, as vocabulary cards do.
  Of several, the first one decides, as in `cards/health.rs`.
- **Gaps** are found by `blank_gaps` in `server/src/cards/gaps.rs`.

## Goals / Non-Goals

**Goals:** each rule stays in one place: the texts and names of a card on the server, the turns of the voices
where the cards are worked off.

**Non-Goals:** no new route, table, column, component or dependency.

## Decisions

### Server: texts and names by kind of card

- **`texts::needed(card_type, data)`** matches on `CardType` and stays the only place that knows the rule:
  - vocabulary: as before;
  - sentence (`Speech`): `examples[0].de` in German and `examples[0].translation.hu` in Hungarian;
  - grammar: `examples[0].de` in German without the brackets of its gaps;
  - simple: none.

  Sentences have no context. Leaving out blank and repeated texts applies to all kinds. Reason: counting and
  saving both call it, so they cannot disagree.
- **`gaps::without_gaps(sentence) -> String`** is new: the sentence with the words of every gap in place. It and
  `blank_gaps` share one private function that splits a sentence into its texts and gaps. Reason: what counts as
  a gap is one rule; empty and unmatched brackets stay as written in both. Removing every bracket, as the
  questions about drafts do, is rejected, as it would also remove brackets that mark no gap.
- **`texts::name(card_type, data) -> Option<&str>`** gives the German word or the first German sentence as
  stored, with its brackets. The list falls back to the identifier.
- **`store.rs`**: both queries take the kinds of cards in a constant next to `NEEDING_AUDIO`, and also read the
  type for `needed`. A simple card stays refused on saving, as it would become ready without any audio. An
  unknown stored type is an internal error, as in the other lists.
- Nothing else in `complete` changes. Audio that reads the brackets matches no needed text, so it is replaced
  and deleted by the rules that exist.

### API

No route or status code is added. In the answer of `GET /api/cards/missing-audio` the field `word` becomes
`name`, as it now also holds a sentence:

```json
[{
  "id": "hund-laeuft", "sourceId": "grammar-a1", "name": "Der Hund [läuft] schnell.",
  "languages": ["de"],
  "missing": [{ "text": "Der Hund läuft schnell.", "language": "de", "context": null }]
}]
```

`languages` already tells which languages need a voice, so grammar cards alone need no Hungarian one.

### Data model

The tables `cards`, `card_audio` and `voice_configurations` of the `db` skill's `schema.sql` are used as they
are. No migration.

### Client: voices take turns

- **`voicesFor(voices, language): Voice[]`** in `client/src/voices/api.ts` replaces `voiceFor`: all voices for
  the language that are enabled and have a gender, in the order of the Voices page. A language without a voice
  is one for which it is empty.
- **The card at position `turn` of the list is read by `usable[turn % usable.length]`** in each language.
  Reasons: the position alone gives every rule of "Voices take turns": one voice per language within a card, a
  turn also for a card that needs no audio in the language, two turns for a voice with two models (it is two
  entries), and the first voice again with each click. No state is kept.
  - *A counter that advances with each text or card read*: rejected, as three texts are read at once and the
    result would depend on their timing.
  - *The server chooses the voice*: rejected, as it sees one text at a time and not the card's position.
- A voice that cannot read fails its cards; nothing tries another voice. This is how failures work already.
- `CardMissingAudio`, `CardProgress` and `AudioDialog.tsx` use `name` in place of `word`. The dialog is
  otherwise unchanged.

### Test pod and test helpers

- **`mock-ai` refuses to read by text or by voice**, as holding back already works, so `refuseSpeech` in
  `test/ai.ts` takes both. Reason: "Gemini refuses to read" is about the voice, and the same text is read by an
  ElevenLabs voice in the same test.
- `createSentenceCard` in `test/cards.ts` gets an optional `german`, for a card without a German sentence.
- `card-audio.ui.test.ts` gets helpers for the sources "Speech A1" and "Grammar A1".
- Which voice was asked is read from `cardAudio`, which remembers voice and model.

## Scenario coverage

`audio` is `test/tests/card-audio.ui.test.ts`. All tests are `ui` tests, as every scenario starts on a page; what
no page shows is read with `getCard`, `cardAudio` and `rememberedUsage`.

New scenarios:

| Scenario | Test in `audio` |
| --- | --- |
| A sentence card gets audio | "a sentence card gets audio" |
| A sentence card without a Hungarian translation | "a sentence card without a Hungarian translation needs only German audio" |
| Only the first of several sentences | "reads only the first of several sentences" |
| The brackets of a gap are not read | "does not read the brackets of a gap" |
| Several gaps without a Hungarian voice | "reads a grammar card with several gaps without a Hungarian voice" |
| Changing only the gaps needs no new audio | "changing only the gaps needs no new audio" |
| Audio that reads the brackets does not count | "replaces audio that reads the brackets" |
| Voices take turns from card to card | "voices take turns from card to card" |
| Turns across kinds of cards | "voices take turns across kinds of cards" |
| One voice with two models | "a voice with two models takes two turns" |
| Every click starts with the first voice | "every click starts with the first voice" |
| Names of the marks | "names the marks of all kinds of cards" |
| Each ElevenLabs model | "makes audio with <model>", one test per model |
| Gemini voices | "makes audio with Gemini voices" |
| One provider refuses | "one provider refuses and the other still reads" |
| A voice whose model is not offered | "a voice whose model is not offered fails its card" |
| All kinds of cards are counted together | "counts all kinds of cards together" |
| One voice per language within a card | "one voice reads all texts of a language within a card" |
| Audio by another voice is kept | "keeps audio by another voice" |
| Steps of a grammar card | "names the steps of a grammar card" |

Scenarios of the modified requirements that exist already:

| Scenario | Test in `audio` |
| --- | --- |
| The button appears when cards miss audio | "offers to generate audio when cards miss it" |
| No button when all cards have audio | "offers nothing when all cards have audio" |
| Only cards that miss audio are counted | "counts only cards that miss audio" |
| Reviewed and ready cards of all sources are counted | "counts reviewed and ready cards of all sources" |
| Drafts are left out | "leaves out drafts" |
| Known cards are left out | "leaves out known cards" |
| Cards waiting in review are left out | "leaves out cards waiting in review" |
| Disabled voices and voices without a gender are passed over | "passes over disabled voices and voices without a gender", changed to the scenario's three cards |
| The dialog opens | "opens the progress dialog" |
| Every card shows its own progress | "shows the progress of every card" |
| Steps of a card | "names the steps of a card" |
| A long text is cut | "cuts a long text in the hint" |
| One card fails and is tried again | "a card that failed can be tried again" |
| A failed card keeps the audio it had | "a failed card keeps the audio it had" |
| Cards that fail outside the voices | "tells why cards could not be saved" |

Unit tests (`cargo test`) cover the edges: in `texts.rs` the texts and names of each kind, also blank, missing and
several sentences and a sentence that is the same in both languages; in `gaps.rs` `without_gaps` for several,
adjacent, empty, unmatched and nested brackets. The tests of `blank_gaps` stay unchanged.

`test/tests/card-audio.api.test.ts` only follows the renamed field.

## Risks / Trade-offs

- [The number on the button can grow at once, as ready sentence and grammar cards without audio are counted] →
  intended by the proposal. The learner decides when to click.
- [A voice that cannot read fails every card of its turn, and as each click starts with the first voice, the same
  card can fail again] → required by the specs. The hint of the mark tells the reason, and disabling the voice on
  the Voices page takes it out of the turns.
- [The visible hint is cut after four lines, so a very long sentence can hide the step] → accepted: that takes
  about 200 characters, the mark's look still tells the state, and assistive technology gets the whole hint.

## Open questions

- **The first sentence is blank, but a later one is not**: the first still counts, so the card needs no German
  audio and is named by its identifier. The same rule decides which cards are incomplete.
- **A sentence that is the same in German and Hungarian**: read once in each language, as for vocabulary cards.
- **A gap that holds only spaces**: its brackets are removed like those of any gap. A sentence with nothing else
  is blank and needs no audio.
- **A voice deleted or disabled during the work**: the turns are set at the start. A disabled voice goes on; a
  deleted one fails its remaining cards.
- **ElevenLabs cannot be reached, but all voices are Gemini voices**: the voices cannot be loaded, so no audio is
  made, as "Voices that cannot be loaded" says.
