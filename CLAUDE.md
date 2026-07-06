# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Legal Entities Management (LEM) — a full-stack CRUD application for managing a hierarchy of **LegalEntity → BusinessUnit → Service** with role-based access control. Backend is a Symfony 7.4 JSON API; frontend is a React 18 SPA.

## Commands

All commands run via Docker Compose through the Makefile. The app must be running (`make up`) first.

### Setup & Lifecycle

```bash
make setup          # First-time: build, start, create DBs, schema, fixtures, install deps
make up / make down # Start / stop containers
make restart        # Restart all services
```

### Running Tests

```bash
# Backend (PHPUnit integration tests — runs inside php container)
make test-be

# Run a single backend test class
docker compose exec php vendor/bin/phpunit --filter=LegalEntityCrudTest

# Run a single test method
docker compose exec php vendor/bin/phpunit --filter=LegalEntityCrudTest::testCreateEntity

# Frontend (Cypress E2E — spins up cypress container)
make test-fe

# Both suites
make test
```

### Database

```bash
make schema         # Apply Doctrine schema to dev DB (no migrations — uses schema:update --force)
make schema-test    # Apply schema to test DB
make fixtures       # Load fixtures (10 LE / ~30 BU / ~80 services + 3 users)
make reset          # Truncate + reload dev fixtures
```

### Shells

```bash
make shell-be       # bash in php container (working dir: /var/www/backend)
make shell-fe       # sh in node container (working dir: /app)
make shell-mysql    # mysql CLI (app db, user: app/apppass)
```

### Logs

```bash
make logs           # All services
make logs-b         # Backend (php) only
make logs-f         # Frontend (node) only
```

## Architecture

### Backend (`backend/`)

Symfony 7.4, PHP 8.5, Doctrine ORM, MySQL 8.0.

**Request flow:** nginx routes `/api/*` → php-fpm → Symfony controllers. All controllers return `JsonResponse`. Exceptions are caught by `JsonExceptionSubscriber` and converted to JSON `{"error": "..."}` with appropriate HTTP status.

**Key patterns:**
- **Controllers** (`src/Controller/`) use PHP attributes for routing (`#[Route]`) and authorization (`#[IsGranted]`). Each controller uses `ValidationErrorResponseTrait` for uniform `400 {"errors": {"field": "message"}}` responses.
- **Authorization** uses a single `ResourceVoter` that maps CRUD operations to roles: `read→ROLE_VIEWER`, `create/update→ROLE_EDITOR`, `delete→ROLE_ADMIN`. The voter uses Symfony's role hierarchy (ADMIN > EDITOR > VIEWER).
- **Serialization** uses Symfony Serializer with serialization groups (`legal_entity:read`, `business_unit:read`, `service:read`). A custom `SnakeCaseNameConverter` converts camelCase PHP properties to snake_case JSON. Parent references (e.g., `BusinessUnit.legal_entity`) are serialized via explicit `getXxxRef()` methods annotated with `#[SerializedName]`.
- **Entities** use PHP 8.5 backed enums: `Status` (ACTIVE/INACTIVE) and `ServiceName` (Streaming/Odds/Data/Markets).
- **No migrations** — schema is managed via `doctrine:schema:update --force`.
- **Authentication** is session-based (PHPSESSID cookie), handled by `LoginFormAuthenticator`.

**Test infrastructure:** Tests extend `ApiTestCase` which boots the kernel, resets the DB with fixtures before each test, and provides `loginAs()` and `request()` helpers. Tests run against the `app_test` database.

### Frontend (`frontend/`)

React 18, TypeScript, Vite, Redux Toolkit.

**State management:** Redux Toolkit slices in `src/store/` — one slice per resource (auth, legalEntities, businessUnits, services). Each slice has async thunks for API calls. Typed hooks in `store/hooks.ts`.

**Routing:** `AppRoutes.tsx` defines routes wrapped in `ProtectedRoute` (requires auth) and `RoleGuard` (requires specific role). Pattern: list pages at `/<resource>`, form pages at `/<resource>/new` and `/<resource>/:id/edit`.

**API layer:** Single axios instance in `api/axios.ts` with `withCredentials: true` (for session cookie) and a response interceptor that redirects to `/login` on 401.

### Infrastructure

Docker Compose orchestrates 4 dev services + 1 test service:
- **mysql** (port 13306 on host) — databases: `app` (dev), `app_test` (test)
- **php** (php-fpm) — mounts `./backend`
- **nginx** (port 8080) — reverse proxy: `/api` → php-fpm, `/` → vite dev server
- **node** (port 5173) — Vite dev server with HMR
- **cypress** (test profile only) — E2E tests against nginx

## Domain Model

```
LegalEntity   { id, name, status }
    ↓ 1:N (cascade delete)
BusinessUnit  { id, name, status, endDate, legalEntity }
    ↓ 1:N
Service       { id, name(enum), startDate, endDate, status, businessUnit }
```

Status enum: `ACTIVE | INACTIVE`. ServiceName enum: `Streaming | Odds | Data | Markets`.

## Fixture Users (password: `password123`)

| Email | Role |
|---|---|
| `admin@example.com` | ROLE_ADMIN |
| `editor@example.com` | ROLE_EDITOR |
| `viewer@example.com` | ROLE_VIEWER |

## Important Notes

- `APP_DEBUG=0` in Docker Compose env so API returns JSON errors, not Symfony HTML debug pages.
- `/api/_test/reset` is public in all environments and truncates the entire database. Do not expose in production.
- MySQL host port is `13306` (not 3306) to avoid conflicts.

## Workflow Rules (assignment requirements)

- Task list lives in `TASKS.md`. Implement tasks one at a time, in order.
- Each task = exactly one commit, message matching the task (e.g. "Add ROLE_SERVICE_MANAGER").
- Every code change must include tests: PHPUnit (`backend/tests/`) for backend, Cypress (`frontend/cypress/e2e/`) for UI changes.
- Run `make test` before every commit — both suites must pass.
- For each task where AI was used, create `ai_usage_task_N.md` (prompts used, what was generated, what was verified/adjusted manually) and include it in that task's commit.
- After changing entities, apply schema to BOTH databases: `make schema && make schema-test` (no migrations in this project).
- Code, comments, and commit messages in English.
- Do not modify Docker/Makefile infrastructure unless a task requires it.
