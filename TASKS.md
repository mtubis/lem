# Development Tasks

Recruitment assignment: Symfony backend + React frontend + Docker.
Each task = a separate commit. Every change requires tests. Document AI usage in `ai_usage_task_N.md`.

## Task 1: Add ROLE_SERVICE_MANAGER

Create a new application role: `ROLE_SERVICE_MANAGER`.

Permissions:
- Read-only access to all existing application areas.
- Full CRUD access to services.

Commit: `Add ROLE_SERVICE_MANAGER`

## Task 2: Add Service Manager User Fixture

Extend application fixtures by adding a new user assigned to `ROLE_SERVICE_MANAGER`.

- The user must be available after running the standard fixture loading process (`make fixtures` / doctrine:fixtures:load).

Commit: `Add service manager fixture`

## Task 3: Remove Legal Entity Creation Action

Remove the button/action allowing users to create new legal entities from the navigation bar.

Commit: `Remove legal entity creation button`

## Task 4: Fix Dashboard Data Display

Fix the dashboard so that displayed statistics and counters show correct values after application launch.

Commit: `Fix dashboard data display`

## Task 5: Business Unit Status Dependency

Update business unit status handling:
- A business unit cannot be considered active if its related legal entity is not active.
- The returned status must reflect this dependency.

Commit: `Add business unit status dependency on legal entity`

## Task 6: Service Status Dependency

Update service status calculation. A service cannot be considered active when:
- its related business unit is inactive, OR
- the current date is outside the service validity period (before `startDate` or after `endDate`).

The returned status must reflect these rules.

Commit: `Add service status dependency rules`

## Task 7: Service Date Collision Validation

Implement validation preventing overlapping active services.

Requirements:
- Services belonging to the same business unit cannot have overlapping date ranges.
- Validation applies only to services with persisted active status.
- The validation applies to persisted data, NOT the calculated/returned status (from tasks 5-6).

Commit: `Add service date collision validation`

## Task 8: Service Report

Implement a report displaying a list of services with:
- service name/details,
- business unit name,
- legal entity name.

Required filters:
- business unit,
- legal entity,
- service status.

Requirement: the report must be accessible through the application UI.

Commit: `Add service report`

## Task 9: Business Unit Report

Implement a report displaying business units with:
- business unit information,
- legal entity name,
- legal entity status,
- business unit status.

Required filters:
- legal entity,
- legal entity status,
- business unit,
- business unit status,
- service name,
- service status.

Requirement: the report must be accessible through the application UI.

Commit: `Add business unit report`

## Final Requirements (pre-submission checklist)

- [ ] Each task in a separate commit with a descriptive message.
- [ ] `ai_usage_task_N.md` files for every task where AI was used.
- [ ] Tests covering every change (PHPUnit backend, Cypress frontend).
- [ ] `make test` passes fully.
- [ ] Application works: http://localhost:8080 (Nginx) and http://localhost:5173 (Vite).