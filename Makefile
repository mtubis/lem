.PHONY: help setup build up down stop start restart status \
        db db-test wait-mysql schema schema-test fixtures reset reset-api \
        install-be install-fe build-fe \
        test-be test-fe test test-ci \
        logs logs-f logs-b logs-n logs-m \
        shell-be shell-mysql shell-fe \
        clean clean-all

COMPOSE  = docker compose
PHP      = $(COMPOSE) exec php
MYSQL    = $(COMPOSE) exec mysql

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

# ---------------------------------------------------------------------------
# Lifecycle
# ---------------------------------------------------------------------------

build: ## Build the php-fpm image
	$(COMPOSE) build php

up: ## Start all dev services (detached)
	$(COMPOSE) up -d

down: ## Stop and remove containers (keeps volumes)
	$(COMPOSE) down

stop: ## Stop containers without removing them
	$(COMPOSE) stop

start: ## Start existing (stopped) containers
	$(COMPOSE) start

restart: ## Restart all services
	$(COMPOSE) restart

status: ## Show container status
	$(COMPOSE) ps

# ---------------------------------------------------------------------------
# First-time setup
# ---------------------------------------------------------------------------

install-be: ## Composer install (backend)
	$(COMPOSE) run --rm php composer install --no-interaction \
		|| $(COMPOSE) run --rm php composer install --prefer-source --no-interaction
	$(COMPOSE) run --rm php composer dump-autoload

install-fe: ## npm install (frontend, inside node container)
	$(COMPOSE) exec node npm install || $(COMPOSE) run --rm node npm install

build-fe: ## Build frontend for production (vite build -> dist/)
	$(COMPOSE) run --rm node sh -c "npm install && npm run build"

setup: build up db db-test wait-mysql install-be schema schema-test fixtures install-fe ## One-shot first-time setup
	@echo ""
	@echo "Setup complete. Open the app at:"
	@echo "  http://localhost:8080   (nginx)"
	@echo "  http://localhost:5173   (vite dev, HMR)"
	@echo ""
	@echo "Log in with admin@example.com / password123"
	@echo "Run 'make test' to execute the full test suite."

# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------

db: ## Create the dev database (app)
	$(MYSQL) mysql -uroot -prootpass -e "CREATE DATABASE IF NOT EXISTS app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

db-test: ## Create the test database (app_test) and grant privileges
	$(MYSQL) mysql -uroot -prootpass -e "CREATE DATABASE IF NOT EXISTS app_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; GRANT ALL PRIVILEGES ON app_test.* TO 'app'@'%'; FLUSH PRIVILEGES;"

wait-mysql: ## Wait until mysql is healthy
	@echo "Waiting for mysql to be healthy..."
	@for i in $$(seq 1 30); do \
		if $(COMPOSE) ps mysql | grep -q "healthy"; then echo "mysql is healthy."; break; fi; \
		echo "  ...($$i/30)"; sleep 2; \
	done

schema: ## Create/update dev DB schema (idempotent)
	$(PHP) php bin/console doctrine:schema:update --env=dev --force

schema-test: ## Create/update test DB schema (idempotent)
	$(PHP) php bin/console doctrine:schema:update --env=test --force

fixtures: ## Load dev fixtures (users + 10 LE / ~30 BU / ~80 services)
	$(PHP) php bin/console doctrine:fixtures:load --env=dev --no-interaction

reset: ## Reload dev fixtures via doctrine:fixtures:load
	$(PHP) php bin/console doctrine:fixtures:load --env=dev --no-interaction
	@echo "Dev fixtures reloaded."

reset-api: ## Reset DB via the public /api/_test/reset endpoint
	curl -s -X POST http://localhost:8080/api/_test/reset

# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

test-be: ## Run PHPUnit backend integration tests
	$(COMPOSE) run --rm php sh -c "php bin/console cache:clear --env=test --no-warmup 2>/dev/null; php bin/console doctrine:schema:update --env=test --force 2>/dev/null; vendor/bin/phpunit"

test-fe: ## Run Cypress E2E tests (uses the test profile)
	$(PHP) php bin/console cache:clear --env=dev --no-warmup 2>/dev/null
	$(COMPOSE) --profile test run --rm cypress

test: test-be test-fe ## Run both backend and frontend test suites

test-ci: db-test ## CI variant: ensure test DB exists, then run both suites
	$(COMPOSE) run --rm php sh -c "php bin/console cache:clear --env=test --no-warmup 2>/dev/null; php bin/console doctrine:schema:update --env=test --force 2>/dev/null; vendor/bin/phpunit"
	$(COMPOSE) --profile test run --rm cypress

# ---------------------------------------------------------------------------
# Logs
# ---------------------------------------------------------------------------

logs: ## Tail all logs
	$(COMPOSE) logs -f --tail=100

logs-f: ## Tail frontend (node) logs
	$(COMPOSE) logs -f --tail=100 node

logs-b: ## Tail backend (php) logs
	$(COMPOSE) logs -f --tail=100 php

logs-n: ## Tail nginx logs
	$(COMPOSE) logs -f --tail=100 nginx

logs-m: ## Tail mysql logs
	$(COMPOSE) logs -f --tail=100 mysql

# ---------------------------------------------------------------------------
# Shells
# ---------------------------------------------------------------------------

shell-be: ## Open a shell in the php container
	$(PHP) bash

shell-mysql: ## Open a mysql client shell (app db)
	$(MYSQL) mysql -uapp -papppass app

shell-fe: ## Open a shell in the node (frontend) container
	$(COMPOSE) exec node sh

# ---------------------------------------------------------------------------
# Teardown
# ---------------------------------------------------------------------------

clean: down ## Stop + remove containers + clear backend cache (keeps DB volume)
	$(PHP) rm -rf var/cache/dev var/cache/test 2>/dev/null || true
	@echo "Containers removed. DB volume preserved."

clean-all: ## Full teardown: remove containers, volumes, caches, build artifacts
	$(COMPOSE) down -v
	rm -rf backend/var/cache backend/var/log
	rm -rf frontend/dist
	@echo "Full teardown complete (volumes + caches removed)."
