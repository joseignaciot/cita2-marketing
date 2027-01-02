#!/usr/bin/env bash
# Takes the marketing product shots from a LOCAL cita2 app. See README.md.
#   CITA2_DIR=/path/to/cita2-worktree ./run.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
: "${CITA2_DIR:?set CITA2_DIR to a cita2 checkout with node_modules}"
cd "$CITA2_DIR"
if [ "${CI_STACK_LOCK_HELD:-}" != 1 ]; then
  # Hold the shared stack lock so nobody resets the database mid-capture.
  exec scripts/ci-local-stack.sh with-lock "$HERE/run.sh"
fi
for port in 3001 4190; do
  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then echo "Port $port is in use." >&2; exit 1; fi
done
eval "$(scripts/ci-local-stack.sh env)"
export NODE_OPTIONS=--no-experimental-webstorage
WORK="$(mktemp -d)"
export TEXT_DIR="${TEXT_DIR:-$WORK}"
API_PID=""
VITE_PID=""
trap 'kill $API_PID $VITE_PID 2>/dev/null || true' EXIT
# The API runs outside any .env, with no third-party credentials and outbound connections blocked.
(cd "$WORK" && exec env -i PATH="$PATH" HOME="$HOME" TZ=UTC PORT=3001 \
  VITE_SUPABASE_URL="$VITE_SUPABASE_URL" SUPABASE_URL="$VITE_SUPABASE_URL" \
  VITE_SUPABASE_ANON_KEY="$VITE_SUPABASE_ANON_KEY" SUPABASE_ANON_KEY="$VITE_SUPABASE_ANON_KEY" \
  SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_ROLE_KEY" VITE_APP_URL=http://localhost:4190 \
  node --import "$CITA2_DIR/scripts/manual-capture/block-outbound.mjs" "$CITA2_DIR/server/server.js") >"$WORK/api.log" 2>&1 &
API_PID=$!
VITE_API_URL=http://localhost:3001 node_modules/.bin/vite --port 4190 --strictPort >"$WORK/vite.log" 2>&1 &
VITE_PID=$!
for url in http://localhost:3001/health http://localhost:4190; do
  for i in $(seq 1 40); do
    curl -s -o /dev/null --max-time 2 "$url" && break
    [ "$i" = 40 ] && { echo "$url did not start (logs in $WORK)" >&2; tail -20 "$WORK/api.log" >&2; exit 1; }
    sleep 1
  done
done
echo "logs in $WORK"
BASE_URL=http://localhost:4190 node "$HERE/capture.mjs"
