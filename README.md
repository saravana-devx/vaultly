# Vaultly

Self-hosted secrets management: encrypted secrets, environments, service tokens and an audit log.

## Getting started

```bash
cp .env.example .env
docker compose up -d --build
```

The API runs on http://localhost:8080 and the web app on http://localhost:3000.

## Tests

```bash
cd engine && go test ./...
```
