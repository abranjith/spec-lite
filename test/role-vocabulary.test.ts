import fs from "fs-extra";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import {
  PROMPT_CATALOG,
  PROMPT_NAMES,
  TYPICAL_FLOW,
} from "../src/utils/prompts.js";
import { AGENT_HANDOFFS } from "../src/providers/copilot.js";
import { toSpecName } from "../src/utils/naming.js";

/**
 * Prompts, references and docs must describe the roles that ship today. These
 * checks fail when a role is renamed, merged or added and some text is missed.
 */
const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const texts = new Map<string, string>();

async function collect(target: string): Promise<void> {
  const absolute = path.join(repoRoot, target);
  if ((await fs.stat(absolute)).isDirectory()) {
    for (const entry of await fs.readdir(absolute))
      await collect(path.posix.join(target, entry));
  } else if (/\.(md|ts|json)$/.test(target)) {
    texts.set(target, await fs.readFile(absolute, "utf8"));
  }
}

beforeAll(async () => {
  for (const target of [
    "README.md",
    "docs",
    "agents",
    "skills",
    "references",
    "schema",
    "src",
  ])
    await collect(target);
});

const isMarkdown = (file: string) => file.endsWith(".md");
const matches = (pattern: RegExp, filter: (file: string) => boolean) =>
  [...texts]
    .filter(([file]) => filter(file))
    .flatMap(([file, text]) =>
      [...text.matchAll(pattern)].map((m) => ({ file, match: m }))
    );
const roles = Object.keys(PROMPT_NAMES);
const isReference = (name: string) => PROMPT_NAMES[name].promptOnly;

describe("role vocabulary", () => {
  it("does not use names of roles that were renamed or merged", () => {
    const retired =
      /\byolo\b|yolo_|security audit\b|performance review\b|code review\b|review code\b|data modell?er\b|feature planner\b|\bsub-agents?\b/gi;
    // Cleanup of old installs has to name the old roles.
    const found = matches(
      retired,
      (file) =>
        file !== "src/utils/stale-sources.ts" && !file.startsWith("src/stacks/")
    ).map(({ file, match }) => `${file}: ${match[0]}`);
    expect(found).toEqual([]);
  });

  it("names only existing roles as an agent or a skill", () => {
    const known = new Set(roles.map((name) => PROMPT_CATALOG[name].title));
    const unknown = matches(
      /\*\*([A-Z][A-Za-z ]+?)\*\* (?:agent|skill)\b/g,
      isMarkdown
    )
      .filter(({ match }) => !known.has(match[1]))
      .map(({ file, match }) => `${file}: ${match[0]}`);
    expect(unknown).toEqual([]);
  });

  it("uses only installed names in docs", () => {
    const installed = new Set(
      roles.flatMap((name) => [
        toSpecName(PROMPT_NAMES[name].promptName),
        toSpecName(PROMPT_NAMES[name].agentName),
      ])
    );
    const unknown = matches(
      /`\/?(spec-(?!lite)[a-z][a-z-]*)`/g,
      (file) => file === "README.md" || file.startsWith("docs/")
    )
      .filter(({ match }) => !installed.has(match[1]))
      .map(({ file, match }) => `${file}: ${match[1]}`);
    expect(unknown).toEqual([]);
  });

  it("lists every role in the Help and docs catalogs", () => {
    const help = texts.get("references/help.md")!;
    const docs = texts.get("docs/features/agents-and-skills.md")!;
    const missing = roles
      .filter((name) => !isReference(name))
      .flatMap((name) => [
        ...(help.includes(`| **${PROMPT_CATALOG[name].title}** |`)
          ? []
          : [`help.md: ${name}`]),
        ...(docs.includes(`| \`${name.replace(/_/g, "-")}\` |`)
          ? []
          : [`agents-and-skills.md: ${name}`]),
      ]);
    expect(missing).toEqual([]);
  });

  it("gives every role a Copilot handoff entry that points to real agents", () => {
    expect(Object.keys(AGENT_HANDOFFS).sort()).toEqual([...roles].sort());
    const agents = new Set(
      roles.map((name) =>
        toSpecName(
          isReference(name)
            ? PROMPT_NAMES[name].promptName
            : PROMPT_NAMES[name].agentName
        )
      )
    );
    const broken = Object.values(AGENT_HANDOFFS)
      .flat()
      .filter((handoff) => !agents.has(handoff.agent));
    expect(broken).toEqual([]);
  });

  it("puts integration tests before review in every full workflow", () => {
    const flows = matches(
      /^.*(?:brainstorm|feature plan mode).*\r?\n?.*→[\s\S]*?(?=\r?\n\r?\n|```|(?![\s\S]))/gim,
      (file) =>
        file === "README.md" ||
        file === "src/commands/list.ts" ||
        /^(docs|references)\//.test(file)
    ).map(({ file, match }) => ({ file, text: match[0].toLowerCase() }));
    flows.push({ file: "TYPICAL_FLOW", text: TYPICAL_FLOW.toLowerCase() });
    const complete = flows.filter(
      ({ text }) => text.includes("integration tests") && /→ review/.test(text)
    );
    expect(complete.length).toBeGreaterThanOrEqual(6);
    for (const { file, text } of complete)
      expect(text.indexOf("integration tests"), file).toBeLessThan(
        text.indexOf("→ review")
      );
  });
});

describe("Spec Loop", () => {
  const loop = () => texts.get("agents/loop/AGENT.md")!;

  it("delegates to every role that takes part in a full run", () => {
    // Not part of a run: small-change paths, backlog, helpers, and writers that
    // Implement or Document call themselves.
    const outside = [
      "loop",
      "brainstorm",
      "plan_feature",
      "write_unit_tests",
      "todo",
      "tool_help",
      "hook_help",
      "skill_builder",
      "document_design",
      "document_feature",
      "document_usage",
      "document_readme",
    ];
    const missing = roles
      .filter((name) => !isReference(name) && !outside.includes(name))
      .filter(
        (name) =>
          !loop().includes(`/${name.replace(/_/g, "-")}/SKILL.md)`) &&
          !loop().includes(`/${name.replace(/_/g, "-")}/AGENT.md)`)
      );
    expect(missing).toEqual([]);
  });

  it("limits the fix loop and tests before it reviews", () => {
    expect(loop()).toContain("After 3 rounds");
    expect(loop().indexOf("### Phase 4 — Test")).toBeLessThan(
      loop().indexOf("### Phase 5 — Review")
    );
  });

  it("is backed by delegated-run rules in every role that asks for approval", () => {
    expect(texts.get("references/orchestrator.md")).toContain(
      "## Delegated Runs"
    );
    for (const file of [
      "agents/plan/AGENT.md",
      "agents/architect/AGENT.md",
      "skills/build-data-model/SKILL.md",
    ])
      expect(texts.get(file), file).toContain(
        "orchestrator.md#delegated-runs)"
      );
  });
});
