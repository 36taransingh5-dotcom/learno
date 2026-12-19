#!/usr/bin/env bash
# Applies migrations + seed to a throwaway local Postgres and runs the RLS checks.
# Needs Postgres binaries (initdb, pg_ctl, psql) on the machine. Touches no real database.
set -euo pipefail
cd "$(dirname "$0")/.."

PG_BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
export PATH="$PG_BIN:$PATH"
DIR="$(mktemp -d)"
PORT="${PORT:-54329}"
RUN_AS=()
if [ "$(id -u)" = "0" ]; then
  chown -R postgres "$DIR"
  RUN_AS=(runuser -u postgres --)
fi
cleanup() { "${RUN_AS[@]}" pg_ctl -D "$DIR/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT

"${RUN_AS[@]}" initdb -D "$DIR/data" -U postgres -A trust >/dev/null
"${RUN_AS[@]}" pg_ctl -D "$DIR/data" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" start >/dev/null

PSQL=(psql -h "$DIR" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do
  echo "applying $f"
  "${PSQL[@]}" -f "$f"
done
"${PSQL[@]}" -f supabase/tests/grants.sql
"${PSQL[@]}" -f supabase/seed.sql
"${PSQL[@]}" -f supabase/seed.sql   # seed must be safe to re-run
"${PSQL[@]}" -f supabase/seed_templates.sql
"${PSQL[@]}" -f supabase/seed_templates.sql
"${PSQL[@]}" -t -f supabase/tests/rls_check.sql
