# Tasks

## 1. Internal known lemmas endpoint

- [x] 1.1 Add `KnownLemmaService` and `KnownLemmaController` serving `GET /internal/known-lemmas` as
  `{"lemmas": [...]}` (see design.md), and permit `/internal/**` without a token. Document the endpoint
  in the README's routing notes. Verify with `test/tests/known-lemmas.spec.ts` against the test pod's
  direct server port: a known word "gehen", a draft card "das Haus" and a card "(sich) freuen" give
  exactly "gehen", "haus", "(sich) freuen", "sich freuen" and "freuen"; a word known and on a card is
  listed once; a grammar card adds nothing; and a signed-in `GET /api/internal/known-lemmas` answers
  404. The existing end-to-end suite still passes.

## Workflow follow-up

- Archive the change in the same pull request, so `openspec/specs/known-lemmas` holds the requirement.
