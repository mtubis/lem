# AI Usage — Task 4: Fix Dashboard Data Display

## Tool
Claude Code, model Claude Sonnet 5 (`claude-sonnet-5`).

## Scope of AI assistance
AI was used for the full task: diagnosing the dashboard bug, implementing the fix, generating a new Cypress spec, running the test suite, and — significantly — diagnosing an unrelated environment problem that was found while verifying this task's tests. A background agent (spawned from the main session) did the implementation and diagnosis; the main session reviewed the diff, independently reproduced the environment finding, and decided how to record it.

## Prompts
- The main session instructed the background agent to plan Task 4 per `TASKS.md`. It confirmed the bug (`Dashboard.tsx` reads Redux slice lengths with no `useEffect`/dispatch, so counters are 0 on first navigation) and proposed adding a `useEffect` dispatching `fetchLegalEntities()`, `fetchBusinessUnits()`, `fetchServices()` on mount, plus a new `dashboard.cy.ts` spec asserting non-zero counters on direct navigation to `/dashboard` and `/`.
- The main session approved this plan as-is (it matched the pre-recorded analysis in `NOTES.md`) and instructed: "Implement the useEffect fix in Dashboard.tsx, add the new dashboard.cy.ts Cypress spec, run make test, and report back with results. Do not commit — report back first as before."
- While verifying, the agent discovered and reported that the Cypress failures previously accepted as "pre-existing baseline flakiness" in Tasks 1–3 were actually a real bug: Task 1's `ResourceVoter` constructor change wasn't picked up by the long-running dev `php` container's compiled DI cache (`var/cache/dev`), because `APP_DEBUG=0` disables Symfony's auto-invalidation-on-change — so authenticated requests were 500ing during `make test-fe` throughout Tasks 1–3. The agent ran `docker compose exec php php bin/console cache:clear --env=dev` and reported the full suite went to 18/18 green.
- The main session independently re-ran `make test-fe` and `make test-be` in this session to verify that finding before accepting it, then asked the developer how to record the correction; the developer chose to add a correction note to `NOTES.md`.

## Generated vs. manual work
- `frontend/src/pages/Dashboard.tsx` — AI-generated: added `useEffect` dispatching the three fetch thunks on mount, plus the corresponding imports. No manual adjustment.
- `frontend/cypress/e2e/dashboard.cy.ts` (new) — AI-generated: two tests asserting non-zero dashboard counters on direct navigation to `/dashboard` and `/`. The agent's own first draft used `.then()` for the count assertion, which isn't retried by Cypress and raced the async fetch; it corrected this itself to `.should(callback)` before reporting the result.
- `NOTES.md` — manually directed correction: the main session added a "Correction (found during Task 4)" section documenting the stale-DI-cache root cause of the Tasks 1–3 Cypress failures, with wording approved by the developer.
- No backend or schema changes were needed for this task.

## Verification
- The background agent ran `make test` after the fix and cache clear: backend `OK (30 tests, 80 assertions)`; frontend `18 tests, 18 passing, 0 failing` (full suite, including the 2 new dashboard tests).
- The main session independently re-ran `make test-fe` (`18/18 passing`) and `make test-be` (`OK (30 tests, 80 assertions)`) in this session to verify the finding before accepting it, rather than relying solely on the agent's report.
- No manual UI verification (e.g. loading the app in a browser) was performed in this session.
