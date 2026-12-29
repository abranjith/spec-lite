import { describe, expect, it, vi } from "vitest";
import path from "node:path";
import fs from "fs-extra";
import { runEvent } from "../src/hooks/runner.js";
import { git, programInvocation } from "../src/hooks/builtins/git-workflow.js";
import * as workflow from "../src/hooks/builtins/git-workflow.js";
import { cleanupWorkflow } from "../src/hooks/builtins/worktree-lifecycle.js";
import type { PullRequestOptions } from "../src/hooks/types.js";
import {
  useGitWorkspace,
  temp,
  root,
  featureTree,
  configure,
  enabled,
  commitChain,
  fullChain,
  prepare,
  complete,
  customAdapter,
} from "./support/git-workspace.js";

useGitWorkspace();

describe("create-pull-request", () => {
  async function finishedFeature(options: PullRequestOptions) {
    await configure(fullChain(options));
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "finished\n");
    return tree;
  }

  it("requires an explicit target and provider, and fails before creating a worktree", async () => {
    await configure([...commitChain(), enabled("create-pull-request")]);
    const report = await prepare();
    expect(report.exitCode).toBe(2);
    expect(report.registryIssues.join("\n")).toContain(
      "options.targetBranch is required"
    );
    expect(await fs.pathExists(path.join(root, ".worktrees"))).toBe(false);
  });

  it("creates once using a custom provider and returns cleanup guidance on retries", async () => {
    const { options, marker } = await customAdapter();
    const tree = await finishedFeature(options);
    const first = await runEvent({
      root: tree.path,
      event: "implement.post",
      featureId: "FEAT-020",
      extra: { summary: "Execute operations" },
      skip: ["inactive-hook"],
    });
    expect(first.exitCode).toBe(0);
    const data = await fs.readJson(marker);
    expect(data.creates).toBe(1);
    expect(data.head).toBe(tree.branch);
    expect(data.base).toBe("main");
    expect(data.title).toBe("FEAT-020: Execute operations");
    expect(data.body).toContain("Execute operations");
    expect(data.depth).toBe("1");
    expect(data.skip).toBe("inactive-hook");
    expect(first.results.at(-1)?.message).toContain(
      `spec-lite worktree cleanup ${featureTree}`
    );
    const second = await complete(tree.path, "Execute operations");
    expect(second.exitCode).toBe(0);
    expect(second.results.at(-1)?.message).toContain("Existing pull request");
    expect((await fs.readJson(marker)).creates).toBe(1);
  });

  it("recovers a lost creation response by querying again instead of creating twice", async () => {
    const { options, marker } = await customAdapter("lost-response");
    const tree = await finishedFeature(options);
    expect((await complete(tree.path)).exitCode).toBe(0);
    expect((await complete(tree.path)).exitCode).toBe(0);
    expect((await fs.readJson(marker)).creates).toBe(1);
  });

  it("does not create when the branch has not been pushed or the lookup fails", async () => {
    const { options, marker } = await customAdapter();
    const tree = await finishedFeature(options);
    const unpushed = await runEvent({
      root: tree.path,
      event: "implement.post",
      featureId: "FEAT-020",
      extra: { summary: "Done" },
      skip: ["commit-progress"],
    });
    expect(unpushed.exitCode).toBe(1);
    expect(unpushed.results.at(-1)?.message).toContain(
      "Push the completed branch"
    );
    const failing = [
      options.lookupCommand![0],
      options.lookupCommand![1],
      "lookup-failed",
      marker,
    ];
    await configure(
      fullChain({ ...options, lookupCommand: failing }),
      tree.path
    );
    expect((await complete(tree.path)).exitCode).toBe(1);
    expect(await fs.pathExists(marker)).toBe(false);
  });

  it("opens the PR on the remote commit-progress pushed to, and cleanup checks the same one", async () => {
    const fork = path.join(temp, "fork.git");
    await git(root, ["init", "--bare", "-b", "main", fork]);
    await git(root, ["remote", "add", "fork", fork]);
    await git(root, ["push", "fork", "main"]);
    const { options, marker } = await customAdapter();
    await configure(fullChain(options, { remote: "fork" }));
    const tree = (await prepare()).payload.worktree!;
    await fs.writeFile(path.join(tree.path, "code.txt"), "finished\n");
    expect((await complete(tree.path)).exitCode).toBe(0);
    expect((await fs.readJson(marker)).remote).toBe("fork");
    expect(
      await git(root, ["ls-remote", "--heads", "fork", tree.branch])
    ).not.toBe("");
    expect(
      await git(root, ["ls-remote", "--heads", "origin", tree.branch])
    ).toBe("");
    await git(root, ["push", "fork", `${tree.branch}:main`]);
    expect((await cleanupWorkflow(root, featureTree)).join("\n")).toContain(
      "merged into main"
    );
  });

  it("refuses to push new work onto a merged pull request, but treats an unchanged retry as done", async () => {
    const { options, marker } = await customAdapter();
    const tree = await finishedFeature(options);
    expect((await complete(tree.path)).exitCode).toBe(0);
    const head = await git(tree.path, ["rev-parse", "HEAD"]);
    await fs.writeJson(marker, {
      rows: [
        { url: "https://forge.example/pr/123", state: "merged", headSha: head },
      ],
    });
    const retry = await complete(tree.path);
    expect(retry.exitCode).toBe(0);
    expect(retry.results.at(-1)?.message).toContain(
      "Existing merged pull request"
    );
    await fs.writeFile(path.join(tree.path, "code.txt"), "more work\n");
    const more = await complete(tree.path);
    expect(more.exitCode).toBe(1);
    expect(more.results.at(-1)?.message).toContain(
      "is merged, and the branch has commits it does not contain"
    );
  });

  it("prefers an open pull request over older closed ones", async () => {
    const { options, marker } = await customAdapter();
    const tree = await finishedFeature(options);
    await fs.writeJson(marker, {
      rows: [
        {
          url: "https://forge.example/pr/1",
          state: "closed",
          headSha: "0".repeat(40),
        },
        { url: "https://forge.example/pr/2", state: "open" },
      ],
    });
    const report = await complete(tree.path);
    expect(report.exitCode).toBe(0);
    expect(report.results.at(-1)?.message).toContain(
      "Existing pull request: https://forge.example/pr/2"
    );
  });

  it.each(["github", "azure-devops"] as const)(
    "queries and creates through the %s adapter, then reuses its PR",
    async (provider) => {
      const tree = await finishedFeature({ provider, targetBranch: "main" });
      const realGit = workflow.git;
      vi.spyOn(workflow, "git").mockImplementation(
        (directory, args, timeout) => {
          if (args[0] === "remote" && args[1] === "get-url")
            return Promise.resolve(
              provider === "github"
                ? "https://github.com/team/repo.git"
                : "https://dev.azure.com/team/project/_git/repo"
            );
          return realGit(directory, args, timeout);
        }
      );
      let created = false;
      const program = vi
        .spyOn(workflow, "runProgram")
        .mockImplementation(async (_directory, bin, args) => {
          expect(bin).toBe(provider === "github" ? "gh" : "az");
          if (args.includes("list")) {
            if (!created) return "[]";
            return JSON.stringify([
              provider === "github"
                ? { url: "https://github.com/team/repo/pull/1", state: "OPEN" }
                : { pullRequestId: 1, status: "active" },
            ]);
          }
          expect(args).toContain(
            provider === "github" ? "--base" : "--target-branch"
          );
          expect(args).toContain("main");
          expect(args).toContain(tree.branch);
          created = true;
          return provider === "github"
            ? "https://github.com/team/repo/pull/1"
            : JSON.stringify({ pullRequestId: 1 });
        });
      expect((await complete(tree.path)).exitCode).toBe(0);
      expect((await complete(tree.path)).exitCode).toBe(0);
      expect(
        program.mock.calls.filter((call) => call[2].includes("create"))
      ).toHaveLength(1);
    }
  );

  it("skips PR creation when the target already contains the branch", async () => {
    const { options, marker } = await customAdapter();
    const tree = await finishedFeature(options);
    expect(
      (
        await runEvent({
          root: tree.path,
          event: "implement.post",
          featureId: "FEAT-020",
          extra: { summary: "Done" },
          skip: ["create-pull-request"],
        })
      ).exitCode
    ).toBe(0);
    await git(root, ["push", "origin", `${tree.branch}:main`]);
    const report = await complete(tree.path);
    expect(report.exitCode).toBe(0);
    expect(report.results.at(-1)?.message).toContain("No changes against main");
    expect(await fs.pathExists(marker)).toBe(false);
  });
});

describe("Azure CLI on Windows", () => {
  it.runIf(process.platform === "win32")(
    "runs az through its bundled Python so PR text never reaches cmd.exe",
    async () => {
      const cli = path.join(temp, "CLI2");
      await fs.outputFile(path.join(cli, "wbin", "az.cmd"), "@echo off\r\n");
      await fs.outputFile(path.join(cli, "python.exe"), "");
      const env = { Path: path.join(cli, "wbin") };
      const title = 'x "&echo PWNED>pwned.txt& " 100% %PATH%';
      expect(
        programInvocation(
          "az",
          ["repos", "pr", "create", "--title", title],
          env
        )
      ).toEqual({
        bin: path.join(cli, "python.exe"),
        argv: ["-IBm", "azure.cli", "repos", "pr", "create", "--title", title],
      });
      await fs.remove(path.join(cli, "python.exe"));
      expect(() => programInvocation("az", [], env)).toThrow(
        "never passed through cmd.exe"
      );
      expect(() => programInvocation("az", [], { Path: temp })).toThrow(
        "not found on PATH"
      );
    }
  );

  it.runIf(process.platform !== "win32")("runs az directly elsewhere", () => {
    expect(programInvocation("az", ["--title", "a & b"], {})).toEqual({
      bin: "az",
      argv: ["--title", "a & b"],
    });
  });
});
