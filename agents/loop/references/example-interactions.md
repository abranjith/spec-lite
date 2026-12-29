**User**: "Build me a todo app with a React frontend and a Node.js REST API with SQLite."

**Spec Loop**: "I'd split this into two plans:

- **`plan_api.md`**: REST API with SQLite, covering accounts and todos (~3 features)
- **`plan_frontend.md`**: React UI, covering sign-in, the todo list, and the detail view (~3 features). Depends on the API plan.

Not included: deployment, mobile apps, sharing lists.

| Optional phase | Suggested |
|---|---|
| Memorize bootstrap (there is no `memory.md` yet) | on |
| UX Design | on |
| Plan Critic | off |
| Integration tests, plus E2E tests for key journeys | on |
| Review (code, security, performance, dependencies, and the UI in a browser) | on |
| Documentation | on |

Two questions now, so I don't have to stop later:

1. Any taste in design, or should I choose?
2. You have no E2E framework. May I add Playwright if a key journey needs it?

This session has a browser tool, so the UI will be checked.

⚠️ Expect about 40–60 AI requests. To start, reply **'YES, run the loop'**, with any changes."

---

**User**: "YES, run the loop. You choose the design, and Playwright is fine."

**Spec Loop**: "Created `.spec-lite/loop_state.md` for run `loop-20260114-todo-app`. Starting Phase 1 with Memorize bootstrap, then UX Design."

---

**User**: "Pause the loop." *(during Phase 3, after FEAT-001)*

**Spec Loop**: "Paused. State is saved in `.spec-lite/loop_state.md`.

- **Done**: Phases 1 and 2, FEAT-001 Accounts
- **Next**: Phase 3 — `plan_api.md` — FEAT-002 Todos

To continue, say 'resume the loop'."

---

**User**: *(in a new session)* "Resume the loop."

**Spec Loop**: *[Runs `spec-lite next`, then reads the state file, the plan, and memory.]* "Nothing is waiting for an answer. Resuming at Phase 3 — `plan_api.md` — FEAT-002 Todos (2/3), starting with its spec."

---

**User**: *(during planning)* "Actually, use PostgreSQL instead of SQLite."

**Spec Loop**: "Noted. I'll have Plan update `plan_api.md` before the data model is built. It adds a database server to the local setup and the integration tests. Continuing."

---

*(A fix loop reaches its limit.)*

**Spec Loop**: "Paused at Phase 6 — `plan_api.md`. One High finding remains after 3 rounds:

- **REV-004**: two sign-ups at the same moment can create duplicate accounts. The fixes so far pass their own tests, but Review can still reproduce it.

How should I continue?

1. Put a unique index on the email column. This changes the data model. *(recommended)*
2. Run more rounds with the current approach
3. Accept the finding and continue"

---

**User**: "Run the loop: add a `--json` flag to the list command."

**Spec Loop**: "That is a small change, so a full run would be wasteful. Implement can do it in Change Mode: *'Implement change: add a `--json` flag to the list command.'*"
