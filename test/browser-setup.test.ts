import os from "node:os";
import path from "node:path";
import fs from "fs-extra";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  INSTALL_COMMAND,
  browserSetup,
  type BrowserSetupIo,
} from "../src/commands/browser.js";

let root: string;
let lines: string[];

/** Setup effects that record instead of acting; `answer` is what the person replies. */
function io(options: {
  interactive?: boolean;
  answer?: boolean;
  exitCode?: number;
}) {
  return {
    interactive: options.interactive ?? true,
    confirm: vi.fn(async () => options.answer ?? false),
    run: vi.fn(async () => options.exitCode ?? 0),
    log: (line: string) => void lines.push(line),
  } satisfies BrowserSetupIo;
}

const output = (): string => lines.join("\n");

const projectPlaywright = (manifest: unknown): Promise<void> =>
  fs.outputJson(
    path.join(root, "node_modules", "playwright", "package.json"),
    manifest
  );

// The command searches PATH, so point it at a directory this test controls.
beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "spec-lite-browser-"));
  lines = [];
  vi.stubEnv("PATH", path.join(root, "bin"));
  vi.stubEnv("PATHEXT", ".EXE;.CMD");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await fs.remove(root);
});

describe("browser setup", () => {
  it("only prints instructions without a terminal", async () => {
    const effects = io({ interactive: false, answer: true });
    expect(await browserSetup(root, effects)).toBe(0);
    expect(effects.confirm).not.toHaveBeenCalled();
    expect(effects.run).not.toHaveBeenCalled();
    expect(output()).toContain(INSTALL_COMMAND);
    expect(output()).toContain("Nothing was installed");
  });

  it("installs nothing when the person says no", async () => {
    const effects = io({ answer: false });
    expect(await browserSetup(root, effects)).toBe(0);
    expect(effects.confirm).toHaveBeenCalledOnce();
    expect(effects.run).not.toHaveBeenCalled();
    expect(output()).toContain("Nothing was installed");
  });

  it("shows the exact command before asking, then runs only that", async () => {
    const effects = io({ answer: true });
    effects.confirm.mockImplementation(async () => {
      expect(output()).toContain(INSTALL_COMMAND);
      return true;
    });
    expect(await browserSetup(root, effects)).toBe(0);
    expect(effects.run.mock.calls).toEqual([[INSTALL_COMMAND]]);
    expect(output()).toContain("Installed.");
  });

  it("reports a failed install", async () => {
    const effects = io({ answer: true, exitCode: 243 });
    expect(await browserSetup(root, effects)).toBe(1);
    expect(output()).toContain("failed with exit code 243");
    expect(output()).not.toContain("Installed.");
  });

  it("stops when the CLI is already on PATH", async () => {
    const file =
      process.platform === "win32" ? "playwright-cli.cmd" : "playwright-cli";
    await fs.outputFile(path.join(root, "bin", file), "");
    const effects = io({ answer: true });
    expect(await browserSetup(root, effects)).toBe(0);
    expect(effects.confirm).not.toHaveBeenCalled();
    expect(effects.run).not.toHaveBeenCalled();
    expect(output()).toContain("already installed");
  });

  it.each(["1.59.0", "1.66.1", "2.0.0"])(
    "uses the project's Playwright %s",
    async (version) => {
      await projectPlaywright({ version });
      const effects = io({ answer: true });
      expect(await browserSetup(root, effects)).toBe(0);
      expect(effects.confirm).not.toHaveBeenCalled();
      expect(output()).toContain(`Playwright ${version} already includes`);
    }
  );

  it.each([
    ["too old", { version: "1.58.2" }],
    ["without a version", {}],
    ["with an unreadable version", { version: "next" }],
  ])("offers the install for a project Playwright %s", async (_, manifest) => {
    await projectPlaywright(manifest);
    const effects = io({ answer: false });
    expect(await browserSetup(root, effects)).toBe(0);
    expect(effects.confirm).toHaveBeenCalledOnce();
    expect(output()).toContain(INSTALL_COMMAND);
  });
});
