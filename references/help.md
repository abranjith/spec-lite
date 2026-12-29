---
name: help
description: User-facing catalog and workflow navigator for spec-lite agents and skills.
metadata:
  author: spec-lite
---

# spec-lite Help

Use this navigator to choose a role. For ownership, precedence, naming, IDs, and cross-role contracts, see the [Orchestrator](orchestrator.md).

<!-- project-context-start -->
## Project Context (Customize per project)

- **Project Type**: (optional)
- **Language(s)**: (optional)
- **Current Stage**: idea | planning | implementation | validation | documentation

<!-- project-context-end -->

## Agents

| Agent | Use when | Primary output |
|---|---|---|
| **Brainstorm** | Turn a vague idea into an actionable vision | `.spec-lite/brainstorm.md` |
| **Plan** | Create a complete technical blueprint and feature table | `.spec-lite/plan.md` or `plan_<name>.md` |
| **Plan Feature** | Specify one focused enhancement without a full plan | `.spec-lite/features/FEAT-###-<name>/spec.md` |
| **Architect** | Design future cloud/system architecture and tradeoffs | `.spec-lite/architect_<name>.md` |
| **Spec Loop** | Take a confirmed goal through the whole pipeline without supervision | All pipeline artifacts + `loop_state.md` |

## Skills

| Skill | Use when | Primary output |
|---|---|---|
| **UX Design** | Design, refine, or critique a UI, API, CLI, or SDK surface | `.spec-lite/ux_design.md` or `ux_design_<name>.md`; `DESIGN.md` for UI |
| **Feature** | Break plan rows into executable vertical slices | `features/FEAT-###-<name>/spec.md` + plan Spec File |
| **Implement** | Execute one feature, a plan, or review findings; or make a small change without a spec (Change Mode) | Code, tests, state, changeset, feature summary; `reviews/chg_<name>.md` in Change Mode |
| **Review** | Audit completed files/features/plans, including dependency vulnerabilities; also handle focused package vulnerability reviews | `reviews/review_<scope>.md` |
| **Fix** | Diagnose and repair a bug/regression/review finding | Minimal fix + regression tests/report |
| **Write Unit Tests** | Expand isolated behavior coverage | Unit-test spec and tests |
| **Write Integration Tests** | Verify seams and system boundaries | Integration-test spec and tests |
| **Test UI** | Check a web UI in a real browser like a user would, or add the few E2E tests worth keeping | `reviews/ui_check_<scope>.md`, or E2E tests |
| **Build Data Model** | Turn domain concepts into a relational schema | `.spec-lite/data_model.md` |
| **DevOps** | Add deployment, CI/CD, containers, and environments | Infrastructure/configuration files |
| **Memorize** | Add, override, deduplicate, or bootstrap standing rules | `.spec-lite/memory.md` |
| **Plan Critic** | Pressure-test a plan before implementation | `reviews/plan_critique_<scope>.md` |
| **TODO** | Curate an explicit backlog item | `.spec-lite/TODO.md` |
| **Tool Helper** | Create/update live-context shell tools | `.spec-lite/tools/<tool>.sh` |
| **Hook Helper** | Add, change, or debug hooks, gates, and checkpoints | `.spec-lite/hooks.json` |
| **Skill Builder** | Create or edit a reusable workflow that uses spec-lite project context | `.spec-lite/skills/<name>/SKILL.md` |
| **Document** | Orchestrate full, update, or targeted documentation | Configured doc set |
| **Document Design** | Describe current architecture with Mermaid | `<docs-dir>/architecture.md` |
| **Document Feature** | Document one implemented user feature | `<docs-dir>/features/<feature>.md` |
| **Document Usage** | Write verified quickstart and usage | `<docs-dir>/quickstart.md`, `usage.md` |
| **Document README** | Create the concise top-level index/front door | `README.md` |

## Common Workflows

### New project

```text
spec-lite init → memorize bootstrap → brainstorm (optional)
→ UX design (optional) → plan → build data model (if persistent) → feature → implement
→ write integration tests → test UI (E2E tests for key journeys)
→ review (checks the UI in a browser) → document full
```

### Existing codebase documentation

```text
spec-lite init → document full
```

Document discovers current topology, can ingest legacy `docs/explore/`, and generates only the configured strict document set.

### Focused feature

```text
plan feature → implement → review feature <name> → document update <name>
```

### Planned multi-feature delivery

```text
feature plan mode → implement plan mode → write integration tests
→ review plan <plan-file> → document full/update
```

### Small change to existing behavior

```text
implement change <request> → review change <name> → document update (if behavior changed)
```

Change Mode needs no spec. It stops and suggests **Plan Feature** when the change adds a data-model entity, a new public surface, or a design decision.

### Bug or review remediation

```text
fix <symptom or REV-ID> → rerun failing test → review fix <issue> (or the review scope) → document update (if behavior changed)
```

### Design-first product

```text
UX design → plan → feature → implement → review
```

Use it when how the product is used matters most: a new app, a public API, a CLI, or an SDK. To improve something that already exists, start with `UX design: critique <surface>`.

### Check a web UI

```text
spec-lite browser setup (once) → test UI: check <screen or journey> → fix
```

Implement, Fix, and Review already check the screens they cover when a browser tool is available. To protect a key journey permanently, ask Test UI to automate it.

### Data-first design

```text
plan → build data model → feature → implement
```

### Fully autonomous

```text
run the loop: <goal> → confirm scope and optional phases → pause the loop / resume the loop
```

**Spec Loop** plans the goal, then builds, tests, reviews, and fixes one plan at a time, and documents the result. It asks its questions before it starts. It pauses for you when it needs a product decision, or when Critical or High findings remain after three rounds of fixes. State is kept in `.spec-lite/loop_state.md`.

## Choosing Review Scope

- `review files <paths/globs>` for an exact patch or module.
- `review feature <name>` after the feature is fully implemented and has a captured `changeset.json`.
- `review plan [<plan-file>]` for all completed features; incomplete rows are listed and skipped.
- `review change <name>` after an Implement Change Mode run, judged against its change record.
- `review fix <issue>` after a fix made without `--feature`; a fix that targeted a feature is covered by `review feature <name>`.
- `review dependencies [<paths/globs>]` for package vulnerability findings; without paths, discover all project manifests/lockfiles under the workspace root.

Consolidated reviews cover correctness/testing, security, performance, the UI in a browser when there is one, and dependency vulnerabilities using live [GitHub Advisories](https://github.com/advisories) by default. Explicit requests to the skill or reviewer subagent for vulnerability findings run the same dependency procedure and produce prioritized fixes, upgrade/mitigation guidance, and validation steps. A user-requested vulnerability-only review records other dimensions as Not reviewed. Use **Plan Critic** instead for pre-implementation plan review.

## Documentation Levels

- `technical`: README + architecture/design.
- `full`: technical + quickstart, usage, and one file per implemented feature.
- `updateWithDevelopment`: Implement/Fix invoke surgical document updates when enabled.

Run `spec-lite update` to migrate older projects to documentation settings and current prompts.

## Feature IDs

All new plans and feature specs share immutable `FEAT-###` IDs. Older Plan Feature specs may retain `FEAT-FP-###`; updates preserve those IDs, hooks resolve them normally, and their numeric suffixes participate in allocating the next canonical `FEAT-###`. Gaps are never reused.

## Need Orientation?

State what exists and what you want next, for example:

- “I have an idea but no plan.”
- “I have `plan_checkout.md`; generate all missing feature specs.”
- “Review feature checkout.”
- “Document this existing repository at full level.”
- “Resume the loop.”

Help should inspect relevant `.spec-lite` artifacts, identify the current stage, and recommend only the next one or two useful roles. It does not create implementation artifacts itself.
