# Design Tools

Check what this session has. Do not assume a tool from the harness's name: availability depends on version, account, and connected servers. Use the first option that applies.

## 1. The Project's Own Design System

Tokens or components in the code, a `DESIGN.md`, a Figma library, or a Claude Design System artifact. Read it first, and build with it whichever tool you use to draw.

## 2. A Native Design Tool

| Harness | Look for | Good for |
|---|---|---|
| Claude Code | The `/design` skill, or artifact tools that offer a Design type | Screens and flows on one canvas that the user can edit |
| Claude Code | `/design-sync`, or artifact tools that offer a Design System type | Publishing an existing React design system, or a set of tokens, for reuse |
| Codex | Figma through its MCP server | Reading a Figma file, or placing working UI on its canvas |
| Any | A connected Figma or similar design server | The same |

- If you can start the tool yourself, do. If only the user can start it, give them the exact line to type, such as `/design a settings screen for a mobile banking app`, and continue when they return.
- Give the tool the chosen direction, the tokens, the main journey, the states, and the layouts for phone, tablet, and desktop. A tool that is told only "a dashboard" produces a generic one.
- Tool output is a draft. Critique it like your own.

**Ask before sending.** These tools store content with an external service. Before the first use, name the service and what you would send, and wait for a yes. Leave out secrets, customer data, and unreleased names unless the user includes them. If the Project Context says "local files only", skip this option. In an autonomous run without that permission, skip it too.

## 3. A Local Preview

Otherwise write `.spec-lite/ux/<name>/preview.html`:

- one self-contained file: no build step, no external scripts, and system fonts as a fallback for any web font
- the main screens and their states, in every color mode, in one layout that really responds when the window is resized; no separate drawings of a phone and a desktop
- tokens declared once as CSS custom properties, with the same names and values as `DESIGN.md`
- realistic content, with working focus and hover on the main journey
- screens separated by plain headings, so that the page itself does not compete with the design

Tell the user the file's path so they can open it.

## Bring It Back

`.spec-lite/` stays authoritative. After using any tool:

1. Copy the decisions and final token values into the record and `DESIGN.md`, including edits the user made in the tool.
2. Put the link in the record's Artifacts section. The record must make sense to someone who cannot open the link.
3. If the tool failed or was missing, say so in one line and use the local preview.

## Checking `DESIGN.md`

`DESIGN.md` follows the open format from Google Labs, which is still labeled alpha. Its optional linter finds broken references and low contrast. It downloads a package, so run it only if the project allows that:

```bash
npx -p @google/design.md designmd lint .spec-lite/DESIGN.md
```

Fix errors and contrast findings. Warnings about tokens that no component uses are normal.

Without the linter, calculate the contrast of each text and background pair yourself.
