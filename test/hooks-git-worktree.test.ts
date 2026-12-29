import { describe, expect, it } from "vitest";
import path from "node:path";
import os from "node:os";
import fs from "fs-extra";
import { runEvent } from "../src/hooks/runner.js";
import { git, GIT_WORKFLOW_HOOKS } from "../src/hooks/builtins/git-workflow.js";
import * as workflow from "../src/hooks/builtins/git-workflow.js";
import { loadRegistry } from "../src/hooks/registry.js";
import {
  useGitWorkspace,
  temp,
  root,
  remote,
  featureDir,
  otherDir,
  featureTree,
  configure,
  prepareHook,
  prepare,
  ignored,
} from "./support/git-workspace.js";

useGitWorkspace();

describe("prepare-worktree", () => {
  it("keeps equal plan basenames in distinct directories on distinct Git workflows", async () => {
    await configure([prepareHook()]);
    await fs.outputFile(path.join(root, "a/plan_orders.md"), "# A\n");
    await fs.outputFile(path.join(root, "b/plan_orders.md"), "# B\n");
    const first = await prepare({ plan: "a/plan_orders.md" });
    const second = await prepare({ plan: "b/plan_orders.md" });
    expect(first.exitCode).toBe(0);
    expect(second.exitCode).toBe(0);
    expect(first.payload.worktree?.identity).not.toBe(
      second.payload.worktree?.identity
    );
    expect(first.payload.worktree?.path).not.toBe(
      second.payload.worktree?.path
    );
  });
  it("maps absolute, ./ and relative spellings of one plan to the same workflow (REV-008)", () => {
    const cwd = path.join(os.tmpdir(), "consumer");
    const forms = [
      ".spec-lite/plan_orders.md",
      "./.spec-lite/plan_orders.md",
      path.join(cwd, ".spec-lite", "plan_orders.md"),
    ];
    expect(
      new Set(
        forms.map((plan) => workflow.workItem({ plan, cwd } as never).name)
      ).size
    ).toBe(1);
    expect(
      workflow.workItem({ plan: ".spec-lite/plan_orders.md", cwd } as never)
        .name
    ).toBe("plan-orders");
    const nested = [
      path.join(cwd, "docs", "plan_orders.md"),
      "docs/plan_orders.md",
    ];
    expect(
      new Set(
        nested.map((plan) => workflow.workItem({ plan, cwd } as never).name)
      ).size
    ).toBe(1);
  });
  it("ships all three new hooks disabled", async () => {
    const registry = await loadRegistry(root, { includeDisabled: true });
    for (const name of GIT_WORKFLOW_HOOKS)
      expect(registry.hooks.find((hook) => hook.name === name)?.enabled).toBe(
        false
      );
    expect((await loadRegistry(root)).hooks.map((hook) => hook.name)).toEqual([
      "capture-baseline",
      "capture-changeset",
    ]);
  });

  it("creates the feature branch, carries its specs, captures the baseline there, and edits no tracked file", async () => {
    await configure([prepareHook()]);
    await fs.writeFile(path.join(root, "code.txt"), "parent dirt\n");
    const report = await prepare();
    expect(report.exitCode).toBe(0);
    const tree = report.payload.worktree!;
    expect(tree.path).toBe(path.join(root, ".worktrees", featureTree));
    expect(tree.branch).toBe(`ft/${featureTree}`);
    expect(tree.identity).toBe("feature:FEAT-020");
    expect(tree.fromBranch).toBe("main");
    expect(report.payload.cwd).toBe(tree.path);
    expect(await fs.readFile(path.join(tree.path, "code.txt"), "utf8")).toBe(
      "base\n"
    );
    expect(
      await fs.pathExists(path.join(tree.path, featureDir, "spec.md"))
    ).toBe(true);
    expect(
      await fs.pathExists(path.join(tree.path, ".spec-lite", "hooks.json"))
    ).toBe(true);
    const changeset = await fs.readJson(
      path.join(tree.path, featureDir, "changeset.json")
    );
    expect(changeset.baseline.sha).toBe(await git(root, ["rev-parse", "main"]));
    expect(changeset.baseline.workflow).toBe(
      `${tree.branch}@${tree.initialHead}`
    );
    expect(
      await fs.pathExists(path.join(root, featureDir, "changeset.json"))
    ).toBe(false);
    // H4: ignored through .git/info/exclude; .gitignore is untouched in both checkouts.
    expect(await ignored(root, ".worktrees/x/file")).toBe(true);
    expect(await ignored(tree.path, `${featureDir}/hooks.log.jsonl`)).toBe(
      true
    );
    expect(await fs.readFile(path.join(root, ".gitignore"), "utf8")).toBe(
      "node_modules/\n"
    );
    expect(await fs.readFile(path.join(tree.path, ".gitignore"), "utf8")).toBe(
      "node_modules/\n"
    );
  });

  it("resumes the same worktree from either checkout and from a task, without overwriting work", async () => {
    await configure([prepareHook()]);
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "work in progress\n");
    await git(root, ["switch", "-c", "other"]);
    const again = await prepare();
    expect(again.exitCode).toBe(0);
    expect(again.payload.worktree).toEqual(tree);
    expect(await fs.readFile(path.join(tree.path, "code.txt"), "utf8")).toBe(
      "work in progress\n"
    );
    // Resuming at a task from the main checkout switches to the feature's worktree.
    const task = await runEvent({
      root,
      event: "implement.task.pre",
      featureId: "FEAT-020",
      taskId: "TASK-002",
    });
    expect(task.exitCode).toBe(0);
    expect(task.payload.worktree?.path).toBe(tree.path);
    expect(
      task.results.find((result) => result.name === "capture-baseline")?.status
    ).toBe("ok");
    expect(
      await fs.pathExists(path.join(root, featureDir, "changeset.json"))
    ).toBe(false);
    const inside = await runEvent({
      root: tree.path,
      event: "fix.pre",
      featureId: "FEAT-020",
      extra: { name: "edge-case" },
    });
    expect(inside.exitCode).toBe(0);
    expect(inside.payload.worktree?.path).toBe(tree.path);
    expect(await fs.pathExists(path.join(tree.path, ".worktrees"))).toBe(false);
  });

  it("never creates a worktree for a task: only implement.pre and fix.pre do", async () => {
    await configure([prepareHook()]);
    const task = await runEvent({
      root,
      event: "implement.task.pre",
      featureId: "FEAT-020",
      taskId: "TASK-001",
    });
    expect(task.exitCode).toBe(0);
    expect(task.payload.worktree).toBeUndefined();
    expect(
      task.results.find((result) => result.name === "prepare-worktree")?.message
    ).toContain("No open worktree for FEAT-020 to resume");
    expect(await fs.pathExists(path.join(root, ".worktrees"))).toBe(false);
  });

  it("switches back to a feature's worktree when resuming it from another workflow's worktree", async () => {
    await configure([prepareHook()]);
    const feature = (await prepare()).payload.worktree!;
    const fix = (
      await runEvent({ root, event: "fix.pre", extra: { name: "urgent-bug" } })
    ).payload.worktree!;
    expect(fix.path).not.toBe(feature.path);
    // The fix's worktree has no copy of FEAT-020's spec; the feature resolves in its own worktree.
    const resumed = await runEvent({
      root: fix.path,
      event: "implement.task.pre",
      featureId: "FEAT-020",
      taskId: "TASK-004",
    });
    expect(resumed.exitCode).toBe(0);
    expect(resumed.payload.worktree?.path).toBe(feature.path);
    expect(resumed.payload.feature?.dir).toBe(featureDir);
    expect(
      resumed.results.find((result) => result.name === "capture-baseline")
        ?.status
    ).toBe("ok");
    const restarted = await runEvent({
      root: fix.path,
      event: "implement.pre",
      featureId: "FEAT-020",
    });
    expect(restarted.payload.worktree?.path).toBe(feature.path);
  });

  it("starts from options.fromBranch, or from the remote's tip with fetch", async () => {
    await git(root, ["branch", "develop"]);
    await configure([prepareHook({ fromBranch: "develop" })]);
    const local = await prepare();
    expect(local.payload.worktree?.fromBranch).toBe("develop");
    expect(local.payload.worktree?.initialHead).toBe(
      await git(root, ["rev-parse", "develop"])
    );

    const upstream = path.join(temp, "upstream");
    await git(temp, ["clone", "-b", "main", remote, upstream]);
    await git(upstream, [
      "-c",
      "user.email=a@b.invalid",
      "-c",
      "user.name=A",
      "commit",
      "--allow-empty",
      "-m",
      "remote only",
    ]);
    await git(upstream, ["push", "origin", "main"]);
    await configure([prepareHook({ fromBranch: "main", fetch: true })]);
    const fetched = await runEvent({
      root,
      event: "fix.pre",
      extra: { name: "fresh" },
    });
    expect(fetched.exitCode).toBe(0);
    expect(fetched.payload.worktree?.initialHead).toBe(
      await git(upstream, ["rev-parse", "HEAD"])
    );
  });

  it("names fixes and reviews from stable identifiers, and resumes a fix with or without --feature", async () => {
    await configure([prepareHook()]);
    expect((await runEvent({ root, event: "fix.pre" })).exitCode).toBe(1);
    const fix = await runEvent({
      root,
      event: "fix.pre",
      featureId: "FEAT-020",
      extra: { name: "Auth ISSUE!" },
    });
    expect(fix.payload.worktree?.branch).toBe("fix/auth-issue");
    expect(path.basename(fix.payload.worktree!.path)).toBe("fix-auth-issue");
    const retry = await runEvent({
      root,
      event: "fix.pre",
      extra: { name: "auth-issue" },
    });
    expect(retry.exitCode).toBe(0);
    expect(retry.payload.worktree?.path).toBe(fix.payload.worktree?.path);
    const review = await runEvent({
      root,
      event: "implement.pre",
      extra: { name: "checkout_hardening" },
    });
    expect(review.payload.worktree?.branch).toBe("review/checkout-hardening");
  });

  it("reuses a feature's active workflow for its fixes and reviews, and refuses another feature inside it", async () => {
    await configure([prepareHook()]);
    const tree = (await prepare()).payload.worktree!;
    const fix = await runEvent({
      root,
      event: "fix.pre",
      featureId: "FEAT-020",
      extra: { name: "regression" },
    });
    expect(fix.payload.worktree?.path).toBe(tree.path);
    const review = await runEvent({
      root,
      event: "implement.pre",
      featureId: "FEAT-020",
      extra: { name: "execute_operations" },
    });
    expect(review.payload.worktree?.path).toBe(tree.path);
    await fs.outputFile(
      path.join(tree.path, otherDir, "spec.md"),
      "# Report results\n"
    );
    const other = await runEvent({
      root: tree.path,
      event: "implement.pre",
      featureId: "FEAT-021",
    });
    expect(other.exitCode).toBe(1);
    expect(other.results[0].message).toContain("belongs to feature:FEAT-020");
  });
});
