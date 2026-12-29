# UI checks and E2E tests

Passing tests don't show that a page works or looks right. spec-lite covers that in two ways:

| | UI check | E2E tests |
|---|---|---|
| What it is | The agent opens your app, clicks through it, and looks at it | Browser tests that run in CI |
| Good at | Finding broken, ugly, or confusing things nobody thought to test | Noticing when a key journey stops working |
| How many | Every screen that changed | Very few |

Both are for web UIs. Native mobile and desktop apps can't be checked.

## Set up a browser tool

```bash
spec-lite browser setup
```

This shows how to install the [Playwright CLI](https://playwright.dev/agent-cli/introduction)
and asks before it does anything. No role, and no other spec-lite command, installs it for
you. If your project has Playwright 1.59 or newer, you already have it.

The CLI is the first choice because it adds nothing to the agent's context until it is used,
runs without a visible window, and starts without your saved logins. If you have already
connected another browser tool, such as the Playwright MCP server, the check can use that.

Without a browser tool, work continues, and reports say **UI: not checked**. To stop the
setup suggestion, tell Memorize: "Don't suggest browser setup."

## When the check runs

| Role | Depth |
|---|---|
| Implement, Fix | **Quick**: the screens that changed, on phone and desktop widths, with console errors and failed requests |
| Review | **Full**: also tablet width, empty and error states, keyboard use, contrast, and dark mode |
| Test UI | Full, on whatever you name: "Check the checkout page in the browser" |

The agent finishes the task by clicking and typing, then tries what people do by accident:
empty forms, double clicks, going back, refreshing. It studies screenshots at each width and
reports what gets in a user's way. Matters of taste belong to
[UX Design](agents-and-skills.md#designing-the-experience) Critique mode.

Implement and Fix repair what they broke. Review and Test UI only report. When you run
Test UI directly, the report is `.spec-lite/reviews/ui_check_<scope>.md`. Screenshots go to
`.spec-lite/ui-checks/`, which Git ignores.

Checks use a local or test environment and test accounts, never real payments or messages.
Fill in the start command and test data in the skill's Project Context to save time.

## E2E tests

Browser tests are slow and break easily, so Test UI writes one only when all three are true:

1. If the journey broke, people couldn't do the product's main job, or would lose money or data.
2. It needs a real browser and the real parts working together.
3. No unit, component, or integration test can prove the same thing.

Three to five for a whole product is typical, and most features add none. Plan lists the
**Key Journeys** that qualify. Unit and integration tests cover the rest, so coverage stays high.

Tests use your existing framework, such as Cypress or Selenium. If you have none, Test UI
recommends Playwright and asks first. Each new test has to fail when the journey is broken
on purpose, and pass ten times in a row without retries.

## Related

- [Review](review.md): findings and verdicts
- [Agents and skills](agents-and-skills.md): every role, with example prompts
- [CLI reference](../usage.md#browser-setup): `spec-lite browser setup`
