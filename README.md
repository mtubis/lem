# Legal Entities Management

A full-stack sample application for managing **Legal Entities**, **Business Units**, and **Services** with role-based access control.

## Stack

- **Backend:** Symfony 7.4 (LTS), PHP 8.5, Doctrine ORM, MySQL 8.0
- **Frontend:** Vite + React 18 + TypeScript, Redux Toolkit, axios, React Router
- **Auth:** PHP session-based (cookie), 3 roles (ADMIN / EDITOR / VIEWER)
- **Infra:** Docker Compose (php-fpm, nginx, mysql, vite dev server, cypress)
- **Tests:** PHPUnit (backend integration), Cypress (frontend E2E)

## Domain Model

| Resource | Fields | Notes |
|---|---|---|
| LegalEntity | id, name, status | top-level |
| BusinessUnit | id, legal_entity, name, status, end_date | belongs to a LegalEntity |
| Service | id, name, start_date, end_date, status, business_unit | name is enum (Streaming, Odds, Data, Markets) |

`status` is an enum: `ACTIVE` | `INACTIVE` (shared across all resources).

## Roles & Permissions

| Role | Read | Create | Update | Delete |
|---|---|---|---|---|
| ROLE_VIEWER | yes | no | no | no |
| ROLE_EDITOR | yes | yes | yes | no |
| ROLE_ADMIN | yes | yes | yes | yes |

Hierarchy: `ROLE_ADMIN` > `ROLE_EDITOR` > `ROLE_VIEWER`.

### Fixture users (password: `password123`)

| Email | Role |
|---|---|
| `admin@example.com` | ROLE_ADMIN |
| `editor@example.com` | ROLE_EDITOR |
| `viewer@example.com` | ROLE_VIEWER |

## Project Layout

```
├── docker-compose.yml          # orchestrates all services
├── docker/
│   ├── php/Dockerfile          # php:8.5-fpm-alpine + pdo_mysql, intl, zip
│   ├── nginx/default.conf       # /api -> php-fpm, / -> vite dev
│   └── mysql/my.cnf
├── backend/                     # Symfony 7.4 app
│   ├── src/
│   │   ├── Controller/          # Auth, Me, LegalEntity, BusinessUnit, Service, TestReset, Health
│   │   ├── Entity/              # User, LegalEntity, BusinessUnit, Service
│   │   ├── Enum/                # Status, ServiceName
│   │   ├── Repository/
│   │   ├── Security/            # LoginFormAuthenticator, ResourceVoter
│   │   ├── Serializer/           # SnakeCaseNameConverter
│   │   ├── EventListener/        # JsonExceptionSubscriber
│   │   └── DataFixtures/         # AppFixtures (Faker: 10 LE / ~30 BU / ~80 Service)
│   ├── tests/Integration/        # PHPUnit integration tests (26 tests)
│   └── phpunit.xml.dist
└── frontend/                    # Vite + React + TS
    ├── src/
    │   ├── api/axios.ts          # withCredentials, 401 -> /login redirect
    │   ├── store/                # Redux Toolkit slices (auth, legalEntities, businessUnits, services)
    │   ├── components/           # Navbar, ProtectedRoute, RoleGuard, ResourceTable, StatusBadge
    │   ├── pages/                # Login, Dashboard, *Page + *FormPage
    │   └── routes/AppRoutes.tsx
    └── cypress/
        ├── e2e/                  # auth, crud, permissions specs
        └── support/commands.ts   # cy.login, cy.resetDb
```

## Quick Start

### Prerequisites
- Docker + Docker Compose

### Run the app (one command)

```bash
make setup
```

This builds the PHP image, starts all services, creates both databases (`app`, `app_test`), applies the schema, loads fixtures, and installs frontend dependencies.

Then open:
- Frontend (Vite dev, HMR): http://localhost:5173
- Frontend (via nginx): http://localhost:8080
- API health: http://localhost:8080/api/health

Log in with `admin@example.com` / `password123`.

> **If `make setup` fails during `composer install`** with an HTTP/2 400 from
> `codeload.github.com` (a transient GitHub CDN issue), retry with source installs:
> ```bash
> docker compose run --rm php composer install --prefer-source --no-interaction
> ```
> Then re-run `make setup`.

### Common Makefile targets

| Target | Description |
|---|---|
| `make setup` | One-shot first-time setup (build, up, DBs, schema, fixtures, deps) |
| `make up` / `make down` | Start / stop containers |
| `make restart` | Restart all services |
| `make status` | Show container status |
| `make test` | Run both backend + frontend test suites |
| `make test-be` | PHPUnit integration tests only |
| `make test-fe` | Cypress E2E tests only |
| `make reset` | Reload dev fixtures |
| `make reset-api` | Reset DB via the `/api/_test/reset` endpoint |
| `make logs` | Tail all logs (`logs-f`/`logs-b`/`logs-n`/`logs-m` per service) |
| `make shell-be` | Shell in the php container |
| `make shell-mysql` | mysql client (app db) |
| `make clean` | Stop + remove containers, clear backend cache (keeps DB volume) |
| `make clean-all` | Full teardown: containers, volumes, caches, build artifacts |
| `make help` | List all targets |

## API Reference

All endpoints under `/api` require authentication (cookie session) except `/api/login` and `/api/_test/reset`.

| Method | Path | Roles | Description |
|---|---|---|---|
| POST | `/api/login` | public | JSON body `{email, password}` → `{id, email, roles}` (sets PHPSESSID cookie) |
| POST | `/api/logout` | any auth | destroys session |
| GET | `/api/me` | any auth | current user info |
| GET | `/api/legal-entities` | VIEWER+ | list |
| POST | `/api/legal-entities` | EDITOR+ | create |
| GET/PUT/DELETE | `/api/legal-entities/{id}` | GET: VIEWER+; PUT: EDITOR+; DELETE: ADMIN | item CRUD |
| GET | `/api/business-units` | VIEWER+ | list; supports `?legalEntity=<id>` |
| POST | `/api/business-units` | EDITOR+ | create |
| GET/PUT/DELETE | `/api/business-units/{id}` | same pattern | item CRUD |
| GET | `/api/services` | VIEWER+ | list; supports `?businessUnit=<id>` |
| POST | `/api/services` | EDITOR+ | create |
| GET/PUT/DELETE | `/api/services/{id}` | same pattern | item CRUD |
| POST | `/api/_test/reset` | public | truncate all tables + reload fixtures |

### JSON shape

```json
// LegalEntity
{ "id": 1, "name": "Acme Holdings", "status": "ACTIVE" }

// BusinessUnit
{ "id": 5, "name": "Acme Unit", "status": "ACTIVE", "end_date": "2027-01-15", "legal_entity": { "id": 1, "name": "Acme Holdings" } }

// Service
{ "id": 12, "name": "Streaming", "start_date": "2024-01-01", "end_date": null, "status": "ACTIVE", "business_unit": { "id": 5, "name": "Acme Unit" } }
```

Validation errors return `400` with `{ "errors": { "field": "message" } }`.

## Notes

- The `/api/_test/reset` endpoint is **public in all environments** and truncates the database. This is intentionally per the project requirements (used by Cypress between tests). **Do not deploy this to production without protecting it.**
- MySQL host port is mapped to `13306` (to avoid host conflicts); the in-compose network uses 3306.
- The Vite dev server runs in the `node` container with HMR; nginx proxies `/` to it during development.
- Backend `APP_DEBUG=0` in the compose env so API errors return JSON (not the Symfony HTML exception page).

## Restore from the source archive

The `symfony.zip` archive contains all source code but excludes regenerable dependencies
and build artifacts (`backend/vendor/`, `frontend/node_modules/`, `frontend/dist/`,
`backend/var/`, `.git/`, `dbdata/`, Cypress screenshots/videos). To restore:

```bash
unzip symfony.zip
cd symfony
make setup
```

`make setup` rebuilds the Docker image, starts services, installs both `vendor/`
(composer) and `node_modules/` (npm), creates the databases, applies the schema, and
loads fixtures. If `composer install` hits a transient GitHub codeload HTTP/2 error,
use the `--prefer-source` fallback documented above, then re-run `make setup`.