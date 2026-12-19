# Everything runs in Docker. `make` with no target lists the commands.
#   make up        start the dev stack      make down      stop it (data is kept)
#   make logs s=engine                     make prod-up   production stack on a server

COMPOSE      ?= docker compose
PROD         := $(COMPOSE) -f docker-compose.prod.yml
GO_IMAGE     := golang:1.26-alpine
GO_RUN       := docker run --rm -v "$(CURDIR)/engine":/src -v vaultly-gomod:/go/pkg -w /src $(GO_IMAGE)
s            ?=

.DEFAULT_GOAL := help
.PHONY: help demo up dev dev-logs down restart build ps logs psql redis ingest agent-demo test vet fmt check prod-up prod-down prod-ps prod-logs backup

help: ## show this list
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

## ---- development ----------------------------------------------------------------------------

demo: ## fresh clone -> running, seeded app in one command (only needs Docker)
	@sh deploy/demo.sh

up: ## start the dev stack (builds images, waits for the engine)
	$(COMPOSE) up -d --build
	@echo "app: http://localhost:3000   api: http://localhost:8080   mail: http://localhost:8025"

dev: ## dev stack with hot reload (engine via air, client via Vite HMR)
	$(COMPOSE) -f docker-compose.yml -f docker-compose.dev.yml up -d --build
	@echo "app: http://localhost:3000 (hot reload)   api: http://localhost:8080   logs: make dev-logs s=engine"

dev-logs: ## follow hot-reload logs:  make dev-logs s=engine
	$(COMPOSE) -f docker-compose.yml -f docker-compose.dev.yml logs -f --tail=100 $(s)

down: ## stop the dev stack; volumes (your data) are kept
	$(COMPOSE) down

restart: ## rebuild and restart one service:  make restart s=engine
	$(COMPOSE) up -d --build $(s)

build: ## build images without starting
	$(COMPOSE) build $(s)

ps: ## list containers
	$(COMPOSE) ps

logs: ## follow logs (all, or one):  make logs s=engine
	$(COMPOSE) logs -f --tail=100 $(s)

psql: ## open a psql shell on the app database
	$(COMPOSE) exec postgres psql -U vaultly vaultly

redis: ## open redis-cli
	$(COMPOSE) exec redis redis-cli

ingest: ## index docs/*.md for the docs assistant (needs GEMINI_API_KEY in .env)
	$(COMPOSE) exec engine ingest

agent-demo: ## an AI agent uses a secret it never sees (needs Node 22+ and GROQ_API_KEY)
	@sh agents/db-report-bot/demo/run.sh

## ---- quality --------------------------------------------------------------------------------

test: ## run the Go unit tests
	$(GO_RUN) go test ./...

vet: ## go vet
	$(GO_RUN) go vet ./...

fmt: ## list files that need gofmt (prints nothing when clean)
	$(GO_RUN) gofmt -l .

check: fmt vet test ## fmt + vet + test, as CI does

## ---- production (run on the server, see docs/14_GO_LIVE_RUNBOOK.txt) ------------------------

prod-up: ## start the production stack
	$(PROD) up -d --build

prod-down: ## stop the production stack; NEVER add -v, it deletes your data
	$(PROD) down

prod-ps: ## list production containers
	$(PROD) ps

prod-logs: ## follow production logs:  make prod-logs s=engine
	$(PROD) logs -f --tail=100 $(s)

backup: ## database dump + OpenBao snapshot (set BACKUP_PASSPHRASE to encrypt)
	sh deploy/backup.sh
