# Makefile

This Makefile wraps Docker Compose and the Symfony/Doctrine consoles so the entire
application lifecycle can be driven from a single entry point.

Run `make help` to see every target with a short description.

## Prerequisites

- Docker Engine + Docker Compose plugin (`docker compose`)
- GNU Make

No PHP, Composer, Node, or MySQL need to be installed on the host — everything runs
inside containers.

## Quick start

```bash
make setup   # build image, start services, create DBs, apply schema, load fixtures, install deps
```

Then open:

| URL | Purpose |
|---|---|
| http://localhost:8080 | App via nginx (recommended) |
| http://localhost:5173 | Vite dev server with HMR |
| http://localhost:8080/api/health | API health check |

Log in with `admin@example.com` / `password123` (see [Fixture users](#fixture-users)).

## Targets reference

### Lifecycle

| Target | Description |
|---|---|
| `make build` | Build the `php` (php-fpm) Docker image |
| `make up` | Start all dev services detached |
| `make down` | Stop and remove containers (keeps the DB volume) |
| `make stop` | Stop containers without removing them |
| `make start` | Start previously-stopped containers in place |
| `make restart` | Restart all services |
| `make status` | Print container status table |

### First-time setup & dependencies

| Target | Description |
|---|---|
| `make setup` | One-shot: build → up → create DBs → apply schema → load fixtures → install FE deps |
| `make install-be` | `composer install` inside the php container |
| `make install-fe` | `npm install` inside the node container |
| `make build-fe` | Production build of the frontend (`vite build` → `frontend/dist`) |

`make setup` is **idempotent** — running it again refreshes the schema (`doctrine:schema:update --force`)
and reloads fixtures without recreating the database.

### Database

| Target | Description |
|---|---|
| `make db` | Create the `app` database |
| `make db-test` | Create the `app_test` database and grant privileges to the `app` user |
| `make wait-mysql` | Poll the mysql healthcheck (up to 30 × 2s) |
| `make schema` | Apply the dev DB schema (idempotent) |
| `make schema-test` | Apply the test DB schema (idempotent) |
| `make fixtures` | Load dev fixtures (drops existing data) |
| `make reset` | Reload dev fixtures (alias of `fixtures`) |
| `make reset-api` | Hit the public `POST /api/_test/reset` endpoint to truncate + reload |

### Tests

| Target | Description |
|---|---|
| `make test` | Run both suites (PHPUnit + Cypress) |
| `make test-be` | PHPUnit backend integration tests (refreshes test schema first) |
| `make test-fe` | Cypress E2E tests via the `test` compose profile |
| `make test-ci` | CI variant: ensures `app_test` exists, then runs both suites |

Current counts: **26 PHPUnit** assertions and **15 Cypress** specs, all green.

### Logs

| Target | Description |
|---|---|
| `make logs` | Tail all services (last 100 lines, follows) |
| `make logs-f` | Tail frontend (node) logs |
| `make logs-b` | Tail backend (php) logs |
| `make logs-n` | Tail nginx logs |
| `make logs-m` | Tail mysql logs |

### Shells

| Target | Description |
|---|---|
| `make shell-be` | Bash shell in the php container (working dir: `/var/www/backend`) |
| `make shell-mysql` | `mysql` client connected to the `app` database |
| `make shell-fe` | Shell in the node container (working dir: `/app`) |

### Teardown

| Target | Description |
|---|---|
| `make clean` | `down` containers + clear Symfony caches (keeps the DB volume) |
| `make clean-all` | Remove containers **and volumes**, caches, and frontend `dist/` |

Use `make clean` to recycle containers while preserving your database data.
Use `make clean-all` to start completely fresh (equivalent to a re-clone).

## Typical workflows

### Brand-new machine

```bash
make setup      # bring everything up + seed data
make test       # confirm both test suites pass
```

### Day-to-day development

```bash
make down       # stop work for the day
make start      # resume the next morning (containers preserved)
make logs-f     # watch frontend HMR / rebuilds
make reset      # reload fixtures after schema changes
```

### After changing backend entities

```bash
make schema         # update dev DB schema
make schema-test     # update test DB schema
make test-be         # re-run integration tests
```

### After changing frontend code

The Vite dev server (HMR) is already running in the `node` container, so changes
appear live at http://localhost:5173. To produce a production bundle:

```bash
make build-fe
```

### Full reset

```bash
make clean-all      # tear down containers, volumes, caches
make setup          # rebuild from scratch
```

## Fixture users

All accounts use the password `password123`.

| Email | Role | Capabilities |
|---|---|---|
| `admin@example.com` | ROLE_ADMIN | read, create, update, **delete** |
| `editor@example.com` | ROLE_EDITOR | read, create, update |
| `viewer@example.com` | ROLE_VIEWER | read only |

## Notes

- The `php` container runs as `${UID:-1000}:${GID:-1000}` so generated files
  (`var/`, `vendor/`) are owned by your host user. Override with `make setup UID_VALUE=$(id -u) GID_VALUE=$(id -g)`.
- MySQL is exposed on host port **13306** (to avoid clashes with a local MySQL on 3306).
- `make test-be` and `make test` automatically refresh the test DB schema before running PHPUnit.
- The `/api/_test/reset` endpoint (used by `make reset-api` and Cypress) is **public in all
  environments** and truncates the entire database — do not expose it in production.