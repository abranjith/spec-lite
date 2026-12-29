import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "fs-extra";
import { describe, expect, it } from "vitest";
import {
  buildCombinedExport,
  resolveExportSources,
} from "../src/commands/export.js";
import { loadAllSources } from "../src/utils/prompts.js";
import { getSkillsDir } from "../src/utils/skills.js";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const skillRoot = path.join(getSkillsDir(), "test-ui");

const read = async (file: string): Promise<string> =>
  (await fs.readFile(file, "utf8")).replace(/\r\n/g, "\n");

/** Body of a level-two section, or null when the file has none. */
const section = (content: string, heading: string): string | null =>
  new RegExp(`^## ${heading}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m")
    .exec(content)?.[1]
    .trim() ?? null;

async function roleFiles(): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const [directory, main] of [
    ["agents", "AGENT.md"],
    ["skills", "SKILL.md"],
  ])
    for (const name of await fs.readdir(path.join(repoRoot, directory)))
      files.set(name, await read(path.join(repoRoot, directory, name, main)));
  return files;
}

describe("UI Check section", () => {
  it("is identical in exactly the roles that check their own work", async () => {
    const sections = [...(await roleFiles())].flatMap(([name, content]) => {
      const body = section(content, "UI Check");
      return body === null ? [] : [[name, body] as const];
    });
    // Review also has a UI Check heading in its report template, after this one.
    expect(sections.map(([name]) => name).sort()).toEqual([
      "fix",
      "implement",
      "review",
    ]);
    const canonical = section(
      await read(path.join(repoRoot, "skills/implement/SKILL.md")),
      "UI Check"
    );
    const drifted: string[] = [];
    for (const [name] of sections) {
      const content = await read(
        path.join(repoRoot, "skills", name, "SKILL.md")
      );
      if (!content.includes(`## UI Check\n\n${canonical}\n`))
        drifted.push(name);
    }
    expect(drifted).toEqual([]);
  });

  it("forbids installing tools and points to setup instead", async () => {
    for (const name of ["implement", "fix", "review", "test-ui"]) {
      const content = await read(
        path.join(repoRoot, "skills", name, "SKILL.md")
      );
      expect(content, name).toMatch(/Never install [^.]*MCP server/);
      expect(content, name).toContain("`spec-lite browser setup` once");
      expect(content, name).toContain("**UI: not checked**");
    }
  });
});

describe("Test UI sources", () => {
  it("links each guide on its own line, short enough to inline", async () => {
    const skill = await read(path.join(skillRoot, "SKILL.md"));
    const guides = await fs.readdir(path.join(skillRoot, "references"));
    expect(guides.sort()).toEqual(["browser-tools.md", "e2e-tests.md"]);
    for (const file of guides) {
      const link = new RegExp(
        `^\\[[^\\]]+\\]\\(references/${file.replace(".", "\\.")}\\)$`,
        "gm"
      );
      expect(skill.match(link), file).toHaveLength(1);
      const guide = await read(path.join(skillRoot, "references", file));
      expect(guide.split("\n").length, file).toBeLessThanOrEqual(100);
    }
  });

  it("keeps the description within the Agent Skills limit", async () => {
    const description = /^description: >\n((?: {2}.*\n)+)/m.exec(
      await read(path.join(skillRoot, "SKILL.md"))
    )![1];
    expect(description.length).toBeLessThanOrEqual(1024);
  });

  it("has the headings other roles link to", async () => {
    const skill = await read(path.join(skillRoot, "SKILL.md"));
    const anchors = new Set(
      [...skill.matchAll(/^#+ (.+)$/gm)].map(([, title]) =>
        title.toLowerCase().replace(/ /g, "-")
      )
    );
    const linked = [...(await roleFiles()).values()].flatMap((content) =>
      [...content.matchAll(/test-ui\/SKILL\.md#([\w-]+)/g)].map(([, a]) => a)
    );
    expect(linked).toContain("check-mode");
    expect(linked.filter((anchor) => !anchors.has(anchor))).toEqual([]);
  });

  it.each([
    [["implement", "test-ui"], "Follow [Test UI](#skill-test-ui)"],
    [["implement"], "Follow Test UI (not included in this export)"],
  ])("exports %j with a readable link", async (names, expected) => {
    const sources = await loadAllSources();
    const output = await buildCombinedExport(
      resolveExportSources(sources, names, false),
      sources
    );
    expect(output).toContain(expected);
  });
});
