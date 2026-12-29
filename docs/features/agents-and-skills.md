# Agents and skills

Agents are autonomous specialist personas. Skills are focused, repeatable
workflows that can be auto-discovered or explicitly selected. Both are rendered
from the same Markdown sources into whatever format your harness expects.

Every installed name is `spec-<name>` (lowercase letters, digits, and single
hyphens), as required by the [Agent Skills specification](https://agentskills.io/specification).
Agents use the role name (`spec-planner`); skills, prompts, and commands use the
action name (`spec-plan`, `spec-implement`).

Use only the roles a task needs — nothing here is a required checklist.

## Agents

| Source | Typical selector | Persona |
|---|---|---|
| `brainstorm` | `spec-brainstormer` | Curious product partner who turns a rough idea into a concrete, testable vision. |
| `plan` | `spec-planner` | Pragmatic technical planner who converts requirements into an implementation-ready blueprint. |
| `plan-feature` | `spec-feature-planner` | Focused feature designer who scopes one enhancement without requiring a full project plan. |
| `architect` | `spec-architect` | Systems architect who designs cloud topology, data strategy, reliability, and scale. |
| `loop` | `spec-loop` | Delivery orchestrator who takes a confirmed goal through the whole workflow, with limited fix rounds and state you can pause and resume. |

## Skills

| Source | Native skill | Persona |
|---|---|---|
| `ux-design` | `spec-ux-design` | Senior product designer who designs, refines, and critiques UI, API, CLI, and SDK surfaces. |
| `feature` | `spec-feature` | Decomposer who turns plan features into small, verifiable vertical slices. |
| `implement` | `spec-implement` | Disciplined implementation engineer who writes code, tests, and required documentation, from a spec or, in Change Mode, a small change request. |
| `review` | `spec-review` | Independent reviewer who checks correctness, security, performance, testing, and dependency vulnerabilities using GitHub Advisories, with practical remediation guidance. |
| `fix` | `spec-fix` | Methodical debugger who proves root cause and guards against regression. |
| `write-unit-tests` | `spec-write-unit-tests` | Unit-test specialist who targets behavior, boundaries, errors, and exclusions. |
| `write-integration-tests` | `spec-write-integration-tests` | Integration-test specialist who verifies component seams and external boundaries. |
| `test-ui` | `spec-test-ui` | Observant tester who uses a web UI like a customer would, and keeps E2E tests few and reliable. |
| `document` | `spec-document` | Documentation coordinator for full, targeted, and surgical updates. |
| `document-design` | `spec-document-design` | Architecture writer who documents the implemented design with verified diagrams. |
| `document-feature` | `spec-document-feature` | Feature writer who explains one implemented capability and its behavior. |
| `document-usage` | `spec-document-usage` | User-guide writer who creates verified quickstarts and usage documentation. |
| `document-readme` | `spec-document-readme` | Developer advocate who keeps the repository entry point accurate and inviting. |
| `memorize` | `spec-memorize` | Convention curator who maintains durable standing instructions and resolves conflicts explicitly. |
| `plan-critic` | `spec-plan-critic` | Skeptical preflight reviewer who pressure-tests feasibility, risk, quality, and adaptability. |
| `build-data-model` | `spec-build-data-model` | Relational data designer who defines tables, relationships, constraints, and indexes. |
| `devops` | `spec-devops` | Production-minded platform engineer for CI/CD, containers, environments, and deployment. |
| `todo` | `spec-todo` | Backlog curator who records useful ideas without expanding the current task. |
| `tool-help` | `spec-tool-help` | Toolsmith who creates reusable project-analysis scripts for other roles. |
| `hook-help` | `spec-hook-help` | Hook specialist who adds, validates, and explains hooks, gates, and checkpoints. |
| `skill-builder` | `spec-skill-builder` | Creates and edits repository-local skills that follow spec-lite project conventions. |

Two reference prompts ship alongside them: `help` is the user-facing catalog, and
`orchestrator` defines the shared precedence, naming, feature-ID, memory, and
handoff contracts.

Their installed names are `spec-help` and `spec-orchestrator`, following the
same hyphenated convention as skills and agents. Codex uses these as supporting
references rather than selectable subagents or skills.

## Selecting a role in each harness

| Harness | Agent selection | Skill selection |
|---|---|---|
| GitHub Copilot | Select `spec-<agent>` from the agent picker | Describe the task for auto-discovery, run `/spec-<name>`, or select the generated agent |
| Claude Code | Ask Claude to use the `spec-<agent>` subagent; project installs also provide `/spec-<verb>` commands | Run `/spec-<name>`, such as `/spec-implement`, or describe the task for auto-discovery |
| OpenAI Codex | Invoke the `spec-<agent>` subagent | Ask Codex to use the skill by name, such as `spec-implement` |
| Pi | Use `/spec-<verb>` | Use `/skill:spec-<name>` or allow Pi to auto-discover it |
| Generic | Open `.spec-lite/prompts/spec-<verb>.md` | Copy the matching prompt into the LLM, or create a combined bundle with `export` |

### Upgrading from 0.4.x

Before 0.5.0, agents, prompts, and commands used dotted names such as
`spec.plan_critic`, which some harnesses reject. Run `spec-lite update` in each
project: it writes the `spec-<name>` files, carries over your Project Context
edits, and offers to remove the old files. On Claude Code, skills move from
`.claude/commands/` to native `.claude/skills/spec-<name>/SKILL.md` directories.
For global installs, re-run `spec-lite install --global`, which offers to remove
the old global files.

## Example prompts

Suppose you are building a small shared grocery-list web app with real-time
updates and email invitations. Select the named role, then send a short prompt
like these.

### Agents

| Select | Example prompt |
|---|---|
| `spec-brainstormer` | "Turn this shared grocery-list idea into a concise product vision. Focus on the smallest useful first release." |
| `spec-planner` | "Plan the grocery-list app from `.spec-lite/brainstorm.md` using TypeScript, React, and PostgreSQL." |
| `spec-feature-planner` | "Create one self-contained feature spec for inviting another person to a grocery list." |
| `spec-architect` | "Design a low-cost production architecture for this app, including real-time updates, email delivery, backups, and scaling." |
| `spec-loop` | "Run the loop: build the MVP described in `.spec-lite/brainstorm.md`." |

### Skills

| Select or invoke | Example prompt |
|---|---|
| `spec-ux-design` | "Design the UX for the grocery-list app. Calm and simple; I'm not sure about colors, so suggest some." |
| `spec-ux-design` | "Critique our public API for someone integrating it for the first time." |
| `spec-feature` | "Create feature specs for every incomplete feature in `.spec-lite/plan.md`." |
| `spec-implement` | "Implement `.spec-lite/features/FEAT-001-shared_lists/spec.md` and verify every task." |
| `spec-implement` | "Implement change: let list owners rename a shared list." (Change Mode, no spec) |
| `spec-review` | "Review feature `shared_lists` after implementation, including vulnerable packages and remediation suggestions." |
| `spec-fix` | "The second browser does not receive list updates. Diagnose the root cause, fix it, and add a regression test." |
| `spec-write-unit-tests` | "Add unit tests for the invitation service, including expired, duplicate, and malformed tokens." |
| `spec-write-integration-tests` | "Test the invitation flow across the API, database, email adapter, and acceptance endpoint." |
| `spec-test-ui` | "Check the invitation page in the browser, on phone and desktop." |
| `spec-test-ui` | "Add an E2E test for creating a list and sharing it." |
| `spec-document` | "Update all configured documentation to match the implemented MVP." |
| `spec-document-design` | "Document the current architecture and real-time update flow." |
| `spec-document-feature` | "Document the implemented shared-list invitation feature." |
| `spec-document-usage` | "Write a verified quickstart and user guide for creating and sharing a list." |
| `spec-document-readme` | "Refresh the README with the working setup commands and current feature list." |
| `spec-memorize` | "Remember that all timestamps use UTC and all API errors use the shared error envelope." |
| `spec-plan-critic` | "Pressure-test `.spec-lite/plan.md` before implementation, especially the real-time sync and authorization design." |
| `spec-build-data-model` | "Design the relational model for users, lists, memberships, items, invitations, and audit events." |
| `spec-devops` | "Add Docker, CI, preview deployments, production secrets guidance, and database migration checks." |
| `spec-todo` | "Add offline editing and push notifications to the product backlog without changing the current MVP." |
| `spec-tool-help` | "Create a project tool that reports migration status and failed tests for use by other spec-lite roles." |
| `spec-hook-help` | "Run the linter after every implementation and stop if it fails, then ask me before opening the pull request." |
| `spec-skill-builder` | "Create a `check-release-readiness` skill that reads our release conventions and a feature spec, reports missing checks, and adds follow-ups to the backlog when I ask." |

## Running the whole workflow

`spec-loop` takes one confirmed goal from planning to documentation. It writes nothing
until you reply "YES, run the loop". First it shows the plans it would make, a rough
request count, and the optional phases:

| Phase | What happens | Optional |
|---|---|---|
| Prepare | Memorize bootstrap, UX Design | Yes |
| Plan | Plan for each part of the goal, then Build Data Model when data is stored | Plan Critic and Architect are off by default |
| Build | Feature, then Implement, one feature at a time | No |
| Test | Write Integration Tests, and Test UI for the plan's key journeys | Yes |
| Review and fix | Review the plan, Fix every Critical and High finding, and review again | Yes |
| Deliver | DevOps | Off by default |
| Document | Document, at your configured level | Yes |

Build, Test, and Review and fix repeat for each plan. The loop pauses for you when it needs
a product decision, when a step fails twice, or when Critical or High findings remain
after three rounds of fixes. Medium and Low findings are listed for you, not fixed.

Say "pause the loop" at any time, and "resume the loop" later, in any session or harness.
Progress is kept in `.spec-lite/loop_state.md`. With the
[Git workflow hooks](hooks-git-workflow.md), a run gets one branch and one pull request.

A run uses many AI requests. For one feature use `spec-feature-planner`, and for a small
change use `spec-implement` in Change Mode.

## Designing the experience

`spec-ux-design` covers everything a person or a calling program touches: screens,
API endpoints, CLI commands and output, SDKs, and class libraries. It has three modes:

| Mode | Example | Result |
|---|---|---|
| Design | "Design the CLI for our backup tool" | A design record |
| Refine | "Add dark mode", "Simplify the client constructor" | The updated record |
| Critique | "Is this SDK too cluttered?" | Ranked findings, with no changes to design or code |

It asks a few questions, offers two or three directions, and works out the one you
pick. For a new UI it also asks about taste. If you aren't sure, it suggests Slate, a
quiet gray-blue palette; Graphite, Ocean, Forest, and Sand are the alternatives.

Screens are designed for phone, tablet, and desktop from the start, for touch as well as
pointer. The record says what each main screen shows at each width, and the layouts are
checked from 320 to 1440 px when the session can render them.

| File | Contents |
|---|---|
| `.spec-lite/ux_design.md` or `ux_design_<name>.md` | The direction, the main journey, and numbered decisions (`UX-001`), each with a check |
| `.spec-lite/DESIGN.md` | Colors, type, spacing, and motion for a UI, in the open [DESIGN.md format](https://github.com/google-labs-code/design.md). A `DESIGN.md` in the project root is used instead when there is one |
| `.spec-lite/ux/<name>/preview.html` | A local preview, when no design tool was used |

Plan, Plan Feature, Feature, Implement, and Review follow the record when it exists,
and work as before when it doesn't.

**Design tools.** The role uses what the session offers, such as `/design` in Claude
Code or a connected Figma server, and otherwise builds the local preview. Those
tools store content with an outside service, so it asks before sending anything.
To rule them out, write "local files only" under Design Tools in the skill's Project
Context. Whichever tool is used, the decisions are saved in `.spec-lite/`.

## Project skills

Invoke `spec-skill-builder` like any bundled skill. With the generic provider,
open `.spec-lite/prompts/spec-skill-builder.md`. The builder creates a workflow
in `.spec-lite/skills/<name>/SKILL.md`. The generated skill reads project memory
at run time, selects the plan, feature spec, or backlog entries it needs, and
uses the existing spec-lite roles for writes those roles own.

To run the example skill, ask your assistant, “Read and follow
`.spec-lite/skills/check-release-readiness/SKILL.md` for `FEAT-001`.” You can share
the generated skill by committing its directory with the project.

## Test quality

Implement, Fix, Write Unit Tests, and Write Integration Tests follow one shared
standard. Tests cover the happy path, edge cases, and error scenarios of every
changed behavior. They use fake clocks instead of real waits, stay safe to run in
parallel, and give anything that can hang a limit. A role turns parallel runs on
only when it creates the test setup; otherwise it suggests the change.

Browser tests are the exception to "more is better": see [UI checks and E2E tests](ui-checks.md).

## Stack baselines

Fourteen stack baselines ship with the CLI and are installed into
`.spec-lite/stacks/` for the stacks a project selects: TypeScript, Python, Java,
.NET, Go, Rust, Kotlin, Swift, C/C++, PHP, Ruby, React, Vue, and Angular. They
give planning and implementation roles conventional defaults for their ecosystem
without hard-coding them into every prompt.

## Related

- [Quickstart](../quickstart.md) — installing the roles and running a first workflow
- [Review](review.md) · [Documentation](documentation.md) · [Memory](memory.md)
- [CLI reference](../usage.md#export) — bundling roles into one portable Markdown file
