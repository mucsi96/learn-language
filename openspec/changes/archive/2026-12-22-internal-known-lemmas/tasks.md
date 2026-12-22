# Tasks

## 1. Internal known lemmas endpoint

- [x] 1.1 Add `KnownLemmaService` and `KnownLemmaController` serving
  `GET /internal/known-lemmas?groupId=...&cardType=...` as `{"lemmas": [...]}` (see design.md), and permit `/internal/**` without a token. Document the endpoint
  in the README's routing notes. Verify with `test/tests/known-lemmas.spec.ts` against the test pod's
  direct server port: a known word "gehen" and the group's vocabulary cards "das Haus" (draft) and
  "(sich) freuen" give exactly "gehen", "haus", "(sich) freuen", "sich freuen" and "freuen"; cards
  outside the groups or of another type add nothing; several groups combine; a word known and on a
  card is listed once; a missing group, a missing card type or an unknown card type answers 400; and a
  signed-in `GET /api/internal/known-lemmas` answers
  404. The existing end-to-end suite still passes.

## Workflow follow-up

- Archive the change in the same pull request, so `openspec/specs/known-lemmas` holds the requirement.
