import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "fs-extra";
import { describe, expect, it, vi } from "vitest";
import { git } from "../src/hooks/builtins/git-workflow.js";
import { decide } from "../src/hooks/control/engine.js";
import type { ControlResult } from "../src/hooks/control/types.js";
import { logicalTarget } from "../src/hooks/control/validation.js";
import { runEvent, type RunEventOptions } from "../src/hooks/runner.js";
import { getSkillsDir } from "../src/utils/skills.js";

const skillRoot = path.join(getSkillsDir(), "ux-design");
const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const read = async (...parts: string[]): Promise<string> =>
  (await fs.readFile(path.join(skillRoot, ...parts), "utf8")).replace(
    /\r\n/g,
    "\n"
  );

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Table rows as trimmed cells, with code formatting removed. */
const tableRows = (content: string): string[][] =>
  content
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) =>
      line
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.replace(/`/g, "").trim())
    );

const isHex = (cell: string): boolean => /^#[0-9A-F]{6}$/.test(cell);

describe("UX Design palettes", () => {
  it("keeps every palette readable in both color modes", async () => {
    const rows = tableRows(await read("references", "palettes.md"));
    const palettes = rows.filter((row) => row.length === 9 && isHex(row[2]));
    const status = rows.filter((row) => row.length === 4 && isHex(row[1]));
    expect(palettes.map(([name, mode]) => `${name} ${mode}`)).toEqual(
      ["Slate", "Graphite", "Ocean", "Forest", "Sand"].flatMap((name) => [
        `${name} Light`,
        `${name} Dark`,
      ])
    );
    expect(status.map(([mode]) => mode)).toEqual(["Light", "Dark"]);

    const failures: string[] = [];
    const check = (label: string, a: string, b: string, minimum: number) => {
      const ratio = contrast(a, b);
      if (ratio < minimum) failures.push(`${label}: ${ratio.toFixed(2)}`);
    };
    for (const row of palettes) {
      const [name, mode, background, surface, border, text, muted] = row;
      const [accent, onAccent] = row.slice(7);
      const statusColors = status.find(([m]) => m === mode)!.slice(1);
      for (const behind of [background, surface]) {
        const label = `${name} ${mode} on ${behind}`;
        for (const color of [text, muted, accent, ...statusColors])
          check(`${color} ${label}`, color, behind, 4.5);
        check(`border ${label}`, border, behind, 3);
      }
      check(`${name} ${mode} on accent`, onAccent, accent, 4.5);
    }
    expect(failures).toEqual([]);
  });

  it("uses the Slate values in the DESIGN.md template", async () => {
    const template = await read("assets", "design-md-template.md");
    const rows = tableRows(await read("references", "palettes.md"));
    const slate = rows.filter((row) => row.length === 9 && row[0] === "Slate");
    const status = rows.filter((row) => row.length === 4 && isHex(row[1]));
    for (const color of [...slate, ...status].flat().filter(isHex))
      expect(template).toContain(`"${color}"`);
  });
});

describe("UX Design sources", () => {
  it("links every bundled file on its own line, short enough to inline", async () => {
    const skill = await read("SKILL.md");
    for (const directory of ["references", "assets"]) {
      for (const file of await fs.readdir(path.join(skillRoot, directory))) {
        const link = new RegExp(
          `^\\[[^\\]]+\\]\\(${directory}/${file.replace(/\./g, "\\.")}\\)$`,
          "gm"
        );
        expect(skill.match(link), `${directory}/${file}`).toHaveLength(1);
        expect(
          (await read(directory, file)).split("\n").length,
          `${directory}/${file}`
        ).toBeLessThanOrEqual(100);
      }
    }
  });

  it("keeps the description within the Agent Skills limit", async () => {
    const description = /^description: >\n((?: {2}.*\n)+)/m.exec(
      await read("SKILL.md")
    )![1];
    expect(description.length).toBeLessThanOrEqual(1024);
  });

  it("is a tracked hand-off target under both of its names", () => {
    const choice = { description: "Design" };
    for (const name of ["ux-design", "spec-ux-design", "spec-ux-designer"])
      expect(logicalTarget({ ...choice, skill: name })).toBe("ux-design");
  });

  it("is named by the templates whose files bring it into a worktree", async () => {
    for (const file of [
      "agents/plan/assets/plan-output-template.md",
      "agents/plan-feature/AGENT.md",
      "skills/feature/assets/feature-spec-template.md",
    ])
      expect(
        await fs.readFile(path.join(repoRoot, file), "utf8"),
        file
      ).toContain("**UX Design**: {{`.spec-lite/ux_design.md`");
  });
});

describe("UX Design approval", () => {
  it("runs the documented checkpoint: approve the record, then plan", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "spec-lite-ux-"));
    vi.spyOn(os, "homedir").mockReturnValue(path.join(root, "home"));
    try {
      const guide = await fs.readFile(
        path.join(repoRoot, "docs/features/hooks-gates-checkpoints.md"),
        "utf8"
      );
      const example = [
        ...guide.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g),
      ].find(([, body]) => body.includes('"approve-design"'))![1];
      await git(root, ["init", "-b", "main"]);
      await fs.outputJson(path.join(root, ".spec-lite/hooks.json"), {
        version: 1,
        hooks: [JSON.parse(example)],
      });
      const record = ".spec-lite/ux_design.md";
      const plan = ".spec-lite/plan.md";
      await fs.outputFile(path.join(root, record), "# UX Design\n");
      const fire = async (event: string, options: Partial<RunEventOptions>) =>
        (await runEvent({
          root,
          event,
          tracked: true,
          ...options,
        })) as unknown as ControlResult;

      const pre = await fire("ux-design.pre", { extra: { artifact: record } });
      expect(pre.status, JSON.stringify(pre.error)).toBe("continue");
      const post = await fire("ux-design.post", {
        execution: pre.executionId,
        extra: { artifact: record, report: record, summary: "Calm slate UI" },
      });
      expect(post.status, JSON.stringify(post.error)).toBe("pending");
      expect(JSON.stringify(post)).toContain("Design ready: Calm slate UI");

      const answer = await decide(root, post.decisionId!, "plan");
      expect(answer.status, JSON.stringify(answer.error)).toBe("ready");
      expect(JSON.stringify(answer)).toContain(
        `Create a plan that follows ${record}`
      );
      const planning = await fire("plan.pre", {
        action: answer.actionId,
        extra: { plan },
      });
      expect(planning.status, JSON.stringify(planning.error)).toBe("continue");
    } finally {
      vi.restoreAllMocks();
      await fs.remove(root);
    }
  }, 60_000);
});
