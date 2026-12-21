#!/usr/bin/env bash
# Checks supabase/setup.sql on a scratch Postgres: runs it as one transaction on an imitation of a
# new Supabase project, confirms a second run is refused, then runs the behaviour tests in
# supabase/tests against the result, and loads and removes the sample data in supabase/seed.
#
# Usage: scripts/check-supabase-setup.sh <scratch-postgres-url>
#   e.g. scripts/check-supabase-setup.sh postgresql://postgres@127.0.0.1:54329
# The server needs the roles from supabase/setup-build/supabase_stub.sql; "authenticator" must be
# able to log in without a password (trust), as the security tests connect with it.
set -euo pipefail

SERVER="${1:?scratch Postgres URL required, for example postgresql://postgres@127.0.0.1:5432}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB=dataplus_setup_check
run() { psql "$SERVER/$DB" -X -q -v ON_ERROR_STOP=1 "$@"; }

psql "$SERVER/postgres" -X -q -c "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
run -f "$ROOT/supabase/setup-build/supabase_stub.sql" >/dev/null 2>&1
run -1 -f "$ROOT/supabase/setup.sql" >/dev/null 2>&1 || { run -1 -f "$ROOT/supabase/setup.sql"; exit 1; }
echo "setup.sql: ran in one transaction"

if run -1 -f "$ROOT/supabase/setup.sql" >/dev/null 2>&1; then
  echo "setup.sql ran a second time; the guard should have refused" >&2; exit 1
fi
echo "setup.sql: second run refused"

run -f "$ROOT/supabase/tests/fixtures.sql" >/dev/null 2>&1
# security_and_certificates logs in as authenticator, the role the Supabase API uses.
AUTH_URL="$(printf '%s' "$SERVER" | sed -E 's#//[^@/]*@#//authenticator@#')"
for test in security_and_certificates ai_tutor lesson_files academy_experience facilitators drafts_and_cohort_announcements listing_and_verification; do
  case "$test" in security_and_certificates|academy_experience|facilitators|drafts_and_cohort_announcements|listing_and_verification) url="$AUTH_URL/$DB" ;; *) url="$SERVER/$DB" ;; esac
  out="$(psql "$url" -X -v ON_ERROR_STOP=1 -f "$ROOT/supabase/tests/$test.sql" 2>&1)" || { echo "$out" | grep -E "ERROR|FAILED" >&2; exit 1; }
  echo "$test: $(printf '%s\n' "$out" | grep -c 'ok -') checks passed"
done

[ -n "${KEEP_DB:-}" ] || psql "$SERVER/postgres" -X -q -c "DROP DATABASE IF EXISTS $DB"

# Sample data (supabase/seed): loads on a new project, refuses a second load, and removing it
# leaves every table exactly as before.
SAMPLE_DB=dataplus_sample_check
sample() { psql "$SERVER/$SAMPLE_DB" -X -q -v ON_ERROR_STOP=1 "$@"; }
counts() {
  sample -At -c "SELECT string_agg(format('%s=%s', c.relname, (xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM public.%I', c.relname), false, true, '')))[1]), ' ' ORDER BY c.relname)
                 FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'" -c "SELECT count(*) FROM auth.users"
}
psql "$SERVER/postgres" -X -q -c "DROP DATABASE IF EXISTS $SAMPLE_DB" -c "CREATE DATABASE $SAMPLE_DB"
sample -f "$ROOT/supabase/setup-build/supabase_stub.sql" >/dev/null 2>&1
sample -f "$ROOT/supabase/setup.sql" >/dev/null 2>&1
before="$(counts)"
sample -f "$ROOT/supabase/seed/sample_data.sql" >/dev/null 2>&1 || { sample -f "$ROOT/supabase/seed/sample_data.sql" 2>&1 | grep -E "ERROR|DETAIL" >&2; exit 1; }
loaded="$(sample -At -c "SELECT count(*) FROM public.profiles WHERE id::text LIKE 'd0000000-0000-4000-8000-%'")"
if sample -f "$ROOT/supabase/seed/sample_data.sql" >/dev/null 2>&1; then
  echo "sample_data.sql loaded twice; the guard should have refused" >&2; exit 1
fi
sample -f "$ROOT/supabase/seed/remove_sample_data.sql" >/dev/null 2>&1 || { sample -f "$ROOT/supabase/seed/remove_sample_data.sql" 2>&1 | grep ERROR >&2; exit 1; }
[ "$(counts)" = "$before" ] || { echo "remove_sample_data.sql left rows behind" >&2; exit 1; }
echo "sample data: $loaded sample accounts loaded, second load refused, removal restores every table"
[ -n "${KEEP_DB:-}" ] || psql "$SERVER/postgres" -X -q -c "DROP DATABASE IF EXISTS $SAMPLE_DB"
