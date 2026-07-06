# AI Usage — Task 7: Service Date Collision Validation

## Tool
Claude Code, model Claude Sonnet 5 (`claude-sonnet-5`).

## Scope of AI assistance
AI was used for the full task: implementing the overlap-validation logic, writing the required test matrix, diagnosing and fixing two pre-existing tests that broke as a side effect of the new validation, and running/verifying the test suite. A background agent (spawned from the main session) did the implementation and diagnosis; the main session reviewed the resulting diff and independently re-ran the test suite before committing.

## Prompts
- The main session asked the background agent to plan Task 7 per `TASKS.md` and its own pre-recorded `NOTES.md` analysis. It proposed: a `ServiceRepository::findOverlappingActive()` method filtering strictly on the raw persisted `status` column (never the calculated effective status from Tasks 5-6), an inclusive overlap predicate, and a `collisionError()` check in `ServiceController::create()`/`update()` after the existing `end_date < start_date` check. It flagged one open question: whether a same-day end/start "touch" between two services should count as an overlap.
- The developer was asked (via `AskUserQuestion`) how to handle that boundary case; the developer chose the inclusive interpretation — same-day touch is treated as overlap and rejected.
- The main session then instructed: "Approved, proceed exactly as described, including the inclusive-boundary interpretation... Implement the repository method, controller checks, and all 5 test cases (a-e). Run make test and report back with the diff and results — do not commit yourself."
- While implementing, the agent found its own new self-exclusion test initially failed because `Service.name` is a fixed `ServiceName` enum, not free text, and fixed its own test. It also found the new validation broke two existing `PermissionsTest.php` cases (they created services on an arbitrary fixture business unit, which — with ~80 randomly generated fixture services — could already contain an overlapping active service) and fixed them by giving each test its own dedicated, empty business unit instead of relying on shared fixture data being collision-free by chance.

## Generated vs. manual work
- `backend/src/Repository/ServiceRepository.php` — AI-generated: added `findOverlappingActive()`, with an explicit doc comment on why the raw `status` column (not the effective/calculated status) must be used for this query.
- `backend/src/Controller/ServiceController.php` — AI-generated: added a private `collisionError()` helper, invoked from `create()` and `update()` after the existing date-order check; `update()` passes the service's own id for self-exclusion.
- `backend/tests/Integration/ServiceCrudTest.php` — AI-generated: 5 new tests covering the required matrix (overlap rejected, allowed when one service is inactive, self-exclusion on update, allowed on different business units, inclusive same-day boundary rejected).
- `backend/tests/Integration/PermissionsTest.php` — AI-generated: two existing tests (`test_service_manager_full_crud_on_services`, `test_service_manager_fixture_user_is_available_after_fixture_load`) modified to create their own dedicated business unit rather than reusing an arbitrary fixture one, fixing a latent fragility the new validation exposed.
- The diff was reviewed by the main session file-by-file against the reported plan before staging; no discrepancies found.

## Verification
- The background agent ran `make test` after implementation: backend `OK (43 tests, 119 assertions)`; frontend `All specs passed! 20 tests, 20 passing, 0 failing` (no frontend changes were needed for this task).
- The main session independently re-ran `make test` in this session and confirmed the same result (43/43 backend, 20/20 frontend) before committing.
- No manual UI verification was performed (this is a backend-only validation change with no frontend surface).
