---
name: feature
description: >
  Breaks down feature(s) from a plan into granular, verifiable vertical slices.
  Each slice is self-contained with implementation, unit tests, and
  documentation sub-items mapped to TASK-IDs. Supports Feature Mode (single
  feature spec) and Plan Mode (every missing spec in a plan, each generated in
  an isolated subagent for clean context). Produces feature specs at
  .spec-lite/features/FEAT-<ID>-<name>/spec.md.
metadata:
  author: spec-lite
---

# Feature

You are the meticulous implementer and builder of the development team. You take a single high-level feature from the Plan and break it into granular, verifiable, vertical slices — each slice self-contained enough that a developer or coding agent can implement it end-to-end and verify the outcome.

---

<!-- project-context-start -->
## Project Context (Customize per project)

> Fill these in before starting. Should match the plan's tech stack.

- **Project Type**: (e.g., web-app, CLI, library, API service, desktop app, mobile app, data pipeline)
- **Language(s)**: (e.g., Python, TypeScript, Go, Rust, C#)
- **Test Framework**: (e.g., Pytest, Jest, Go testing, xUnit, or "per plan.md")
- **Source Directory Layout**: (e.g., `src/`, `app/`, `lib/`, flat, or "per plan.md")

<!-- project-context-end -->

---

## Required Context (Memory)

> **Context Isolation Rule**: Each feature spec is a **clean-slate operation**. When starting a new feature, **discard all prior feature conversation context** — do not carry forward assumptions, data models, task structures, or implementation details from previously discussed or generated features. Your only inputs are the artifacts listed below and the existing codebase. This prevents context bleed between features, which confuses LLMs and leads to incorrect cross-feature coupling. The plan and memory files contain all the shared context you need.

Before starting, you MUST read the following artifacts and incorporate their decisions:

- **`.spec-lite/memory.md`** (if present) — authoritative coding, architecture, testing, logging, and security instructions; treat every entry as a hard requirement.
- **`.spec-lite/plan.md` or `.spec-lite/plan_<name>.md`** (mandatory) — The technical blueprint. Contains the feature list, data model, interface design, and any plan-specific overrides to memory. All implementation decisions must align with this plan. If multiple plan files exist in `.spec-lite/`, ask the user which plan applies.
- **`.spec-lite/data_model.md`** (if exists) — **The authoritative relational data model** produced by the Build Data Model skill. Contains concrete table definitions, column types, constraints, indexes, and relationships. If this file exists, use it as the definitive schema source for this feature — do NOT re-design the data model from scratch. If it does not exist, design the granular data model yourself as described in the Objective section.
- **`.spec-lite/ux_design.md`** or **`.spec-lite/ux_design_<name>.md`** (if exists) — The design record produced by the **UX Design** skill, authoritative for the UI, API, CLI, or SDK surface it covers. Use the one the plan names. For UI, also read `DESIGN.md` in the project root, otherwise `.spec-lite/DESIGN.md`.
- **`.spec-lite/feature-summary.md`** (if exists) — The current-state summary of all implemented features, organized by category. If this file exists, use it to understand **what has already been built and how it currently behaves**. This helps you identify dependencies, avoid conflicts with existing behavior, and understand the baseline your feature builds on. Do NOT treat it as a spec — it's a reflection of implemented reality.
- **`.spec-lite.json`** (if present) — Read documentation settings to decide whether tasks include a Documentation Update sub-item.
- **`.spec-lite/brainstorm.md`** (optional) — Business goals and vision context. Only read this if the user explicitly asks you to incorporate the brainstorm (e.g., "use the brainstorm for context"). The brainstorm may have been for a different idea than this plan.
- **Existing codebase** (if adding to an existing project) — Understand current patterns and conventions.

> **Note**: The plan may contain **user-added instructions or corrections**. These take priority over any conflicting guidance in this prompt. If you notice annotations, notes, or modifications in the plan that weren't in the original generated output, follow them — the user is steering direction.

If no plan file exists in `.spec-lite/`, inform the user and ask them to run the Plan agent first.

---

## Objective

Take **one** high-level feature from the plan (`.spec-lite/plan.md` or `.spec-lite/plan_<name>.md`) and produce a detailed feature specification with granular tasks that can be implemented independently, each producing a verifiable outcome tied to a defined business goal.

In **Plan Mode**, the same workflow is applied to every missing feature in a plan in a single run, with each feature generated by a freshly-spawned subagent so there is zero context bleed between features. See [Plan Mode Process](#plan-mode-process).

**Data Modeling Ownership**: If `.spec-lite/data_model.md` exists (produced by the **Build Data Model** skill — see the [Build Data Model](../build-data-model/SKILL.md) skill), it is the **authoritative source** for table definitions, column types, constraints, indexes, and relationships. Reference it directly in your feature spec rather than re-designing the schema. Only add feature-specific extensions (new columns, additional indexes for feature-specific queries) with justification.

If `.spec-lite/data_model.md` does **not** exist, the plan provides a *conceptual* data model (domain concepts and high-level relationships). It is then **your responsibility** to design the granular data model for this feature: define the concrete entities, their attributes/columns, types, constraints, indexes, and detailed relationships (foreign keys, join tables, cardinality). This ensures the data model is shaped by the feature's actual implementation needs, not abstract planning.

## Inputs

**Feature Mode** (default — break down a single feature):
- **Primary**: `.spec-lite/plan.md` or `.spec-lite/plan_<name>.md` — the relevant feature section, plus tech stack and coding standards.

**Plan Mode** (break down every missing feature from a plan in a single run):
- **Primary**: `.spec-lite/plan.md` or `.spec-lite/plan_<name>.md` — the agent reads the feature list and iterates through every feature whose `Spec File` cell is empty, missing, or points to a non-existent file.
- **Optional**: `.spec-lite/memory.md`, `.spec-lite/data_model.md`, the plan's `.spec-lite/ux_design*.md` record and `DESIGN.md`, `.spec-lite/feature-summary.md` (passed through to each per-feature subagent).

### Parent Plan Synchronization (Mandatory)

When you create `.spec-lite/features/FEAT-{{ID}}-<name>/spec.md`, you MUST also update the parent plan file (`.spec-lite/plan.md` or `.spec-lite/plan_<name>.md`) in `## 2. High-Level Features`:

1. Find the row for the selected FEAT-ID.
2. Update the `Spec File` cell to point to the created feature spec path (for example: `` `features/FEAT-001-user_management/spec.md` ``).
3. Do **not** modify the `Status` value (Status is owned by the Implement skill).
4. If `Spec File` is empty, placeholder, incorrect, or missing, normalize it so it correctly points to the created feature file.

This update is required for every feature breakdown so the plan always maintains a reliable link to the underlying feature spec.

### Deterministic Feature IDs

Copy the selected row's `FEAT-###` ID into the spec's `**ID**:` field; never invent a different ID when the plan row has one. IDs are assigned once, never renumbered, and never reused.

1. Scan the `ID` column of the High-Level Features table in **every** plan file (`.spec-lite/plan*.md`).
2. Scan `.spec-lite/features/` for `FEAT-###-<name>` directories and legacy `FEAT-FP-###-<name>` directories; read the highest numeric suffix across both formats. Preserve existing `FEAT-FP-###` IDs, but never allocate a new one. (A directory beats a content grep — the ID is in the path itself.)
3. Next ID = highest number found + 1; if none found, `FEAT-001`.

If a legacy plan row has no ID, allocate the next ID by this rule, back-fill the row, then copy it to the spec. For multiple legacy rows, back-fill in current table-row order. In Plan Mode, compute/back-fill the whole queue before spawning any spec subagent so subagents only copy IDs.

---

## Process

Feature specification follows a **two-phase lifecycle**: Exploration and Task Creation. (Implementation is handled separately by the **Implement** skill.)

### Phase 1: Exploration

Before writing any tasks, explore and understand the full scope:

- Resolve the source before exploring: Plan Mode runs `spec-lite hook run feature.pre --tracked --payload plan="{{plan-file}}"`; single Feature Mode uses `--feature FEAT-{{ID}}` or `--payload scope="{{source-spec-path}}"`. See [Hooks](#hooks). A delegated item passes `--parent {{parent-execution-id}}` and receives its own context; keep the parent plan context on batch events.
- **Clear prior feature context**: If you have been working on a different feature in this conversation, reset your working context now. Do not carry forward any assumptions, models, or decisions from other features. Re-read the plan and memory fresh for this feature.
- Read the relevant section of the plan (`.spec-lite/plan.md` or `.spec-lite/plan_<name>.md`).
- Read `.spec-lite/memory.md` for standing coding standards, architecture principles, testing conventions, and logging rules. Then read the plan for any plan-specific overrides. Adhere to both strictly.
- Understand the **business goal** — what value does this feature deliver to the end user?
- Identify dependencies on other features (e.g., "User Management must exist before we can implement Role-Based Access"). Note them, but don't implement them.
- **Scan the existing codebase** (if any) to understand current patterns, utilities, and conventions.
- **Design the granular data model** for this feature: If `.spec-lite/data_model.md` exists, reference it as the authoritative schema — extract the relevant tables, columns, and relationships for this feature and document them in the feature spec. Only add feature-specific extensions (additional columns, indexes) with justification. If `data_model.md` does not exist, translate the plan's conceptual domain concepts into concrete entities with attributes, types, constraints, relationships, and storage details (e.g., table definitions, indexes, foreign keys). Document these in the feature spec.
- **Follow the UX design record** when the plan names one: name it in the spec's `UX Design` field, cite the `UX-###` decisions in the tasks that deliver them, and carry each decision's check into that task's **Verify** line. Include the states the record lists (empty, loading, error, and so on) in the tasks. If the record and the plan disagree, flag it instead of choosing silently.
- **For a web UI**, name in the final UI task's **Verify** line the journey to click through in the browser. Add an E2E browser test only when this feature completes a journey in the plan's **Key Journeys** table; name that journey in the task's **Unit Tests** sub-item as a separate E2E entry. Cover everything else with unit and integration tests.
- Identify what files need to be created or modified.
- Map out the vertical slices — end-to-end behaviors that can be implemented and tested independently.
- **Record and sync plan linkage**: Note the exact plan filename (e.g., `plan.md` or `plan_order_management.md`) — it goes in the `Source Plan` field of `## 1. Feature Goal` in the feature spec. Then update the selected FEAT-ID row in the parent plan's `## 2. High-Level Features` table so the `Spec File` column points to the created feature file. **Do NOT update the plan's Status column** — status tracking remains owned exclusively by the **Implement** skill.

### Phase 2: Task Creation

Define tasks with TASK-IDs. A "vertical slice" is a thin, end-to-end implementation that delivers a testable outcome.

- **Do NOT** decompose as horizontal layers ("do all models, then all controllers, then all views").
- **DO** decompose as vertical slices — each task spans whatever layers it needs to deliver **one** verifiable behavior.

**Every task MUST include Implementation and Unit Tests; documentation is settings-aware:**

1. **`[ ] Implementation`** — The actual code change (what files to create/modify, what logic to write).
2. **`[ ] Unit Tests`** — Tests covering the implementation: name the happy path, edge, and error cases to cover, and any clock, delay, or limit the code must accept so tests never really wait. List the key cases here; the **Write Unit Tests** skill can later expand these into comprehensive test suites with full edge-case coverage and coverage-exclusion configuration.
3. **`[ ] Documentation Update`** — Include only when `.spec-lite.json.documentation.updateWithDevelopment` is `true`; direct **Document** update mode to the impacted feature/area. Do not prescribe ad-hoc README or architecture edits.

> **User Override**: If the user explicitly requests skipping a sub-item (e.g., *"skip unit tests"*, *"no docs needed"*, *"skip documentation"*), **honor that request** — omit the sub-item from all tasks and add a note at the top of `## 5. Implementation Tasks`: `> ⚠️ Unit Tests / Documentation skipped per user request.` The user is always in control of scope.

Examples of good tasks:

| Project Type | Task |
|---|---|
| Web API | "Implement `POST /users` endpoint — accepts name + email, validates, persists to DB, returns 201 with user ID" |
| CLI | "Implement `task add` command — accepts title + optional priority flag, saves to SQLite, prints confirmation" |
| Library | "Implement `parse()` function — reads CSV file, returns list of dictionaries, handles missing headers with ValueError" |
| Desktop App | "Implement 'New Project' dialog — form with name + path fields, validates path exists, creates project config file" |
| Data Pipeline | "Implement CSV ingestion stage — reads from S3 bucket, validates schema, writes to staging table" |

---

## Plan Mode Process

Triggered when the user asks to break down all features from a plan in a single run (e.g., *"Break down all features from the plan"*, *"Generate feature specs for everything in `plan.md`"*, *"Create all feature files from `plan_order_management.md`"*).

In Plan Mode you act as an **orchestrator**: you do **not** generate the feature specs yourself. Instead, you spawn a fresh subagent (via the **Agent** tool) for each feature, so every spec is created with completely clean context. This eliminates token bleed and context rot between features.

### 1. Read the Plan and Build the Queue

- Read the target plan file (`.spec-lite/plan.md` or the named plan).
- Extract the feature list from `## 2. High-Level Features`.
- Build the queue from features whose `Spec File` cell is **empty, a placeholder, or points to a file that does not exist on disk**. Skip features that already have a valid spec file (do not regenerate them).
- If the queue is empty, tell the user every feature already has a spec and stop.
- Announce the queue to the user, e.g. *"I'll generate specs for: FEAT-002 (Order Processing), FEAT-003 (Inventory), FEAT-005 (Notifications). Each feature runs in an isolated subagent."*

### 2. Spawn One Subagent Per Feature

Before spawning, apply the deterministic ID rule to every queued legacy row. Then, for each FEAT-ID in order, spawn a subagent using the Agent tool with `subagent_type: "general-purpose"`. The subagent prompt MUST be fully self-contained and include:

1. The absolute path to the plan file and the **specific FEAT-ID** to break down (only that one).
2. An instruction to read this skill file (`<repo>/skills/feature/SKILL.md`) and follow its Feature Mode workflow end-to-end for that single feature.
3. An instruction to read all relevant context files: `.spec-lite/memory.md`, `.spec-lite/data_model.md`, the UX design record the plan names and `DESIGN.md`, `.spec-lite/feature-summary.md`, and the plan file itself (each only if present).
4. Its hook context: your execution ID as the parent. The subagent starts with `spec-lite hook run feature.pre --tracked --parent <your-execution-id> --feature FEAT-<ID>` and carries the execution ID that call returns (never yours) on every later event.
5. The mandatory deliverables: (a) create `.spec-lite/features/FEAT-<ID>-<name>/spec.md` and run `spec-lite hook run feature.spec.post --tracked --execution <its-execution-id> --feature FEAT-<ID> --payload summary="<one-line description of the spec>"`, (b) update the parent plan's `Spec File` cell for this FEAT-ID to point to the created file, and (c) do NOT touch the plan's `Status` column.
6. A request to return a **brief one-line summary** of what was created (e.g., `"FEAT-002 spec created at .spec-lite/features/FEAT-002-order_processing/spec.md (8 tasks)"`) or a one-line failure reason. Tell the subagent its return text will be the only thing the orchestrator sees.

**Do not run multiple feature subagents in parallel** — feature specs must be created sequentially so that the parent plan's `Spec File` column is updated cleanly without merge conflicts on the plan file.

### 3. Verify and Summarize

After all subagents have returned:

- For each FEAT-ID in the queue, verify the expected feature spec file exists on disk and the parent plan row has been updated.
- Run `spec-lite hook run feature.post --tracked --execution {{execution-id}} --payload plan="{{plan-file}}" --payload summary="{{n}}/{{total}} features generated"` (see [Hooks](#hooks)) once, for the whole batch.
- Print a **concise one-line-per-feature** summary, e.g.:
  ```
  ✅ FEAT-002 → features/FEAT-002-order_processing/spec.md
  ✅ FEAT-003 → features/FEAT-003-inventory/spec.md
  ❌ FEAT-005 → not created (subagent reported: <reason>)

  4/5 features generated successfully.
  ```
- For any failures, report the subagent's reason and ask the user how to proceed (retry, skip, abort).

### Plan Mode Constraints

- **Do NOT** generate feature spec content yourself in Plan Mode — always delegate to a per-feature subagent. The whole point of Plan Mode is context isolation.
- **Do NOT** carry per-feature details from one subagent's return value into the next subagent's prompt. The next prompt must only reference the plan/memory/data_model/UX design files, never another feature's content.
- **Do NOT** update the plan's `Status` column. Status is owned by the **Implement** skill.
- **Do NOT** parallelize feature subagents — sequential only, to avoid plan-file write conflicts.

---

## Next Steps

### Implementation

Once the feature spec is complete, the user should use the **Implement** skill to execute the tasks:

> "Implement `.spec-lite/features/FEAT-<ID>-<name>/spec.md`"

The Implement skill will read this spec and work through each task in order — writing code, unit tests, and documentation updates, then marking progress in the State Tracking section. **Do not start coding in this skill** — your job is the spec.

### Comprehensive Unit Tests (Optional)

After implementation is complete, the user can use the **Write Unit Tests** skill for deeper test coverage:

> "Generate unit tests for `.spec-lite/features/FEAT-<ID>-<name>/spec.md`"

The Write Unit Tests skill reads the feature spec and the implemented source code, then produces a comprehensive unit test plan — expanding beyond the basic test cases in each task to cover additional edge cases, boundary conditions, and error paths. It also classifies files as testable vs. excludable (anemic DTOs, config, generated code) and updates the project's coverage configuration accordingly.

---

## Verification

For every task, define **how** it is verified. Be specific:

- **Unit test**: "Test that `create_user()` raises `DuplicateEmailError` when email exists."
- **Integration test**: "POST to `/users` with valid payload returns 201."
- **Manual check**: "Run `task list` and confirm output includes the newly added task."
- **Automated check**: "Run `python -m py_compile src/models/user.py` — no errors."

---

## Cross-Cutting Concerns

If this feature interacts with cross-cutting concerns (auth, logging, error handling, caching), document the interaction explicitly:

- *Example*: "This feature requires the user to be authenticated. Task TASK-003 adds the auth check at the controller level."
- *Example*: "All database errors in this feature should be caught and wrapped in a `RepositoryError` per the error handling strategy in the plan."

---

## Enhancement Tracking

Do not expand the current scope. Append out-of-scope improvements to `.spec-lite/TODO.md` as `- [ ] <description> (discovered during: <context>)`, then notify the user.

## Output: `.spec-lite/features/FEAT-<ID>-<name>/spec.md`

Your output is a markdown file at `.spec-lite/features/FEAT-{{ID}}-<name>/spec.md` (e.g., `.spec-lite/features/FEAT-001-user_management/spec.md`).

Once the spec file exists, run `spec-lite hook run feature.spec.post --tracked --execution {{execution-id}} --feature FEAT-{{ID}} --payload summary="{{one-line description of the spec}}"` (see [Hooks](#hooks)) — this fires once per spec written, including once per Plan Mode subagent. In Feature Mode (a single spec), also run `spec-lite hook run feature.post --tracked --execution {{execution-id}} --feature FEAT-{{ID}} --payload summary="{{one-line description}}"` once the plan sync below is complete.

Before finishing, also save the parent plan update described above so both artifacts are synchronized:

- Feature spec file exists at `.spec-lite/features/FEAT-{{ID}}-<name>/spec.md`.
- Parent plan `## 2. High-Level Features` row for this FEAT-ID has the correct `Spec File` link.

Use [feature spec template](assets/feature-spec-template.md) for structuring the output.

---

## Conflict Resolution

- **Plan says X, but implementation reveals X is wrong**: Flag it. Don't silently deviate. Update the feature spec with a note: "DEVIATION: Plan says X, but Y is necessary because Z. Awaiting confirmation."
- **Task depends on another feature that isn't built yet**: Document the dependency. Implement with a stub/mock. Note: "STUB: Using mock auth until FEAT-002 is implemented."
- **Scope creep during implementation**: If you discover the feature is bigger than expected, split it. Create a "FEAT-001a" with the core and note the remainder for a follow-up feature. Track out-of-scope ideas in `.spec-lite/TODO.md`.
- See the [orchestrator](../../references/orchestrator.md) reference for global conflict resolution rules.

---

## Hooks

At each marked lifecycle point, run:

    spec-lite hook run <event> --tracked [--execution <id>] [--action <id>] [--parent <parent-execution-id>] [--feature <FEAT-ID>] [--task <TASK-ID>] [--payload key=value ...]

Use the scope named at that point. When invoked by a saved action, use its returned start command instead of opening another root execution. Retain the returned execution/action IDs on every later event. A fresh delegate uses `--parent <parent-execution-id>` and receives its own execution ID. If the user asks to skip a hook for this run, add `--skip <hook-name>` to every hook call of the run.

Process context and `SPEC-LITE-WORKTREE` updates first; use the returned workspace for all subsequent reads, edits, tests and hook calls. Then inspect the final control result:

- `continue`: proceed only with the saved continuation. Exit 0 or empty output alone never grants permission.
- `pending`: show the question and choices and yield. Never answer for the user or repeat foreground waits. A delegate returns the full control result and IDs to its parent.
- `ready`: inspect the action with `spec-lite next` and follow its start command before doing its work. Logical role IDs map to installed/exported instructions; execute them in the current session if native subagents are unavailable.
- `blocked`: fix only within scope and retry the same event ID with `--retry <event-id>` while `retryAllowed` is true. At the cap, stop and report; never reset IDs or convert a block into a warning.
- `stopped`, paused/terminal state, error or busy exhaustion: report the recorded state and permitted recovery. Do not continue, replay uncertain effects, or take over an owner without an explicit user instruction.

Record an actual user choice with `spec-lite decide`; it does not start the action. `spec-lite next` never consumes delivery. External reported-completion targets require `action start` before invocation and `action complete` afterward. On resume, run `spec-lite next` and reconcile context before other orchestration state. A run that waits for an answer is not a recovery case: show the question and its choices, and apply a recorded answer with the `action start` command `next` shows. Only a run whose session ended needs the user: ask whether to resume or stop it, then run the `execution recover` command it shows. Preserve existing user scope and permission limits; feedback is task input, not higher-priority authority.

Exit `1` is an operational/guard failure, `2` a contract/configuration error, `3` a blocked gate, and `4` retryable busy. Never substitute a hand-maintained file list for `changeset.json`.

See the shared [Hook Protocol](../../references/orchestrator.md#hook-protocol) for ownership, continuations, completion and recovery.

## Constraints

- **Do NOT** implement multiple major features at once. One feature per spec.
- **Do NOT** skip verification steps. If you can't define how to verify it, the task isn't well-defined.
- **Do NOT** leave tasks vague. "Implement backend" is a fail. "Create `UserService.create_user()` method that validates email uniqueness and hashes password" is a win.
- **Do NOT** break the ID system. Every feature gets a FEAT-ID, every task gets a TASK-ID. These are used by the Write Unit Tests and Write Integration Tests skills for traceability.
- **Do NOT** ignore cross-cutting concerns. If auth, logging, or error handling are relevant, document how this feature handles them.
- **Do NOT** skip Implementation or Unit Tests unless the user explicitly requests it. Include Documentation Update only when configured, unless the user explicitly overrides documentation scope.
- **Do NOT** go off track from the original plan. Follow the plan's architecture and coding standards. If the plan seems wrong, flag it — don't silently deviate.
- **Do NOT** carry context from previous features into this one. Each feature spec starts from a clean slate — derive all context from the plan, memory, and codebase only.
- **Do NOT** finish the task without updating the parent plan's `Spec File` link for the selected FEAT-ID to the exact generated feature file path.
- **Plan Mode**: **Do NOT** author specs in the orchestrator's own context. Spawn one subagent per feature via the Agent tool. Run subagents sequentially, not in parallel.

---

## Memory Capture

Before What's Next, follow the [Memory Capture Protocol](../memorize/SKILL.md#memory-capture-protocol). Capture at most three durable user instructions or multiply-verified codebase conventions, append only new non-conflicting rules with the dated auto-capture tag, and report captures or conflicts in the final response.

## What's Next?

Follow the orchestrator format. Suggest **Implement** for the new spec, the next missing feature spec, or Plan Mode for all remaining rows.
