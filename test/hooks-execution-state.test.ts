import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs-extra";
import path from "node:path";
import os from "node:os";
import { runEvent } from "../src/hooks/runner.js";
import {
  closeWorkflow,
  decide,
  next,
  recoverExecution,
} from "../src/hooks/control/engine.js";
import { Store } from "../src/hooks/control/store.js";
import { git } from "../src/hooks/builtins/git-workflow.js";
import type { ControlResult } from "../src/hooks/control/types.js";

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 });

let root: string;
const disable = [
  { name: "capture-baseline", enabled: false },
  { name: "capture-changeset", enabled: false },
];
const cp = (event = "plan.post") => ({
  name: "choose",
  type: "builtin",
  builtin: "checkpoint",
  events: [event],
  options: {
    question: "What next for ${plan.name}?",
    choices: {
      critique: {
        description: "Critique",
        skill: "plan-critic",
        args: "${plan.file}",
      },
      stop: { description: "Stop", stop: true },
    },
  },
});
async function hooks(values: unknown[]) {
  await fs.outputJson(path.join(root, ".spec-lite/hooks.json"), {
    version: 1,
    hooks: [...disable, ...values],
  });
}
const call = async (event: string, opts: Record<string, unknown> = {}) =>
  (await runEvent({
    root,
    event,
    tracked: true,
    extra: { plan: ".spec-lite/plan.md" },
    ...opts,
  })) as unknown as ControlResult;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "spec-lite-state-"));
  vi.spyOn(os, "homedir").mockReturnValue(path.join(root, "home"));
  for (const key of [
    "SPEC_LITE_SKIP_HOOKS",
    "SPEC_LITE_HOOK_DEPTH",
    "SPEC_LITE_HOOK_CHAIN",
  ])
    vi.stubEnv(key, "");
  await git(root, ["init", "-q"]);
  await git(root, ["config", "user.email", "t@local.test"]);
  await git(root, ["config", "user.name", "test"]);
  await fs.outputFile(path.join(root, ".spec-lite/plan.md"), "# Plan\n");
  await git(root, ["add", "."]);
  await git(root, ["commit", "-qm", "initial"]);
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await fs.remove(root);
});

/** Make a run look like its session ended hours ago. */
async function age(executionId: string, hours = 3): Promise<void> {
  const store = await Store.open(root);
  await store.tx(async (tx) => {
    const execution = await tx.require("executions", executionId);
    execution.lastActivityAt = new Date(
      Date.now() - hours * 3600 * 1000
    ).toISOString();
    tx.put("executions", execution);
  });
}

describe("what a run waits for, and what ended", () => {
  it("names the open question instead of reporting a stale run", async () => {
    await hooks([cp()]);
    const pre = await call("plan.pre");
    const post = await call("plan.post", { execution: pre.executionId });
    expect(post.status).toBe("pending");
    const store = await Store.open(root);
    const execution = await store.tx((tx) =>
      tx.require("executions", pre.executionId!)
    );
    expect(execution.waitingFor).toEqual({
      kind: "decision",
      id: post.decisionId,
    });
    const listed = await next(root);
    const messages = (listed.items ?? []).map((item) => item.message ?? "");
    expect(
      messages.some((message) => message.includes("session that started"))
    ).toBe(false);
    expect(
      (listed.items ?? []).some((item) => item.decisionId === post.decisionId)
    ).toBe(true);
  });

  it("waits for the recorded answer to be applied", async () => {
    await hooks([cp()]);
    const pre = await call("plan.pre");
    const post = await call("plan.post", { execution: pre.executionId });
    const answered = await decide(root, post.decisionId!, "critique");
    expect(answered.status).toBe("ready");
    const store = await Store.open(root);
    const execution = await store.tx((tx) =>
      tx.require("executions", pre.executionId!)
    );
    expect(execution.waitingFor).toEqual({
      kind: "action",
      id: answered.actionId,
    });
    // The scope is held by a question with an answer, not by a mystery.
    const again = await call("plan.pre");
    expect(again.error?.code).toBe("workflow-paused");
    expect(again.error?.message).toContain(answered.actionId!);
    expect(again.error?.message).toContain("plan plan");
    expect(again.error?.recovery).toContain("spec-lite action start");
  });

  it("releases the scope of a run whose session ended", async () => {
    await hooks([]);
    const pre = await call("implement.pre", { featureId: "FEAT-061" });
    expect(pre.status).toBe("continue");
    await age(pre.executionId!);
    const store = await Store.open(root);
    const before = await store.tx((tx) =>
      tx.require("executions", pre.executionId!)
    );
    expect(before.status).toBe("running");
    const again = await call("implement.pre", { featureId: "FEAT-061" });
    expect(again.error).toBeUndefined();
    expect(again.status).toBe("continue");
    const released = await store.tx((tx) =>
      tx.require("executions", pre.executionId!)
    );
    expect(released.status).toBe("stopped");
    expect(released.recoveries?.at(-1)?.reason).toContain("session");
  });

  it("keeps a live run's scope", async () => {
    await hooks([]);
    const pre = await call("implement.pre", { featureId: "FEAT-061" });
    const again = await call("implement.pre", { featureId: "FEAT-061" });
    expect(again.error?.code).toBe("execution-active");
    expect(again.error?.message).toContain("last active");
    expect(again.error?.recovery).toContain("execution recover");
    // The live run is untouched.
    const store = await Store.open(root);
    const execution = await store.tx((tx) =>
      tx.require("executions", pre.executionId!)
    );
    expect(execution.status).toBe("running");
  });

  it("closes the saved run when its work is cleaned up", async () => {
    await hooks([cp()]);
    const pre = await call("plan.pre");
    const post = await call("plan.post", { execution: pre.executionId });
    expect(post.status).toBe("pending");
    const closed = await closeWorkflow(root, root);
    expect(closed).toContain(pre.executionId);
    const store = await Store.open(root);
    const execution = await store.tx((tx) =>
      tx.require("executions", pre.executionId!)
    );
    expect(execution.status).toBe("stopped");
    const decision = await store.tx((tx) =>
      tx.require("decisions", post.decisionId!)
    );
    expect(decision.status).toBe("cancelled");
    const listed = await next(root);
    expect(
      (listed.items ?? []).some((item) => item.decisionId === post.decisionId)
    ).toBe(false);
  });

  it("reports an ended session with the one command that releases it", async () => {
    await hooks([]);
    const pre = await call("implement.pre", { featureId: "FEAT-061" });
    await age(pre.executionId!);
    const listed = await next(root);
    const item = (listed.items ?? []).find(
      (entry) => entry.executionId === pre.executionId
    );
    expect(item).toBeDefined();
    expect(item!.message).toContain("ended");
    expect(item!.recovery).toContain("--mode stop");
  });

  it("reports an event left running by an ended session as interrupted", async () => {
    await hooks([]);
    const pre = await call("implement.pre", { featureId: "FEAT-061" });
    const store = await Store.open(root);
    await store.tx(async (tx) => {
      const execution = await tx.require("executions", pre.executionId!);
      const event = await tx.require(
        "events",
        Object.values(execution.events)[0]
      );
      event.status = "running";
      tx.put("events", event);
      execution.lastActivityAt = new Date(
        Date.now() - 3 * 3600 * 1000
      ).toISOString();
      tx.put("executions", execution);
    });
    const listed = await next(root);
    const item = (listed.items ?? []).find(
      (entry) => entry.status === "interrupted"
    );
    expect(item).toBeDefined();
    expect(item!.recovery).toContain("hook recover");
  });

  it("still lets a person stop an ended run", async () => {
    await hooks([]);
    const pre = await call("implement.pre", { featureId: "FEAT-061" });
    await age(pre.executionId!);
    const stopped = await recoverExecution(
      root,
      pre.executionId!,
      1,
      "stop",
      "The session ended"
    );
    expect(stopped.status).toBe("stopped");
  });
});

describe("plan-mode fan-out", () => {
  it("keeps the plan's scope when a feature is reported", async () => {
    await hooks([]);
    const orchestrator = await call("implement.pre");
    expect(orchestrator.status).toBe("continue");
    const feature = await call("implement.feature.post", {
      execution: orchestrator.executionId,
      featureId: "FEAT-061",
      extra: { summary: "FEAT-061 done" },
    });
    expect(feature.error).toBeUndefined();
    expect(feature.status).toBe("continue");
  });
});
