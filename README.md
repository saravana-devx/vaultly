# Vaultly

[![CI](https://github.com/saravana-devx/vault/actions/workflows/ci.yml/badge.svg)](https://github.com/saravana-devx/vault/actions/workflows/ci.yml)

Self-hosted secrets management: encrypted storage, environments and folders, versioning, access control, audit log, CLI, and a React dashboard.

**Stack:** Go + Gin · PostgreSQL · Redis · Kafka · OpenBao · React (Vite) · everything runs in Docker.

## Try it in one command

```bash
make demo        # only needs Docker: creates .env, starts the stack, seeds a demo workspace
```

Then open http://localhost:3000 and sign in as `lily@demo.vaultly.dev` (admin) or `rose@demo.vaultly.dev` (developer), password `demo-password-2026`. Rose has a production change waiting for Lily's approval, and the **Compare** tab shows drift between environments.

## Run

```bash
cp .env.example .env            # then set JWT_SECRET=$(openssl rand -hex 32)
make up                         # = docker compose up -d --build   (make down to stop, make help for more)
make dev                        # same stack with hot reload: air for the engine, Vite HMR for the client
```

| Service | URL |
|---|---|
| App | http://localhost:3000 |
| API | http://localhost:8080 |
| Mailpit (catches invite emails in dev) | http://localhost:8025 |
| OpenBao (key service; root token in `openbao-bootstrap:/boot/root-token`) | http://localhost:8200 |

Run the tests in containers too:

```bash
docker run --rm --network vaultly_default \
  -e DATABASE_URL="postgres://vaultly:vaultly@postgres:5432/vaultly?sslmode=disable" -e REDIS_URL=redis://redis:6379/0 \
  -v "$PWD/engine":/src:ro -v vaultly-gomod:/go/pkg -w /src golang:1.26-alpine go test ./...
```

## Docs assistant (optional)

A chat button in the app (`POST /api/ai/ask`) answers questions about Vaultly from `docs/*.md` (RAG: pgvector search, Gemini embeddings, a Groq chat model). Off by default. It has no tools and never sees secret values, but questions and docs are sent to Google and Groq.

```bash
# in .env: AI_ENABLED=true, GEMINI_API_KEY=..., GROQ_API_KEY=...
make up                         # Postgres is built with pgvector; the table is created at startup
make ingest                     # index docs/*.md; run again after editing them
```

The production compose file does not include pgvector yet, so the assistant is dev-only for now.

## AI agents: use a secret without showing it to the model

An agent's *code* can use a credential while the *model* never sees it. A human approves one secret, Vaultly issues a token that works once for 2 minutes, and the tool code trades it for the secret. With a [dynamic secret](docs/dynamic-secrets.md), that is a database login made for this one use and deleted right after. [`agents/db-report-bot`](agents/db-report-bot/README.md) is a working LangGraph.js example:

Open **AI agents** in the app: ask for a report, approve the secret, and see the same token and password refused afterwards. Or run the same story in a terminal:

```bash
make agent-demo                 # needs the dev stack with demo data, Node 22+ and GROQ_API_KEY in .env
```

## Leak scanner

Finds keys, tokens and passwords left in a file, and shows only masked previews. Use **Leak scanner** in the app, `POST /api/scanner/scan`, or the command line:

```bash
cd engine && go build -o vaultly-scan ./cmd/vaultly-scan
vaultly-scan .env                       # exit code 1 for a high-severity finding
printf '#!/bin/sh\nexec vaultly-scan -staged\n' > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
```

Put `vaultly-scan:ignore` in a comment to skip a line. Rules and limits: [`docs/leak-scanner.md`](docs/leak-scanner.md).

## Deploy (HTTPS on a single server)

```bash
cp deploy/env.prod.example .env      # fill in DOMAIN and the three generated secrets
docker compose -f docker-compose.prod.yml up -d --build
sh deploy/backup.sh                  # back up the database AND the OpenBao key service
```

Caddy gets a Let's Encrypt certificate automatically and only ports 80/443 are public.

## Features

**Core** — register/login (JWT + rotating refresh cookie) with optional **two-factor sign-in** (TOTP, single-use recovery codes, replay protection), workspaces, projects, environments, folders (paths), encrypted secrets, versions and rollback, rotation, `.env` import/export, service tokens, audit log (via Kafka), CLI, dashboard.

**Security** — sliding-window rate limiting (Redis/Lua) · secret **expiry** (expired secrets stop being served and raise `secret.expired`) · service-token **IP allowlists** (denials are audited) · bcrypt, hashed tokens, single-use rotating refresh tokens.

**Review** — **protected environments**: a developer's change becomes a **change request** that someone else must approve (stale requests are refused, never overwrite newer values) · **compare environments**: missing keys and differing values across dev/staging/prod, without revealing any value.

**Teams** — **email invites** (SMTP, link also shown to the admin) · **per-environment roles** (`none` / `viewer` / `developer`, overriding the workspace role per environment name) · **personal access tokens** (act as the user, same roles, cannot mint more tokens).

**Secrets** — **references**: `${KEY}`, `${/path/KEY}`, `${env:/path/KEY}` resolved on read (cycle-safe; service tokens can only reference inside their own environment and path scope) · **tags** · **search** across paths and environments (never leaks environments you can't read).

**Integrations** — **webhooks** (HMAC-SHA256 signed, retried, private addresses blocked, never contain secret values) · **sync** to GitHub Actions secrets, Vercel and Railway (optional auto-sync on change) · **dynamic secrets**: short-lived PostgreSQL credentials, revoked and dropped automatically at expiry (and when the project or environment is deleted).

**Ops** — `/healthz` · OpenBao key service + key rotation · encrypted **backup & restore** (passphrase-sealed with scrypt + AES-256-GCM).

## Security model

The root key lives in **OpenBao** (Transit engine) and wraps a random per-project data key; the data key encrypts each value with AES-256-GCM, bound to the project ID. Only wrapped keys and ciphertext reach the database. `internal/crypto.KeyProvider` has a Local (`MASTER_KEY`) and an OpenBao implementation; `server rewrap` moves keys to the current OpenBao key version. Emails, names and audit actors are encrypted too, with an HMAC blind index so login still works. **Back up the OpenBao volumes; losing them makes every secret unreadable.** Secret values are encrypted by Vaultly itself; OpenBao only protects the keys, and `KEY_PROVIDER=local` runs without it.

## CLI

```bash
vaultly login --url http://localhost:8080   # paste a service token (hidden); stored 0600 in ~/.config/vaultly
vaultly setup --path /app                   # link this folder via .vaultly.json (no secrets, safe to commit)
vaultly run -- node server.js               # inject secrets as env vars
vaultly pull > .env                         # or: --format shell|json
vaultly set KEY value                       # write-enabled token
vaultly whoami                              # token scope and where settings came from
```

In CI, set `VAULTLY_TOKEN` and `VAULTLY_URL` instead of logging in. If the server is unreachable, `run`/`pull` use an encrypted copy of the last fetch (key derived from the token, 24h max, never after a 401/403).

## Notes and limits

- **Backups** contain ciphertext and wrapped keys, so restoring needs the same `MASTER_KEY`. Tokens, webhooks and integration credentials are deliberately excluded.
- **Integrations** push additions and updates only; deleting a secret in Vaultly does not delete it at the destination. The provider adapters are tested against mock servers, not the live GitHub/Vercel/Railway APIs.
- **Dynamic secrets** support PostgreSQL only. `DROP OWNED` runs in the admin URL's database.
- **Webhooks**: `WEBHOOK_ALLOW_PRIVATE=true` is set in `docker-compose.yml` for local testing — leave it unset in production.
- Behind a reverse proxy, forwarded client IPs are trusted from private ranges only (`SetTrustedProxies` in `internal/bootstrap/app.go`). IP allowlists and rate limits depend on this.
- Not built: production-hardened OpenBao (the demo unseals with one key on a Docker volume), multi-region/HA (infrastructure concern — the API is stateless, so run replicas behind a load balancer with managed Postgres/Redis/Kafka), SSO, E2EE, PAM, certificate management.
