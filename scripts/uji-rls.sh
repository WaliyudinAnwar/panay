#!/usr/bin/env bash
# Jalankan migrasi + uji RLS di database Postgres kosong.
# Pemakaian: DATABASE_URL=postgres://... scripts/uji-rls.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?isi DATABASE_URL ke database Postgres kosong}"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f supabase/tests/stub_supabase.sql
for f in supabase/migrations/*.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f"
done
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f supabase/tests/rls_test.sql
