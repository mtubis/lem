---
description: Implement a task from TASKS.md end-to-end
argument-hint: <task number>
---

Implement task $ARGUMENTS from TASKS.md:
1. Read the task definition and relevant code. Present a short implementation plan and WAIT for approval.
2. Implement the change following CLAUDE.md conventions.
3. Add tests covering the change (PHPUnit and/or Cypress).
4. Run `make test` — all tests must pass (except failures documented in NOTES.md baseline).
5. Run /ai-usage $ARGUMENTS.
6. Stage the changes and propose the commit message from TASKS.md. WAIT for approval before committing.