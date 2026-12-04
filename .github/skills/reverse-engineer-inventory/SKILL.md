---
name: reverse-engineer-inventory
description: Build or refresh the incremental rebuild backlog (agile, small releasable steps) used to reverse engineer the existing application into OpenSpec specs. Use when the user asks to "inventory features", "list all features for reverse engineering", "create the reverse engineering to-do list", or "refresh the feature inventory". Temporary skill - delete once every feature is specified.
allowed-tools: Bash(openspec:*)
license: MIT
metadata:
  temporary: true
---

Create (or refresh) `openspec/reverse-engineering/FEATURES.md`: an **incremental delivery plan** for rebuilding this application from scratch, as a checklist of small increments. A separate skill, `reverse-engineer-feature`, later picks increments from this list one at a time, top to bottom, and turns each into an OpenSpec change.

**Goal of the whole effort**: the specs in `openspec/specs/` must eventually describe the application so completely that it could be rebuilt from scratch on any stack and still pass an equivalent behavioral test suite. So the inventory is about *behavior*, not about code structure.

**UI-testable, test-first (Testing Trophy + TDD)**: the rebuild is driven by TDD following the Testing Trophy - the bulk of confidence comes from integration-level tests that drive the real UI like a user (Playwright, role/label based selectors), backed by static checks and a thin layer of unit tests for pure logic (e.g. scheduling, assignment algorithms). Therefore:
- **Every increment MUST be verifiable through the UI.** It must name at least one *UI acceptance* test: a user journey (open page → act via accessible roles/labels → observe the result on screen) that can be written first, fail (red), and pass once the increment is built (green).
- Behavior with no UI of its own (API security, caching headers, health probes, telemetry wiring, background jobs, external-consumer endpoints such as the KOReader dictionary or export API) is **never an increment by itself**. Attach it as a supporting requirement to the increment that delivers the UI through which its effect becomes visible (e.g. cleanup → images disappear on the card page; dictionary endpoint → draft card appears in the cards table; token scoping → token generated in the settings page). Supporting API/DB-level tests are allowed only in addition to the UI acceptance test.
- Prefer asserting outcomes on screen over database assertions. When an existing test only checks the DB or calls the API directly, list it under *Supporting* and name the UI observation that should replace or accompany it.

**Agile mindset**: imagine a team rebuilding the app from an empty repository, shipping a working, releasable product after *every* increment. The first increment is a walking skeleton (deployable, authenticated, almost empty). Each next increment adds one small, user-visible slice of value on top of what already exists. Large features are not one item - they are grown across many increments (first the simplest useful version, then refinements, edge cases, bulk variants, settings, polish). The ordered list should read like a believable product backlog.

**Boundary**: This skill only writes `openspec/reverse-engineering/FEATURES.md`. Do not create changes, specs or edit source code.

---

## Steps

1. **Check current state**
   - Run `openspec list --specs` to see capabilities already specified.
   - If `openspec/reverse-engineering/FEATURES.md` exists, read it. You are *refreshing*: keep every existing item, its ID, its status marker and its notes. Only add missing features, and flag (do not delete) items that no longer exist in code with `(obsolete?)`.

2. **Survey the application** (be thorough; use the explore subagent in parallel for big areas if available)
   - Read `README.md`, `AGENTS.md`, `docs/`, `TODO.md` for the product overview.
   - **Tests first** - E2E tests (`test/tests/**`) are the best catalogue of user-visible behavior. List every spec file and its `test(...)` / `describe(...)` titles.
   - Client routes, pages, dialogs and main components (`client/src/**`).
   - Server REST controllers / endpoints, scheduled jobs, background workers, startup behavior, external integrations (`server/src/**`).
   - Database schema / migrations (persisted data the features depend on).
   - Other deliverables in the repo (e.g. `koreader-plugin/`, `mock_*_server/`, `scripts/`, deploy configuration) - decide whether each is product behavior (include) or pure tooling/test infrastructure (include as a cross-cutting item only if a rebuild must reproduce it).
   - Cross-cutting concerns: authentication/authorization, error handling, configuration/env vars, health checks, observability, i18n, responsive/mobile behavior, accessibility.

3. **Identify capabilities** (the durable spec files)
   - A capability is a long-lived spec: `openspec/specs/<capability-path>/spec.md`. Name it with a durable kebab-case path describing behavior (e.g. `card-review`, `pdf-word-extraction`), not implementation (`CardController`) and not work (`add-cards`). Avoid catch-alls like `misc` or `api`.
   - Capabilities are *grown* by several increments: the first increment touching a capability creates it, later ones extend it (OpenSpec MODIFIED/ADDED requirements in the same spec).

4. **Slice into small increments** (the to-do items)
   - One item = one increment = one future OpenSpec change. It targets exactly one capability (create or extend). If it genuinely needs a sliver of another capability, split that sliver into its own preceding increment.
   - **Size**: a vertical slice a developer could build, test end-to-end and release in about one day: roughly 1-5 requirements, a handful of E2E tests. When in doubt, split. Typical split axes:
     - happy path first; validation, error and empty states later
     - single item first; bulk/batch variants later
     - one card/source type first; each further type as its own increment
     - fixed behavior first; configurability/settings later
     - manual first; AI-assisted/automation later
     - core flow first; filters, sorting, statistics, polish later
   - **UI-testable**: each increment has a UI acceptance test (see above). If a slice has no UI, merge it into the increment that first makes it visible; if an existing test catalogue has only API/DB tests for it, still define the UI journey that will prove it.
   - **Releasable**: after each increment the app works and offers something usable. Never plan an increment whose behavior is invisible until a later one lands (e.g. no "data model only" items - introduce data together with the first feature that shows it).
   - Use the E2E test titles as the raw material: each increment should map to a small, named group of existing tests. Every E2E test should end up covered by some increment.
   - If a capability already exists in `openspec/specs/`, the increments that it fully covers are `[x]`.

5. **Order the backlog** as a from-scratch build order:
   - Start with a walking skeleton: one UI journey (sign in, see a trivial page) that proves the deployable stack end to end; health checks, auth boundaries and caching ride along as supporting requirements.
   - Then the thinnest end-to-end path through the core value loop (for this app roughly: create a source → create one card manually → study it with grading), even if very crude.
   - Then widen and deepen step by step, every item depending only on items above it. Cross-cutting concerns (observability, caching, error handling, cost/billing, cleanup jobs) come when they first become needed, not all up front.
   - Name each dependency explicitly in Notes (`Depends on: F03, F07`).
   - Group items under `##` headings that describe **release milestones** (e.g. "Milestone 1 - Walking skeleton", "Milestone 2 - First study loop"), not technical areas.

6. **Write `openspec/reverse-engineering/FEATURES.md`** using exactly this format:

   ```markdown
   # Incremental Rebuild Backlog (reverse engineering to-do)

   Temporary file. Each item is one small, releasable increment and becomes one OpenSpec change
   that creates or extends a capability under `openspec/specs/`.
   Process items strictly top to bottom with the `reverse-engineer-feature` skill.
   When every item is `[x]`, delete this folder and the `reverse-engineer-*` skills.

   Status: `[ ]` todo · `[~]` drafted as change, awaiting review/archive · `[x]` archived into openspec/specs · `[-]` skipped (reason given)

   ## Milestone 1 - <release goal>

   - [ ] **F01 `capability-path` (new)** - <Increment title>: one-line summary of the user-observable behavior this increment adds.
     - Scope: what is in; explicitly what is left for later increments.
     - UI acceptance: the user journey written first (red → green), plus existing UI-driven tests: `test/tests/x.spec.ts` › "test title"
     - Supporting: (optional) API/DB-level or unit tests for behavior without its own UI: `test/tests/y.spec.ts` › "title"
     - Sources: `client/src/app/...`, `server/src/main/java/.../XController.java`
     - Notes: Depends on: F00. Optional open questions.
   - [ ] **F02 `capability-path` (extend)** - ...
   ```

   - `(new)` marks the increment that creates the capability; `(extend)` adds to an existing one.
   - IDs (`F01`, `F02`, ...) are stable; on refresh append new IDs after the highest existing one, even if placed earlier in the order. If the file was written in a previous non-incremental format, it is fine to rebuild it from scratch (tell the user).
   - Sources list the main entry points (not every file) so the next session can start fast.

7. **Report** a short summary: number of milestones, number of increments, the first few increments, any E2E tests not mapped to an increment, increments whose existing tests are only API/DB-level (UI journey still to be written), and anything ambiguous you want the user to decide (e.g. whether a component is in scope). Suggest reviewing sizes and order, then running `reverse-engineer-feature` in a new session.
