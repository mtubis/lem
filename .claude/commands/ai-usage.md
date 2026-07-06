---
description: Generate AI usage disclosure file (ai_usage_task_N.md) for a completed task
argument-hint: <task number>
---

Create the file `ai_usage_task_$ARGUMENTS.md` in the repository root, documenting AI assistance for task $ARGUMENTS (see TASKS.md for the task definition), based strictly on the actual history of THIS session.

Use this structure:

# AI Usage — Task $ARGUMENTS: <task title from TASKS.md>

## Tool
Claude Code, model <model name/version>.

## Scope of AI assistance
What AI was used for in this task (analysis, code generation, test generation, debugging, refactoring).

## Prompts
Summarize the actual prompts/instructions given by the developer in this session for this task. Quote or paraphrase faithfully.

## Generated vs. manual work
List which files/changes were AI-generated, which were AI-generated then manually adjusted, and which were written manually. Be specific (file paths).

## Verification
How the changes were verified: test suites run (`make test`, specific PHPUnit/Cypress specs), manual checks in the UI, code review by the developer.

Rules:
- Base the content ONLY on what actually happened in this session. Do not invent prompts, decisions, or verification steps that did not occur.
- If something was not verified, say so honestly.
- Write in English. Keep it concise — half a page to one page.
- After creating the file, remind the developer to review it before committing (`git add ai_usage_task_$ARGUMENTS.md`) as part of the task's commit.
