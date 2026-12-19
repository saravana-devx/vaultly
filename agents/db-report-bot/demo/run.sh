#!/bin/sh
# The whole story in one command: an AI agent asks for access, a human approves, the report appears,
# and the spent token is refused. Needs Docker, Node 22+, the dev stack (make up) and GROQ_API_KEY.
#   sh demo/run.sh          asks you to approve
#   sh demo/run.sh --yes    approves by itself
set -eu
cd "$(dirname "$0")/.."

say() { printf '\n\033[36m==>\033[0m %s\n' "$*"; }
die() { printf '\033[31merror:\033[0m %s\n' "$*" >&2; exit 1; }
# Reads one setting from the repository's .env, without loading the others.
setting() { sed -n "s/^$1=//p" ../../.env 2>/dev/null | tail -1; }

export VAULTLY_URL="${VAULTLY_URL:-http://localhost:8080}"
export VAULTLY_EMAIL="${VAULTLY_EMAIL:-lily@demo.vaultly.dev}"
export VAULTLY_PASSWORD="${VAULTLY_PASSWORD:-demo-password-2026}"
export GROQ_API_KEY="${GROQ_API_KEY:-$(setting GROQ_API_KEY)}"
GROQ_CHAT_MODEL="${GROQ_CHAT_MODEL:-$(setting GROQ_CHAT_MODEL)}"
export GROQ_CHAT_MODEL="${GROQ_CHAT_MODEL:-openai/gpt-oss-120b}"
DB=vaultly-agent-demo-db
PORT="${AGENT_DEMO_DB_PORT:-55440}"

[ -n "$GROQ_API_KEY" ] || die "set GROQ_API_KEY in .env"
curl -fs "$VAULTLY_URL/healthz" >/dev/null || die "Vaultly is not running at $VAULTLY_URL (make up, then make demo for the demo users)"
[ -d node_modules ] || { say "installing the agent's packages"; npm ci --no-fund --no-audit; }
DEMO_STARTED=$(date -u +%Y-%m-%dT%H:%M:%SZ); export DEMO_STARTED

stored=
cleanup() {
  [ -z "$stored" ] || npx tsx demo/vault.ts delete || echo "could not delete REPORTS_DB_URL from Vaultly" >&2
  docker rm -f -v "$DB" >/dev/null 2>&1 || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM

say "1. A demo database with a read-only login, its password made up just now"
POSTGRES_PASSWORD=$(openssl rand -hex 16); export POSTGRES_PASSWORD
reader_password=$(openssl rand -hex 16)
docker rm -f -v "$DB" >/dev/null 2>&1 || true
docker run -d --name "$DB" -e POSTGRES_PASSWORD -e POSTGRES_DB=reports -p "127.0.0.1:$PORT:5432" postgres:16-alpine >/dev/null
i=0
until docker exec "$DB" pg_isready -q -h 127.0.0.1 -U postgres -d reports; do
  i=$((i + 1)); [ "$i" -lt 60 ] || die "the demo database did not start"
  sleep 0.5
done
{ printf "\\\\set reader_password '%s'\n" "$reader_password"; cat demo/seed.sql; } |
  docker exec -i "$DB" psql -q -v ON_ERROR_STOP=1 -U postgres reports

say "2. The human stores that login in Vaultly as REPORTS_DB_URL"
REPORTS_DB_URL="postgres://report_reader:$reader_password@127.0.0.1:$PORT/reports" npx tsx demo/vault.ts put
stored=1

say "3. The agent runs, and has to ask"
npx tsx src/main.ts --show-reuse "$@"

say "4. Did the password or a token leak anywhere?"
places="out/agent.log out/graph-state.json"
if docker inspect vaultly-engine >/dev/null 2>&1; then
  docker logs --since "$DEMO_STARTED" vaultly-engine >out/engine.log 2>&1
  places="$places out/engine.log"
fi
for f in $places; do
  [ -s "$f" ] || die "$f is empty, so there is nothing to check"
  # the pattern comes through stdin, to keep the password out of the process list
  if printf '%s\n' "$reader_password" | grep -qF -f - "$f" || grep -qE 'vat_[A-Za-z0-9_-]{20,}' "$f"; then
    die "a credential is in $f"
  fi
  echo "  clean: $f"
done

say "5. What Vaultly's audit log says"
npx tsx demo/vault.ts audit
