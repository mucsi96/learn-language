# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Pictures** are rows of `example_images`. Cards refer to them only from their JSONB `data`:
  `examples[].images[]`, each with `id`, `isFavorite` and `model`. There is no foreign key, so nothing removes a
  picture today, neither when its card is deleted nor when it was made but never saved.
- **Audio** is in `card_audio`, whose foreign key to `cards` has `ON DELETE CASCADE`. Audio without a card therefore
  cannot exist: it goes together with its card.
- **`main.rs`** runs the migrations and then binds, so `/healthz` answers only after both. `restart("server")` in
  `test/pod.ts` waits for exactly that.
- **`cards/store.rs`** locks cards in the order of their identifiers (`lock`) and replaces a card's content
  (`replace_data`). `cards` already depends on `images`, not the other way round.

## Goals / Non-Goals

**Goals:** one clean-up of pictures at startup, all or nothing, with the rule as a pure function.

**Non-Goals:** no route, screen, setting, table, migration or dependency; no regular clean-up while the service runs;
no clean-up of `image_generation_jobs` or documents (F108).

## Decisions

### Server: `cards/retention.rs`

- **One public function**, `remove_unused_pictures(pool: &DbPool) -> Result<(), AppError>`, re-exported from `lib.rs`
  (`pub use cards::remove_unused_pictures`) for `main.rs`. Reason: the rule reads and changes the stored shape of
  cards, which `cards` owns. A module of its own would need that shape and the stores of both features.
- **The rule is a pure function**, `without_unused_pictures(readiness: Readiness, data: &Value) -> Option<Value>`: the
  card's content after the clean-up, or `None` when nothing changes. Reviewed and ready keep the entries whose
  `isFavorite` is `true`, known keeps none, in review and draft keep all. It filters `images` of every example, leaves
  an empty list where none is kept, and touches no other key. It does not look at the card's type, so every kind with
  pictures is covered. An entry without a mark is not a favourite, as in `cards/edit.rs`.
- **The clean-up is one transaction:**
  1. Read the identifier, readiness and content of every card, ordered by identifier and `FOR UPDATE`. No card at all:
     stop here.
  2. Apply the rule and store each changed card with `replace_data`, which leaves every other column alone.
  3. Collect the picture identifiers of all cards as they are now, and delete every other picture with the new
     `images::delete_all_but(conn, &[Uuid])` in `images/store.rs`.

  Reason: a card never loses its reference without the picture or the reverse. The lock keeps cards from changing
  between the steps, for example through an earlier instance of the server that is still finishing.
- **In Rust, not in SQL.** Rebuilding nested JSONB arrays in order needs raw SQL that Diesel cannot check. The cards of
  one learner fit in memory easily, and the pictures' bytes are never read.
- **One `info` line** with the number of changed cards and removed pictures, when there are any.

### Startup

- **`serve()` awaits it after `db::migrate` and before binding.** Reason: no request can see or change cards
  meanwhile, no picture can be in the making in this process, and "started" also means "cleaned up", which tests can
  rely on without waiting.
- **A failure is logged as an error and the service starts anyway.** Reason: the transaction has changed nothing, the
  next start tries again, and leftover pictures are no reason to keep the learner from studying. A card with an unknown
  readiness is such a failure, so the rule never guesses.

### Audio

No code. The foreign key already guarantees what the requirement asks for at every start: no audio without a card, and
all audio of existing cards kept. A query for orphans could never find one. The tests pin the behavior.

### Data model, API, screens, external services

Nothing changes. The change uses `cards` and `example_images` exactly as in the `db` skill's `schema.sql`.
`model_usage_logs`, which the daily limits count, has no link to pictures and is not touched. The Edit Card page
already shows an example without pictures. The AI mock already draws the picture that one scenario needs.

### Test helpers

In `test/db.ts`, `createExampleImage` makes `id` optional and returns it, because one test needs several pictures of
the same colour, and `exampleImageIds()` lists the stored pictures, for "no longer exists".

## Scenario coverage

All are `ui` tests in `test/tests/media-retention.ui.test.ts`. "The service starts" is `restart("server")` after
arranging. Scenarios that only differ in their cards share one start, since a restart is the slow part. Pictures are
checked on the Edit Card page with `pictureColor`, and what no page shows is read from the database.

| Scenario | Test |
| --- | --- |
| Pictures stay until the next start | "a known card loses all its pictures at the next start, not before" |
| A known card moved back to draft in time keeps its pictures | "a known card moved back to draft in time keeps its pictures" |
| Audio of a deleted card is removed | "removes the audio and pictures of deleted cards" |
| Cards keep all their audio | "removes a picture no card has and keeps what cards have" |
| A picture no card has is removed | "removes a picture no card has and keeps what cards have" |
| Pictures of a deleted card are removed | "removes the audio and pictures of deleted cards" |
| A picture that was never saved is removed | "removes a picture that was never saved" |
| A reviewed card keeps only its favourite | "reviewed and ready cards keep only their favourites" |
| A ready card is treated alike, in all its examples | "reviewed and ready cards keep only their favourites" |
| A ready sentence card | "reviewed and ready cards keep only their favourites" |
| A known card loses its favourites too | "a known card loses all its pictures at the next start, not before" |
| A card in review keeps every picture | "cards in review and drafts keep every picture" |
| A draft keeps every picture | "cards in review and drafts keep every picture" |
| Starting without cards | "removes nothing while there are no cards" |
| A studied card changes only in its pictures | "a studied card changes only in its pictures" |
| Removed pictures still count for the daily limit | "removed pictures still count for the daily limit" |

One table-driven unit test in `cards/retention.rs`, `keeps_the_pictures_its_readiness_needs`, covers the stored shapes
that the scenarios do not: an entry without a mark, an example without `images`, a card without `examples`, and content
that is already clean, which gives `None`.

## Risks / Trade-offs

- [Removal is for good, so a wrong rule destroys pictures] → One transaction, a pure rule with tests for each
  readiness, no deletion without cards, and none when anything is unreadable.
- [A page that was open during the start still knows removed pictures; saving it puts their references back on the card
  and they show as broken] → The proposal accepts that such pictures are lost. On ready and reviewed cards the next
  start drops the references that are not favourites, on known cards all of them.
- [The first start with very many unused pictures takes longer before the service answers, and the platform gives a
  start about 60 seconds] → Later starts only find what has piled up since. If it ever gets slow, deleting in batches is
  a local change in `images/store.rs`.
- [PostgreSQL does not give the space back to the disk at once] → Autovacuum makes it available for new media, which
  stops the growth.

## Open questions

- **When exactly does audio of a deleted card go?** The specs say at the next start and at no other time, while the
  database schema removes it together with the card. Chosen: follow the schema. A learner cannot tell the difference,
  as a deleted card's audio cannot be reached, and the scenario's outcome is the same.
- **What if the clean-up fails?** Not specified. Chosen: the service starts and tries again at the next start.
- **References to pictures that no longer exist** are not mentioned. Chosen: the clean-up does not look for them; they
  follow the same rule as any other entry.
- **Records of picture jobs** whose picture was removed stay. They are small and not media.
