import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import path from "node:path";
import os from "node:os";
import fs from "fs-extra";
import { runEvent } from "../../src/hooks/runner.js";
import { BUILTIN_HOOKS } from "../../src/hooks/builtins/index.js";
import { git } from "../../src/hooks/builtins/git-workflow.js";
import type {
  HookDefinition,
  HookEntry,
  HookSettings,
  PullRequestOptions,
} from "../../src/hooks/types.js";

export let temp: string;
export let root: string;
export let remote: string;
export const featureDir = ".spec-lite/features/FEAT-020-execute_operations";
export const otherDir = ".spec-lite/features/FEAT-021-report_results";
export const featureTree = "feat-020-execute-operations";

export async function configure(hooks: HookEntry[], at = root): Promise<void> {
  await fs.outputJson(
    path.join(at, ".spec-lite", "hooks.json"),
    { version: 1, hooks },
    { spaces: 2 }
  );
}

export function enabled(
  name: string,
  overrides: Partial<HookDefinition> = {}
): HookDefinition {
  return {
    ...BUILTIN_HOOKS.find((hook) => hook.name === name)!,
    enabled: true,
    ...overrides,
  };
}

// Settings-only entries, as setup writes them: the definitions stay shipped.
export type Options = Record<string, unknown>;
export const prepareHook = (
  options: Options = { fromBranch: "main" }
): HookSettings => ({ name: "prepare-worktree", enabled: true, options });
export const commitHook = (options?: Options): HookSettings => ({
  name: "commit-progress",
  enabled: true,
  ...(options ? { options } : {}),
});
export const prHook = (
  options: PullRequestOptions,
  overrides: Partial<HookSettings> = {}
): HookSettings => ({
  name: "create-pull-request",
  enabled: true,
  options: options as Options,
  ...overrides,
});
export const github: PullRequestOptions = {
  provider: "github",
  targetBranch: "main",
};
export const commitChain = (commit?: Options) => [
  prepareHook(),
  commitHook(commit),
];
export const fullChain = (pr: PullRequestOptions, commit?: Options) => [
  ...commitChain(commit),
  prHook(pr),
];

export async function prepare(extra?: Record<string, string>) {
  return runEvent({
    root,
    event: "implement.pre",
    featureId: "FEAT-020",
    extra,
  });
}

export async function complete(
  at: string,
  summary = "Done",
  extra: Record<string, string> = {}
) {
  return runEvent({
    root: at,
    event: "implement.post",
    featureId: "FEAT-020",
    extra: { summary, ...extra },
  });
}

export const ignored = (at: string, file: string) =>
  git(at, ["check-ignore", "-q", file]).then(
    () => true,
    () => false
  );

/**
 * Give every test in the calling file its own repository and remote. Git
 * builds them once per file; each test gets a copy, which is much faster.
 */
export function useGitWorkspace(): void {
  // Each scenario drives real Git repositories end to end.
  vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 });
  let template: string;

  beforeAll(async () => {
    template = await fs.mkdtemp(
      path.join(os.tmpdir(), "spec-lite-git-template-")
    );
    const repo = path.join(template, "repo");
    const bare = path.join(template, "remote.git");
    await fs.ensureDir(repo);
    await git(repo, ["init", "-b", "main"]);
    await git(repo, ["config", "user.email", "test@local.invalid"]);
    await git(repo, ["config", "user.name", "Test"]);
    await git(repo, ["config", "core.autocrlf", "false"]);
    await fs.writeFile(path.join(repo, "code.txt"), "base\n");
    await fs.writeFile(path.join(repo, ".gitignore"), "node_modules/\n");
    await git(repo, ["add", "."]);
    await git(repo, ["commit", "-m", "initial"]);
    await git(repo, ["init", "--bare", "-b", "main", bare]);
    await git(repo, ["remote", "add", "origin", bare]);
    await git(repo, ["push", "origin", "main"]);
  });

  beforeEach(async () => {
    temp = await fs.mkdtemp(path.join(os.tmpdir(), "spec-lite-git-workflow-"));
    root = path.join(temp, "repo");
    remote = path.join(temp, "remote.git");
    vi.spyOn(os, "homedir").mockReturnValue(path.join(temp, "home"));
    await fs.copy(template, temp);
    await git(root, ["remote", "set-url", "origin", remote]);
    // Uncommitted, as specs usually are when Implement starts.
    await fs.outputFile(
      path.join(root, featureDir, "spec.md"),
      "# Execute operations\n"
    );
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    await fs.remove(temp);
  });

  afterAll(async () => {
    await fs.remove(template);
  });
}

export async function customAdapter(createOperation = "create") {
  const script = path.join(temp, "adapter.cjs");
  const marker = path.join(temp, "prs.json");
  await fs.writeFile(
    script,
    `
const fs = require('node:fs');
const [operation, marker] = process.argv.slice(2);
const existing = fs.existsSync(marker) ? JSON.parse(fs.readFileSync(marker, 'utf8')) : null;
if (operation === 'lookup-failed') { process.stderr.write('Lookup failed'); process.exit(1); }
if (operation === 'lookup') { process.stdout.write(JSON.stringify(existing && (existing.rows ?? {url: existing.url}))); }
else {
  const result = {url: 'https://forge.example/pr/123', creates: (existing?.creates ?? 0) + 1,
    head: process.env.SPEC_LITE_PR_HEAD, base: process.env.SPEC_LITE_PR_BASE,
    title: process.env.SPEC_LITE_PR_TITLE, body: fs.readFileSync(process.env.SPEC_LITE_PR_BODY_FILE, 'utf8'),
    remote: process.env.SPEC_LITE_PR_REMOTE, depth: process.env.SPEC_LITE_HOOK_DEPTH, skip: process.env.SPEC_LITE_SKIP_HOOKS};
  fs.writeFileSync(marker, JSON.stringify(result));
  if (operation === 'lost-response') { process.exit(1); }
  process.stdout.write(JSON.stringify({url: result.url}));
}
`
  );
  const options: PullRequestOptions = {
    provider: "command",
    targetBranch: "main",
    command: [process.execPath, script, createOperation, marker],
    lookupCommand: [process.execPath, script, "lookup", marker],
  };
  return { options, marker };
}
