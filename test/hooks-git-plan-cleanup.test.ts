import { describe, expect, it } from "vitest";
import path from "node:path";
import fs from "fs-extra";
import { runEvent } from "../src/hooks/runner.js";
import { git, localBranchExists } from "../src/hooks/builtins/git-workflow.js";
import {
  cleanupMerged,
  cleanupWorkflow,
  listWorkflows,
} from "../src/hooks/builtins/worktree-lifecycle.js";
import {
  useGitWorkspace,
  root,
  featureDir,
  otherDir,
  featureTree,
  configure,
  prepareHook,
  prHook,
  commitChain,
  fullChain,
  prepare,
  complete,
  customAdapter,
} from "./support/git-workspace.js";

useGitWorkspace();

describe("plan and YOLO workflows", () => {
  async function writePlan(at = root): Promise<void> {
    await fs.outputFile(
      path.join(at, otherDir, "spec.md"),
      "# Report results\n"
    );
    await fs.outputFile(
      path.join(at, ".spec-lite", "plan_orders.md"),
      "| ID | Feature |\n|---|---|\n| FEAT-020 | Execute operations |\n| FEAT-021 | Report results |\n"
    );
  }

  it("runs a plan in one workflow: features join it from any checkout and its PR opens at plan completion", async () => {
    await writePlan();
    const { options, marker } = await customAdapter();
    await configure(fullChain(options));
    const plan = await runEvent({
      root,
      event: "implement.pre",
      extra: { plan: ".spec-lite/plan_orders.md" },
    });
    expect(plan.exitCode).toBe(0);
    const tree = plan.payload.worktree!;
    expect(tree.branch).toBe("plan/orders");
    expect(path.basename(tree.path)).toBe("plan-orders");

    const first = await runEvent({
      root,
      event: "implement.pre",
      featureId: "FEAT-020",
    });
    expect(first.payload.worktree?.path).toBe(tree.path);
    await fs.writeFile(path.join(tree.path, "code.txt"), "feature 20\n");
    const done20 = await complete(tree.path, "Execute operations");
    expect(done20.exitCode).toBe(0);
    expect(done20.results.at(-1)?.message).toContain(
      "created when plan:orders completes"
    );
    expect(await fs.pathExists(marker)).toBe(false);

    // The next feature builds on the first: same branch, FEAT-020's code present.
    const second = await runEvent({
      root,
      event: "implement.pre",
      featureId: "FEAT-021",
    });
    expect(second.payload.worktree?.path).toBe(tree.path);
    const task = await runEvent({
      root,
      event: "implement.task.pre",
      featureId: "FEAT-021",
      taskId: "TASK-001",
    });
    expect(task.payload.worktree?.path).toBe(tree.path);
    expect(await fs.readFile(path.join(tree.path, "code.txt"), "utf8")).toBe(
      "feature 20\n"
    );
    await fs.writeFile(path.join(tree.path, "report.txt"), "feature 21\n");
    expect(
      (
        await runEvent({
          root: tree.path,
          event: "implement.post",
          featureId: "FEAT-021",
          extra: { summary: "Report results" },
        })
      ).exitCode
    ).toBe(0);
    expect(
      (
        await fs.readJson(path.join(tree.path, otherDir, "changeset.json"))
      ).files.map((file: { path: string }) => file.path)
    ).toEqual(["report.txt"]);

    const final = await runEvent({
      root: tree.path,
      event: "implement.post",
      extra: { plan: ".spec-lite/plan_orders.md", summary: "Orders plan" },
    });
    expect(final.exitCode).toBe(0);
    expect((await fs.readJson(marker)).title).toBe(
      "plan_orders.md: Orders plan"
    );
  });

  it("keeps a YOLO run in one workflow; features listed by plans written inside it join it", async () => {
    await configure([prepareHook()]);
    const run = await runEvent({
      root,
      event: "implement.pre",
      extra: { yolo: "yolo-20261006-store" },
    });
    const tree = run.payload.worktree!;
    expect(tree.branch).toBe("yolo/20261006-store");
    await writePlan(tree.path);
    const feature = await runEvent({
      root,
      event: "implement.pre",
      featureId: "FEAT-020",
    });
    expect(feature.payload.worktree?.path).toBe(tree.path);
    const otherPlan = await runEvent({
      root: tree.path,
      event: "implement.pre",
      extra: { plan: ".spec-lite/plan_orders.md" },
    });
    expect(otherPlan.exitCode).toBe(1);
    expect(otherPlan.results[0].message).toContain(
      "belongs to yolo:20261006-store"
    );
  });

  it("gives a feature implemented on its own its own workflow", async () => {
    await writePlan();
    await configure([prepareHook()]);
    expect((await prepare()).payload.worktree?.identity).toBe(
      "feature:FEAT-020"
    );
  });
});

describe("worktree cleanup", () => {
  it("refuses an unmerged workflow, then after merge removes everything and leaves the main checkout ready to pull", async () => {
    // A tracked input with an uncommitted edit (" M"), alongside untracked ones ("??").
    const memory = path.join(root, ".spec-lite", "memory.md");
    await fs.outputFile(memory, "# Memory\n");
    await git(root, ["add", ".spec-lite/memory.md"]);
    await git(root, ["commit", "-m", "memory"]);
    await git(root, ["push", "origin", "main"]);
    await fs.appendFile(memory, "- Prefer small functions\n");
    await configure(commitChain());
    const tree = (await prepare()).payload.worktree!;
    expect(
      await fs.readFile(path.join(tree.path, ".spec-lite", "memory.md"), "utf8")
    ).toContain("small functions");
    await fs.writeFile(path.join(tree.path, "code.txt"), "feature\n");
    expect((await complete(tree.path)).exitCode).toBe(0);
    expect(await listWorkflows(root)).toEqual([
      expect.objectContaining({
        name: featureTree,
        identity: "feature:FEAT-020",
        status: "active",
      }),
    ]);
    await expect(cleanupWorkflow(root, featureTree)).rejects.toThrow(
      "is not merged into main"
    );
    expect((await cleanupMerged(root)).join("\n")).toContain(
      `Skipped ${featureTree}`
    );
    expect(await fs.pathExists(tree.path)).toBe(true);

    await git(root, ["push", "origin", `${tree.branch}:main`]); // merged, as by a PR
    await expect(cleanupWorkflow(tree.path, featureTree)).rejects.toThrow(
      "from the main checkout"
    );
    const done = (await cleanupWorkflow(root, featureTree)).join("\n");
    expect(done).toContain("Removed worktree");
    expect(done).toContain(`Deleted branch ${tree.branch}`);
    expect(done).toContain(`Reset ${featureDir}/spec.md`);
    expect(done).toContain("Reset .spec-lite/memory.md");
    expect(await fs.pathExists(tree.path)).toBe(false);
    expect(await localBranchExists(root, tree.branch)).toBe(false);
    expect(await listWorkflows(root)).toEqual([]);
    // H4: no tracked file was edited and copied specs were reset, so the pull is clean.
    await git(root, ["pull", "--ff-only", "origin", "main"]);
    expect(await fs.readFile(path.join(root, "code.txt"), "utf8")).toBe(
      "feature\n"
    );
    expect(await git(root, ["status", "--porcelain"])).toBe("");

    const next = await prepare();
    expect(next.exitCode).toBe(0);
    expect(next.payload.worktree?.initialHead).toBe(
      await git(root, ["rev-parse", "main"])
    );
  });

  it("accepts a squash merge only when the provider reports that exact commit merged", async () => {
    const { options, marker } = await customAdapter();
    await configure(fullChain(options));
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "feature\n");
    expect((await complete(tree.path)).exitCode).toBe(0);
    const tip = await git(root, ["rev-parse", tree.branch]);
    await fs.writeJson(marker, {
      rows: [
        {
          url: "https://forge.example/pr/123",
          state: "merged",
          headSha: "0".repeat(40),
        },
      ],
    });
    await expect(cleanupWorkflow(root, featureTree)).rejects.toThrow(
      "did not merge"
    );
    expect(await localBranchExists(root, tree.branch)).toBe(true);
    await fs.writeJson(marker, {
      rows: [
        { url: "https://forge.example/pr/123", state: "merged", headSha: tip },
      ],
    });
    // Cleanup needs the PR hook's target and provider, not the hook itself.
    await configure([...commitChain(), prHook(options, { enabled: false })]);
    expect((await cleanupWorkflow(root, featureTree)).join("\n")).toContain(
      "pull request https://forge.example/pr/123 merged"
    );
    expect(await localBranchExists(root, tree.branch)).toBe(false);
  });
});
