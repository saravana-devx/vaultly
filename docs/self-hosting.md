# Hosting Vaultly yourself

You need Docker with Compose v2.

## Starting it

1. Clone the Vaultly repository, and the Distributed-rate-limiter repository next to it.
2. In the Vaultly folder, run `cp .env.example .env` and set `JWT_SECRET` to the output of `openssl rand -hex 32`.
3. Run `make up`. The app opens at http://localhost:3000 and the API at http://localhost:8080.

To try it with demo data, run `make demo` instead. `make down` stops everything and keeps your data. Never run `docker compose down -v` unless you want to delete all data.

## Running it in production

Use `make prod-up`, which uses `docker-compose.prod.yml`. Caddy gets an HTTPS certificate automatically, and only ports 80 and 443 are public. Put your domain and the generated secrets in `.env`. The file `deploy/env.prod.example` shows which ones.

## Solving problems

- A port is already in use: stop the other program, or change the port in `.env`.
- Containers are not healthy yet: wait a minute, then run `docker compose ps`. The first build is slow.
- One service keeps failing: read its logs with `make logs s=engine`.
- Every secret fails to decrypt: the root key does not match the data, because the OpenBao volumes or `MASTER_KEY` changed.
