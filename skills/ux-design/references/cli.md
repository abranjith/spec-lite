# CLI Guide

A CLI has two users: a person at a terminal and a script. Design both paths for every command.

## Principles

- **Useful with no flags.** The plain command does the sensible thing. Flags change it.
- **Say what happened.** End with the result and, when it helps, the next command to run.
- **Quiet for scripts, helpful for people.** Detect whether output goes to a terminal, and adapt.
- **Consistent words.** The same flag means the same thing on every command. Verbs match: `create`/`delete`, `add`/`remove`, `start`/`stop`.
- **Safe by default.** Destructive commands show what will change, and ask or require an explicit flag.
- **Follow the platform.** Match the existing commands first, then what people know from tools like `git`.

## Decide Once, Use Everywhere

| Topic | Default |
|---|---|
| Shape | `tool noun verb` for many object types, `tool verb` for few. Never both |
| Arguments | At most one obvious positional argument; use flags for the rest |
| Flags | Long names always; short ones only for frequent flags |
| Standard flags | `--help`, `--version`, `--json`, `--quiet`, `--dry-run`, `--yes` |
| Results | Standard output |
| Progress, warnings, errors | Standard error |
| Exit codes | `0` for success, non-zero for failure, and a documented code where scripts need to tell failures apart |
| Color | Never the only signal; off when output is not a terminal or `NO_COLOR` is set |
| Prompts | Only at a terminal, and every prompt has a flag that answers it |
| Settings | Flag, then environment variable, then project file, then user file, then default |
| Secrets | From a prompt, file, or environment; never a flag value, which is saved in shell history |

## Output

Write the real transcript, not a description of it:

```text
$ vault backup create orders
Backed up orders to orders-2026-03-04.bak (1.2 GB, 14s)

Restore it with: vault backup restore orders-2026-03-04.bak

$ vault backup create ordrs
Error: no database named "ordrs". Did you mean "orders"?
List databases with: vault db list
```

- Put the answer first. Keep one record per line where people may pipe it to other tools.
- Align columns, and keep decoration low. Boxes and banners break when copied or narrowed.
- Show progress for anything longer than about a second, and remove it when done.
- `--json` is a contract: stable names, no color, no extra text.

## Help

`--help` opens with one sentence, then two or three real examples, then the common flags, then the rest. People copy examples and rarely read the flag list.

## Limits

- At most two command levels
- Every error names the next step
- No more than about eight flags shown first; group the others
- The first useful result within one command after install, or two with setup

## Habits to Avoid

- `--no-x`, `--skip-x`, and `--disable-x` in the same tool
- Several booleans that exclude each other; use `--format table|json`
- Progress or logs mixed into results
- A stack trace as an error message
- Prompts that hang in CI
- ASCII art, banners, and emoji on every line
- Success with no output about what changed
- Renaming a command without keeping the old name working for a while

## Checks

- Write transcripts for first use, daily use, a typo, a missing permission, and a run in CI.
- `tool command | other-tool` receives only results.
- The command is understandable at 80 columns, without color.
- Every destructive command can be previewed.
- A person can guess the flag they need from the flags they already know.
