import { describe, expect, it, vi } from "vitest";
import path from "node:path";
import fs from "fs-extra";
import { runEvent } from "../src/hooks/runner.js";
import { git, GIT_WORKFLOW_HOOKS } from "../src/hooks/builtins/git-workflow.js";
import { validateBuiltinOptions } from "../src/hooks/builtins/options.js";
import { loadRegistry, setHooksEnabled } from "../src/hooks/registry.js";
import type { HookDefinition, HookEntry } from "../src/hooks/types.js";
import {
  useGitWorkspace,
  root,
  featureDir,
  configure,
  enabled,
  prepareHook,
  commitHook,
  prHook,
  github,
  commitChain,
  fullChain,
  prepare,
  complete,
  customAdapter,
} from "./support/git-workspace.js";

useGitWorkspace();

describe("commit-progress", () => {
  it("rejects forced staging of hook logs and tracked runtime artifacts without discarding them", async () => {
    await configure(commitChain());
    const tree = (await prepare()).payload.worktree!;
    const log = `${featureDir}/hooks.log.jsonl`;
    await git(tree.path, ["add", "--force", "--", log]);
    const rejected = await runEvent({
      root: tree.path,
      event: "implement.task.post",
      featureId: "FEAT-020",
      taskId: "TASK-001",
    });
    expect(rejected.exitCode).toBe(1);
    expect(
      rejected.results.find((item) => item.name === "commit-progress")?.message
    ).toContain("Unstage hook logs");
    expect(await fs.pathExists(path.join(tree.path, log))).toBe(true);
    await git(tree.path, ["reset", "--", log]);
    await fs.outputFile(
      path.join(
        tree.path,
        "dist/decisions/d-0123456789abcdef0123/decision.json"
      ),
      "{}"
    );
    await git(tree.path, [
      "add",
      "--force",
      "--",
      "dist/decisions/d-0123456789abcdef0123/decision.json",
    ]);
    const runtime = await runEvent({
      root: tree.path,
      event: "implement.task.post",
      featureId: "FEAT-020",
      taskId: "TASK-002",
    });
    expect(runtime.exitCode).toBe(1);
    expect(
      runtime.results.find((item) => item.name === "commit-progress")?.message
    ).toContain("runtime artifacts");
    expect(
      await fs.pathExists(
        path.join(
          tree.path,
          "dist/decisions/d-0123456789abcdef0123/decision.json"
        )
      )
    ).toBe(true);
  });
  it("commits each task once with its changeset, never commits logs, and pushes on completion", async () => {
    await configure(commitChain());
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(root, "code.txt"), "parent dirt\n");
    await fs.writeFile(path.join(tree.path, "code.txt"), "task one\n");
    const task = {
      root: tree.path,
      event: "implement.task.post",
      featureId: "FEAT-020",
      taskId: "TASK-001",
      extra: { summary: "Changed code" },
    };
    expect((await runEvent(task)).exitCode).toBe(0);
    const first = await git(tree.path, ["rev-parse", "HEAD"]);
    expect(await git(tree.path, ["log", "-1", "--format=%s"])).toBe(
      "FEAT-020 TASK-001: Changed code"
    );
    const committed = await git(tree.path, [
      "show",
      "--format=",
      "--name-only",
      "HEAD",
    ]);
    expect(committed).toContain(`${featureDir}/changeset.json`);
    expect(committed).not.toContain("hooks.log.jsonl");
    // H3: a retry rewrites changeset.json identically, so there is nothing to commit.
    expect((await runEvent(task)).exitCode).toBe(0);
    expect(await git(tree.path, ["rev-parse", "HEAD"])).toBe(first);
    expect(await git(tree.path, ["status", "--porcelain"])).toBe("");
    expect(
      await git(tree.path, ["ls-remote", "--heads", "origin", tree.branch])
    ).toBe("");
    expect(await fs.readFile(path.join(root, "code.txt"), "utf8")).toBe(
      "parent dirt\n"
    );

    expect((await complete(tree.path, "Finished feature")).exitCode).toBe(0);
    expect(await git(tree.path, ["rev-parse", "HEAD"])).toBe(first);
    expect(
      await git(tree.path, ["ls-remote", "--heads", "origin", tree.branch])
    ).toContain(first);
    expect((await complete(tree.path, "Finished feature")).exitCode).toBe(0);
    expect(await git(tree.path, ["rev-parse", "HEAD"])).toBe(first);
  });

  it("stages deletions and new files, and commits and pushes a completed fix", async () => {
    await configure(commitChain());
    const tree = (
      await runEvent({ root, event: "fix.pre", extra: { name: "auth-issue" } })
    ).payload.worktree!;
    await fs.remove(path.join(tree.path, "code.txt"));
    await fs.writeFile(path.join(tree.path, "new.txt"), "replacement\n");
    const report = await runEvent({
      root: tree.path,
      event: "fix.post",
      extra: { name: "auth-issue", summary: "Fix auth issue" },
    });
    expect(report.exitCode).toBe(0);
    const changes = await git(tree.path, [
      "show",
      "--format=",
      "--name-status",
      "HEAD",
    ]);
    expect(changes).toContain("D\tcode.txt");
    expect(changes).toContain("A\tnew.txt");
    expect(
      await git(tree.path, ["ls-remote", "--heads", "origin", tree.branch])
    ).not.toBe("");
  });

  it("applies options.commitMessage", async () => {
    await configure(
      commitChain({ commitMessage: "feat(${id}): ${summary} [${task:-final}]" })
    );
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "task\n");
    await runEvent({
      root: tree.path,
      event: "implement.task.post",
      featureId: "FEAT-020",
      taskId: "TASK-001",
      extra: { summary: "Changed code" },
    });
    expect(await git(tree.path, ["log", "-1", "--format=%s"])).toBe(
      "feat(FEAT-020): Changed code [TASK-001]"
    );
  });

  it("keeps working while the main checkout is detached", async () => {
    await configure(commitChain());
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "task\n");
    await git(root, ["checkout", "--detach"]);
    expect(
      (
        await runEvent({
          root: tree.path,
          event: "implement.task.post",
          featureId: "FEAT-020",
          taskId: "TASK-001",
        })
      ).exitCode
    ).toBe(0);
  });

  it("refuses to commit in the main checkout, and names the worktree the work belongs to", async () => {
    await configure(commitChain());
    const head = await git(root, ["rev-parse", "HEAD"]);
    const report = await runEvent({
      root,
      event: "fix.post",
      extra: { summary: "Done" },
    });
    expect(report.exitCode).toBe(1);
    expect(await git(root, ["rev-parse", "HEAD"])).toBe(head);
    const tree = (await prepare()).payload.worktree!;
    const misplaced = await runEvent({
      root,
      event: "implement.task.post",
      featureId: "FEAT-020",
      taskId: "TASK-001",
    });
    expect(misplaced.exitCode).toBe(1);
    expect(misplaced.results.at(-1)?.message).toContain(
      `This work belongs to ${tree.path}`
    );
    expect(await git(root, ["rev-parse", "HEAD"])).toBe(head);
  });

  it("refuses to push a branch with no work outside .spec-lite", async () => {
    await configure(commitChain());
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(
      path.join(root, "code.txt"),
      "edited in the wrong checkout\n"
    );
    const report = await complete(tree.path);
    expect(report.exitCode).toBe(1);
    expect(report.results.at(-1)?.message).toContain(
      "no changes outside .spec-lite"
    );
    expect(
      await git(tree.path, ["ls-remote", "--heads", "origin", tree.branch])
    ).toBe("");
  });

  it("stops the chain after a failed push", async () => {
    await configure([
      ...commitChain({ remote: "missing" }),
      {
        name: "after-push",
        events: ["implement.post"],
        type: "prompt",
        prompt: "Should not run",
        order: 300,
      },
    ]);
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "done\n");
    const report = await complete(tree.path);
    expect(report.exitCode).toBe(1);
    expect(report.results.some((result) => result.name === "after-push")).toBe(
      false
    );
  });
});

describe("workflow validation", () => {
  it("rejects hand-written entries that break the chain, before anything runs", async () => {
    const check = async (hooks: HookDefinition[], expected: string) => {
      await configure(hooks);
      const messages = (await loadRegistry(root)).issues
        .filter((issue) => issue.level === "error")
        .map((issue) => issue.message)
        .join("\n");
      expect(messages).toContain(expected);
    };
    await check(
      [prepareHook({ fromBranch: "main", branch: "develop" })],
      `must NOT have additional properties ("branch")`
    );
    await check(
      [
        {
          name: "lint",
          events: ["implement.post"],
          type: "command",
          run: "npm run lint",
          options: {},
        },
      ],
      "only builtin hooks take options"
    );
    await check(
      [enabled("capture-baseline", { options: { fromBranch: "main" } })],
      "takes no options"
    );
    await check(
      [
        {
          name: "prepare-worktree",
          type: "builtin",
          events: ["implement.pre", "implement.task.pre", "fix.pre"],
          onFailure: "abort",
        },
      ],
      "must run first on implement.pre"
    );
    await check(
      [prepareHook(), commitHook()].map((hook, i) =>
        i ? hook : { ...hook, onFailure: "warn" as const }
      ),
      '"onFailure": "abort"'
    );
    await check(
      [enabled("prepare-worktree", { events: ["implement.pre"] })],
      "must subscribe to implement.task.pre, fix.pre"
    );
    await check(
      [{ ...prepareHook(), events: ["implement.pre"] } as HookEntry],
      `("events"): an entry without "type" configures an existing hook`
    );
    await check(
      [{ name: "lint", enabled: true }],
      `"lint" in the project registry has no "type"`
    );
    await check([commitHook()], "commit-progress needs prepare-worktree");
    await check(
      [...commitChain(), prHook(github, { order: 150 })],
      "must run after commit-progress"
    );
    await check(
      [...commitChain(), enabled("create-pull-request")],
      "options.targetBranch is required"
    );
    const report = await prepare();
    expect(report.exitCode).toBe(2);
    expect(await fs.pathExists(path.join(root, ".worktrees"))).toBe(false);
  });

  it("validates each builtin's own options", () => {
    const prepareReport = validateBuiltinOptions("prepare-worktree", {
      fetch: true,
      branch: "x",
      remote: "-x",
      worktreeRoot: ".",
    });
    const errors = prepareReport.errors.join("\n");
    expect(errors).toContain("options.branch is not a prepare-worktree option");
    expect(errors).toContain("options.remote cannot start with a hyphen");
    expect(errors).toContain("options.fetch needs options.fromBranch");
    expect(errors).toContain("options.worktreeRoot");
    expect(prepareReport.warnings.join("\n")).toContain(
      "fromBranch is not set"
    );
    expect(
      validateBuiltinOptions("commit-progress", {
        commitMessage: "${feature}: ${summary}",
      }).errors.join("\n")
    ).toContain("${feature}");
    expect(
      validateBuiltinOptions("create-pull-request", {
        provider: "command",
        targetBranch: "main",
        command: ["node"],
      }).errors.join("\n")
    ).toContain("lookupCommand");
    expect(validateBuiltinOptions("create-pull-request", github)).toEqual({
      errors: [],
      warnings: [],
    });
    expect(validateBuiltinOptions("capture-baseline", { x: 1 }).errors).toEqual(
      ["This builtin takes no options."]
    );
  });

  it("enables the workflow in one command and refuses changes that would break it", async () => {
    const file = path.join(root, ".spec-lite", "hooks.json");
    await expect(
      setHooksEnabled(root, ["commit-progress"], true)
    ).rejects.toThrow("needs prepare-worktree");
    await expect(
      setHooksEnabled(root, [...GIT_WORKFLOW_HOOKS], true)
    ).rejects.toThrow("options.targetBranch is required");
    expect(await fs.pathExists(file)).toBe(false);
    await setHooksEnabled(root, ["prepare-worktree", "commit-progress"], true);
    expect((await loadRegistry(root)).hooks.map((hook) => hook.name)).toContain(
      "commit-progress"
    );
    await expect(
      setHooksEnabled(root, ["prepare-worktree"], false)
    ).rejects.toThrow("needs prepare-worktree");
    await setHooksEnabled(root, ["commit-progress", "prepare-worktree"], false);
    expect((await loadRegistry(root)).hooks.map((hook) => hook.name)).toEqual([
      "capture-baseline",
      "capture-changeset",
    ]);
  });
});

describe("temporary hook suppression", () => {
  it.each(["skip", "env"])(
    "suppresses Git workflows through %s without editing the registry",
    async (mode) => {
      const { options } = await customAdapter();
      await configure(fullChain(options));
      const file = path.join(root, ".spec-lite", "hooks.json");
      const before = await fs.readFile(file, "utf8");
      if (mode === "env")
        vi.stubEnv("SPEC_LITE_SKIP_HOOKS", GIT_WORKFLOW_HOOKS.join(","));
      const skip = mode === "skip" ? [...GIT_WORKFLOW_HOOKS] : undefined;
      const report = await runEvent({
        root,
        event: "implement.pre",
        featureId: "FEAT-020",
        skip,
      });
      expect(report.exitCode).toBe(0);
      expect(
        report.results.find((result) => result.name === "prepare-worktree")
          ?.status
      ).toBe("skipped");
      expect(
        report.results.find((result) => result.name === "capture-baseline")
          ?.status
      ).toBe("ok");
      expect(await fs.pathExists(path.join(root, ".worktrees"))).toBe(false);
      expect(await fs.readFile(file, "utf8")).toBe(before);
      const completion = await runEvent({
        root,
        event: "implement.post",
        featureId: "FEAT-020",
        skip,
        extra: { summary: "Done" },
      });
      expect(completion.exitCode).toBe(0);
      expect(
        completion.results.find(
          (result) => result.name === "create-pull-request"
        )?.status
      ).toBe("skipped");
    }
  );

  it("runs the Git workflow in a loop run like anywhere else", async () => {
    await configure([prepareHook()]);
    const report = await prepare({ mode: "loop" });
    expect(
      report.results.find((result) => result.name === "prepare-worktree")
        ?.status
    ).toBe("ok");
    expect(report.payload.worktree).toBeDefined();
  });
});
