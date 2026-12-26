#!/usr/bin/env bash
set -euo pipefail

REPO="$(cd "$(dirname "$0")/../.." && pwd)"
HERE="$REPO/scripts/tes-lokal"
WORK="${TES_LOKAL_DIR:-$HOME/.deera-tes-lokal}"
SCHEMA_FILE="${SCHEMA_FILE:-}"
CLI="${SUPABASE_CLI:-npx --yes supabase@2}"
export DO_NOT_TRACK=1
export SUPABASE_INTERNAL_IMAGE_REGISTRY="${SUPABASE_INTERNAL_IMAGE_REGISTRY:-docker.io}"
PSQL=(psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
export PGPASSWORD=postgres

if [ -z "$SCHEMA_FILE" ] || [ ! -f "$SCHEMA_FILE" ]; then
  echo "SCHEMA_FILE belum diisi. Lihat docs/operations/tes-lokal.md langkah 1." >&2
  exit 1
fi

mkdir -p "$WORK"
cd "$WORK"
[ -f supabase/config.toml ] || $CLI init --force >/dev/null
rm -rf supabase/migrations supabase/functions
mkdir -p supabase/migrations
cp -r "$REPO/supabase/functions" supabase/functions

$CLI stop --no-backup >/dev/null 2>&1 || true
$CLI start -x studio,imgproxy,mailpit,logflare,vector,supavisor,postgres-meta

{ echo "SET check_function_bodies = off;"; cat "$SCHEMA_FILE"; } > "$WORK/skema-apply.sql"
"${PSQL[@]}" -f "$WORK/skema-apply.sql"
"${PSQL[@]}" -f "$HERE/seed.sql"

STATUS_JSON="$($CLI status -o json 2>/dev/null)"
SERVICE_KEY="$(printf '%s' "$STATUS_JSON" | python3 -c 'import json,sys;print(json.load(sys.stdin)["SERVICE_ROLE_KEY"])')"
ANON_KEY="$(printf '%s' "$STATUS_JSON" | python3 -c 'import json,sys;print(json.load(sys.stdin)["ANON_KEY"])')"
curl -s -o /dev/null -X POST http://127.0.0.1:54321/auth/v1/admin/users \
  -H "apikey: $SERVICE_KEY" -H "Authorization: Bearer $SERVICE_KEY" -H "Content-Type: application/json" \
  -d '{"email":"tester@deera.id","password":"tes-lokal-123","email_confirm":true,"user_metadata":{"full_name":"Tester"}}'

ENV_FILE="$WORK/functions.env"
: > "$ENV_FILE"
PROXY_PORT="$(python3 - <<'PY'
import os, urllib.parse as u
p = u.urlparse(os.environ.get("HTTPS_PROXY", ""))
print(p.port if p.hostname in ("127.0.0.1", "localhost") and p.port else "")
PY
)"
if [ -n "$PROXY_PORT" ]; then
  PROJECT_ID="$(sed -n 's/^project_id = "\(.*\)"/\1/p' supabase/config.toml | head -1)"
  GATEWAY="$(docker network inspect "supabase_network_$PROJECT_ID" --format '{{(index .IPAM.Config 0).Gateway}}')"
  python3 "$HERE/proxy-forward.py" "$GATEWAY" "$PROXY_PORT" "$PROXY_PORT" >/dev/null 2>&1 &
  [ -f "$HOME/.ccr/ca-bundle.crt" ] && cp "$HOME/.ccr/ca-bundle.crt" supabase/functions/_ca.crt
  {
    echo "HTTPS_PROXY=http://$GATEWAY:$PROXY_PORT"
    echo "HTTP_PROXY=http://$GATEWAY:$PROXY_PORT"
    echo "NO_PROXY=kong,localhost,127.0.0.1"
    [ -f supabase/functions/_ca.crt ] && echo "DENO_CERT=$WORK/supabase/functions/_ca.crt"
  } >> "$ENV_FILE"
fi
nohup $CLI functions serve --env-file "$ENV_FILE" > "$WORK/functions.log" 2>&1 &

cat <<INFO

Database tes lokal siap.
  Supabase URL : http://127.0.0.1:54321
  Login app    : tester / tes-lokal-123

Jalankan app, contoh Admin:
  VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_ANON_KEY=$ANON_KEY npm run dev:admin

Berhenti: (cd $WORK && $CLI stop)
INFO
