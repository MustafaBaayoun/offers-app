#!/usr/bin/env bash
# Runs the database tests in a throwaway database. Needs a Postgres 16+ superuser (PGHOST, PGUSER, ...).
set -euo pipefail
cd "$(dirname "$0")"
db="offers_test_$$"
createdb "$db"
trap 'dropdb --if-exists --force "$db"' EXIT
run() { psql -X -q -v ON_ERROR_STOP=1 -d "$db" "$@"; }
run -f auth_shim.sql
for migration in ../migrations/*.sql; do run -f "$migration"; done
for test in coupon_loop points game_points complete_profile business_plans manage_offers loopholes many_accounts; do
  run -c "begin" -f helpers.sql -f "$test.sql" -c "rollback"
done
echo "Database tests passed."
