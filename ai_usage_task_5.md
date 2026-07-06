# AI Usage — Task 5: Business Unit Status Dependency

## Tool
Claude Code, model Claude Sonnet 5.

## Scope of AI assistance
AI was used for the full implementation of this task: reading the existing `BusinessUnit` entity, its controller, and existing tests to identify the established pattern to follow (the `endDate`/`getEndDateFormatted()` precedent already in the codebase); writing the backend logic that derives an "effective" status from the business unit's own status and its parent legal entity's status; extending the API response with a separate raw-status field; updating the frontend edit form and type definitions to consume that field; and writing both backend (PHPUnit) and frontend (Cypress) tests for the change. AI also diagnosed a test-environment cache-staleness issue encountered while verifying the change.

## Prompts
- Developer invoked `/task` to start the next task in `TASKS.md` order (Task 5).
- AI read `BusinessUnit.php`, `LegalEntity.php`, `BusinessUnitController.php`, and `BusinessUnitCrudTest.php`, then proposed a plan: remove `#[Groups]` from the raw `$status` property, add `isEffectivelyActive()`/`getEffectiveStatus()` (serialized as `"status"`), and flagged a side-effect risk — that the edit form (`BusinessUnitFormPage.tsx`) prefills its status `<select>` from the API's `status` field, which after this change would be the effective value, risking silent corruption of the stored status on re-save.
- Developer (via coordinator message) approved the backend plan and explicitly extended scope, instructing: expose the raw persisted status as a separate field (`raw_status`, via `SerializedName('raw_status')` on a new getter in the `business_unit:read` group); update `BusinessUnitFormPage.tsx` to prefill/submit based on `raw_status` instead of the effective `status`; verify `BusinessUnitsPage.tsx`/`StatusBadge` still use the effective status for display; add a backend PHPUnit assertion that `raw_status` differs from `status` when the legal entity is inactive; add a Cypress test that editing a BU under an inactive legal entity without touching the status field does not flip its raw stored status; run `make test` and report back with the diff before committing (not to commit).
- Developer then sent `commit`, followed by the `/ai-usage 5` invocation that produced this file.

## Generated vs. manual work
All code changes for this task were AI-generated in this session; the developer directed scope via the plan-approval message but did not directly edit files themselves in this session.

- `backend/src/Entity/BusinessUnit.php` — AI-generated: removed `#[Groups]` from raw `$status`; added `isEffectivelyActive()`, `getEffectiveStatus()` (`SerializedName('status')`), and `getRawStatus()` (`SerializedName('raw_status')`).
- `backend/tests/Integration/BusinessUnitCrudTest.php` — AI-generated: two new tests (`test_active_business_unit_under_inactive_legal_entity_reports_inactive`, `test_active_business_unit_under_active_legal_entity_reports_active`).
- `frontend/src/types/index.ts` — AI-generated: added `raw_status: Status` to the `BusinessUnit` interface.
- `frontend/src/pages/BusinessUnitFormPage.tsx` — AI-generated: edit-form prefill changed from `existing.status` to `existing.raw_status`, with an explanatory comment.
- `frontend/cypress/e2e/businessUnits.crud.cy.ts` — AI-generated: new test that creates an inactive LE + active BU via `cy.request`, opens the edit form, asserts the status `<select>` shows the raw value, saves without touching it, and asserts the raw status is unchanged afterward.
- `BusinessUnitsPage.tsx` and `StatusBadge.tsx` were reviewed (grepped for `.status` usage) and intentionally left unmodified, since they already read the effective `status` field correctly for list/badge display.

## Verification
- `make test-be`: first run failed (2 failures — response missing the expected `status`/`raw_status` values). Root cause diagnosed as a stale compiled Symfony cache in `var/cache/test`, unrelated to the code change (the project runs with `APP_DEBUG=0`, which disables automatic cache invalidation). Fixed by running `docker compose exec php php bin/console cache:clear --env=test` (and `--env=dev` for the browser-facing container used by Cypress). After clearing, `make test-be` passed: `OK (32 tests, 88 assertions)`.
- `make test-fe`: full Cypress suite passed after the cache fix: `All specs passed! 19 tests, 19 passing, 0 failing`.
- No manual browser/UI check was performed in this session — verification relied entirely on the automated PHPUnit and Cypress suites above. This should be spot-checked manually (e.g. editing a BU under an inactive LE in the running app) before considering the task fully verified end-to-end.

---
Please review this file before committing (`git add ai_usage_task_5.md`) as part of Task 5's commit.
