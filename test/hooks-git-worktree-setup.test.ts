import { describe, expect, it } from "vitest";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "fs-extra";
import { runEvent } from "../src/hooks/runner.js";
import { git, workflowSlug } from "../src/hooks/builtins/git-workflow.js";
import {
  useGitWorkspace,
  root,
  featureDir,
  featureTree,
  configure,
  prepareHook,
  commitHook,
  commitChain,
  prepare,
  complete,
  ignored,
} from "./support/git-workspace.js";

useGitWorkspace();

describe("prepare-worktree setup and recovery", () => {
  it("fails for a feature ID that does not resolve instead of inventing a name", async () => {
    await configure([prepareHook()]);
    const report = await runEvent({
      root,
      event: "implement.pre",
      featureId: "FEAT-099",
    });
    expect(report.exitCode).toBe(1);
    expect(report.results[0].message).toContain("FEAT-099 was not found");
    expect(await fs.pathExists(path.join(root, ".worktrees"))).toBe(false);
  });

  it("copies only the work's own inputs", async () => {
    await configure([prepareHook()]);
    await fs.outputFile(
      path.join(root, ".spec-lite", "features", "FEAT-099-draft", "spec.md"),
      "# Unrelated draft\n"
    );
    await fs.outputFile(
      path.join(root, ".spec-lite", "TODO.md"),
      "- [ ] unrelated\n"
    );
    await fs.outputFile(
      path.join(root, ".spec-lite", "plan_orders.md"),
      "| FEAT-020 | Execute operations |\n"
    );
    await fs.outputFile(
      path.join(root, ".spec-lite", "plan_other.md"),
      "| FEAT-030 | Other |\n"
    );
    const tree = (await prepare()).payload.worktree!;
    expect(
      await fs.pathExists(path.join(tree.path, featureDir, "spec.md"))
    ).toBe(true);
    expect(
      await fs.pathExists(path.join(tree.path, ".spec-lite", "plan_orders.md"))
    ).toBe(true);
    expect(
      await fs.pathExists(path.join(tree.path, ".spec-lite", "plan_other.md"))
    ).toBe(false);
    expect(
      await fs.pathExists(
        path.join(tree.path, ".spec-lite", "features", "FEAT-099-draft")
      )
    ).toBe(false);
    expect(
      await fs.pathExists(path.join(tree.path, ".spec-lite", "TODO.md"))
    ).toBe(false);
  });

  it("copies the visual identity and only the UX design records the work cites", async () => {
    await configure([prepareHook()]);
    const spec = (file: string) => path.join(root, ".spec-lite", file);
    await fs.appendFile(
      path.join(root, featureDir, "spec.md"),
      "\n**UX Design**: `.spec-lite/ux_design_orders.md`\n"
    );
    await fs.outputFile(
      spec("plan_orders.md"),
      "| FEAT-020 | Execute operations |\n\n**UX Design**: `.spec-lite/ux_design.md`\n"
    );
    const cited = [
      "DESIGN.md",
      "ux_design.md",
      "ux/main/preview.html",
      "ux_design_orders.md",
      "ux/orders/preview.html",
    ];
    const uncited = ["ux_design_admin.md", "ux/admin/preview.html"];
    for (const file of [...cited, ...uncited])
      await fs.outputFile(spec(file), "design\n");

    const tree = (await prepare()).payload.worktree!;
    const copied = (file: string) =>
      fs.pathExists(path.join(tree.path, ".spec-lite", file));
    for (const file of cited) expect(await copied(file), file).toBe(true);
    for (const file of uncited) expect(await copied(file), file).toBe(false);
  });

  it("honors options.worktreeRoot, and later hooks find the worktree without it", async () => {
    await configure([
      prepareHook({ fromBranch: "main", worktreeRoot: "work/trees" }),
      commitHook(),
    ]);
    const tree = (await prepare()).payload.worktree!;
    expect(tree.path).toBe(path.join(root, "work", "trees", featureTree));
    expect(await ignored(root, "work/trees/x")).toBe(true);
    await fs.writeFile(path.join(tree.path, "code.txt"), "task\n");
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

  it("finishes an interrupted setup without resetting the branch, but never a damaged checkout", async () => {
    await configure([prepareHook()]);
    const tree = (await prepare()).payload.worktree!;
    const common = await git(root, [
      "rev-parse",
      "--path-format=absolute",
      "--git-common-dir",
    ]);
    const file = path.join(
      common,
      "spec-lite",
      "worktrees",
      `${featureTree}.json`
    );
    const state = await fs.readJson(file);
    await fs.writeJson(file, { ...state, ready: false });
    await fs.remove(path.join(tree.path, ".spec-lite"));
    const resumed = await prepare();
    expect(resumed.exitCode).toBe(0);
    expect(
      await fs.pathExists(path.join(tree.path, featureDir, "spec.md"))
    ).toBe(true);
    expect((await fs.readJson(file)).ready).toBe(true);

    await fs.writeJson(file, { ...state, ready: false });
    await fs.remove(path.join(tree.path, "code.txt"));
    const damaged = await prepare();
    expect(damaged.exitCode).toBe(1);
    expect(damaged.results[0].message).toContain(
      "unexpected changes (code.txt)"
    );
  });

  it("refuses occupied paths and unrelated existing branches", async () => {
    await configure([prepareHook()]);
    await fs.outputFile(
      path.join(root, ".worktrees", featureTree, "keep.txt"),
      "keep"
    );
    expect((await prepare()).exitCode).toBe(1);
    expect(
      await fs.readFile(
        path.join(root, ".worktrees", featureTree, "keep.txt"),
        "utf8"
      )
    ).toBe("keep");
    await fs.remove(path.join(root, ".worktrees", featureTree));
    await git(root, ["branch", `ft/${featureTree}`]);
    expect((await prepare()).exitCode).toBe(1);
  });

  it("never resumes a removed workflow's branch or starts from its old base", async () => {
    await configure(commitChain());
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "done\n");
    expect((await complete(tree.path)).exitCode).toBe(0);
    // H3: logs are ignored and changeset.json is committed, so a plain remove works.
    expect(await git(tree.path, ["status", "--porcelain"])).toBe("");
    await git(root, ["worktree", "remove", tree.path]);
    const blocked = await prepare();
    expect(blocked.exitCode).toBe(1);
    expect(blocked.results[0].message).toContain(
      `spec-lite worktree cleanup ${featureTree}`
    );
    await git(root, ["branch", "-D", tree.branch]);
    await fs.writeFile(path.join(root, "later.txt"), "later\n");
    await git(root, ["add", "later.txt"]);
    await git(root, ["commit", "-m", "later work"]);
    const fresh = await prepare();
    expect(fresh.exitCode).toBe(0);
    expect(fresh.payload.worktree?.initialHead).toBe(
      await git(root, ["rev-parse", "main"])
    );
    expect(
      await fs.pathExists(path.join(fresh.payload.worktree!.path, "later.txt"))
    ).toBe(true);
  });

  it("takes over a lock left by a process that exited, and waits for a live one", async () => {
    await configure([prepareHook()]);
    const common = await git(root, [
      "rev-parse",
      "--path-format=absolute",
      "--git-common-dir",
    ]);
    const destination = path.join(root, ".worktrees", featureTree);
    const lock = path.join(
      path.resolve(common),
      "spec-lite",
      "locks",
      `${crypto.createHash("sha256").update(destination).digest("hex")}.lock`
    );
    await fs.outputJson(lock, { pid: process.pid, host: os.hostname() });
    const busy = await prepare();
    expect(busy.exitCode).toBe(1);
    expect(busy.results[0].message).toContain(`process ${process.pid}`);
    const exited = spawnSync(process.execPath, ["-e", ""]).pid;
    await fs.outputJson(lock, { pid: exited, host: os.hostname() });
    expect((await prepare()).exitCode).toBe(0);
    expect(await fs.pathExists(lock)).toBe(false);
  });

  it("keeps slugs short and distinct after truncation", () => {
    const slug = workflowSlug(`FEAT-020-${"a".repeat(100)}!`);
    expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug).not.toBe(workflowSlug(`FEAT-020-${"a".repeat(100)}b`));
    expect(() => workflowSlug("!!!")).toThrow();
  });
});
