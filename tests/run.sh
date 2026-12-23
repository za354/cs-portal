#!/bin/sh
# Local verification: throwaway PostgreSQL + test server + browser tests. Needs PostgreSQL, Python (flask, playwright).
set -e
cd "$(dirname "$0")/.."
BIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d); chmod 777 "$D"
AS=""; [ "$(id -u)" = 0 ] && AS="runuser -u postgres --"
$AS $BIN/initdb -D "$D/pg" -U postgres --auth=trust -E UTF8 >/dev/null
$AS $BIN/pg_ctl -D "$D/pg" -o "-p 5499 -k $D" -l "$D/log" -w start >/dev/null
trap '$AS $BIN/pg_ctl -D "$D/pg" stop >/dev/null; kill $SRV 2>/dev/null' EXIT
psql -q postgresql://postgres@127.0.0.1:5499/postgres -c "create database csp"
for f in tests/supabase_stubs.sql supabase/schema.sql supabase/seed.sql; do psql -q -v ON_ERROR_STOP=1 postgresql://postgres@127.0.0.1:5499/csp -f $f; done
SUPABASE_URL=http://127.0.0.1:5055 SUPABASE_ANON_KEY=test-anon node build.mjs
python3 tests/mock_supabase.py >"$D/server.log" 2>&1 & SRV=$!
sleep 2
python3 tests/e2e.py
