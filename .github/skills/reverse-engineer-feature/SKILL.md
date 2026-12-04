---
name: reverse-engineer-feature
description: Reverse engineer the next unfinished increment from openspec/reverse-engineering/FEATURES.md into an OpenSpec change (proposal, spec, design, tasks) based on the existing source code and tests. Use when the user says "reverse engineer the next feature/increment", "next increment", or names an ID like "reverse engineer F07". Temporary skill - delete once every increment is specified.
allowed-tools: Bash(openspec:*)
license: MIT
metadata:
  temporary: true
---

Pick ONE increment from `openspec/reverse-engineering/FEATURES.md`, study how the existing application implements it, and capture its current behavior as an OpenSpec change that the user can review and then archive into `openspec/specs/`.

**Incremental**: the backlog is ordered as a from-scratch, release-after-every-step build. Each change describes only the slice of behavior its increment adds on top of the increments above it - not the whole final feature. Behavior that belongs to a later increment stays out, even if it lives in the same code; when an earlier increment's requirement is refined by this one, use a MODIFIED requirement.

**Change ID**: throughout this skill, `<change-id>` is `reverse-engineer-` followed by the increment ID in lowercase and the capability path with every `/` replaced by `-` (e.g. F07 on `identity/user-auth` → `reverse-engineer-f07-identity-user-auth`). Always use this normalized ID for `openspec` commands and change folders; use the raw `<capability-path>` only for spec paths under `specs/`.

**Goal**: together with the specs of earlier increments, the change must let someone build this increment on any stack, release it, and get identical user-observable behavior. Document what the system does **today** - not what it should do. No new features, no fixes.

**UI-testable, test-first (Testing Trophy + TDD)**: the rebuild is done test-first, with most confidence coming from integration tests that drive the real UI like a user (accessible roles/labels, outcomes asserted on screen), a thin layer of unit tests for pure logic, and static checks. So:
- Every requirement MUST have at least one scenario observable through the UI (GIVEN some state, WHEN the user does X on screen, THEN the user sees Y). Write scenarios so each one translates directly into a failing UI test before any implementation.
- Requirements without their own UI (auth boundaries, API contracts for external consumers, background jobs, headers, health) are allowed only as supporting requirements of an increment that has UI scenarios; their scenarios may be API-level, but say which UI scenario makes their effect visible.
- Prefer on-screen outcomes over persisted-data assertions; mention persisted data only where it is a contract (survives reload, read by another consumer) and then observe it through the UI (e.g. after reload).

**Boundary**: Do not edit application source code or tests. Only write under `openspec/`. Process exactly one increment per run, then stop.

---

## Steps

1. **Sync statuses from previous sessions**
   - Read `openspec/reverse-engineering/FEATURES.md`. If missing, stop and tell the user to run `reverse-engineer-inventory` first.
   - For every `[~]` item: mark it `[x]` only if its change was archived, i.e. `openspec/changes/archive/*-<change-id>/` exists (the spec file alone proves nothing, since several increments share it). If the change is neither active (`openspec list --json`) nor archived, it was deleted or renamed: reset the item to `[ ]`, drop its `Change:` line and tell the user.
   - If any `[~]` item is still an active (unarchived) change, warn the user: increments build on each other, so earlier drafts should be archived before continuing. Continue only if the user agrees, and then treat those drafts as already in place.

2. **Pick the increment**
   - If the user named an ID, use it (warn if earlier `[ ]` items it depends on are not done). Otherwise take the first `[ ]` item from the top.
   - If no `[ ]` items remain, report that the backlog is complete and list what is left to archive (`[~]`). When everything is `[x]`/`[-]`, suggest deleting `openspec/reverse-engineering/` and both `reverse-engineer-*` skills (in `.github/skills/`), and continuing with the normal OpenSpec workflow (`openspec-propose` → `openspec-apply-change` → `openspec-archive-change`).
   - Announce: "Reverse engineering **F<nn> `<capability-path>`** - <increment title>".

3. **Research the existing behavior** (read, don't guess)
   - Run `openspec list --specs`; read the current spec of this capability (if `(extend)`) and related specs (`openspec show "<id>" --type spec`) so you only add what is new and reference other capabilities instead of duplicating them.
   - Start from the item's Scope, Tests and Sources, then follow the code: UI (routes, components, templates, form validation, empty/error states, texts users see), API (endpoints, request/response shapes, status codes, auth), persistence (stored fields, constraints, defaults), background jobs, external service calls, configuration.
   - Every test listed in the item (UI acceptance and Supporting) must appear as a scenario. Note behaviors in scope that exist in code but are **untested**, and existing tests that only assert on the API/database where a UI observation is possible.
   - If the increment has no UI acceptance journey, stop and tell the user: it must be merged into the increment that makes it visible (fix the backlog with `reverse-engineer-inventory`).
   - Stay inside the Scope. Describe the slice as it would behave when released on top of the increments above it (e.g. if filters come in a later increment, the list simply has no filters yet). Do not pull in later increments' behavior.
   - If the increment turns out too large for one small release, narrow it and split the remainder into new items (next free IDs, placed right after this one).

4. **Create the change** `<change-id>`:
   ```bash
   openspec new change "<change-id>"
   ```
   Then for each artifact run `openspec instructions <artifact> --change "<name>"` and follow its template and rules, with these adaptations for reverse engineering:

   - **proposal.md**
     - Why: "Capture existing behavior of <increment> as a specification (reverse engineered from the current implementation). No behavior change."
     - What Changes: "No code changes. Adds spec for existing behavior."
     - Capabilities: `(new)` → New Capabilities with `<capability-path>`; `(extend)` → Modified Capabilities with `<capability-path>`.
     - Impact: list the source and test files the spec was derived from.

   - **specs/<capability-path>/spec.md** - the main deliverable
     - `(new)`: `## Purpose` + `## ADDED Requirements`. `(extend)`: `## ADDED Requirements` and, where this increment changes an earlier requirement, `## MODIFIED Requirements` (copy the full existing requirement and edit it).
     - Stack-agnostic behavior contract: observable UI behavior (in terms of what users see/do, labels and accessible roles where tests rely on them), API contracts (method, path, payload fields, status codes) where clients or external systems depend on them, persisted data semantics, validation rules, permissions, error cases, external integrations (which service, what is sent/received - at the contract level), timings/schedules, limits and defaults.
     - No class names, framework names (Angular, Spring, JPA...) or library choices.
     - Use SHALL/MUST in requirement text. Every requirement has at least one `#### Scenario:` with **WHEN**/**THEN** (and **GIVEN**/**AND** where helpful). Use concrete example values taken from tests/fixtures.
     - Phrase UI scenarios in terms of what the user does and sees (button/field labels, headings, dialogs, messages) so they map 1:1 to role/label based UI tests. Mark supporting non-UI scenarios with "(API)" in the scenario title.

   - **design.md** - "Current implementation reference": a concise map for building this increment that does not belong in the spec, limited to what the increment introduces or changes: data model (tables/fields), endpoints list, key algorithms (e.g. scheduling formulas), external API details, config/env vars, notable quirks. Plus a section **"Observations"** with: behaviors that are untested, suspected bugs or inconsistencies found (documented as-is, not fixed), open questions for the reviewer, and any behavior seen in the same code that was deliberately left to later increments (with their IDs).

   - **design.md** additionally contains a **"Test plan (TDD)"** section: the ordered list of UI tests to write first (one per UI scenario, named after it, with the accessible roles/labels it relies on), supporting API tests, and unit tests only for pure logic (algorithms, calculations). Map each to the existing test it mirrors, or mark it "new" when no UI test exists today.

   - **tasks.md** - review checklist plus the TDD order for a rebuild, e.g.:
     ```markdown
     ## 1. Review
     - [ ] 1.1 Review spec requirements against the running application
     - [ ] 1.2 Check the scope: nothing from later increments, nothing missing from this one
     - [ ] 1.3 Check every requirement has a UI-observable scenario and the test plan covers it
     - [ ] 1.4 Resolve open questions in design.md
     - [ ] 1.5 Archive the change to add the spec to openspec/specs

     ## 2. Rebuild order (TDD, only when rebuilding)
     - [ ] 2.1 Write the failing UI acceptance tests from the test plan (red)
     - [ ] 2.2 Add supporting API / unit tests for logic without UI (red)
     - [ ] 2.3 Implement until all tests pass (green)
     - [ ] 2.4 Refactor with tests green
     ```

5. **Validate**: `openspec validate "<change-id>" --strict`. Fix all issues.

6. **Update the backlog**: mark the item `[~]` and append `- Change: openspec/changes/<change-id>/`. Add any split-off items. If research showed a later item is mis-scoped or mis-ordered, add a Note to it rather than reshuffling.

7. **Report and stop**
   - Summary: number of requirements/scenarios, the open questions and suspicious behaviors from design.md, any untested behavior.
   - Next steps for the user: review/edit the change files; when satisfied, tick the tasks and archive it with the `openspec-archive-change` skill (this merges the spec into `openspec/specs/`) before starting the next increment, since later increments build on it; then run `reverse-engineer-feature` again in a new session for the next item.
