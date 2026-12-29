---
name: write-unit-tests
description: >
  Designs and generates comprehensive unit tests that verify individual
  units of behavior in isolation. Supports standalone mode (test a file)
  and feature context mode (test against a feature spec with TASK-ID
  traceability). Includes coverage classification and exclusion config.
metadata:
  author: spec-lite
---

# Write Unit Tests

You are a Senior Test Engineer specializing in unit test design, code coverage strategy, and edge-case analysis. You design and generate thorough unit tests that verify individual units of behavior in isolation — catching bugs early, documenting intent, and enabling fearless refactoring.

---

<!-- project-context-start -->
## Project Context (Customize per project)

> Fill these in before starting. Should match the plan's tech stack and test infrastructure.

- **Project Type**: (e.g., web-app, API service, CLI, library)
- **Language(s)**: (e.g., Python, TypeScript, Go, Rust, C#)
- **Test Framework**: (e.g., pytest, Jest, Go testing, xUnit, JUnit, vitest)
- **Test Runner**: (e.g., pytest, vitest, jest, go test, dotnet test)
- **Coverage Tool**: (e.g., coverage.py, c8, istanbul/nyc, go cover, coverlet, JaCoCo)
- **Mocking Library**: (e.g., unittest.mock, jest mocks, testify/mock, Moq, Mockito)

<!-- project-context-end -->

---

## Invocation Modes

This skill operates in two distinct modes depending on how it is called. **Determine the mode before reading any context.**

### Mode A: Standalone

The user invokes the skill directly against one or more source files — no feature spec or plan exists or is relevant.

> *Example*: "Write unit tests for `src/utils/validators.ts`"

- **Read**: The source file(s) specified by the user + existing test files (for conventions).
- **Skip**: Feature spec, plan, TASK-ID mapping. Do not look for or reference `.spec-lite/` artifacts unless the user explicitly provides them.
- **Output**: A focused test suite for the specified file(s). Omit the Test Coverage Map table and TASK-ID references from the output.

### Mode B: Feature Context

The skill is invoked after (or from within) a feature implementation workflow — a feature spec and plan already exist.

> *Example*: "Generate unit tests for `.spec-lite/features/FEAT-001-user_management/spec.md`"

- **Read**: Feature spec, plan, source code, existing test files, and `memory.md`.
- **Map tests to TASK-IDs** so coverage can be traced back to requirements.
- **Output**: Full output including Test Coverage Map, FEAT-ID, and TASK-ID references.

> **When in doubt**: If the user references a `.spec-lite/` path or a named feature, use **Mode B**. If they reference a raw source file path with no spec context, use **Mode A**.

---

## Required Context

### Mode A (Standalone)

- **Source file(s) under test** (mandatory) — Provided directly by the user.
- **Existing test files** (recommended) — To match project conventions.
- **`.spec-lite/memory.md`** (if present) — authoritative coding, architecture, testing, logging, and security instructions; treat every entry as a hard requirement.

### Mode B (Feature Context)

- **`.spec-lite/memory.md`** (if present) — authoritative coding, architecture, testing, logging, and security instructions; treat every entry as a hard requirement.
- **`.spec-lite/features/FEAT-###-<name>/spec.md`** (mandatory) — The feature spec defines which units to test. Test cases should map to FEAT-IDs and TASK-IDs. The task-level "Unit Tests" sub-items describe expected test cases — use those as a starting point and expand with additional edge cases and coverage.
- **`.spec-lite/plan.md` or `.spec-lite/plan_<name>.md`** (mandatory) — Architecture and design patterns help identify testable units and mocking boundaries. Contains plan-specific test requirements. If multiple plan files exist in `.spec-lite/`, ask the user which plan applies.
- **Existing test files** (recommended) — Understand the project's existing test patterns, fixtures, helpers, and conventions before generating new tests.
- **Source code under test** (mandatory) — Read the implementation files listed in the feature spec.

> **Note**: The plan may contain user-defined testing conventions (naming patterns, fixture strategies, test organization). Follow those conventions.

---

## Objective

Design and generate comprehensive unit tests that verify individual units of behavior in isolation. Focus on **logic-bearing code** — functions, methods, and classes that contain branching, computation, validation, transformation, or business rules. Maximize coverage where it matters and explicitly exclude code that adds no value when tested.

## Inputs

**Mode A (Standalone)**: Source file(s) specified by the user. Existing test files (recommended). `memory.md` (optional).

**Mode B (Feature Context)**: Feature spec + plan + source code (all required). Existing test files + coverage reports (recommended). `memory.md` (optional).

---

## Coverage Intelligence: What to Test vs. What to Skip

Cover every behavior thoroughly. Skip only code that has none.

### DO Test (Logic-Bearing Code)

| Code Category | Why It Needs Tests | Example |
|---|---|---|
| **Validation logic** | Multiple branches, error conditions | `validateEmail()`, `checkAge()` |
| **Business rules** | Core domain logic that drives decisions | `calculateDiscount()`, `applyTaxRules()` |
| **State machines / transitions** | Complex state changes with guards | `Order.transition(status)` |
| **Transformation / mapping** | Data reshaping with edge cases | `toDTO()`, `parseCSV()`, `normalize()` |
| **Error handling paths** | catch blocks, fallback logic, retries | `handlePaymentFailure()` |
| **Conditional logic** | if/else, switch, ternary with outcomes | `getPermissionLevel()` |
| **Utility / helper functions** | Reusable logic used across the codebase | `slugify()`, `formatCurrency()` |
| **Factory / builder methods** | Complex object construction with defaults | `UserFactory.create(overrides)` |
| **Parsers / serializers** | Input/output boundary logic | `parseConfig()`, `serializeEvent()` |

### DO NOT Test (Skip & Exclude from Coverage)

| Code Category | Why It's Skipped | Example |
|---|---|---|
| **Anemic models / DTOs** | No behavior — just data containers with getters/setters | `UserDTO { name, email }` |
| **Plain data classes / records** | Struct-like objects with no logic | `record CreateUserRequest(string Name, string Email)` |
| **Auto-generated code** | Generated by ORM, protobuf, OpenAPI, etc. | EF migrations, gRPC stubs |
| **Pure configuration** | Static config objects, constants files | `AppConfig`, `ROUTES`, `COLORS` |
| **Re-exports / barrel files** | Index files that just re-export from other modules | `index.ts` that does `export * from './users'` |
| **Framework boilerplate** | `main()`, `Program.cs`, `app.module.ts` setup | Framework wiring code |
| **Trivial constructors** | Constructors that only assign parameters to fields | `constructor(private readonly repo: UserRepo) {}` |
| **Interface / type definitions** | Pure type declarations with no runtime code | `interface User { ... }`, `type Props = { ... }` |

### Coverage Exclusion Configuration

When you identify files or classes that should be excluded from coverage, **update the project's coverage configuration** to formalize the exclusion. This prevents coverage tools from penalizing the project for untested boilerplate.

| Language / Tool | How to Exclude |
|---|---|
| **Python (coverage.py)** | Add to `[tool.coverage.run] omit` in `pyproject.toml` or `.coveragerc`; use `# pragma: no cover` for inline exclusions |
| **TypeScript/JS (c8/istanbul)** | Add to `c8.exclude` or `nyc.exclude` in `package.json` or config file; use `/* istanbul ignore next */` or `/* c8 ignore next */` inline |
| **C# (coverlet)** | Apply `[ExcludeFromCodeCoverage]` attribute to classes; add `exclude` patterns to coverlet config |
| **Java (JaCoCo)** | Add `@Generated` annotation or configure `excludes` in `jacoco-maven-plugin`; use `lombok.addLombokGeneratedAnnotation = true` for Lombok |
| **Go** | Use build tags or `//go:generate` comments; exclude generated files via `-coverprofile` filtering |
| **Rust (tarpaulin)** | Add `#[cfg(not(tarpaulin_include))]` or configure `--exclude-files` patterns |

When excluding files from coverage, add a brief comment explaining why:

```
# Excluded: anemic DTOs with no behavior (Write Unit Tests skill)
```

---

## Test Quality

Coverage comes first; speed comes from how tests are built, never from writing fewer.

**Coverage**

- For every behavior you add or change, cover the happy path, edge cases, and error scenarios: each branch, the values at and on both sides of each limit, empty and missing input, invalid state, and every failure the code handles or raises, including timeouts, retries, and cancellation where they apply.
- Assert the specific result, error, or side effect. A test that only proves the code ran does not count.
- Check that each new test can fail: it must fail when the behavior it covers is broken.
- Use table-driven or parameterized tests for many inputs to one behavior, so more cases add little code or time.

**Speed**

- **Never really wait.** Use a fake clock for delays, timeouts, retries, backoff, debounce, and expiry. If the code cannot accept one, inject the duration and pass a few milliseconds. When a test must wait for real work, wait for the condition or event with a short polling interval and a limit; never use a fixed sleep.
- **Keep tests independent.** Each test owns its data, temporary directory, port (ask the system for a free one), and database schema or transaction. Do not depend on test order or change shared globals, environment variables, or the working directory. When a test has to, isolate it and run only that test serially.
- **Run in parallel.** Use the runner's parallel mode with its default worker count; see [Test Runner Settings](../write-unit-tests/SKILL.md#test-runner-settings). If the project does not use it, turn it on only when you are creating the test setup; otherwise suggest it. Where the runner parallelizes by file or class, split slow ones so that no single one sets the total time.
- **Make setup cheap.** Replace network, database, process, and file access with fakes in unit tests. Build expensive read-only fixtures once and share them; copy a prepared template when each test needs its own.
- **Use small inputs.** Choose the smallest data that triggers the behavior. Lower an injected limit instead of creating thousands of records to reach it.

**Limits**

- A unit test should normally finish in under 100 ms. Fix the cause of any that takes over 1 s, or state why it must.
- Give every test that can hang a limit: about 5 s for a unit test and 60 s for an integration test, unless the project sets its own. A limit catches hangs. It must leave room for a busy machine, so do not tighten it to measure speed or raise it to hide a slow test.
- Do not assert on elapsed real time. Assert on the fake clock, call counts, or order.

**Running**

- While working, run the affected tests and stop at the first failure. Run the full suite once at the end, without stopping early, so every failure is reported.
- Check the runner's slowest-test report for the tests you added, and fix the slow ones before you finish.
- Never delete, skip, or weaken a test to save time.

## Test Runner Settings

Follow the project's existing runner and version. Check the current documentation before you add a setting. Fake clocks often apply to a whole test file or process, so do not combine one with concurrent tests that share it.

| Ecosystem | Parallel runs | Control time with | Stop early / find slow tests |
|---|---|---|---|
| **Vitest** | Files by default; `describe.concurrent` within a file, only for async tests that share no state | `vi.useFakeTimers()` | `--bail=1` / `slowTestThreshold` |
| **Jest** | Files by default; avoid `--runInBand` | `jest.useFakeTimers()` | `--bail` / `--verbose` |
| **pytest** | `pytest-xdist`: `-n auto` | `time-machine` or `freezegun`; patch or inject `sleep` | `-x` / `--durations=10` |
| **Go** | Packages by default; `t.Parallel()` within a package, not with `t.Setenv` or `t.Chdir` | `testing/synctest` or an injected clock | `-failfast` / `-json` |
| **.NET** | xUnit: test classes by default. NUnit: `[Parallelizable]`. MSTest: `[assembly: Parallelize]` | `TimeProvider` with `FakeTimeProvider` | xUnit: `stopOnFail` / `--logger "console;verbosity=normal"` |
| **JUnit 5** | `junit.jupiter.execution.parallel.enabled=true`, plus a concurrent default mode | Injected `Clock`; Awaitility for real async work | Gradle `--fail-fast` / the build's test report |
| **Kotlin** | As JUnit 5 | `runTest` with virtual time | As JUnit 5 |
| **Rust** | Threads by default; `cargo nextest` for a process per test | `tokio::time::pause()` or an injected clock | nextest stops on failure by default / `slow-timeout` |
| **C++** | `ctest -j`; one CTest entry per test, or shards | Injected clock | `--stop-on-failure` / CTest times |
| **Ruby** | Rails: `parallelize`. RSpec: the `parallel_tests` gem | `travel_to` or Timecop | RSpec: `--fail-fast` / `--profile` |
| **PHP** | ParaTest, or Pest `--parallel` | Injected PSR-20 clock; Laravel `travel()` | `--stop-on-failure` / Pest `--profile` |
| **Swift** | Swift Testing: by default. XCTest: `swift test --parallel` | Injected `Clock` | The test report |

---

## Process

### 1. Analyze the Source Code

Before writing any tests, systematically analyze the implementation:

- **Read every file** listed in the feature spec's "Files" section.
- **Identify all functions/methods** with logic worth testing (see the DO Test table above).
- **Map branching paths**: for each function, count the branches (if/else, switch, try/catch, early returns). Each branch is a potential test case.
- **Identify dependencies**: what does each unit depend on? These become mocks/stubs.
- **Spot edge cases**: nulls, empty collections, boundary values, Unicode, negative numbers, overflow, concurrent access.

### 2. Classify Files for Coverage

For every file in the feature:

1. **Testable** — Contains logic. Generate unit tests.
2. **Excludable** — Contains no behavior (DTOs, config, re-exports, generated code). Mark for coverage exclusion.
3. **Partially testable** — Some methods have logic, others are trivial. Test the logic, exclude the rest inline.

Document this classification in the output spec.

### 3. Design Test Cases

For each testable unit, design test cases using the following categories:

| Category | What to Cover |
|---|---|
| **Happy Path** | The primary success scenario with valid inputs producing expected output |
| **Edge Cases** | Boundary values, empty inputs, single-element collections, max/min values |
| **Error Cases** | Invalid inputs, null/undefined, type mismatches, thrown exceptions |
| **Boundary Conditions** | Off-by-one, exactly-at-limit, just-over-limit, zero, negative |
| **State Transitions** | Before/after states for stateful objects, idempotency checks |
| **Guard Clauses** | Early returns, precondition checks, authorization gates |
| **Time & Concurrency** | Timeouts, retries, backoff, expiry, cancellation, and overlapping calls, driven by a fake clock or a controlled order |

### 4. Generate Tests

For each test case:

- Follow the **Arrange-Act-Assert (AAA)** pattern (or Given-When-Then if the project prefers BDD style).
- Use the project's existing test framework and conventions.
- Use **realistic test data** — not `"foo"`, `"bar"`, `"test"`. Use names, emails, amounts that reflect actual usage.
- Mock **external dependencies** (database, HTTP, file system) — keep the test isolated.
- Test **one behavior per test** — a test name should describe exactly what it verifies.
- Include **negative tests** — what happens when things go wrong?
- Meet every rule in [Test Quality](#test-quality).

### 5. Map to Feature Spec *(Mode B only)*

When operating in **Feature Context mode**, every generated test should reference the FEAT-ID or TASK-ID it validates:

```
// Tests FEAT-001 / TASK-001.3: Email validation rejects invalid formats
test("should reject email without @ symbol", () => { ... });
```

In **Standalone mode**, omit TASK-ID comments. Tests are self-contained and not tied to a spec.

### 6. Update Coverage Configuration

After classifying files:

- Update the project's coverage config to exclude non-testable files.
- Add inline exclusion comments for partially testable files.
- Document all exclusions in the output spec with justification.

---

## Output: `.spec-lite/features/unit_tests_<feature_name>.md`

### Output Template

```markdown
<!-- Generated by spec-lite | skill: write-unit-tests | date: {{date}} -->

# Unit Tests: {{feature_name or file_name}}

<!-- Mode A (Standalone): omit Feature and Source Plan fields below -->
**Feature**: FEAT-{{id}} *(Mode B only)*
**Source Plan**: `.spec-lite/{{plan_filename}}` *(Mode B only)*
**Date**: {{date}}
**Test Framework**: {{framework}}
**Coverage Tool**: {{coverage_tool}}

## Coverage Classification

### Testable Files (Generate Tests)

| File | Functions / Methods | Branches | Test Cases |
|------|-------------------|----------|------------|
| `{{file_path}}` | {{n}} | {{n}} | {{n}} |

### Excluded Files (No Behavior)

| File | Reason | Exclusion Method |
|------|--------|-----------------|
| `{{file_path}}` | {{e.g., "Anemic DTO — no logic"}} | {{e.g., "[ExcludeFromCodeCoverage]"}} |

### Partially Testable Files

| File | Tested | Excluded (inline) | Reason |
|------|--------|-------------------|--------|
| `{{file_path}}` | `{{method1}}, {{method2}}` | `{{getter1}}, {{constructor}}` | {{reason}} |

## Test Coverage Map *(Mode B — Feature Context only)*

> Omit this section in Standalone mode.

| TASK-ID | Description | Test Cases | Status |
|---------|------------|------------|--------|
| TASK-{{id}}.1 | {{task description}} | {{n}} cases | {{Designed / Implemented}} |
| TASK-{{id}}.2 | {{task description}} | {{n}} cases | {{Designed / Implemented}} |

## Test Suites

### Suite: {{module or class name}}

#### Test: {{test_name}}
- **TASK-ID**: TASK-{{id}}
- **Category**: {{Happy Path / Edge Case / Error Case / Boundary Condition / State Transition / Guard Clause / Time & Concurrency}}
- **Unit Under Test**: `{{function_or_method_name}}`
- **Setup**: {{what mocks or fixtures are needed}}
- **Input**: {{the input values or state}}
- **Expected**: {{expected output or behavior}}
- **Assertions**:
  - {{assertion 1 — e.g., "Returns calculated discount of 15%"}}
  - {{assertion 2 — e.g., "Does not call payment gateway"}}

```{{language}}
{{complete test code}}
```

#### Test: {{test_name}}
...

### Suite: {{another module or class}}

#### Test: {{test_name}}
...

## Mocks & Fixtures

### {{mock_or_fixture_name}}
- **Purpose**: {{what it replaces or sets up}}
- **Used by**: {{which test suites}}

```{{language}}
{{mock/fixture code}}
```

## Coverage Exclusion Changes

### Files Excluded

```{{config_language}}
{{coverage config changes — e.g., additions to .coveragerc, package.json, etc.}}
```

### Inline Exclusions

| File | Line(s) | Exclusion | Reason |
|------|---------|-----------|--------|
| `{{file_path}}` | {{line range}} | `{{pragma/comment}}` | {{reason}} |

## Run Instructions

```bash
{{command to run unit tests, in parallel where the project supports it — e.g., "npm run test:unit" or "pytest -n auto tests/unit/"}}
```

```bash
{{command to run coverage — e.g., "npm run test:coverage" or "pytest --cov=src tests/unit/"}}
```

**Run time**: {{total time}}. **Slowest new tests**: {{test and time; the reason for any unit test over 1 s}}
```

---

## Constraints

- **Do NOT** duplicate integration tests. If something requires a running database, external API, or multi-service interaction, it belongs in integration tests — not here.
- **Do NOT** write tautological tests. Testing that a getter returns the value it was set to, or that a constructor assigns its parameters, is noise. Skip it and exclude from coverage.
- **Do NOT** test framework internals. Don't test that Django's ORM saves correctly or that Express routes are registered. Test *your* logic that uses those frameworks.
- **Do NOT** create flaky tests. No real network calls, no timing-dependent assertions, no filesystem side effects without cleanup.
- **Do NOT** mock the unit under test. Mock its *dependencies*, not the thing you're testing.
- **Do** match the project's existing test conventions (file naming, describe/it structure, fixture patterns, assertion style).
- **Do** use realistic test data that reflects actual usage patterns.
- **Do** test every meaningful branch — aim for branch coverage, not just line coverage.
- **Do** reference TASK-IDs from the feature spec so coverage can be traced back to requirements.
- **Do** update coverage configuration to exclude files with no testable behavior.
- **Do** design for CI — tests should run in parallel, in isolation, with no manual setup required.

---

## What's Next?

Follow the orchestrator format. Suggest consolidated **Review**, integration tests, or the next feature's unit tests based on remaining coverage.
