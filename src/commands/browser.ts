/**
 * `spec-lite browser setup`: help the user add the browser tool Test UI drives.
 *
 * Nothing is ever installed without a person's yes. There is deliberately no
 * `--yes` flag, and without a terminal (how an agent runs it) the command only
 * prints instructions.
 */
import path from "node:path";
import { spawn } from "node:child_process";
import chalk from "chalk";
import { Command } from "commander";
import fs from "fs-extra";
import inquirer from "inquirer";
import { commandOnPath } from "../utils/harness-detection.js";

export const INSTALL_COMMAND = "npm install -g @playwright/cli@latest";

/** Effects of setup, injectable so tests never install anything. */
export interface BrowserSetupIo {
  interactive: boolean;
  confirm(message: string): Promise<boolean>;
  /** Run a fixed shell command in the user's terminal; resolves to its exit code. */
  run(command: string): Promise<number>;
  log(line: string): void;
}

const terminalIo = (): BrowserSetupIo => ({
  interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
  async confirm(message) {
    const { value } = await inquirer.prompt<{ value: boolean }>([
      { type: "confirm", name: "value", message, default: false },
    ]);
    return value;
  },
  run: (command) =>
    new Promise((resolve) => {
      // npm is a .cmd file on Windows, so it needs a shell.
      const child = spawn(command, { shell: true, stdio: "inherit" });
      child.on("error", () => resolve(1));
      child.on("close", (code) => resolve(code ?? 1));
    }),
  log: (line) => console.log(line),
});

/** The project's Playwright version when it includes the agent CLI (1.59 or newer). */
async function projectPlaywright(root: string): Promise<string | undefined> {
  const manifest = path.join(
    root,
    "node_modules",
    "playwright",
    "package.json"
  );
  const version: unknown = await fs
    .readJson(manifest)
    .then((json) => json.version)
    .catch(() => undefined);
  if (typeof version !== "string") return undefined;
  const [major, minor] = version.split(".").map(Number);
  return major > 1 || (major === 1 && minor >= 59) ? version : undefined;
}

/** Returns the process exit code. */
export async function browserSetup(
  root: string,
  io: BrowserSetupIo = terminalIo()
): Promise<number> {
  if (await commandOnPath("playwright-cli")) {
    io.log(chalk.green("The Playwright CLI is already installed."));
    io.log("Test UI, Implement, Fix, and Review can check pages with it.");
    return 0;
  }
  const version = await projectPlaywright(root);
  if (version) {
    io.log(
      chalk.green(
        `This project's Playwright ${version} already includes the browser CLI.`
      )
    );
    io.log("Test UI, Implement, Fix, and Review can check pages with it.");
    return 0;
  }

  io.log("Test UI checks pages in a real browser through the Playwright CLI.");
  io.log("It is not installed. This command adds it for your user account:\n");
  io.log(`  ${chalk.bold(INSTALL_COMMAND)}\n`);
  io.log(
    chalk.dim(
      "It uses Chrome if you have it. Otherwise run `playwright-cli install-browser` afterwards.\n"
    )
  );

  if (!io.interactive) {
    io.log("Nothing was installed. Run the command above in your terminal.");
    return 0;
  }
  if (!(await io.confirm("Run it now?"))) {
    io.log("Nothing was installed.");
    return 0;
  }
  const code = await io.run(INSTALL_COMMAND);
  if (code !== 0) {
    io.log(
      chalk.red(
        `The install failed with exit code ${code}. See npm's message above.`
      )
    );
    return 1;
  }
  io.log(
    chalk.green("Installed. Open a new agent session if it isn't found yet.")
  );
  return 0;
}

export function registerBrowserCommand(program: Command): void {
  program
    .command("browser")
    .description("Set up the browser tool that UI checks use")
    .command("setup")
    .description(
      "Show how to install the Playwright CLI, and install it only if you say yes"
    )
    .action(async () => {
      process.exitCode = await browserSetup(process.cwd());
    });
}
