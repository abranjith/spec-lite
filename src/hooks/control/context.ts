/**
 * The human context of a run: what work it is, what it produced, and what
 * comes next.
 *
 * A checkpoint published to GitHub used to lead with runtime state ("Workflow
 * w-… · decision d-…") and nothing else. The person reading the thread wants
 * the work: which feature, what changed, the pull request, and what the plan
 * still owes. Everything here is derived from the payload the role already
 * sent, plus the pull request recorded for the workflow, so the CLI never
 * invents a fact.
 *
 * Pure of side effects except reading the plan file, which is optional: a
 * missing or unreadable plan yields no next steps rather than an error.
 */
import path from "node:path";
import fs from "fs-extra";
import type { HookPayload } from "../types.js";

export interface PullRequestInfo {
  url: string;
  number?: number;
  state?: string;
}

export interface RunContext {
  /** Thread title: what a person sees in the issue or PR list. */
  title: string;
  /** "Feature", "Plan", "Change", "Fix", "Review" or "Work". */
  kindLabel: string;
  /** "FEAT-061 drshya_foundations", "Plan orders", "Fix auth-issue". */
  identity: string;
  /** The role's one-line summary of what was implemented. */
  summary?: string;
  /** The branch the work was committed to. */
  branch?: string;
  /** The pull request, when one exists for this run. */
  pullRequest?: PullRequestInfo;
  /** Features of the plan that are not complete yet, in plan order. */
  nextSteps: string[];
}

interface WorkIdentity {
  kindLabel: string;
  identity: string;
  title: string;
}

const text = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

/** What the run is, in the words a reader uses. Never an internal ID alone. */
export function describeWork(payload: HookPayload): WorkIdentity {
  const feature = payload.feature;
  if (feature?.id) {
    const name = feature.name ? ` ${feature.name}` : "";
    return {
      kindLabel: "Feature",
      identity: `${feature.id}${name}`.trim(),
      title: `${feature.id}${name} — spec-lite checkpoint`,
    };
  }
  const plan = text(payload.plan);
  if (plan) {
    const label =
      path.posix
        .basename(plan)
        .replace(/\.md$/i, "")
        .replace(/^plan[_-]?/i, "") || "plan";
    return {
      kindLabel: "Plan",
      identity: `Plan ${label}`,
      title: `Plan ${label} — spec-lite checkpoints`,
    };
  }
  const change = text(payload.change);
  if (change)
    return {
      kindLabel: "Change",
      identity: `Change ${change}`,
      title: `Change ${change} — spec-lite checkpoint`,
    };
  const name = text(payload.name);
  if (name)
    return {
      kindLabel: payload.role === "review" ? "Review" : "Fix",
      identity: `${payload.role === "review" ? "Review" : "Fix"} ${name}`,
      title: `${payload.role === "review" ? "Review" : "Fix"} ${name} — spec-lite checkpoint`,
    };
  const yolo = text(payload.yolo);
  if (yolo)
    return {
      kindLabel: "YOLO run",
      identity: `YOLO run ${yolo}`,
      title: `YOLO run ${yolo} — spec-lite checkpoint`,
    };
  return {
    kindLabel: "Work",
    identity: "spec-lite work",
    title: "spec-lite checkpoint",
  };
}

interface PlanRow {
  id: string;
  name?: string;
  pending: boolean;
}

const STATUS_CELL = /\[[ xX~/.-]\]|not started|in progress|complete/i;
/** Rows of the plan's feature table: `| FEAT-061 | Name | spec.md | [x] Complete |`. */
export function parsePlanRows(markdown: string): PlanRow[] {
  const rows: PlanRow[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    const cells = trimmed
      .split("|")
      .slice(1, trimmed.endsWith("|") ? -1 : undefined)
      .map((cell) => cell.trim());
    const index = cells.findIndex((cell) => /^FEAT-[A-Z0-9]+$/i.test(cell));
    if (index === -1) continue;
    const status = cells.find((cell) => STATUS_CELL.test(cell));
    const pending = status
      ? !/\[[xX]\]/.test(status) && !/complete/i.test(status)
      : false;
    const name = cells
      .slice(index + 1)
      .find(
        (cell) =>
          cell &&
          !cell.startsWith(".") &&
          !cell.startsWith("/") &&
          !STATUS_CELL.test(cell)
      );
    rows.push({
      id: cells[index].toUpperCase(),
      name: name || undefined,
      pending,
    });
  }
  return rows;
}

/** Features of the plan that are not complete yet, excluding the current one. */
export async function planProgress(
  workspace: string,
  planPath: string,
  current?: string
): Promise<string[]> {
  const file = path.resolve(workspace, planPath);
  if (!file.startsWith(path.resolve(workspace) + path.sep)) return [];
  const markdown = await fs.readFile(file, "utf8").catch(() => undefined);
  if (!markdown) return [];
  return parsePlanRows(markdown)
    .filter((row) => row.pending && row.id !== current?.toUpperCase())
    .map((row) => (row.name ? `${row.id} ${row.name}` : row.id));
}

/**
 * Build the context of a run. The pull request is supplied by the caller when
 * one is known; otherwise the payload's recorded pull request is used.
 */
export async function buildRunContext(
  payload: HookPayload,
  options: {
    workspace: string;
    pullRequest?: PullRequestInfo;
  }
): Promise<RunContext> {
  const work = describeWork(payload);
  const recorded = payload.pullRequest as
    { url?: string; number?: number; state?: string } | undefined;
  const pullRequest: PullRequestInfo | undefined =
    options.pullRequest ??
    (recorded?.url
      ? { url: recorded.url, number: recorded.number, state: recorded.state }
      : undefined);
  const nextSteps =
    text(payload.plan) && options.workspace
      ? await planProgress(
          options.workspace,
          text(payload.plan)!,
          payload.feature?.id
        )
      : [];
  return {
    title: work.title,
    kindLabel: work.kindLabel,
    identity: work.identity,
    summary: text(payload.summary),
    branch: payload.worktree?.branch,
    pullRequest,
    nextSteps,
  };
}
