/**
 * Type surface for the spec-lite hook system.
 *
 * Hooks fall into two classes that must not be blurred:
 *
 *  - **Deterministic** (`command`, `script`, `http`) — executed by this CLI,
 *    in-process, with exit codes, timeouts, and a failure policy.
 *  - **Agentic** (`skill`, `agent`, `prompt`) — NOT executed here. In a
 *    tracked run they become a saved action (a hand-off) that the calling
 *    agent starts; in a manual run they are emitted to stdout as
 *    `SPEC-LITE-DIRECTIVE` lines. Either way the agent does the work.
 */

/** Lifecycle position of an event relative to the role that emits it. */
export type HookPhase = "pre" | "post" | "signal";

/** Executor kind. See the class split in the module docblock. */
export type HookKind =
  "command" | "script" | "http" | "builtin" | "skill" | "agent" | "prompt";

/**
 * Deterministic kinds are run by the CLI; agentic kinds are emitted as directives.
 * `builtin` is a distinct deterministic kind: shipped changeset-capture logic
 * runs in-process (native TypeScript, `src/hooks/builtins/`) rather than as a
 * subprocess. This keeps it cross-platform (no shipped .sh) and avoids
 * depending on `spec-lite` resolving on PATH from within its own process.
 */
export const DETERMINISTIC_KINDS: readonly HookKind[] = [
  "command",
  "script",
  "http",
  "builtin",
];
export const AGENTIC_KINDS: readonly HookKind[] = ["skill", "agent", "prompt"];

export function isAgenticKind(kind: HookKind): boolean {
  return AGENTIC_KINDS.includes(kind);
}

/**
 * What happens when a hook fails.
 * - `warn`   (default) log and continue; the run still exits 0
 * - `abort`  stop the chain; `hook run` exits 1 so the skill halts
 * - `ignore` swallow silently (not even a warning)
 */
export type HookFailurePolicy = "warn" | "abort" | "ignore";

/**
 * Shell used for `command`/`script` hooks. `auto` = sh on posix, powershell on win32.
 * cmd.exe is deliberately unsupported: its quoting rules cannot be applied
 * correctly, and safe interpolation depends on correct quoting.
 */
export type HookShell = "auto" | "bash" | "pwsh";

/** Where a resolved hook came from, for provenance in `spec-lite hook list`. */
export type HookSource = "builtin" | "global" | "project";

/**
 * `options` of the Git workflow builtins. Each setting belongs to exactly one
 * hook; values a later step needs (start branch, push remote) are recorded in
 * the workflow's state when first used. Declared in builtins/options.ts.
 */
export interface PrepareWorktreeOptions {
  /** Branch new worktrees start from. Default: the main checkout's current branch. */
  fromBranch?: string;
  /** Fetch `fromBranch` from `remote` and start from the remote's tip. */
  fetch?: boolean;
  /** Remote `fetch` reads from. Default "origin". */
  remote?: string;
  /** Directory for worktrees, relative to the main checkout. Default ".worktrees". */
  worktreeRoot?: string;
}

export interface CommitProgressOptions {
  /** Remote to push to. Default "origin". */
  remote?: string;
  /** Commit subject template: ${id}, ${task}, ${summary}, ${branch}, with ${name:-default}. */
  commitMessage?: string;
}

export interface PullRequestOptions {
  provider?: "github" | "azure-devops" | "command";
  targetBranch?: string;
  /** Literal executable/argv; custom adapters receive SPEC_LITE_PR_* variables. */
  command?: string[];
  lookupCommand?: string[];
}

/** What a workflow is scoped to; decides its branch name and who completes it. */
export type WorkflowKind =
  "feature" | "fix" | "change" | "review" | "plan" | "yolo";

/** The managed worktree handed to the calling agent (`SPEC-LITE-WORKTREE`). */
export interface WorktreeInfo {
  mainRoot: string;
  path: string;
  branch: string;
  fromBranch: string;
  /** Workflow identity, e.g. `feature:FEAT-020` or `plan:orders`. */
  identity: string;
  /** Commit the branch started from. */
  initialHead: string;
}

/**
 * One hook entry as written in `.spec-lite/hooks.json`.
 *
 * `name` is the merge key: a project hook with the same name as a builtin
 * replaces it wholesale (replace, not deep-merge — predictable, and mirrors
 * the "replace, don't append" rule already used by feature-summary.md).
 */
export interface HookDefinition {
  /** Unique merge key. Overriding a builtin means reusing its exact name. */
  name: string;
  /** Event names or wildcard patterns this hook subscribes to. */
  events: string[];
  /** Executor kind. */
  type: HookKind;
  /** Human-readable note; surfaced by `hook list`. */
  description?: string;
  /** Default true. Set false to disable a builtin without redefining it. */
  enabled?: boolean;
  /** Lower runs first; ties broken by declaration order. Default 100. */
  order?: number;
  /** Wall-clock budget for deterministic kinds. Default 30000. */
  timeoutMs?: number;
  /** Default "warn". */
  onFailure?: HookFailurePolicy;
  /**
   * When true, skip if this hook already succeeded on this event: for the
   * feature (manual runs, from its hooks.log.jsonl) or for the workflow
   * (tracked runs).
   */
  once?: boolean;
  /** Explicitly rerunnable check; requires a tracked run and abort-on-failure. */
  gate?: boolean;
  /** Total check rounds in one saved remediation episode (initial round included). */
  maxRounds?: number;
  /** Hand-offs to prompts or non-spec-lite targets report completion with `action complete`. */
  completion?: "reported";
  /** Optional JSON Schema validated against the payload BEFORE invocation. */
  payloadSchema?: Record<string, unknown>;
  /**
   * Variable groups the hook needs, e.g. `["feature"]`. When the run does not
   * carry one, the hook is skipped (not failed), and `hook validate` treats
   * that group's variables as guaranteed for this hook.
   */
  requires?: string[];

  // --- builtin ---
  /** Handler id in the builtin registry. Defaults to `name` when omitted. */
  builtin?: string;
  /** Settings for a builtin that declares them (builtins/options.ts). */
  options?: Record<string, unknown>;

  // --- command | script ---
  /** Command line (`command`) or script path (`script`). Supports ${...} interpolation. */
  run?: string;
  /** Shell selection for `command`/`script`. Default "auto". */
  shell?: HookShell;
  /** Working directory, relative to the workspace root. Default: workspace root. */
  cwd?: string;
  /** Extra environment variables. Values support ${...} interpolation. */
  env?: Record<string, string>;

  // --- http ---
  /** Target URL. Supports ${env:NAME} so secrets stay out of the committed file. */
  url?: string;
  /** Default "POST". */
  method?: string;
  /** Default { "Content-Type": "application/json" }. */
  headers?: Record<string, string>;
  /** Request body. Supports ${...} interpolation. Defaults to the full payload JSON. */
  bodyTemplate?: string;

  // --- skill | agent | prompt (agentic: emitted, never executed here) ---
  /** Skill name for `type: "skill"`. */
  skill?: string;
  /** Agent name for `type: "agent"`. */
  agent?: string;
  /** Literal instruction for `type: "prompt"`. */
  prompt?: string;
  /** Arguments passed along with a skill/agent directive. Supports ${...}. */
  args?: string;
}

/** A hook after registry merge, carrying its provenance. */
export interface ResolvedHook extends HookDefinition {
  source: HookSource;
}

/**
 * Fields a registry entry may set on a hook an earlier layer already defines.
 * The defining layer owns the rest (type, events, executor fields), so a
 * builtin configured this way keeps receiving fixes from spec-lite updates.
 */
export const SETTINGS_FIELDS = [
  "name",
  "enabled",
  "options",
  "order",
  "timeoutMs",
  "onFailure",
] as const;

/** A registry entry without `type`: settings for a hook defined by an earlier layer. */
export interface HookSettings {
  name: string;
  enabled?: boolean;
  options?: Record<string, unknown>;
  order?: number;
  timeoutMs?: number;
  onFailure?: HookFailurePolicy;
}

/** One entry in a registry file: a complete hook (it has `type`), or settings for an existing one. */
export type HookEntry = HookDefinition | HookSettings;

export const isHookDefinition = (entry: HookEntry): entry is HookDefinition =>
  "type" in entry && entry.type !== undefined;

/** Shape of `.spec-lite/hooks.json` and `~/.spec-lite/hooks.json`. */
export interface HookRegistryFile {
  /** Registry format version. Currently 1. */
  version: number;
  hooks: HookEntry[];
}

// ---------------------------------------------------------------------------
// Event payload
// ---------------------------------------------------------------------------

/** A single file in a captured changeset. Status follows git's --name-status codes. */
export interface ChangedFile {
  path: string;
  /** A=added, M=modified, D=deleted, R=renamed, U=untracked-new */
  status: "A" | "M" | "D" | "R" | "U";
  /** Which role recorded this path (implement, fix, …). */
  role?: string;
  /** TASK-### this path was first attributed to, when known. */
  task?: string;
}

/** Changeset section of the payload. `source: "none"` means no VCS was available. */
export interface ChangesPayload {
  source: "git" | "gh" | "none";
  baseline?: string;
  head?: string;
  files: ChangedFile[];
}

/** The JSON handed to every hook — on stdin, as env vars, and for ${...} interpolation. */
export interface HookPayload {
  hooksVersion: number;
  event: string;
  role: string;
  phase: HookPhase;
  /** Stable id for one `hook run` invocation; used by `once` and the audit log. */
  runId: string;
  timestamp: string;
  cwd: string;
  /** Configured harness alias, when known. */
  provider?: string;
  feature?: {
    id?: string;
    name?: string;
    dir?: string;
    spec?: string;
  };
  task?: { id?: string };
  changes?: ChangesPayload;
  /** The pull request of this run, once one exists. */
  pullRequest?: { url: string; number?: number; state?: string };
  /** Free-text summary supplied by the caller via --payload summary=… */
  summary?: string;
  /** Review verdict, present on review.verdict. */
  verdict?: string | null;
  worktree?: WorktreeInfo;
  /** Any additional --payload key=value pairs. */
  [key: string]: unknown;
}

/** Outcome of one hook execution. */
export interface HookResult {
  name: string;
  event: string;
  kind: HookKind;
  status: "ok" | "failed" | "skipped" | "emitted";
  exitCode?: number;
  durationMs: number;
  message?: string;
  /** For agentic kinds: the directive line emitted to stdout. */
  directive?: string;
  /** A builtin can move the remaining dispatch into a prepared worktree. */
  worktree?: WorktreeInfo;
  /** For --dry-run: the fully resolved command/url/body/directive, with any ${env:...} values redacted. */
  preview?: string;
  /** A builtin that opened or reused a pull request reports it here. */
  pullRequest?: { url: string; number?: number; state?: string };
  /**
   * True when the hook could not be invoked at all — an unresolvable ${...}
   * reference, or a payload that fails the hook's payloadSchema. Contract
   * errors bypass `onFailure` and force exit code 2: letting
   * `onFailure: "warn"` swallow a misconfigured registry would reintroduce
   * exactly the silent non-determinism this system removes.
   */
  contractError?: boolean;
}
