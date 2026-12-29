# E2E Test Guide

## Does This Journey Deserve One?

Only if all three are true:

1. If it broke, people could not do the product's main job, or would lose money or data.
2. It needs a real browser and the real parts working together.
3. No unit, component, or integration test can prove the same thing.

| Instead of an E2E test for | Use |
|---|---|
| Each validation message on a form | Unit or component tests |
| Permissions on an endpoint | Integration tests |
| How a list sorts, filters, or formats | Unit or component tests |
| How a page looks | The UI check |
| A failing third-party service | An integration test with a fake |

Keep the whole suite under five minutes. If the plan lists **Key Journeys**, take them from there. If a new one seems to belong on the list, propose it.

## Writing It

- **One test tells one story**, from the user's first step to the result they came for. Do not chain unrelated journeys to save a test.
- **Find elements as a person does**: by role and name, label, or visible text. Use a test ID when those do not work. Never use CSS classes, XPath, or position.
- **Wait for a result, never for time.** Use assertions that retry until the condition is true, such as Playwright's `await expect(locator).toBeVisible()`. No fixed sleeps and no waiting for the network to go quiet. Before the first click on a page, wait for something that appears only once its script has run; a click that comes earlier is lost.
- **Create your own data** through the API or database, with unique names. Do not depend on another test, on order, or on data that happens to exist.
- **Sign in once** in a setup step and reuse the saved session. Only the sign-in journey uses the form. Keep the saved session file out of Git.
- **Fake third parties**: payments, email, maps, analytics. Use your own front end and back end for real.
- **Assert on the outcome the user cares about**, and on little else. Exact wording and layout make a test break for the wrong reason.
- **One browser by default.** Add a phone-size run only when the journey is different there.
- **No pixel-by-pixel screenshot comparison.** Fonts and rendering differ between machines.
- **Let the framework start the app** and wait until it is ready, such as Playwright's `webServer` setting.

## Proving It

A new test is accepted only when:

1. It fails when you deliberately break the journey. Undo that change afterwards.
2. It passes ten times in a row, with retries off. In Playwright: `npx playwright test <file> --repeat-each=10 --retries=0`.
3. It passes together with the rest of the suite, in parallel.

If it fails even once in ten, find the cause. Do not raise a timeout or add a retry to hide it.

## Keeping It Reliable

- Set a limit for each test and assertion, or keep the framework's defaults. In Playwright these are 30 and 5 seconds.
- Retries belong in CI only, at most two, and must record a trace. A test that passes only on a retry is **flaky**, not passed. Report it. `--fail-on-flaky-tests` makes Playwright do so.
- When a test turns flaky, fix the cause. If you cannot, ask the user to agree to remove it, and cover the behavior with a cheaper test first. Never leave it skipped and forgotten.
- When a test fails after a change, first decide whether the product or the test is wrong. Do not update the test only to make it pass.
- Run E2E tests as their own command, separate from the unit tests, so that they do not slow down everyday work.
