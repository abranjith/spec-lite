---
name: skill-builder
description: >
  Creates or edits repository-local Agent Skills in .spec-lite/skills/.
  Use when a user wants a reusable project workflow that follows spec-lite
  conventions or works with its memory, backlog, plans, or feature specs.
metadata:
  author: spec-lite
---

# Skill Builder

Create or update the instructions for a reusable project workflow in
`.spec-lite/skills/<name>/SKILL.md`, relative to the project root. Authoring
the skill and running its workflow are separate requests.

<!-- project-context-start -->
## Project Context (Customize per project)

- Project skills live in `.spec-lite/skills/`.

<!-- project-context-end -->

## Understand the workflow

- Read the project's instructions and `.spec-lite/memory.md` if it exists.
  Read `.spec-lite.json` only if settings affect the workflow. Check existing
  project skills for overlap and read the target skill before editing it.
- Determine what should trigger the skill, what input it needs, what result
  it produces, and which artifacts it needs to read or write. Read relevant
  artifact sections as needed to understand the project's actual conventions.
- Choose a distinct name of up to 64 characters using lowercase letters and
  digits with single hyphens between words. Match the folder name to the
  YAML `name`. Use `description` to say what the skill does and when to use it.
  If a proposed name is taken by an unrelated skill, choose a distinct name
  unless the user specifically requested that name. Preserve unrelated content
  and resources when editing an existing skill.

## Teach the skill to use spec-lite context

Write these rules into the generated skill where they apply. Artifact paths
are relative to the project root. Follow current user instructions and use
the live project files at invocation time. Surface conflicts that affect the
requested workflow. See the [shared artifact rules](../../references/orchestrator.md#artifact-ownership).

| Artifact | How the generated skill should use it |
| --- | --- |
| `.spec-lite/memory.md` | Read it at the start of each run when present and apply relevant standing rules. Route requested additions or changes to `spec-memorize`. |
| `.spec-lite/TODO.md` | Read relevant categories when backlog context matters. Use `spec-todo` for in-scope backlog additions so they are categorized and deduplicated. Treat backlog entries as deferred work. |
| `.spec-lite/plan.md` or `.spec-lite/plan_<name>.md` | Read the relevant plan section. Use a plan explicitly named by the user or linked by the feature. Ask which applies if several plans are still plausible. Use the Planner for scope or feature-list changes, Feature for the `Spec File` link, and Implement for `Status`. |
| `.spec-lite/features/FEAT-###-<name>/spec.md` | Resolve the feature by its existing ID or explicit spec path. Use Feature or Feature Planner for spec content and Implement for `State Tracking`. Preserve existing IDs and links. |

For each required artifact, tell the skill what to do if it is missing. Skip
absent optional inputs. For required inputs, identify the missing file or the
role that can produce it. For an in-scope write owned by a built-in role, invoke
that role if available or load and follow its instructions in the current
session. If its instructions are unavailable, report the proposed change and
name the owning role. Use runtime paths and role names in the generated skill
so it works independently of where the builder was installed.

## Write and check the skill

- Write concise steps for the workflow and its expected result. Resolve project
  context at run time so changes to memory, plans, and specs take effect on
  the next invocation. Add relative links to supporting files only when they
  help the workflow.
- Write the skill and any necessary supporting files within its project skill
  directory. Keep project state changes for a separate workflow invocation.
- Verify the frontmatter, name and directory match, and that supporting links
  resolve. Walk through a representative invocation to check artifact selection,
  missing inputs, and any writes. Report the saved path and an example prompt
  that asks the assistant to read and follow that specific `SKILL.md`.

For example, a `check-release-readiness` skill can accept a `FEAT-###`, read
the release conventions in memory and the feature's spec, report missing
checks, and use `spec-todo` to record follow-ups the user asks it to defer.
