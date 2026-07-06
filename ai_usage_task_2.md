# AI Usage — Task 2: Add Service Manager User Fixture

## Tool
Claude Code, model Claude Sonnet 5 (`claude-sonnet-5`).

## Scope of AI assistance
AI was used for the full task: proposing an implementation plan, generating the fixture change and its test, and running/verifying the test suite. A background agent (spawned from the main session) did the planning and implementation; the main session reviewed the plan, checked in with the developer on one open question, and reviewed the resulting diff before committing.

## Prompts
- The background agent was asked to plan Task 2 per `TASKS.md` and report back before implementing. It proposed: add one entry to the `$users` array in `AppFixtures::loadUsers()` (`['servicemanager@example.com', ['ROLE_SERVICE_MANAGER']]`), reusing the existing hashing/persist loop so the entry is automatically picked up by `make fixtures`, Cypress's `/api/_test/reset`, and PHPUnit's `ApiTestCase::resetDatabase()`; and add a new `PermissionsTest.php` case that logs in as the real fixture user (via `loginAs()`) to prove the fixture wiring itself works, distinct from Task 1's tests which construct the role in-memory. It also asked whether to include an optional `CLAUDE.md` "Fixture Users" table update in the same commit.
- The developer was asked (via `AskUserQuestion`) whether to include that `CLAUDE.md` doc update; the developer chose to skip it.
- The main session then instructed the background agent: "Proceed with the Task 2 plan as described, but skip the CLAUDE.md doc update... add the servicemanager@example.com / ROLE_SERVICE_MANAGER entry to AppFixtures.php, add the new PermissionsTest.php case that logs in via the real fixture user, run make test, and report back with results... Do not commit yet — report back first so the developer can review before committing."

## Generated vs. manual work
- `backend/src/DataFixtures/AppFixtures.php` — AI-generated: added the single `servicemanager@example.com` / `ROLE_SERVICE_MANAGER` entry to the `$users` array. No manual adjustment.
- `backend/tests/Integration/PermissionsTest.php` — AI-generated: added `test_service_manager_fixture_user_is_available_after_fixture_load()`, covering read access, service creation, and a 403 on legal-entity creation for the fixture user. No manual adjustment.
- `CLAUDE.md` — explicitly not modified; the developer decided to skip updating the Fixture Users table for this commit.
- The diff was reviewed by the main session against the reported plan before staging, and matched it exactly.

## Verification
- `make test` was run by the background agent after the change.
  - Backend: `OK (30 tests, 80 assertions)` — one more test than the Task 1 baseline (29), no failures.
  - Frontend: `3 of 5 failed (60%)`, `15 tests, 11 passing, 4 failing` — identical to the previously-established baseline failures (`businessUnits.crud.cy.ts`, `legalEntities.crud.cy.ts` x2, `services.crud.cy.ts`), with `auth.cy.ts` and `permissions.cy.ts` fully green. No new failures introduced.
- No manual UI verification was performed (this task only adds a fixture entry and a backend test; it has no frontend surface).
