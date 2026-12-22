# Tasks

## 1. Internal word sources endpoint

- [x] 1.1 Rename `KnownLemmaController` to `InternalController` and add
  `GET /internal/word-sources` answering `{"sourceGroups": [{"id", "name"}], "cardTypes": [...]}`
  (see design.md). Document the endpoint in the README's routing notes. Verify with
  `test/tests/word-sources.spec.ts` against the test pod's direct server port: groups "Swiss German"
  (`swiss`) and "German" (`german`) come back as German then Swiss German with the card types
  `VOCABULARY`, `SPEECH`, `GRAMMAR` and `SIMPLE`, and a signed-in `GET /api/internal/word-sources`
  answers 404. The existing end-to-end suite still passes.

## Workflow follow-up

- Archive the change in the same pull request, so `openspec/specs/known-lemmas` holds the requirement.
