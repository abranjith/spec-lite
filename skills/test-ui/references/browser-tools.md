# Browser Tools

Check what this session really has, in this order, and use the first one that works. Some harnesses load tools on demand, so search for browser tools before deciding that there are none.

| Order | Tool | How to tell |
|---|---|---|
| 1 | Playwright CLI | `playwright-cli --version` works |
| 2 | The project's own Playwright, 1.59 or newer | `npx --no-install playwright cli --version` works. Use `npx --no-install playwright cli` in place of `playwright-cli` |
| 3 | An isolated browser tool in the session, such as a Playwright MCP server the user already added | Tools for navigating, clicking, and taking screenshots |
| 4 | A tool that drives the user's own signed-in browser | Ask before using it |

A tool that can only fetch a page or take a screenshot cannot click. Use it for appearance only, and report the check as partly done.

## Playwright CLI

It runs without a visible window and starts with an empty profile. Give each check its own session name, so that parallel runs do not share a browser.

```bash
playwright-cli -s=checkout open http://localhost:3000/cart
playwright-cli -s=checkout snapshot
playwright-cli -s=checkout click e12
playwright-cli -s=checkout fill e15 "ada@example.com"
playwright-cli -s=checkout press Enter
playwright-cli -s=checkout console error
playwright-cli -s=checkout requests
playwright-cli -s=checkout close
```

- `snapshot` lists the page's elements with references such as `e12`. Take a new one after the page changes, because references can go stale. `find "Pay now"` searches it and prints less.
- Put steps whose outcome you already expect in one shell call, and stop to look where something could go wrong. This saves a lot of time.
- Prefer real actions (`click`, `fill`, `press`, `select`, `go-back`, `reload`) over `eval` and `run-code`. Scripts can do things a person cannot, and hide the defect.
- `console error` also lists errors from before your last action. Compare it with what you saw earlier.

**Screenshots at each width**

```bash
playwright-cli -s=checkout resize 390 844
playwright-cli -s=checkout screenshot --filename=.spec-lite/ui-checks/checkout/cart-390.png
playwright-cli -s=checkout resize 768 1024
playwright-cli -s=checkout resize 1440 900
```

Open every image you take. Use `--full-page` for long pages, and `set-color-scheme dark` for dark mode. Resizing changes the width only; use `open --mobile` when touch or the mobile browser matters.

**Other needs**

| Need | Command |
|---|---|
| Keyboard use and focus | `press Tab`, then `screenshot` |
| A failed request | `route "**/api/orders" --status=500`, then `unroute` |
| No connection | `network-state-set offline`, then `online` |
| A signed-in state | `state-load <file>`, from a test account. Keep the file out of Git |
| A browser dialog | `dialog-accept` or `dialog-dismiss` |

`playwright-cli --help` prints every command and the path of the tool's own agent guide. Read that guide when you need more.

**If it cannot find a browser**, the user has to install one, with `playwright-cli install-browser`. Give them that line; do not run it yourself.

## An MCP Server or Other Tool

The steps are the same: open, read the page, act, resize, take a screenshot, and read the console and requests. Never use a tool that runs arbitrary code outside the page, such as `browser_run_code_unsafe`.

## No Tool

Record **UI: not checked** and suggest this once:

> To let me check pages in a real browser, run `spec-lite browser setup` in your terminal. It shows what it would install and asks first.
